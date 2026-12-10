from datetime import date, timedelta
import calendar

from sqlalchemy.exc import SQLAlchemyError, IntegrityError

from .. import db
from ..models import RecurringBill, Transaction



class RecurringBillServiceError(Exception):
    status_code = 400


class RecurringBillNotFoundError(RecurringBillServiceError):
    status_code = 404


class RecurringBillInactiveError(RecurringBillServiceError):
    status_code = 409


class DuplicatePaymentError(RecurringBillServiceError):
    status_code = 409


class TransactionNotFoundError(RecurringBillServiceError):
    status_code = 404


class InvalidPaymentTransactionError(RecurringBillServiceError):
    status_code = 400


class TransactionAlreadyLinkedError(RecurringBillServiceError):
    status_code = 409
    
    
def _get_active_bill(bill_id, user_id):
    """
    Retrieve an authenticated user's active recurring bill.
    """

    bill = get_recurring_bill_by_id(
        bill_id,
        user_id
    )

    if bill is None:
        raise RecurringBillNotFoundError(
            "Recurring bill not found."
        )

    if not bill.is_active:
        raise RecurringBillInactiveError(
            "This recurring bill is paused."
        )

    return bill


def _check_occurrence_not_paid(bill):
    """
    Check whether the bill's current scheduled occurrence
    has already been paid or linked to a transaction.
    """

    existing_payment = Transaction.query.filter_by(
        recurring_bill_id=bill.id,
        recurring_bill_due_date=bill.next_due_date
    ).first()

    if existing_payment:
        raise DuplicatePaymentError(
            "This recurring bill occurrence has already been paid."
        )


# --------------------------------------------------
# Helper: Calculate recurring bill status
# --------------------------------------------------

def get_bill_status(bill, today=None):
    """
    Calculate the current status of a recurring bill.

    Possible statuses:
    - paused
    - overdue
    - due
    - upcoming
    """

    if not bill.is_active:
        return "paused"

    today = today or date.today()

    if bill.next_due_date < today:
        return "overdue"

    if bill.next_due_date == today:
        return "due"

    return "upcoming"


# --------------------------------------------------
# 1. Create recurring bill
# --------------------------------------------------

def create_recurring_bill(data, user_id):
    """
    Create a recurring bill belonging to a specific user.

    The user_id is obtained from the authenticated JWT,
    not from the request body.
    """

    bill = RecurringBill(
        user_id=user_id,
        description=data["description"],
        category=data["category"],
        amount=data["amount"],
        frequency=data["frequency"],
        next_due_date=data["next_due_date"],
        is_active=data.get("is_active", True)
    )

    try:
        db.session.add(bill)
        db.session.commit()

        return bill

    except SQLAlchemyError:
        db.session.rollback()
        raise


# --------------------------------------------------
# 2. Get all recurring bills
# --------------------------------------------------

def get_recurring_bills(
    user_id,
    is_active=None,
    frequency=None,
    category=None,
    status=None
):
    """
    Retrieve recurring bills belonging to a specific user.

    Optional filters:
    - is_active: True or False
    - frequency: weekly, monthly, yearly
    - category: expense category
    - status: upcoming, due, overdue, paused

    Bills are ordered by their next due date.
    """

    allowed_frequencies = [
        "weekly",
        "monthly",
        "yearly"
    ]

    allowed_statuses = [
        "upcoming",
        "due",
        "overdue",
        "paused"
    ]

    # Validate filters

    if is_active is not None and not isinstance(is_active, bool):
        raise ValueError("is_active must be true or false.")

    if frequency is not None and frequency not in allowed_frequencies:
        raise ValueError("Invalid frequency filter.")

    if status is not None and status not in allowed_statuses:
        raise ValueError("Invalid status filter.")

    # Start with authenticated user's bills only

    query = RecurringBill.query.filter_by(
        user_id=user_id
    )

    # Apply optional database filters

    if is_active is not None:
        query = query.filter(
            RecurringBill.is_active == is_active
        )

    if frequency is not None:
        query = query.filter(
            RecurringBill.frequency == frequency
        )

    if category is not None:
        query = query.filter(
            RecurringBill.category == category
        )

    # Order bills by upcoming due date

    bills = query.order_by(
        RecurringBill.next_due_date.asc(),
        RecurringBill.id.asc()
    ).all()

    # Apply dynamically calculated status filter

    if status is not None:
        bills = [
            bill for bill in bills
            if get_bill_status(bill) == status
        ]

    return bills


# --------------------------------------------------
# 3. Get one recurring bill
# --------------------------------------------------

def get_recurring_bill_by_id(bill_id, user_id):
    """
    Retrieve one recurring bill only if it belongs
    to the authenticated user.

    Returns:
        RecurringBill object if found.
        None if not found or owned by another user.
    """

    bill = RecurringBill.query.filter_by(
        id=bill_id,
        user_id=user_id
    ).first()

    return bill


# --------------------------------------------------
# 4. Update recurring bill
# --------------------------------------------------

def update_recurring_bill(bill_id, user_id, data):
    """
    Update supplied fields of a recurring bill.

    Only fields provided in data are updated.

    Returns:
        Updated RecurringBill object.
        None if the bill does not exist for this user.
    """

    if not data:
        raise ValueError("At least one field is required.")

    bill = get_recurring_bill_by_id(
        bill_id,
        user_id
    )

    if bill is None:
        return None

    try:
        for field, value in data.items():
            setattr(bill, field, value)

        db.session.commit()

        return bill

    except SQLAlchemyError:
        db.session.rollback()
        raise


