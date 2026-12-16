
import os
import json

from groq import Groq
from flask import current_app

from .what_if_prompt import WHAT_IF_SYSTEM_PROMPT
from .ai_service import AIServiceError


REQUIRED_KEYS = [
    "success",
    "scenario_understanding",
    "current_analysis",
    "opportunities",
    "projected_impact",
    "trade_offs",
    "action_plan",
    "assumptions",
    "limitations",
    "final_assessment",
]


def generate_what_if_prediction(user_id, scenario, context_builder):
    """
    Generate a hypothetical financial prediction.

    Args:
        user_id: Authenticated user's ID.
        scenario: User's hypothetical financial question.
        context_builder: Existing SpendWise AI Context Builder function.

    Returns:
        A validated dictionary containing the prediction.
    """

    # 1. Get financial context from the existing context builder.
    financial_context = context_builder(user_id)

    if financial_context is None:
        raise AIServiceError(
            "Unable to retrieve financial context.",
            500
        )

    # Support both dictionary and string context formats.
    if isinstance(financial_context, (dict, list)):
        context_text = json.dumps(
            financial_context,
            ensure_ascii=False,
            default=str
        )
    else:
        context_text = str(financial_context)

    # 2. Get Groq configuration.
    api_key = current_app.config.get("GROQ_API_KEY_whatif") or os.getenv(
        "GROQ_API_KEY_whatif"
    )
    api_key = os.getenv("GROQ_API_KEY_whatif")

    print("API key exists:", bool(api_key))
    print("API key length:", len(api_key.strip()) if api_key else 0)
    print("API key has surrounding whitespace:", api_key != api_key.strip() if api_key else False)
    model = current_app.config.get("GROQ_MODEL") or os.getenv(
        "GROQ_MODEL",
        "openai/gpt-oss-20b"
    )
    

    if not api_key:
        raise AIServiceError(
            "Groq API key is not configured.",
            503
        )

    # 3. Create Groq client.
    client = Groq(api_key=api_key)

    # 4. Prepare messages.
    messages = [
        {
            "role": "system",
            "content": WHAT_IF_SYSTEM_PROMPT
        },
        {
            "role": "user",
            "content": (
                "FINANCIAL CONTEXT:\n"
                f"{context_text}\n\n"
                "USER'S WHAT-IF SCENARIO:\n"
                f"{scenario}\n\n"
                "Analyze this scenario using the supplied financial "
                "context. Return the required JSON structure only."
            )
        }
    ]

    # 5. Request structured JSON from Groq.
    try:
        completion = client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=0.2,
            response_format={"type": "json_object"}
        )

        response_text = completion.choices[0].message.content

        if not response_text:
            raise AIServiceError(
                "The AI returned an empty response.",
                502
            )

        # 6. Parse JSON response.
        try:
            prediction = json.loads(response_text)
        except json.JSONDecodeError:
            raise AIServiceError(
                "The AI returned an invalid JSON response.",
                502
            )

        # 7. Validate the top-level structure.
        if not isinstance(prediction, dict):
            raise AIServiceError(
                "The AI returned an invalid prediction format.",
                502
            )

        missing_keys = [
            key for key in REQUIRED_KEYS
            if key not in prediction
        ]

        if missing_keys:
            raise AIServiceError(
                "The AI response is missing required fields.",
                502
            )

        return prediction

    except AIServiceError:
        raise

    except Exception as error:
        # Keep technical details out of the API response.
        current_app.logger.exception(
            "What-if prediction generation failed."
        )

        error_name = type(error).__name__

        if error_name == "AuthenticationError":
            raise AIServiceError(
                "Groq authentication failed. Check your API key.",
                503
            )

        if error_name == "RateLimitError":
            raise AIServiceError(
                "The AI service is temporarily rate-limited. Try again later.",
                429
            )

        if error_name == "APIConnectionError":
            raise AIServiceError(
                "Unable to connect to the AI service.",
                503
            )

        if error_name == "APIStatusError":
            raise AIServiceError(
                "The AI service returned an error. Check the model configuration.",
                502
            )

        raise AIServiceError(
            "An unexpected error occurred while generating the prediction.",
            500
        )
