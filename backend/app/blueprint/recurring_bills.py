
from flask import Blueprint, request, jsonify, current_app
from marshmallow import ValidationError
from sqlalchemy.exc import SQLAlchemyError
from flask_jwt_extended import jwt_required, get_jwt_identity
from .. import db

from ..schemas import (
    RecurringBillCreateSchema,
    RecurringBillUpdateSchema,
    RecurringBillResponseSchema,
    RecurringBillPaymentSchema,
    LinkRecurringBillTransactionSchema
)

from ..services.recurring_bills_service import (
    create_recurring_bill,
    get_recurring_bills,
    get_recurring_bill_by_id,
    update_recurring_bill,
    delete_recurring_bill,
    pay_recurring_bill,
    link_transaction_to_recurring_bill,
    RecurringBillServiceError
)

recurring_bills_bp = Blueprint(
    "recurring_bills",
    __name__,
    url_prefix="/api/recurring-bills"
)


# Schema instances
create_schema = RecurringBillCreateSchema()
update_schema = RecurringBillUpdateSchema()
response_schema = RecurringBillResponseSchema()
response_list_schema = RecurringBillResponseSchema(many=True)
payment_schema = RecurringBillPaymentSchema()
link_transaction_schema = LinkRecurringBillTransactionSchema()

# --------------------------------------------------
# Helper: Parse boolean query parameters
# --------------------------------------------------

def parse_boolean(value):
    """
    Convert a query parameter string into a Python boolean.

    Accepted values:
    true, false
    """

    if value is None:
        return None

    value = value.lower()

    if value == "true":
        return True

    if value == "false":
        return False

    raise ValueError("is_active must be true or false")


def serialize_payment_transaction(transaction):
    """
    HELPER:`
    Serialize a transaction created or linked
    through a recurring bill payment operation.
    """

    return {
        "id": transaction.id,
        "amount": str(transaction.amount),
        "category": transaction.category,
        "type": transaction.type,
        "description": transaction.description,
        "date": transaction.date.isoformat(),
        "recurring_bill_id": transaction.recurring_bill_id,
        "recurring_bill_due_date": (
            transaction.recurring_bill_due_date.isoformat()
            if transaction.recurring_bill_due_date
            else None
        )
    }

# --------------------------------------------------
# 1. GET ALL RECURRING BILLS
# --------------------------------------------------

@recurring_bills_bp.route("", methods=["GET"])
@jwt_required()
def get_all_recurring_bills():

    user_id = int(get_jwt_identity())

    try:
        # Read optional query parameters

        is_active = parse_boolean(
            request.args.get("is_active")
        )

        frequency = request.args.get("frequency")

        category = request.args.get("category")

        status = request.args.get("status")

        # Retrieve bills through service layer

        bills = get_recurring_bills(
            user_id=user_id,
            is_active=is_active,
            frequency=frequency,
            category=category,
            status=status
        )

        return jsonify({
            "success": True,
            "message": "Recurring bills retrieved successfully",
            "recurring_bills": response_list_schema.dump(bills)
        }), 200

    except ValueError as e:

        return jsonify({
            "success": False,
            "message": str(e)
        }), 400

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while retrieving recurring bills"
        )

        return jsonify({
            "success": False,
            "message": "Database error while retrieving recurring bills"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while retrieving recurring bills"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500


# --------------------------------------------------
# 2. CREATE RECURRING BILL
# --------------------------------------------------

@recurring_bills_bp.route("", methods=["POST"])
@jwt_required()
def add_recurring_bill():

    user_id = int(get_jwt_identity())

    # Ensure request contains JSON data

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    try:
        data = create_schema.load(request.get_json())

        bill = create_recurring_bill(
            data=data,
            user_id=user_id
        )

        return jsonify({
            "success": True,
            "message": "Recurring bill created successfully",
            "recurring_bill": response_schema.dump(bill)
        }), 201

    except ValidationError as e:

        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": e.messages
        }), 400

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while creating recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "Database error while saving recurring bill"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while creating recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500


# --------------------------------------------------
# 3. GET ONE RECURRING BILL
# --------------------------------------------------

@recurring_bills_bp.route("/<int:bill_id>", methods=["GET"])
@jwt_required()
def get_recurring_bill(bill_id):

    user_id = int(get_jwt_identity())

    try:
        bill = get_recurring_bill_by_id(
            bill_id=bill_id,
            user_id=user_id
        )

        if bill is None:
            return jsonify({
                "success": False,
                "message": "Recurring bill not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Recurring bill retrieved successfully",
            "recurring_bill": response_schema.dump(bill)
        }), 200

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while retrieving recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "Database error while retrieving recurring bill"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while retrieving recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500


