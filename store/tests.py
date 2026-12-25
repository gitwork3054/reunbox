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
