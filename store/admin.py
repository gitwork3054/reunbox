import csv, os
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.models import User
from django.http import HttpResponse
from django.utils import timezone
from .models import Order, Phone

class OwnerSite(admin.AdminSite):
    site_header = "Reunbox admin"
    def has_permission(self, request):
        u, owner = request.user, os.environ.get("OWNER_EMAIL", "").lower()
        return bool(owner) and u.is_active and u.is_superuser and u.email.lower() == owner
site = OwnerSite()

class PhoneAdmin(admin.ModelAdmin):
    list_display = ("__str__", "condition", "price", "published", "available")
    list_editable = ("price", "published", "available")
    list_filter = ("brand", "condition", "published")
    search_fields = ("brand", "model")

@admin.action(description="Export selected orders as CSV")
def export(modeladmin, request, queryset):
    response = HttpResponse(content_type="text/csv", headers={"Content-Disposition": "attachment; filename=orders.csv"})
    w = csv.writer(response)
    w.writerow(["reference", "date", "status", "total", "payment"])
    w.writerows([o.ref, timezone.localtime(o.created).date(), o.status, o.total, o.payment] for o in queryset)
    return response

class OrderAdmin(admin.ModelAdmin):
    list_display = ("ref", "user", "status", "total", "created")
    list_filter = ("status", "created")
    date_hierarchy = None
    search_fields = ("ref", "user__username", "address__mobile", "address__city")
    actions = [export]
    def has_add_permission(self, request): return False
    def has_delete_permission(self, request, obj=None): return False
    def get_readonly_fields(self, request, obj=None):
        fixed = ["ref", "user", "key", "rzp", "items", "address", "shipping", "total", "payment", "history", "created"]
        return fixed + (["status"] if obj and obj.status == "pending" else [])
    def formfield_for_choice_field(self, db_field, request, **kwargs):
        if db_field.name == "status":
            kwargs["choices"] = [c for c in db_field.choices if c[0] != "pending"]
        return super().formfield_for_choice_field(db_field, request, **kwargs)
    def save_model(self, request, obj, form, change):
        if "status" in form.changed_data:
            obj.history.append({"status": obj.status, "at": timezone.now().isoformat()})
        obj.save(update_fields=[*form.changed_data, "history"])

site.register(Phone, PhoneAdmin)
site.register(Order, OrderAdmin)
site.register(User, UserAdmin)
