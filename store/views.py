import base64, hashlib, hmac, json, os, re, secrets, urllib.request
from django.conf import settings
from django.contrib.auth import authenticate, login
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.shortcuts import render
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.middleware.csrf import get_token
from .models import Order, Phone

E = os.environ
NOT_GUJARAT = {"362520", "362540", "396210", "396215", "396220", "396230", "396235", "396240"}

class Fail(Exception):
    def __init__(self, message, code=400):
        super().__init__(message)
        self.code = code

@ensure_csrf_cookie
def index(request):
    return render(request, "index.html", {"client_preview": settings.CLIENT_PREVIEW})

def signed(data, secret, signature):
    return bool(secret) and hmac.compare_digest(hmac.new(secret.encode(), data, hashlib.sha256).hexdigest().encode(), str(signature).encode())

def razorpay(path, body=None):
    if settings.CLIENT_PREVIEW:
        raise Fail("This is a client preview. Real payments are disabled.", 503)
    if not E.get("RZP_KEY") or not E.get("RZP_SECRET"):
        raise Fail("Payments are not configured yet", 503)
    auth = base64.b64encode(f"{E['RZP_KEY']}:{E['RZP_SECRET']}".encode()).decode()
    req = urllib.request.Request("https://api.razorpay.com/v1/" + path, json.dumps(body).encode() if body else None,
        {"Authorization": "Basic " + auth, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return json.load(r)
    except OSError:
        raise Fail("Payment gateway error. Please retry.", 502)

@transaction.atomic
def mark_paid(pk, p):
    o = Order.objects.select_for_update().get(pk=pk)
    if p.get("order_id") != o.rzp or p.get("status") != "captured" or p.get("amount") != o.total * 100:
        return False
    if o.status == "pending":
        o.status, o.payment = "Payment confirmed", p["id"]
        o.history.append({"status": o.status, "at": timezone.now().isoformat()})
        o.save()
    return True

def view(o):
    return {k: getattr(o, k) for k in ("ref", "status", "items", "address", "shipping", "total", "courier", "tracking", "eta", "history")}

def phone_json(p):
    d = {f.name: getattr(p, f.name) for f in p._meta.fields if f.name not in ("front", "back", "side")}
    d["images"] = [f.url for f in (p.front, p.back, p.side) if f]
    return d

def handle(request, name, b):
    u = request.user
    if name == "phones":
        return [phone_json(p) for p in Phone.objects.filter(published=True)]
    if name == "me":
        return {"username": u.username} if u.is_authenticated else {}
    if name in ("register", "login"):
        identifier = str(b.get("email", "")).strip()
        email, pw = identifier.lower(), str(b.get("password", ""))
        # Separate limits by identifier so users behind Render's shared proxy
        # do not exhaust one another's normal sign-in allowance.
        key = "auth:" + name + ":" + hashlib.sha256(email.encode()).hexdigest()
        shared = "auth:proxy:" + name + ":" + request.META.get("REMOTE_ADDR", "")
        cache.add(key, 0, 600)
        cache.add(shared, 0, 600)
        if cache.incr(key) > 15 or cache.incr(shared) > 150:
            raise Fail("Too many attempts. Please wait 10 minutes and try again.", 429)
        if not identifier or not pw or len(identifier) > 254 or len(pw) > 1024:
            raise Fail("Enter your email or username and password.")
        if name == "register":
            username = str(b.get("username", "")).strip()
            if not re.fullmatch(r"[A-Za-z0-9_]{3,20}", username):
                raise Fail("Use a username of 3–20 letters, numbers or underscores.")
            try:
                validate_email(email)
            except ValidationError:
                raise Fail("Enter a valid email address.")
            if email == E.get("OWNER_EMAIL", "").lower():
                raise Fail("This email is not available for registration.")
            if User.objects.filter(email__iexact=email).exists() or User.objects.filter(username__iexact=username).exists():
                raise Fail("An account with this email or username already exists. Sign in instead.", 409)
            validate_password(pw)
            try:
                with transaction.atomic():
                    user = User.objects.create_user(username, email, pw)
                    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
            except IntegrityError:
                raise Fail("An account with these details already exists. Sign in instead.", 409)
        else:
            found = (User.objects.filter(email__iexact=email).first() if "@" in identifier
                     else User.objects.filter(username__iexact=identifier).first())
            # Perform password hashing even for an unknown identifier.
            user = authenticate(request, username=found.username if found else "\x00", password=pw)
            if not user:
                raise Fail("Incorrect email/username or password. Please try again.", 401)
            login(request, user)
        cache.delete(key)
        return {"username": user.username}
    if not u.is_authenticated:
        raise Fail("Please sign in", 401)
    if name == "track":
        s = str(b.get("q", "")).strip()
        orders = Order.objects.filter(user=u).order_by("-created")
        if s.lower() != u.username.lower():
            orders = orders.filter(ref=s.upper())
        return [view(o) for o in orders]
    if name == "verify":
        o = Order.objects.filter(user=u, rzp=str(b.get("razorpay_order_id"))).first()
        pid = str(b.get("razorpay_payment_id"))
        if not o or not re.fullmatch(r"\w+", pid) or not signed(f"{o.rzp}|{pid}".encode(), E.get("RZP_SECRET"), b.get("razorpay_signature")):
            raise Fail("Payment could not be verified")
        if not mark_paid(o.pk, razorpay("payments/" + pid)):
            raise Fail("Payment is still pending. Check Track order shortly.", 409)
        o.refresh_from_db()
        return view(o)
    if name != "checkout":
        raise Fail("Not found", 404)
    a = {k: str((b.get("address") or {}).get(k, "")).strip()[:200] for k in ("name", "mobile", "line", "city", "pin")}
    if not all(a.values()) or not re.fullmatch(r"[6-9]\d{9}", a["mobile"]):
        raise Fail("Complete name, mobile, address and city")
    if not re.fullmatch(r"3[6-9]\d{4}", a["pin"]) or a["pin"] in NOT_GUJARAT:
        raise Fail("We currently deliver only to Gujarat PIN codes")
    if not re.fullmatch(r"[\w-]{8,60}", str(b.get("key"))) or not b.get("items"):
        raise Fail("Invalid bag")
    items = []
    for i in b["items"]:
        p = Phone.objects.filter(pk=int(i["id"]), published=True, available=True).first()
        qty = i.get("qty")
        if not p or type(qty) is not int or not 1 <= qty <= 5:
            raise Fail("An item is unavailable")
        items.append({"id": p.pk, "name": f"{p} ({p.condition})", "price": p.price, "qty": qty, "delivery": p.delivery})
    shipping = int(E.get("SHIPPING", 0))
    total = shipping + sum(i["price"] * i["qty"] for i in items)
    key = f"{b['key']}:{total}"
    o = Order.objects.filter(user=u, key=key).first()
    if settings.CLIENT_PREVIEW:
        if b.get("demo") is not True:
            raise Fail("This preview does not accept real payments", 503)
        if not o:
            ref = "RBDEMO" + secrets.token_hex(5).upper()
            o = Order.objects.create(ref=ref, user=u, key=key, rzp="demo_" + ref,
                items=items, address=a, shipping=shipping, total=total,
                status="Preparing order", history=[{"status": "Demo order created", "at": timezone.now().isoformat()}])
        return {**view(o), "demo": True}
    if b.get("demo") is True:
        raise Fail("Demo orders are available only in client preview", 400)
    if o and o.status != "pending":
        raise Fail("This order is already paid")
    if not o:
        ref = "RB" + secrets.token_hex(5).upper()
        g = razorpay("orders", {"amount": total * 100, "currency": "INR", "receipt": ref, "payment_capture": 1})
        o = Order.objects.create(ref=ref, user=u, key=key, rzp=g["id"], items=items, address=a, shipping=shipping, total=total)
    return {**view(o), "orderId": o.rzp, "keyId": E["RZP_KEY"]}

def api(request, name):
    try:
        if name == "csrf" and request.method == "GET":
            response = JsonResponse({"token": get_token(request)})
            response["Cache-Control"] = "no-store"
            return response
        body = json.loads(request.body or "{}") if request.method == "POST" else {}
        if name not in ("phones", "me") and request.method != "POST":
            raise Fail("POST required", 405)
        return JsonResponse(handle(request, name, body), safe=False)
    except Fail as e:
        return JsonResponse({"error": str(e)}, status=e.code)
    except ValidationError as e:
        return JsonResponse({"error": " ".join(e.messages)}, status=400)
    except IntegrityError:
        return JsonResponse({"error": "Already submitted. Please retry."}, status=409)
    except (ValueError, KeyError, TypeError, AttributeError):
        return JsonResponse({"error": "Invalid request"}, status=400)

@csrf_exempt
def webhook(request):
    if not signed(request.body, E.get("RZP_WEBHOOK_SECRET"), request.headers.get("X-Razorpay-Signature", "")):
        return JsonResponse({"error": "Bad signature"}, status=401)
    p = json.loads(request.body).get("payload", {}).get("payment", {}).get("entity")
    o = p and Order.objects.filter(rzp=p.get("order_id")).first()
    if o:
        mark_paid(o.pk, p)
    return JsonResponse({"ok": True})