# --------------------------------------------------
# 4. UPDATE RECURRING BILL
# --------------------------------------------------

@recurring_bills_bp.route("/<int:bill_id>", methods=["PATCH"])
@jwt_required()
def edit_recurring_bill(bill_id):

    user_id = int(get_jwt_identity())

    # Ensure request contains JSON data

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    try:
        data = update_schema.load(request.get_json())

        bill = update_recurring_bill(
            bill_id=bill_id,
            user_id=user_id,
            data=data
        )

        if bill is None:
            return jsonify({
                "success": False,
                "message": "Recurring bill not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Recurring bill updated successfully",
            "recurring_bill": response_schema.dump(bill)
        }), 200

    except ValidationError as e:

        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": e.messages
        }), 400

    except ValueError as e:

        return jsonify({
            "success": False,
            "message": str(e)
        }), 400

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while updating recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "Database error while updating recurring bill"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while updating recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500


# --------------------------------------------------
# 5. DELETE RECURRING BILL
# --------------------------------------------------

@recurring_bills_bp.route("/<int:bill_id>", methods=["DELETE"])
@jwt_required()
def remove_recurring_bill(bill_id):

    user_id = int(get_jwt_identity())

    try:
        deleted = delete_recurring_bill(
            bill_id=bill_id,
            user_id=user_id
        )

        if not deleted:
            return jsonify({
                "success": False,
                "message": "Recurring bill not found"
            }), 404

        return jsonify({
            "success": True,
            "message": "Recurring bill deleted successfully"
        }), 200

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while deleting recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "Database error while deleting recurring bill"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while deleting recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500


# --------------------------------------------------
# 6. MARK RECURRING BILL AS PAID
# --------------------------------------------------

@recurring_bills_bp.route(
    "/<int:bill_id>/pay",
    methods=["POST"]
)
@jwt_required()
def mark_recurring_bill_paid(bill_id):

    user_id = int(get_jwt_identity())

    # Ensure request contains JSON data

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    try:

        # Validate payment request

        data = payment_schema.load(
            request.get_json()
        )

        # Process payment through service layer

        transaction = pay_recurring_bill(
            bill_id=bill_id,
            user_id=user_id,
            data=data
        )

        # Retrieve updated bill

        bill = get_recurring_bill_by_id(
            bill_id=bill_id,
            user_id=user_id
        )

        return jsonify({
            "success": True,
            "message": "Recurring bill marked as paid successfully",
            "transaction": serialize_payment_transaction(
                transaction
            ),
            "recurring_bill": response_schema.dump(bill)
        }), 200

    except ValidationError as e:

        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": e.messages
        }), 400

    except RecurringBillServiceError as e:

        return jsonify({
            "success": False,
            "message": str(e)
        }), e.status_code

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while processing recurring bill payment"
        )

        return jsonify({
            "success": False,
            "message": "Database error while processing recurring bill payment"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while processing recurring bill payment"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500
        

# --------------------------------------------------
# 7. LINK EXISTING TRANSACTION TO RECURRING BILL
# --------------------------------------------------

@recurring_bills_bp.route(
    "/<int:bill_id>/link-transaction",
    methods=["POST"]
)
@jwt_required()
def link_existing_transaction(bill_id):

    user_id = int(get_jwt_identity())

    # Ensure request contains JSON data

    if not request.is_json:
        return jsonify({
            "success": False,
            "message": "Request must contain JSON data"
        }), 400

    try:

        # Validate request

        data = link_transaction_schema.load(
            request.get_json()
        )

        # Link existing transaction through service layer

        transaction = link_transaction_to_recurring_bill(
            bill_id=bill_id,
            user_id=user_id,
            transaction_id=data["transaction_id"]
        )

        # Retrieve updated bill

        bill = get_recurring_bill_by_id(
            bill_id=bill_id,
            user_id=user_id
        )

        return jsonify({
            "success": True,
            "message": "Transaction linked to recurring bill successfully",
            "transaction": serialize_payment_transaction(
                transaction
            ),
            "recurring_bill": response_schema.dump(bill)
        }), 200

    except ValidationError as e:

        return jsonify({
            "success": False,
            "message": "Validation failed",
            "errors": e.messages
        }), 400

    except RecurringBillServiceError as e:

        return jsonify({
            "success": False,
            "message": str(e)
        }), e.status_code

    except SQLAlchemyError:

        current_app.logger.exception(
            "Database error while linking transaction to recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "Database error while linking transaction to recurring bill"
        }), 500

    except Exception:

        current_app.logger.exception(
            "Unexpected error while linking transaction to recurring bill"
        )

        return jsonify({
            "success": False,
            "message": "An unexpected server error occurred"
        }), 500