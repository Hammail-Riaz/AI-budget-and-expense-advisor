
from .. import db
from ..models import Transaction


def create_transaction(data, user_id):
    """
    Create a transaction belonging to a specific user.
    """

    transaction = Transaction(
        user_id=user_id,
        amount=data["amount"],
        category=data["category"],
        type=data["type"],
        description=data.get("description"),
        date=data["date"]
    )

    try:
        db.session.add(transaction)
        db.session.commit()

        return transaction

    except Exception:
        db.session.rollback()
        raise


def get_all_transactions(user_id):
    """
    Retrieve only the transactions belonging to a specific user.
    """

    transactions = Transaction.query.filter_by(
        user_id=user_id
    ).order_by(
        Transaction.date.desc(),
        Transaction.id.desc()
    ).all()

    return transactions


def delete_transaction(transaction_id, user_id):
    """
    Delete a transaction only if it belongs to the specified user.
    """

    transaction = Transaction.query.filter_by(
        id=transaction_id,
        user_id=user_id
    ).first()

    if transaction is None:
        return False

    try:
        db.session.delete(transaction)
        db.session.commit()

        return True

    except Exception:
        db.session.rollback()
        raise
