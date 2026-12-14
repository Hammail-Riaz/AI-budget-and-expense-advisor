
from marshmallow import Schema, fields, validate, validates, ValidationError, validates_schema
from .constants.categories import (
    INCOME_CATEGORIES,
    EXPENSE_CATEGORIES
)

from datetime import date


class TransactionSchema(Schema):

    id = fields.Integer(dump_only=True)

    amount = fields.Decimal(
        required=True,
        as_string=True,
        places=2,
        validate=validate.Range(min=0.01)
    )

    category = fields.String(
        required=True,
        validate=validate.Length(min=1, max=50)
    )

    type = fields.String(
        required=True,
        validate=validate.OneOf(["Income", "Expense"])
    )

    description = fields.String(
        load_default=None,
        allow_none=True,
        validate=validate.Length(max=255)
    )

    date = fields.Date(
        required=True,
        format="%Y-%m-%d"
    )

        
    @validates_schema
    def validate_transaction_category(self, data, **kwargs):

        transaction_type = data.get("type")
        category = data.get("category")

        if transaction_type == "Income":
            allowed = INCOME_CATEGORIES

        elif transaction_type == "Expense":
            allowed = EXPENSE_CATEGORIES

        else:
            return

        if category and category not in allowed:
            raise ValidationError({
                "category": [
                    f"Invalid category for {transaction_type}."
                ]
            })



class BudgetSchema(Schema):

    id = fields.Integer(dump_only=True)

    monthly_limit = fields.Decimal(
        required=True,
        as_string=True,
        places=2,
        validate=validate.Range(min=0.01)
    )

    month = fields.Integer(
        required=True,
        validate=validate.Range(min=1, max=12)
    )

    year = fields.Integer(
        required=True,
        validate=validate.Range(min=2020, max=2100)
    )


class CategoryBudgetSchema(Schema):

    id = fields.Integer(dump_only=True)

    category = fields.String(
        required=True,
        validate=validate.OneOf(EXPENSE_CATEGORIES)
    )

    limit_amount = fields.Decimal(
        required=True,
        as_string=True,
        places=2,
        validate=validate.Range(min=0.01)
    )

    month = fields.Integer(
        required=True,
        validate=validate.Range(min=1, max=12)
    )

    year = fields.Integer(
        required=True,
        validate=validate.Range(min=2020, max=2100)
    )
    
    
    


# Add these classes below your existing schemas.


class RecurringBillCreateSchema(Schema):

    id = fields.Integer(dump_only=True)

    description = fields.String(
        required=True,
        validate=validate.Length(min=1, max=255)
    )

    category = fields.String(
        required=True,
        validate=validate.OneOf(EXPENSE_CATEGORIES)
    )

    amount = fields.Decimal(
        required=True,
        as_string=True,
        places=2,
        validate=validate.Range(min=0.01)
    )

    frequency = fields.String(
        required=True,
        validate=validate.OneOf(
            ["weekly", "monthly", "yearly"]
        )
    )

    next_due_date = fields.Date(
        required=True,
        format="%Y-%m-%d"
    )

    is_active = fields.Boolean(
        load_default=True
    )


class RecurringBillUpdateSchema(Schema):

    description = fields.String(
        validate=validate.Length(min=1, max=255)
    )

    category = fields.String(
        validate=validate.OneOf(EXPENSE_CATEGORIES)
    )

    amount = fields.Decimal(
        as_string=True,
        places=2,
        validate=validate.Range(min=0.01)
    )

    frequency = fields.String(
        validate=validate.OneOf(
            ["weekly", "monthly", "yearly"]
        )
    )

    next_due_date = fields.Date(
        format="%Y-%m-%d"
    )

    is_active = fields.Boolean()


class RecurringBillResponseSchema(Schema):

    id = fields.Integer(dump_only=True)

    description = fields.String(dump_only=True)

    category = fields.String(dump_only=True)

    amount = fields.Decimal(
        as_string=True,
        places=2,
        dump_only=True
    )

    frequency = fields.String(dump_only=True)

    next_due_date = fields.Date(
        format="%Y-%m-%d",
        dump_only=True
    )

    is_active = fields.Boolean(dump_only=True)

    status = fields.Method(
        "get_status",
        dump_only=True
    )

    created_at = fields.DateTime(dump_only=True)

    def get_status(self, obj):

        if not obj.is_active:
            return "paused"

        today = date.today()

        if obj.next_due_date < today:
            return "overdue"

        if obj.next_due_date == today:
            return "due"

        return "upcoming"


class RecurringBillPaymentSchema(Schema):

    amount = fields.Decimal(
        required=True,
        as_string=True,
        places=2,
        validate=validate.Range(min=0.01)
    )

    date = fields.Date(
        required=True,
        format="%Y-%m-%d"
    )
    
    
class LinkRecurringBillTransactionSchema(Schema):

    transaction_id = fields.Integer(
        required=True,
        validate=validate.Range(min=1)
    )