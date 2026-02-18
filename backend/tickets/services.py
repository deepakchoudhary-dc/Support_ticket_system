"""
LLM integration service for ticket classification.

Uses the Anthropic Claude API to auto-suggest category and priority
based on the ticket description. Designed to fail gracefully — if the
LLM is unreachable or returns an unparseable response, the caller
receives a clear error without crashing the application.
"""

import json
import logging
import re

from django.conf import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Valid values — used to validate the LLM response
# ---------------------------------------------------------------------------
VALID_CATEGORIES = {"billing", "technical", "account", "general"}
VALID_PRIORITIES = {"low", "medium", "high", "critical"}

# ---------------------------------------------------------------------------
# Classification prompt
# ---------------------------------------------------------------------------
CLASSIFICATION_SYSTEM_PROMPT = """You are a support ticket classifier for a SaaS company.
Your job is to read a customer's support ticket description and determine:
1. The most appropriate **category** — one of: billing, technical, account, general
2. The suggested **priority** — one of: low, medium, high, critical

Category definitions:
- billing: Payment issues, subscription changes, invoices, refunds, pricing questions
- technical: Bugs, errors, performance issues, integration problems, feature not working
- account: Login issues, password resets, profile changes, access permissions, account deletion
- general: Feature requests, general inquiries, feedback, anything that doesn't fit the above

Priority guidelines:
- critical: Service is completely down, data loss, security breach, affects many users
- high: Major feature broken, significant impact on workflow, time-sensitive issue
- medium: Feature partially working, workaround exists, moderate impact
- low: Minor cosmetic issue, general question, feature request, no urgency

Respond with ONLY a valid JSON object — no markdown, no code fences, no extra text:
{"category": "<category>", "priority": "<priority>"}"""

CLASSIFICATION_USER_PROMPT_TEMPLATE = """Classify the following support ticket description:

---
{description}
---

Respond with ONLY a JSON object containing "category" and "priority" keys."""


def classify_ticket(description: str) -> dict:
    """
    Call the Anthropic Claude API to classify a ticket description.

    Returns:
        dict with keys "suggested_category" and "suggested_priority" on success.

    Raises:
        LLMServiceError on any failure (network, auth, parsing, etc.).
    """
    api_key = settings.ANTHROPIC_API_KEY
    if not api_key or api_key == "put api key here":
        raise LLMServiceError(
            "Anthropic API key is not configured. "
            "Set the ANTHROPIC_API_KEY environment variable."
        )

    try:
        import anthropic

        client = anthropic.Anthropic(api_key=api_key)

        message = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=150,
            system=CLASSIFICATION_SYSTEM_PROMPT,
            messages=[
                {
                    "role": "user",
                    "content": CLASSIFICATION_USER_PROMPT_TEMPLATE.format(
                        description=description.strip()
                    ),
                }
            ],
        )

        raw_text = message.content[0].text.strip()
        logger.info("LLM raw response: %s", raw_text)

        parsed = _parse_llm_response(raw_text)
        return {
            "suggested_category": parsed["category"],
            "suggested_priority": parsed["priority"],
        }

    except LLMServiceError:
        raise
    except anthropic.AuthenticationError:
        logger.error("Anthropic API authentication failed.")
        raise LLMServiceError("LLM authentication failed. Check your API key.")
    except anthropic.RateLimitError:
        logger.warning("Anthropic API rate limit hit.")
        raise LLMServiceError("LLM rate limit exceeded. Please try again shortly.")
    except anthropic.APIConnectionError:
        logger.error("Could not connect to Anthropic API.")
        raise LLMServiceError("Could not reach the LLM service. Please try again.")
    except Exception as exc:
        logger.exception("Unexpected error during LLM classification.")
        raise LLMServiceError(f"LLM classification failed: {exc}") from exc


def _parse_llm_response(raw_text: str) -> dict:
    """
    Parse the raw LLM text response into a validated dict.

    Handles cases where the LLM wraps JSON in markdown code fences.
    """
    # Strip markdown code fences if present
    cleaned = re.sub(r"```(?:json)?\s*", "", raw_text).strip()
    cleaned = cleaned.rstrip("`").strip()

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.error("Failed to parse LLM response as JSON: %s", raw_text)
        raise LLMServiceError(
            "LLM returned an unparseable response."
        ) from exc

    category = data.get("category", "").lower().strip()
    priority = data.get("priority", "").lower().strip()

    if category not in VALID_CATEGORIES:
        logger.warning("LLM returned invalid category: %s", category)
        category = "general"  # Safe fallback

    if priority not in VALID_PRIORITIES:
        logger.warning("LLM returned invalid priority: %s", priority)
        priority = "medium"  # Safe fallback

    return {"category": category, "priority": priority}


class LLMServiceError(Exception):
    """Raised when the LLM classification service encounters an error."""
