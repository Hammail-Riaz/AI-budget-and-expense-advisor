from flask import Blueprint, request, jsonify, current_app
from marshmallow import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from flask_jwt_extended import jwt_required, get_jwt_identity

from ..schemas import BudgetSchema, CategoryBudgetSchema

from ..services.budget_service import (
    save_budget,
    save_category_budget,
    get_all_budgets
)


budget_bp = Blueprint("budget", __name__)

budget_schema = BudgetSchema()
category_budget_schema = CategoryBudgetSchema()


@budget_bp.route("/overall", methods=["POST"])
@jwt_required()
def create_or_update_overall_budget():

    user_id = int(get_jwt_identity())

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    payload = request.get_json()

    try:
        validated_data = budget_schema.load(payload)

        budget, created = save_budget(validated_data, user_id)

        return jsonify({
            "success": True,
            "message": "Overall budget created successfully" if created
                       else "Overall budget updated successfully",
            "budget": budget_schema.dump(budget)
        }), 201 if created else 200

    except ValidationError as error:
        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": error.messages
        }), 400

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while saving overall budget"
        )

        return jsonify({
            "success": False,
            "message": "Database error while saving budget"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error saving overall budget"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500
        
@budget_bp.route("/category", methods=["POST"])
@jwt_required()
def create_or_update_category_budget():

    user_id = int(get_jwt_identity())

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    payload = request.get_json()

    try:
        validated_data = category_budget_schema.load(payload)

        category_budget, created = save_category_budget(
            validated_data,
            user_id
        )

        return jsonify({
            "success": True,
            "message": "Category budget created successfully" if created
                       else "Category budget updated successfully",
            "budget": category_budget_schema.dump(category_budget)
        }), 201 if created else 200

    except ValidationError as error:
        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": error.messages
        }), 400

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while saving category budget"
        )

        return jsonify({
            "success": False,
            "message": "Database error while saving category budget"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error saving category budget"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500
        
        
@budget_bp.route("", methods=["GET"])
@jwt_required()
def retrieve_all_budgets():

    user_id = int(get_jwt_identity())

    try:
        month_param = request.args.get("month")
        year_param = request.args.get("year")

        month = int(month_param) if month_param else None
        year = int(year_param) if year_param else None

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

        budgets = get_all_budgets(user_id, month, year)

        return jsonify({
            "success": True,
            "message": "Budgets retrieved successfully",
            **budgets
        }), 200

    except ValueError:
        return jsonify({
            "success": False,
            "message": "Month and year must be valid integers"
        }), 400

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while retrieving budgets"
        )

        return jsonify({
            "success": False,
            "message": "Database error while retrieving budgets"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error retrieving budgets"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500