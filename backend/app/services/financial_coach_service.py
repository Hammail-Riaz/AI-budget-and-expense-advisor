import os
import json

from groq import Groq
from groq import (
    AuthenticationError,
    RateLimitError,
    APIConnectionError,
    APIStatusError
)

from .ai_financial_context import build_ai_financial_context

from .ai_service import AIServiceError

from .financial_coach_prompt import FINANCIAL_COACH_SYSTEM_PROMPT


GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")


def generate_financial_coach_response(user_id, message, history=None):
    """
    Generate a conversational financial coaching response.

    Uses the authenticated user's financial report and recent
    conversation history to generate personalized responses.
    """

    # 1. Check Groq API configuration
    api_key = os.getenv("GROQ_API_KEY_coach")

    if not api_key:
        raise AIServiceError(
            "Groq API key is not configured.",
            503
        )

    # 2. Retrieve user's financial report
    financial_report = build_ai_financial_context(user_id)

    # 3. Prepare financial context
    financial_context = json.dumps(
        financial_report,
        indent=4
    )

    system_message = f"""
{FINANCIAL_COACH_SYSTEM_PROMPT}

==================================================
CURRENT USER'S FINANCIAL REPORT
==================================================

{financial_context}

==================================================

Use this report as the authoritative source for personalized
financial information.

Remember that the report represents the current month's data.
Do not assume it contains the user's complete financial history.
"""

    # 4. Prepare messages
    messages = [
        {
            "role": "system",
            "content": system_message
        }
    ]

    # 5. Add recent conversation history
    if history:
        for item in history[-12:]:

            if not isinstance(item, dict):
                continue

            role = item.get("role")
            content = item.get("content")

            if role not in ("user", "assistant"):
                continue

            if not isinstance(content, str) or not content.strip():
                continue

            messages.append({
                "role": role,
                "content": content[:2000]
            })

    # 6. Add current user message
    messages.append({
        "role": "user",
        "content": message
    })

    # 7. Connect to Groq
    try:

        client = Groq(api_key=api_key)

        completion = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            temperature=0.4,
            max_completion_tokens=1000
        )

        response = completion.choices[0].message.content

        if not response or not response.strip():
            raise AIServiceError(
                "Groq returned an empty response.",
                502
            )

        return {
            "reply": response.strip(),
            "financial_report": financial_report
        }

    except AuthenticationError:
        raise AIServiceError(
            "Groq API authentication failed. Check your API key.",
            502
        )

    except RateLimitError:
        raise AIServiceError(
            "Groq API rate limit reached. Please try again later.",
            429
        )

    except APIConnectionError:
        raise AIServiceError(
            "Unable to connect to Groq API.",
            503
        )

    except APIStatusError:
        raise AIServiceError(
            "Groq API returned an error.",
            502
        )