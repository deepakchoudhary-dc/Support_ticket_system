"""
Tests for the Ticket API.
"""

from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from .models import Ticket


class TicketModelTest(TestCase):
    """Tests for the Ticket model."""

    def test_create_ticket(self):
        ticket = Ticket.objects.create(
            title="Test Ticket",
            description="This is a test ticket.",
            category=Ticket.CATEGORY_TECHNICAL,
            priority=Ticket.PRIORITY_HIGH,
        )
        self.assertEqual(ticket.status, Ticket.STATUS_OPEN)
        self.assertIsNotNone(ticket.created_at)

    def test_str_representation(self):
        ticket = Ticket.objects.create(
            title="Login broken",
            description="Cannot log in.",
            category=Ticket.CATEGORY_ACCOUNT,
            priority=Ticket.PRIORITY_CRITICAL,
        )
        self.assertIn("Critical", str(ticket))
        self.assertIn("Login broken", str(ticket))

    def test_ordering(self):
        t1 = Ticket.objects.create(
            title="First",
            description="Desc",
            category="general",
            priority="low",
        )
        t2 = Ticket.objects.create(
            title="Second",
            description="Desc",
            category="general",
            priority="low",
        )
        tickets = list(Ticket.objects.all())
        self.assertEqual(tickets[0].pk, t2.pk)


class TicketAPITest(TestCase):
    """Tests for the Ticket REST API."""

    def setUp(self):
        self.client = APIClient()

    def test_create_ticket_returns_201(self):
        response = self.client.post(
            reverse("ticket-list-create"),
            {
                "title": "API Test",
                "description": "Testing the create endpoint.",
                "category": "billing",
                "priority": "medium",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["title"], "API Test")
        self.assertEqual(response.data["status"], "open")

    def test_list_tickets(self):
        Ticket.objects.create(
            title="T1", description="D1", category="general", priority="low"
        )
        Ticket.objects.create(
            title="T2", description="D2", category="billing", priority="high"
        )
        response = self.client.get(reverse("ticket-list-create"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 2)

    def test_filter_by_category(self):
        Ticket.objects.create(
            title="T1", description="D1", category="billing", priority="low"
        )
        Ticket.objects.create(
            title="T2", description="D2", category="technical", priority="low"
        )
        response = self.client.get(
            reverse("ticket-list-create"), {"category": "billing"}
        )
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["category"], "billing")

    def test_search(self):
        Ticket.objects.create(
            title="Payment issue",
            description="Cannot pay",
            category="billing",
            priority="high",
        )
        Ticket.objects.create(
            title="Login bug",
            description="Auth broken",
            category="technical",
            priority="critical",
        )
        response = self.client.get(
            reverse("ticket-list-create"), {"search": "payment"}
        )
        self.assertEqual(len(response.data["results"]), 1)

    def test_patch_ticket(self):
        ticket = Ticket.objects.create(
            title="T1", description="D1", category="general", priority="low"
        )
        response = self.client.patch(
            reverse("ticket-update", kwargs={"pk": ticket.pk}),
            {"status": "in_progress"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "in_progress")

    def test_stats_endpoint(self):
        Ticket.objects.create(
            title="T1", description="D1", category="billing", priority="low"
        )
        Ticket.objects.create(
            title="T2", description="D2", category="technical", priority="high"
        )
        response = self.client.get(reverse("ticket-stats"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_tickets"], 2)
        self.assertIn("priority_breakdown", response.data)
        self.assertIn("category_breakdown", response.data)
