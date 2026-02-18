"""
Ticket data model.

All field constraints are enforced at the database level through Django's
model field options, which translate to NOT NULL, VARCHAR(max_length),
CHECK constraints, and DEFAULT clauses in the generated SQL.
"""

from django.db import models


class Ticket(models.Model):
    """A support ticket submitted by a user."""

    # --- Category choices ---------------------------------------------------
    CATEGORY_BILLING = "billing"
    CATEGORY_TECHNICAL = "technical"
    CATEGORY_ACCOUNT = "account"
    CATEGORY_GENERAL = "general"

    CATEGORY_CHOICES = [
        (CATEGORY_BILLING, "Billing"),
        (CATEGORY_TECHNICAL, "Technical"),
        (CATEGORY_ACCOUNT, "Account"),
        (CATEGORY_GENERAL, "General"),
    ]

    # --- Priority choices ---------------------------------------------------
    PRIORITY_LOW = "low"
    PRIORITY_MEDIUM = "medium"
    PRIORITY_HIGH = "high"
    PRIORITY_CRITICAL = "critical"

    PRIORITY_CHOICES = [
        (PRIORITY_LOW, "Low"),
        (PRIORITY_MEDIUM, "Medium"),
        (PRIORITY_HIGH, "High"),
        (PRIORITY_CRITICAL, "Critical"),
    ]

    # --- Status choices -----------------------------------------------------
    STATUS_OPEN = "open"
    STATUS_IN_PROGRESS = "in_progress"
    STATUS_RESOLVED = "resolved"
    STATUS_CLOSED = "closed"

    STATUS_CHOICES = [
        (STATUS_OPEN, "Open"),
        (STATUS_IN_PROGRESS, "In Progress"),
        (STATUS_RESOLVED, "Resolved"),
        (STATUS_CLOSED, "Closed"),
    ]

    # --- Fields -------------------------------------------------------------
    title = models.CharField(
        max_length=200,
        blank=False,
        help_text="Brief summary of the issue (max 200 characters).",
    )
    description = models.TextField(
        blank=False,
        help_text="Full description of the problem.",
    )
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        blank=False,
        help_text="Ticket category — auto-suggested by LLM, user can override.",
    )
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        blank=False,
        help_text="Ticket priority — auto-suggested by LLM, user can override.",
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_OPEN,
        blank=False,
        help_text="Current ticket status.",
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Timestamp when the ticket was created.",
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Ticket"
        verbose_name_plural = "Tickets"
        constraints = [
            models.CheckConstraint(
                check=models.Q(category__in=["billing", "technical", "account", "general"]),
                name="ticket_category_valid",
            ),
            models.CheckConstraint(
                check=models.Q(priority__in=["low", "medium", "high", "critical"]),
                name="ticket_priority_valid",
            ),
            models.CheckConstraint(
                check=models.Q(status__in=["open", "in_progress", "resolved", "closed"]),
                name="ticket_status_valid",
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.get_priority_display()}] {self.title}"
