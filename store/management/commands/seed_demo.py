from datetime import timedelta
from io import BytesIO

from django.conf import settings
from django.contrib.auth.models import User
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from PIL import Image, ImageDraw, ImageColor, ImageFilter
from math import sin, cos, sqrt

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
    """Render original, fictional preview device artwork on transparent canvas."""
    W, H = 600, 800
    base = ImageColor.getrgb(colour)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    x0, y0, x1, y1 = (140, 43, 460, 755) if view != "side" else (276, 43, 324, 755)
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((x0 + 6, y0 + 14, x1 + 12, y1 + 14), 42 if view != "side" else 23, fill=(0,0,0,70))
    img.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(14)))
    d = ImageDraw.Draw(img)
    def tone(factor, light=0):
        return tuple(max(0, min(255, int(c*factor+light))) for c in base)
    d.rounded_rectangle((x0, y0, x1, y1), 42 if view != "side" else 23, fill=tone(.64, 24), outline=tone(1.15, 50), width=3)
    if view == "side":
        d.rounded_rectangle((x0+6,y0+5,x1-6,y1-5),17,fill=tone(1.05,25))
        d.rounded_rectangle((x1-8,y0+135,x1,y0+220),4,fill=tone(.55,18))
        d.rounded_rectangle((x0-3,y0+90,x0+5,y0+164),4,fill=tone(.55,18))
    elif view == "front":
        box = (x0+9,y0+9,x1-9,y1-9)
        w, h = box[2]-box[0], box[3]-box[1]
        screen = Image.new("RGB",(w,h))
        pixels = screen.load()
        for y in range(h):
            for x in range(w):
                u,v=x/w,y/h
                ripple=(sin(18*sqrt((u-.23)**2+(v-.88)**2)-v*5)+1)/2
                glow=max(0,1-sqrt((u-.75)**2+(v-.28)**2))
                pixels[x,y]=tuple(min(255,int(8+c*(.24+.72*glow)+ripple**8*100+glow*30)) for c in base)
        mask=Image.new("L",(w,h))
        ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),34,fill=255)
        img.paste(screen,(box[0],box[1]),mask)
        d=ImageDraw.Draw(img)
        d.rounded_rectangle((266,70,334,91),10,fill="#0c1010")
        d.ellipse((317,76,327,86),fill="#263845")
        d.rounded_rectangle((251,726,349,730),2,fill="#d7d7d0")
    else:
        w,h=x1-x0-8,y1-y0-8
        shell=Image.new("RGB",(w,h));pixels=shell.load()
        for y in range(h):
            for x in range(w):
                u,v=x/w,y/h
                light=0.8+0.42*(1-v)+0.3*cos(u*4+v*1.2)
                pixels[x,y]=tone(light,18)
        mask=Image.new("L",(w,h));ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),38,fill=255)
        img.paste(shell,(x0+4,y0+4),mask)
        d=ImageDraw.Draw(img)
        d.rounded_rectangle((162,67,325,229),29,fill=tone(.75,32),outline=tone(1.1,72),width=2)
        for cx,cy in ((204,109),(282,149),(204,188)):
            d.ellipse((cx-30,cy-30,cx+30,cy+30),fill="#1c2324",outline=tone(1.2,75),width=3)
            d.ellipse((cx-23,cy-23,cx+23,cy+23),fill="#0d1215")
            d.ellipse((cx-15,cy-15,cx+15,cy+15),fill="#203740")
            d.ellipse((cx-7,cy-7,cx+7,cy+7),fill="#0b1418")
            d.ellipse((cx-11,cy-13,cx-4,cy-6),fill="#608a91")
        d.ellipse((289,191,307,209),fill="#e4d8a2")
        d.rounded_rectangle((267,407,333,411),2,fill=tone(.55,40))
    out=BytesIO()
    img.save(out,"PNG", optimize=True)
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