from django.conf import settings
from django.db import models

STAGES = ["pending", "Payment confirmed", "Preparing order", "Dispatched",
          "Out for delivery", "Delivered", "Cancelled", "Refunded"]

class Phone(models.Model):
    brand = models.CharField(max_length=50)
    model = models.CharField(max_length=80)
    condition = models.CharField(max_length=12, choices=[("new", "New"), ("refurbished", "Refurbished")])
    storage = models.CharField(max_length=20)
    colour = models.CharField(max_length=30)
    price = models.PositiveIntegerField(help_text="Rupees, including GST")
    published = models.BooleanField(default=False)
    available = models.BooleanField(default=True)
    front = models.ImageField(upload_to="phones", blank=True)
    back = models.ImageField(upload_to="phones", blank=True)
    side = models.ImageField(upload_to="phones", blank=True)
    specs = models.TextField()
    warranty = models.TextField()
    returns = models.TextField()
    delivery = models.CharField(max_length=60)
    grade = models.CharField(max_length=20, blank=True)
    battery = models.CharField(max_length=20, blank=True)
    defects = models.TextField(blank=True)
    accessories = models.CharField(max_length=200, blank=True)

    def __str__(self):
        return f"{self.brand} {self.model} {self.storage} {self.colour}"

class Order(models.Model):
    ref = models.CharField(max_length=20, unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    key = models.CharField(max_length=90)
    rzp = models.CharField(max_length=60, unique=True)
    status = models.CharField(max_length=20, default="pending", choices=[(s, s) for s in STAGES])
    items = models.JSONField()
    address = models.JSONField()
    shipping = models.PositiveIntegerField()
    total = models.PositiveIntegerField()
    payment = models.CharField(max_length=60, blank=True)
    courier = models.CharField(max_length=60, blank=True)
    tracking = models.CharField(max_length=60, blank=True)
    eta = models.DateField(null=True, blank=True)
    history = models.JSONField(default=list)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "key"], name="one_per_submission")]

    def __str__(self):
        return self.ref

class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=100, blank=True)
    mobile = models.CharField(max_length=10, blank=True)

class Address(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    name = models.CharField(max_length=100)
    mobile = models.CharField(max_length=10)
    line = models.CharField(max_length=200)
    city = models.CharField(max_length=60)
    pin = models.CharField(max_length=6)
    is_default = models.BooleanField(default=False)