# --------------------------------------------------
# 5. Delete recurring bill
# --------------------------------------------------

def delete_recurring_bill(bill_id, user_id):
    """
    Delete a recurring bill belonging to a specific user.

    Associated historical transactions should remain intact.
    Their recurring_bill_id should become NULL.

    Returns:
        True if deleted successfully.
        False if the bill does not exist for this user.
    """

    bill = get_recurring_bill_by_id(
        bill_id,
        user_id
    )

    if bill is None:
        return False

    try:
        db.session.delete(bill)
        db.session.commit()

        return True

    except SQLAlchemyError:
        db.session.rollback()
        raise


def calculate_next_due_date(current_due_date, frequency):
    """
    Calculate the next scheduled occurrence.

    Weekly:
        Add 7 days.

    Monthly:
        Move to the next calendar month.
        If the day does not exist, use that month's last day.

    Yearly:
        Move to the next year.
        If the date does not exist (February 29),
        use February 28.
    """

    if frequency == "weekly":
        return current_due_date + timedelta(days=7)

    elif frequency == "monthly":

        year = current_due_date.year
        month = current_due_date.month + 1

        if month > 12:
            month = 1
            year += 1

        last_day = calendar.monthrange(year, month)[1]

        day = min(current_due_date.day, last_day)

        return date(year, month, day)

    elif frequency == "yearly":

        year = current_due_date.year + 1

        last_day = calendar.monthrange(
            year,
            current_due_date.month
        )[1]

        day = min(current_due_date.day, last_day)

        return date(
            year,
            current_due_date.month,
            day
        )

    raise ValueError("Unsupported recurring bill frequency.")


def pay_recurring_bill(bill_id, user_id, data):
    """
    Mark the current occurrence of a recurring bill as paid.

    Creates a new Expense transaction and links it
    to the recurring bill.

    The actual payment amount and date come from data.
    The scheduled occurrence date comes from the bill.
    """

    bill = _get_active_bill(
        bill_id,
        user_id
    )

    # Save the current scheduled occurrence before advancing it.
    scheduled_due_date = bill.next_due_date

    # Prevent duplicate payment.
    _check_occurrence_not_paid(bill)

    try:

        transaction = Transaction(
            user_id=user_id,
            amount=data["amount"],
            category=bill.category,
            type="Expense",
            description=bill.description,
            date=data["date"],
            recurring_bill_id=bill.id,
            recurring_bill_due_date=scheduled_due_date
        )

        # Create transaction.
        db.session.add(transaction)

        # Advance the next scheduled occurrence.
        bill.next_due_date = calculate_next_due_date(
            scheduled_due_date,
            bill.frequency
        )

        # Save both changes together.
        db.session.commit()

        return transaction

    except IntegrityError:

        db.session.rollback()

        # Check whether another request paid this occurrence.
        existing_payment = Transaction.query.filter_by(
            recurring_bill_id=bill_id,
            recurring_bill_due_date=scheduled_due_date
        ).first()

        if existing_payment:
            raise DuplicatePaymentError(
                "This recurring bill occurrence has already been paid."
            )

        raise

    except SQLAlchemyError:
        db.session.rollback()
        raise
    
    
def link_transaction_to_recurring_bill(
    bill_id,
    user_id,
    transaction_id
):
    """
    Link an existing Expense transaction to the current
    occurrence of a recurring bill.

    Does not create a new transaction.

    Does not modify the existing transaction's:
        - amount
        - category
        - description
        - date
    """

    bill = _get_active_bill(
        bill_id,
        user_id
    )

    scheduled_due_date = bill.next_due_date

    # Prevent duplicate payment of this occurrence.
    _check_occurrence_not_paid(bill)

    # Retrieve transaction belonging to this user.
    transaction = Transaction.query.filter_by(
        id=transaction_id,
        user_id=user_id
    ).first()

    if transaction is None:
        raise TransactionNotFoundError(
            "Transaction not found."
        )

    # Only Expense transactions can be linked.
    if transaction.type != "Expense":
        raise InvalidPaymentTransactionError(
            "Only Expense transactions can be linked to recurring bills."
        )

    # Prevent linking a transaction more than once.
    if transaction.recurring_bill_id is not None:
        raise TransactionAlreadyLinkedError(
            "This transaction is already linked to a recurring bill."
        )

    try:

        # Link the existing transaction.
        transaction.recurring_bill_id = bill.id

        transaction.recurring_bill_due_date = scheduled_due_date

        # Advance the recurring bill.
        bill.next_due_date = calculate_next_due_date(
            scheduled_due_date,
            bill.frequency
        )

        # Save both changes together.
        db.session.commit()

        return transaction

    except IntegrityError:

        db.session.rollback()

        existing_payment = Transaction.query.filter_by(
            recurring_bill_id=bill_id,
            recurring_bill_due_date=scheduled_due_date
        ).first()

        if existing_payment:
            raise DuplicatePaymentError(
                "This recurring bill occurrence has already been paid."
            )

        raise

    except SQLAlchemyError:
        db.session.rollback()
        raise