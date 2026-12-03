from flask import Blueprint, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError

from ..services.dashboard_service import get_dashboard_statistics


dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("", methods=["GET"])
@jwt_required()
def get_dashboard():

    user_id = int(get_jwt_identity())

    try:
        statistics = get_dashboard_statistics(user_id)

        return jsonify({
            "success": True,
            "message": "Dashboard statistics retrieved successfully",
            "dashboard": statistics
        }), 200

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while retrieving dashboard statistics"
        )

        return jsonify({
            "success": False,
            "message": "Database error while retrieving dashboard statistics"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error retrieving dashboard statistics"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500