import json, re

from django.contrib.auth import logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.http import JsonResponse

from .models import Address, Profile
from .views import NOT_GUJARAT

FIELDS = ("name", "mobile", "line", "city", "pin")

def error(message, code=400):
    return JsonResponse({"error": message}, status=code)

def account(request):
    u = request.user
    if not u.is_authenticated:
        return error("Please sign in", 401)
    profile, _ = Profile.objects.get_or_create(user=u)
    mine = Address.objects.filter(user=u)
    if request.method == "POST":
        try:
            b = json.loads(request.body)
            action = b.get("action")
            if action == "logout":
                logout(request)
                return JsonResponse({})
            if action == "profile":
                mobile = str(b.get("mobile", "")).strip()
                if mobile and not re.fullmatch(r"[6-9]\d{9}", mobile):
                    return error("Enter a 10 digit mobile number")
                profile.full_name = str(b.get("full_name", "")).strip()[:100]
                profile.mobile = mobile
                profile.save()
            elif action == "address":
                a = {k: str(b.get(k, "")).strip()[:200] for k in FIELDS}
                if not all(a.values()) or not re.fullmatch(r"[6-9]\d{9}", a["mobile"]):
                    return error("Fill every field with a valid mobile number")
                if not re.fullmatch(r"3[6-9]\d{4}", a["pin"]) or a["pin"] in NOT_GUJARAT:
                    return error("We deliver only to Gujarat PIN codes")
                if not mine.filter(line=a["line"], pin=a["pin"]).exists():
                    Address.objects.create(user=u, is_default=not mine.exists(), **a)
            elif action == "default":
                chosen = mine.get(pk=int(b["id"]))
                mine.update(is_default=False)
                mine.filter(pk=chosen.pk).update(is_default=True)
            elif action == "delete":
                mine.filter(pk=int(b["id"])).delete()
            elif action == "password":
                if not u.check_password(str(b.get("old", ""))):
                    return error("Current password is wrong")
                validate_password(str(b.get("new", "")), u)
                u.set_password(str(b["new"]))
                u.save()
                update_session_auth_hash(request, u)
        except ValidationError as e:
            return error(" ".join(e.messages))
        except (ValueError, KeyError, TypeError, AttributeError, Address.DoesNotExist):
            return error("Invalid request")
    return JsonResponse({
        "username": u.username, "email": u.email,
        "full_name": profile.full_name, "mobile": profile.mobile,
        "addresses": list(mine.order_by("-is_default", "-id").values("id", "is_default", *FIELDS)),
    })