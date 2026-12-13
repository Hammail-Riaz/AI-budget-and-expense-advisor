
from .. import db
from ..models import Budget, CategoryBudget, Transaction
from sqlalchemy import func

from datetime import date
from calendar import monthrange
from decimal import Decimal
from sqlalchemy import func

def save_budget(data, user_id):

    try:
        budget = Budget.query.filter_by(
            user_id=user_id,
            month=data["month"],
            year=data["year"]
        ).first()

        created = budget is None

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

        return budget, created

    except Exception:
        db.session.rollback()
        raise


def save_category_budget(data, user_id):

    try:
        category_budget = CategoryBudget.query.filter_by(
            user_id=user_id,
            category=data["category"],
            month=data["month"],
            year=data["year"]
        ).first()

        created = category_budget is None

        if category_budget:
            category_budget.limit_amount = data["limit_amount"]

        else:
            category_budget = CategoryBudget(
                user_id=user_id,
                category=data["category"],
                limit_amount=data["limit_amount"],
                month=data["month"],
                year=data["year"]
            )

            db.session.add(category_budget)

        db.session.commit()

        return category_budget, created

    except Exception:
        db.session.rollback()
        raise


def get_all_budgets(user_id, month=None, year=None):

    today = date.today()

    if month is None:
        month = today.month

    if year is None:
        year = today.year

    start_date = date(year, month, 1)

    if month == 12:
        end_date = date(year + 1, 1, 1)
    else:
        end_date = date(year, month + 1, 1)

    # Retrieve overall budget
    overall_budget = Budget.query.filter_by(
        user_id=user_id,
        month=month,
        year=year
    ).first()

    # Retrieve category budgets
    category_budgets = CategoryBudget.query.filter_by(
        user_id=user_id,
        month=month,
        year=year
    ).all()

    # Calculate total monthly expenses
    total_expenses = db.session.query(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < end_date
    ).scalar()

    # Calculate expenses grouped by category
    category_expenses = db.session.query(
        Transaction.category,
        func.sum(Transaction.amount)
    ).filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < end_date
    ).group_by(
        Transaction.category
    ).all()

    # Convert category expenses into a dictionary
    expenses_by_category = {
        category: Decimal(str(amount))
        for category, amount in category_expenses
    }

    total_expenses = Decimal(str(total_expenses))

    # Calculate overall budget statistics
    overall = None

    if overall_budget:

        monthly_limit = Decimal(str(overall_budget.monthly_limit))

        remaining = monthly_limit - total_expenses

        usage_percentage = (
            float((total_expenses / monthly_limit) * 100)
            if monthly_limit > 0 else 0
        )

        overall = {
            "monthly_limit": f"{monthly_limit:.2f}",
            "total_expenses": f"{total_expenses:.2f}",
            "remaining": f"{remaining:.2f}",
            "usage_percentage": round(usage_percentage, 2)
        }

    # Calculate category budget statistics
    categories = []

    for budget in category_budgets:

        limit_amount = Decimal(str(budget.limit_amount))

        total_spent = expenses_by_category.get(
            budget.category,
            Decimal("0.00")
        )

        remaining = limit_amount - total_spent

        usage_percentage = (
            float((total_spent / limit_amount) * 100)
            if limit_amount > 0 else 0
        )

        categories.append({
            "category": budget.category,
            "limit_amount": f"{limit_amount:.2f}",
            "total_spent": f"{total_spent:.2f}",
            "remaining": f"{remaining:.2f}",
            "usage_percentage": round(usage_percentage, 2)
        })

    return {
        "period": {
            "month": month,
            "year": year
        },
        "overall": overall,
        "categories": categories
    }