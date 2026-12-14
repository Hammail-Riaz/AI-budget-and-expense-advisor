
from flask import Blueprint, jsonify, current_app, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError

from ..services.ai_service import (
    build_financial_report,
    generate_ai_advice,
    AIServiceError
)

from ..services.financial_coach_service import (
    generate_financial_coach_response
)

from ..services.ai_financial_context import build_ai_financial_context

from ..services.what_if_service import generate_what_if_prediction

# IMPORTANT:
# Replace this import with the actual location and function name
# of your existing AI Context Builder.
from ..services.ai_financial_context import build_ai_financial_context

ai_bp = Blueprint("ai", __name__)


@ai_bp.route("/advice", methods=["POST"])
@jwt_required()
def generate_advice():

    try:
        # Get authenticated user's ID from JWT
        user_id = int(get_jwt_identity())

        # Step 1: Prepare user's financial report
        financial_report = build_financial_report(user_id)

        # Step 2: Generate AI advice
        advice = generate_ai_advice(financial_report)

        # Step 3: Return response
        return jsonify({
            "success": True,
            "message": "AI financial advice generated successfully",
            "financial_report": financial_report,
            "advice": advice
        }), 200

    except AIServiceError as error:

        current_app.logger.error(
            "AI Service Error: %s", error.message
        )

        return jsonify({
            "success": False,
            "message": error.message
        }), error.status_code

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while preparing financial report"
        )

        return jsonify({
            "success": False,
            "message": "Database error while preparing financial report"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while generating AI advice"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500



@ai_bp.route("/coach", methods=["POST"])
@jwt_required()
def financial_coach():

    try:
        # 1. Get authenticated user's ID
        user_id = int(get_jwt_identity())

        # 2. Get request data
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "message": "Invalid request body."
            }), 400

        message = data.get("message")
        history = data.get("history", [])

        # 3. Validate message
        if not isinstance(message, str) or not message.strip():
            return jsonify({
                "success": False,
                "message": "Please provide a valid message."
            }), 400

        if len(message) > 3000:
            return jsonify({
                "success": False,
                "message": "Message cannot exceed 3000 characters."
            }), 400

        if not isinstance(history, list):
            return jsonify({
                "success": False,
                "message": "History must be a list."
            }), 400

        # 4. Generate conversational response
        result = generate_financial_coach_response(
            user_id=user_id,
            message=message.strip(),
            history=history
        )

        # 5. Return response
        return jsonify({
            "success": True,
            "message": "Financial coach response generated successfully.",
            "reply": result["reply"]
        }), 200

    except AIServiceError as error:

        current_app.logger.error(
            "Financial Coach Error: %s",
            error.message
        )

        return jsonify({
            "success": False,
            "message": error.message
        }), error.status_code

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while preparing financial coach context"
        )

        return jsonify({
            "success": False,
            "message": "Database error while preparing financial information."
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected financial coach error"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred."
        }), 500
        
        
        

@ai_bp.route("/what-if", methods=["POST"])
@jwt_required()
def what_if_prediction():

    user_id = get_jwt_identity()

    data = request.get_json(silent=True) or {}

    scenario = data.get("scenario")

    # Validate scenario.
    if not isinstance(scenario, str) or not scenario.strip():
        return jsonify({
            "success": False,
            "message": "Please provide a valid what-if scenario."
        }), 400

    scenario = scenario.strip()

    if len(scenario) > 3000:
        return jsonify({
            "success": False,
            "message": "Scenario cannot exceed 3000 characters."
        }), 400

    try:
        prediction = generate_what_if_prediction(
            user_id=user_id,
            scenario=scenario,
            context_builder=build_ai_financial_context
        )

        return jsonify({
            "success": True,
            "message": "What-if prediction generated successfully.",
            "prediction": prediction
        }), 200

    except AIServiceError as e:
        return jsonify({
            "success": False,
            "message": e.message
        }), e.status_code

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error during what-if prediction."
        )

        return jsonify({
            "success": False,
            "message": "Unable to retrieve financial information."
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error during what-if prediction."
        )

        return jsonify({
            "success": False,
            "message": "Something went wrong while generating the prediction."
        }), 500
    