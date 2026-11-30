
from .. import db
from ..models import Budget

from datetime import date


def save_budget(data, user_id):

    budget = Budget.query.filter_by(
        user_id=user_id,
        month=data["month"],
        year=data["year"]
    ).first()

    try:
        if budget:
            budget.monthly_limit = data["monthly_limit"]

        else:
            budget = Budget(
                user_id=user_id,
                monthly_limit=data["monthly_limit"],
                month=data["month"],
                year=data["year"]
            )

            db.session.add(budget)

        db.session.commit()

        return budget

    except Exception:
        db.session.rollback()
        raise


def get_budget(user_id, month=None, year=None):

    today = date.today()

    if month is None:
        month = today.month

    if year is None:
        year = today.year

    budget = Budget.query.filter_by(
        user_id=user_id,
        month=month,
        year=year
    ).first()

    return budget