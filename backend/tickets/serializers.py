"""
Serializers for the Ticket API.
"""

from rest_framework import serializers

from .models import Ticket


class TicketSerializer(serializers.ModelSerializer):
    """
    Full serializer for creating, listing, and retrieving tickets.
    """

    class Meta:
        model = Ticket
        fields = [
            "id",
            "title",
            "description",
            "category",
            "priority",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_title(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Title cannot be blank.")
        return cleaned

    def validate_description(self, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Description cannot be blank.")
        return cleaned


class TicketUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for partial updates (PATCH).
    All fields are optional so callers can update only what they need.
    """

    class Meta:
        model = Ticket
        fields = [
            "id",
            "title",
            "description",
            "category",
            "priority",
            "status",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]
        extra_kwargs = {
            "title": {"required": False},
            "description": {"required": False},
            "category": {"required": False},
            "priority": {"required": False},
            "status": {"required": False},
        }


class ClassifyRequestSerializer(serializers.Serializer):
    """
    Validates the incoming payload for the LLM classify endpoint.
    """

    description = serializers.CharField(
        required=True,
        allow_blank=False,
        help_text="The ticket description to classify.",
    )


class ClassifyResponseSerializer(serializers.Serializer):
    """
    Documents the shape of the classify endpoint response.
    """

    suggested_category = serializers.CharField()
    suggested_priority = serializers.CharField()
