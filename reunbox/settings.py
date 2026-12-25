import os
from pathlib import Path
BASE_DIR = Path(__file__).resolve().parent.parent
E = os.environ
DEBUG = E.get("DEBUG") == "1"
CLIENT_PREVIEW = E.get("CLIENT_PREVIEW") == "1"
SECRET_KEY = "dev-only" if DEBUG else E["SECRET_KEY"]
ALLOWED_HOSTS = [host.strip() for host in E.get("HOSTS", "localhost,127.0.0.1").split(",") if host.strip()]
if E.get("RENDER_EXTERNAL_HOSTNAME"):
    ALLOWED_HOSTS.append(E["RENDER_EXTERNAL_HOSTNAME"])
CSRF_TRUSTED_ORIGINS = ["https://" + host for host in ALLOWED_HOSTS if host.endswith(".onrender.com")]
INSTALLED_APPS = ["django.contrib." + a for a in ("admin", "auth", "contenttypes", "sessions", "messages", "staticfiles")] + ["store"]
MIDDLEWARE = ["django.middleware.security.SecurityMiddleware", "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware", "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware", "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware"]
TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "DIRS": [BASE_DIR / "web"], "APP_DIRS": True,
    "OPTIONS": {"context_processors": ["django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth", "django.contrib.messages.context_processors.messages"]}}]
ROOT_URLCONF = "reunbox.urls"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}}
AUTH_PASSWORD_VALIDATORS = [{"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"}]
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
TIME_ZONE, USE_TZ = "Asia/Kolkata", True
STATIC_URL, STATIC_ROOT, STATICFILES_DIRS = "/static/", BASE_DIR / "staticfiles", [BASE_DIR / "web"]
MEDIA_URL, MEDIA_ROOT = "/media/", BASE_DIR / "media"
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = SECURE_SSL_REDIRECT = not DEBUG
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
