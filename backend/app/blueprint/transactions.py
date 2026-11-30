from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
from sqlalchemy.exc import SQLAlchemyError

from ..schemas import TransactionSchema
from ..services.transaction_service import (
    create_transaction,
    get_all_transactions,
    delete_transaction
)

transactions_bp = Blueprint(
    "transactions",
    __name__
)

transaction_schema = TransactionSchema()

@transactions_bp.route("", methods=["POST"])
@jwt_required()
def add_transaction():

    user_id = int(get_jwt_identity())

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    payload = request.get_json()

    try:
        validated_data = transaction_schema.load(payload)

        transaction = create_transaction(
            validated_data,
            user_id
        )

        return jsonify({
            "success": True,
            "message": "Transaction added successfully",
            "transaction": transaction_schema.dump(transaction)
        }), 201

    except ValidationError as error:
        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": error.messages
        }), 400

    except SQLAlchemyError:
        current_app.logger.exception("Database error adding transaction")

        return jsonify({
            "success": False,
            "message": "Database error while saving transaction"
        }), 500

    except Exception:
        current_app.logger.exception("Unexpected error adding transaction")

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500   


@transactions_bp.route("", methods=["GET"])
@jwt_required()
def get_transactions():

    user_id = int(get_jwt_identity())

    try:
        transactions = get_all_transactions(user_id)

        return jsonify({
            "success": True,
            "message": "Transactions retrieved successfully",
            "transactions": transaction_schema.dump(transactions, many=True)
        }), 200

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while retrieving transactions"
        )

        return jsonify({
            "success": False,
            "message": "Database error while retrieving transactions"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error retrieving transactions"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500
        
        
        
        
@transactions_bp.route("/<int:transaction_id>", methods=["DELETE"])
@jwt_required()
def remove_transaction(transaction_id):

    user_id = int(get_jwt_identity())

    try:
        deleted = delete_transaction(
            transaction_id,
            user_id
        )

        if not deleted:
            return jsonify({
                "success": False,
                "message": "Transaction not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Transaction deleted successfully",
            "transaction_id": transaction_id
        }), 200

    except SQLAlchemyError:
        current_app.logger.exception(
            "Database error while deleting transaction"
        )

        return jsonify({
            "success": False,
            "message": "Database error while deleting transaction"
        }), 500

    except Exception:
        current_app.logger.exception(
            "Unexpected error deleting transaction"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500