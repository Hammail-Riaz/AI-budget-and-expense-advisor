from flask import Blueprint, jsonify, current_app, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy.exc import SQLAlchemyError

from ..services.dashboard_service import get_dashboard_statistics


dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("", methods=["GET"])
@jwt_required()
def get_dashboard():

    # Get authenticated user's ID
    user_id = int(get_jwt_identity())

    # Read optional query parameters
    month_param = request.args.get("month")
    year_param = request.args.get("year")

    # Validate month
    try:
        month = int(month_param) if month_param is not None else None
        year = int(year_param) if year_param is not None else None
    except ValueError:
        return jsonify({
            "success": False,
            "message": "Month and year must be valid integers"
        }), 400

    if month is not None and not 1 <= month <= 12:
        return jsonify({
            "success": False,
            "message": "Month must be between 1 and 12"
        }), 400

    if year is not None and not 2020 <= year <= 2100:
        return jsonify({
            "success": False,
            "message": "Year must be between 2020 and 2100"
        }), 400

    try:
        statistics = get_dashboard_statistics(
            user_id=user_id,
            month=month,
            year=year
        )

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