"""
URL routing for the tickets app.
"""

from django.urls import path

from . import views

urlpatterns = [
    path("tickets/", views.TicketListCreateView.as_view(), name="ticket-list-create"),
    path("tickets/stats/", views.ticket_stats, name="ticket-stats"),
    path("tickets/classify/", views.classify_ticket_view, name="ticket-classify"),
    path("tickets/<int:pk>/", views.TicketUpdateView.as_view(), name="ticket-update"),
]
