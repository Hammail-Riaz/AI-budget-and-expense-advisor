from flask import Blueprint, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError

from ..services.analytics_service import get_spending_analytics


analytics_bp = Blueprint("analytics", __name__)


@analytics_bp.route("", methods=["GET"])
@jwt_required()
def retrieve_analytics():

    user_id = int(get_jwt_identity())

    try:
        analytics = get_spending_analytics(user_id)

        return jsonify({
            "success": True,
            "message": "Analytics retrieved successfully",
            "analytics": analytics
        }), 200

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while retrieving analytics"
        )

        return jsonify({
            "success": False,
            "message": "Database error while retrieving analytics"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error retrieving analytics"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500