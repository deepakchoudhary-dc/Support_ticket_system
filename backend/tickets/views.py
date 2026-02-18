"""
API views for the Support Ticket System.

Endpoints:
    POST   /api/tickets/           — Create a new ticket
    GET    /api/tickets/           — List tickets (filterable, searchable)
    PATCH  /api/tickets/<id>/      — Update a ticket
    GET    /api/tickets/stats/     — Aggregated statistics
    POST   /api/tickets/classify/  — LLM-based classification
"""

import logging

from django.db.models import Count, Min, Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.generics import ListCreateAPIView, UpdateAPIView
from rest_framework.response import Response

from .models import Ticket
from .serializers import (
    ClassifyRequestSerializer,
    TicketSerializer,
    TicketUpdateSerializer,
)
from .services import LLMServiceError, classify_ticket

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Ticket List + Create
# ---------------------------------------------------------------------------
class TicketListCreateView(ListCreateAPIView):
    """
    GET  /api/tickets/  — List all tickets, newest first.
        Supports query params: ?category=, ?priority=, ?status=, ?search=
    POST /api/tickets/  — Create a new ticket. Returns 201 on success.
    """

    serializer_class = TicketSerializer

    def get_queryset(self):
        queryset = Ticket.objects.all().order_by("-created_at")

        # --- Exact-match filters ---
        category = self.request.query_params.get("category")
        if category:
            queryset = queryset.filter(category=category)

        priority = self.request.query_params.get("priority")
        if priority:
            queryset = queryset.filter(priority=priority)

        ticket_status = self.request.query_params.get("status")
        if ticket_status:
            queryset = queryset.filter(status=ticket_status)

        # --- Full-text search across title + description ---
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(description__icontains=search)
            )

        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(
            serializer.data, status=status.HTTP_201_CREATED, headers=headers
        )


# ---------------------------------------------------------------------------
# Ticket Update (PATCH)
# ---------------------------------------------------------------------------
class TicketUpdateView(UpdateAPIView):
    """
    PATCH /api/tickets/<id>/  — Partially update a ticket.
    """

    queryset = Ticket.objects.all()
    serializer_class = TicketUpdateSerializer
    http_method_names = ["patch"]


# ---------------------------------------------------------------------------
# Stats — database-level aggregation only
# ---------------------------------------------------------------------------
@api_view(["GET"])
def ticket_stats(request):
    """
    GET /api/tickets/stats/

    Returns aggregated ticket statistics computed entirely at the
    database level via Django ORM aggregate/annotate.
    """
    total_tickets = Ticket.objects.count()
    open_tickets = Ticket.objects.filter(status=Ticket.STATUS_OPEN).count()

    # Compute average tickets per day ─ based on the span from the
    # earliest ticket to now. If no tickets exist, return 0.
    earliest_record = Ticket.objects.aggregate(earliest=Min("created_at"))
    earliest = earliest_record["earliest"]

    if earliest and total_tickets > 0:
        days_span = max((timezone.now() - earliest).days, 1)
        avg_per_day = round(total_tickets / days_span, 1)
    else:
        avg_per_day = 0.0

    # Priority breakdown — DB-level aggregation
    priority_qs = (
        Ticket.objects.values("priority")
        .annotate(count=Count("id"))
        .order_by("priority")
    )
    priority_breakdown = {
        choice: 0 for choice, _ in Ticket.PRIORITY_CHOICES
    }
    for row in priority_qs:
        priority_breakdown[row["priority"]] = row["count"]

    # Category breakdown — DB-level aggregation
    category_qs = (
        Ticket.objects.values("category")
        .annotate(count=Count("id"))
        .order_by("category")
    )
    category_breakdown = {
        choice: 0 for choice, _ in Ticket.CATEGORY_CHOICES
    }
    for row in category_qs:
        category_breakdown[row["category"]] = row["count"]

    return Response(
        {
            "total_tickets": total_tickets,
            "open_tickets": open_tickets,
            "avg_tickets_per_day": avg_per_day,
            "priority_breakdown": priority_breakdown,
            "category_breakdown": category_breakdown,
        }
    )


# ---------------------------------------------------------------------------
# LLM Classify
# ---------------------------------------------------------------------------
@api_view(["POST"])
def classify_ticket_view(request):
    """
    POST /api/tickets/classify/

    Accepts {"description": "..."} and returns LLM-suggested
    category + priority. Fails gracefully on LLM errors.
    """
    serializer = ClassifyRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    description = serializer.validated_data["description"]

    try:
        result = classify_ticket(description)
        return Response(result, status=status.HTTP_200_OK)
    except LLMServiceError as exc:
        logger.warning("LLM classify failed: %s", exc)
        return Response(
            {"error": str(exc)},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
