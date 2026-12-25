from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import TestCase, override_settings

from .models import Order, Phone


class PreviewCheckoutTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user("previewqa", "preview@example.invalid", "PreviewQA-123!")
        self.client.force_login(self.user)
        self.phone = Phone.objects.create(brand="Demo", model="Test", condition="new",
            storage="128 GB", colour="Black", price=12000, published=True, available=True,
            specs="Demo", warranty="Demo", returns="Demo", delivery="5 days")
        self.payload = {"items": [{"id": self.phone.pk, "qty": 1}],
            "address": {"name": "Sample", "mobile": "9999999999", "line": "Fictional road",
                        "city": "Vadodara", "pin": "390001"},
            "key": "test-preview-request", "demo": True}

    @override_settings(CLIENT_PREVIEW=True)
    @patch("store.views.razorpay")
    def test_preview_is_idempotent_and_never_contacts_gateway(self, gateway):
        first = self.client.post("/api/checkout", self.payload, content_type="application/json")
        self.assertEqual(first.status_code, 200)
        self.assertTrue(first.json()["demo"])
        self.assertTrue(first.json()["ref"].startswith("RBDEMO"))
        self.assertEqual(first.json()["status"], "Preparing order")
        again = self.client.post("/api/checkout", self.payload, content_type="application/json")
        self.assertEqual(first.json()["ref"], again.json()["ref"])
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(Order.objects.get().payment, "")
        gateway.assert_not_called()
        other = User.objects.create_user("other")
        self.client.force_login(other)
        track = self.client.post("/api/track", {"q": first.json()["ref"]}, content_type="application/json")
        self.assertEqual(track.json(), [])

    @override_settings(CLIENT_PREVIEW=True)
    @patch("store.views.razorpay")
    def test_preview_requires_explicit_demo(self, gateway):
        self.payload.pop("demo")
        response = self.client.post("/api/checkout", self.payload, content_type="application/json")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(Order.objects.count(), 0)
        gateway.assert_not_called()

    @override_settings(CLIENT_PREVIEW=False)
    @patch("store.views.razorpay")
    def test_demo_request_rejected_in_production(self, gateway):
        response = self.client.post("/api/checkout", self.payload, content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)
        gateway.assert_not_called()


class AuthenticationFlowTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        from django.test import Client
        cache.clear()
        self.client = Client(enforce_csrf_checks=True)
        self.payload = {"username": "auth_demo", "email": "auth_demo@example.invalid",
                        "password": "Fictional-Password-42"}

    def post(self, endpoint, payload):
        token = self.client.get("/api/csrf").json()["token"]
        return self.client.post("/api/" + endpoint, payload, content_type="application/json",
                                HTTP_X_CSRFTOKEN=token)

    def test_register_login_logout_and_session(self):
        response = self.post("register", self.payload)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/me").json()["username"], "auth_demo")
        self.assertEqual(self.client.get("/api/account").status_code, 200)
        self.assertEqual(self.post("account", {"action": "logout"}).status_code, 200)
        self.assertEqual(self.client.get("/api/me").json(), {})
        for identifier in ("AUTH_DEMO@example.invalid", "auth_demo"):
            self.assertEqual(self.post("login", {"email": identifier, "password": self.payload["password"]}).status_code, 200)
            self.assertEqual(self.client.get("/api/account").json()["username"], "auth_demo")
            self.post("account", {"action": "logout"})

    def test_invalid_duplicate_and_csrf_protection(self):
        self.assertEqual(self.client.post("/api/register", self.payload, content_type="application/json").status_code, 403)
        self.assertEqual(self.post("register", {**self.payload, "password": "short"}).status_code, 400)
        self.assertEqual(self.post("register", self.payload).status_code, 200)
        self.assertEqual(self.post("register", self.payload).status_code, 409)
        self.assertEqual(User.objects.filter(username="auth_demo").count(), 1)
        self.post("account", {"action": "logout"})
        self.assertEqual(self.post("login", {"email": "auth_demo", "password": "wrong"}).status_code, 401)
        self.assertEqual(self.post("login", {"email": "nobody@example.invalid", "password": "wrong"}).status_code, 401)
        self.assertEqual(self.client.get("/api/me").json(), {})
