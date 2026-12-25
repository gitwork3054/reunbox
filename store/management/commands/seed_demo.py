from datetime import timedelta
from io import BytesIO

from django.conf import settings
from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from PIL import Image, ImageDraw

from store.models import STAGES, Order, Phone

# model, condition, storage, colour, price, fill
PHONES = [
    ("One", "new", "128 GB", "Black", 24999, "#222222"),
    ("One Plus", "new", "256 GB", "Blue", 34999, "#2f4a6d"),
    ("Lite", "new", "64 GB", "Green", 11999, "#3f6b55"),
    ("Pro", "refurbished", "256 GB", "Silver", 27999, "#a9adb3"),
    ("Mini", "refurbished", "128 GB", "Red", 14999, "#8e2f35"),
]

def picture(colour, view):
    img = Image.new("RGB", (600, 800), "white")
    d = ImageDraw.Draw(img)
    if view == "side":
        d.rounded_rectangle((280, 80, 320, 720), 20, fill=colour)
    else:
        d.rounded_rectangle((140, 60, 460, 740), 48, fill=colour)
        if view == "front":
            d.rounded_rectangle((155, 75, 445, 725), 36, fill="#0d0d10")
        else:
            for y in (100, 200):
                d.ellipse((175, y, 255, y + 80), fill="#050505", outline="#999999", width=5)
    out = BytesIO()
    img.save(out, "PNG")
    return ContentFile(out.getvalue())

class Command(BaseCommand):
    help = "Add demo phones, a demo customer and demo orders (DEBUG only)."

    def add_arguments(self, parser):
        parser.add_argument("--catalog-only", action="store_true", help="Seed only fictional phones for a client preview.")

    def handle(self, *args, **options):
        if not settings.DEBUG and not (settings.CLIENT_PREVIEW and options["catalog_only"]):
            raise CommandError("Demo data requires DEBUG=1 or CLIENT_PREVIEW=1 with --catalog-only.")

        phones = []
        for model, condition, storage, colour, price, fill in PHONES:
            used = condition == "refurbished"
            phone, _ = Phone.objects.update_or_create(brand="Demo", model=model, defaults=dict(
                condition=condition, storage=storage, colour=colour, price=price,
                published=True, available=True,
                specs="6.1 inch display, 8 GB RAM, 50 MP camera (demo)",
                warranty="6 months (demo)" if used else "1 year (demo)",
                returns="7 day return (demo)", delivery="5-7 days",
                grade="A" if used else "", battery="90%" if used else "",
                defects="Light marks on frame (demo)" if used else "",
                accessories="Charging cable"))
            for view in ("front", "back", "side"):
                if not getattr(phone, view):
                    getattr(phone, view).save(f"demo-{phone.pk}-{view}.png", picture(fill, view))
            phones.append(phone)

        if options["catalog_only"]:
            self.stdout.write("Demo catalogue ready (5 sample phones).")
            return

        user, _ = User.objects.get_or_create(username="demo", defaults={"email": "demo@example.com"})
        user.set_password("demo-pass-123")
        user.save()

        address = {"name": "Demo Customer", "mobile": "9876543210",
                   "line": "12 Sample Road", "city": "Vadodara", "pin": "390001"}
        now = timezone.now()
        statuses = ["Payment confirmed", "Dispatched", "Delivered", "Refunded", "pending"]
        for n, (phone, status) in enumerate(zip(phones, statuses), 1):
            if status == "pending":
                steps = []
            elif status == "Refunded":
                steps = ["Payment confirmed", "Cancelled", "Refunded"]
            else:
                steps = STAGES[1:STAGES.index(status) + 1]
            history = [{"status": s, "at": (now - timedelta(days=len(steps) - i)).isoformat()}
                       for i, s in enumerate(steps)]
            shipped = status in ("Dispatched", "Delivered")
            Order.objects.update_or_create(ref=f"RBDEMO{n}", defaults=dict(
                user=user, key=f"demo-{n}", rzp=f"order_demo_{n}", status=status,
                items=[{"id": phone.pk, "name": f"{phone} ({phone.condition})",
                        "price": phone.price, "qty": 1, "delivery": phone.delivery}],
                address=address, shipping=0, total=phone.price,
                payment="" if status == "pending" else f"pay_demo_{n}",
                courier="Demo Courier" if shipped else "",
                tracking=f"DEMO000{n}" if shipped else "",
                eta=(now + timedelta(days=3)).date() if status == "Dispatched" else None,
                history=history))

        self.stdout.write("Added 5 phones and 5 orders. Sign in: demo@example.com / demo-pass-123")