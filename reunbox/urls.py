from django.conf import settings
from django.http import HttpResponse
from django.urls import path, re_path
from django.views.static import serve
from store.account import account
from store import views
from store.admin import site
urlpatterns = [path("healthz", lambda request: HttpResponse("ok")), path("admin/", site.urls), path("api/account", account), path("", views.index), path("api/webhook", views.webhook),
    path("api/<str:name>", views.api), re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT})]
