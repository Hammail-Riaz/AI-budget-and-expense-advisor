from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from .. import db
from ..models import Transaction, Budget


def get_month_date_range(year, month):
    """
    Returns the first day of a month and the first day
    of the following month.
    """

    start_date = date(year, month, 1)

    if month == 12:
        next_month = date(year + 1, 1, 1)
    else:
        next_month = date(year, month + 1, 1)

    return start_date, next_month


def get_dashboard_statistics(user_id, month=None, year=None):

    # Use current month/year when parameters are not provided
    today = date.today()

    selected_month = month if month is not None else today.month
    selected_year = year if year is not None else today.year

    start_date, next_month = get_month_date_range(
        selected_year,
        selected_month
    )

    # --------------------------------------------------
    # 1. Calculate monthly income
    # --------------------------------------------------

    total_income = db.session.query(
        db.func.coalesce(db.func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.user_id == user_id,
        Transaction.type == "Income",
        Transaction.date >= start_date,
        Transaction.date < next_month
    ).scalar()

    # --------------------------------------------------
    # 2. Calculate monthly expenses
    # --------------------------------------------------

    total_expenses = db.session.query(
        db.func.coalesce(db.func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < next_month
    ).scalar()

    total_income = Decimal(str(total_income))
    total_expenses = Decimal(str(total_expenses))

    # --------------------------------------------------
    # 3. Calculate balance
    # --------------------------------------------------

    net_balance = total_income - total_expenses

    # --------------------------------------------------
    # 4. Retrieve monthly budget
    # --------------------------------------------------

    budget = Budget.query.filter_by(
        user_id=user_id,
        month=selected_month,
        year=selected_year
    ).first()

    if budget:
        monthly_budget = Decimal(str(budget.monthly_limit))
        remaining_budget = monthly_budget - total_expenses

        # Calculate budget utilization
        if monthly_budget > 0:
            budget_utilization = (
                (total_expenses / monthly_budget) * Decimal("100")
            ).quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            )
        else:
            budget_utilization = None

    else:
        monthly_budget = None
        remaining_budget = None
        budget_utilization = None

    # --------------------------------------------------
    # 5. Category breakdown
    # --------------------------------------------------

    category_results = db.session.query(
        Transaction.category,
        db.func.sum(Transaction.amount).label("total")
    ).filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < next_month
    ).group_by(
        Transaction.category
    ).order_by(
        db.func.sum(Transaction.amount).desc()
    ).all()

    category_breakdown = [
        {
            "category": category,
            "total": f"{Decimal(str(total)):.2f}"
        }
        for category, total in category_results
    ]

    # --------------------------------------------------
    # 6. Six-month financial trend
    # --------------------------------------------------

    six_month_trend = []

    for offset in range(5, -1, -1):

        # Calculate month and year, including year transitions
        month_index = selected_year * 12 + selected_month - 1 - offset

        trend_year = month_index // 12
        trend_month = (month_index % 12) + 1

        trend_start, trend_end = get_month_date_range(
            trend_year,
            trend_month
        )

        # Monthly income
        monthly_income = db.session.query(
            db.func.coalesce(db.func.sum(Transaction.amount), 0)
        ).filter(
            Transaction.user_id == user_id,
            Transaction.type == "Income",
            Transaction.date >= trend_start,
            Transaction.date < trend_end
        ).scalar()

        # Monthly expenses
        monthly_expenses = db.session.query(
            db.func.coalesce(db.func.sum(Transaction.amount), 0)
        ).filter(
            Transaction.user_id == user_id,
            Transaction.type == "Expense",
            Transaction.date >= trend_start,
            Transaction.date < trend_end
        ).scalar()

        six_month_trend.append({
            "month": trend_month,
            "year": trend_year,
            "total_income": f"{Decimal(str(monthly_income)):.2f}",
            "total_expenses": f"{Decimal(str(monthly_expenses)):.2f}"
        })

    # --------------------------------------------------
    # 7. Upcoming recurring bills
    # --------------------------------------------------

    # Placeholder until recurring transactions are implemented
    upcoming_recurring = []

    # --------------------------------------------------
    # 8. Recent transactions
    # --------------------------------------------------

    recent_records = Transaction.query.filter_by(
        user_id=user_id
    ).order_by(
        Transaction.date.desc(),
        Transaction.id.desc()
    ).limit(5).all()

    recent_transactions = [
        {
            "id": transaction.id,
            "amount": f"{Decimal(str(transaction.amount)):.2f}",
            "category": transaction.category,
            "type": transaction.type,
            "description": transaction.description,
            "date": transaction.date.isoformat()
        }
        for transaction in recent_records
    ]

    # --------------------------------------------------
    # 9. Return complete dashboard response
    # --------------------------------------------------

    return {
        "period": {
            "month": selected_month,
            "year": selected_year
        },

        "summary": {
            "total_income": f"{total_income:.2f}",
            "total_expenses": f"{total_expenses:.2f}",
            "net_balance": f"{net_balance:.2f}",

            "monthly_budget": (
                f"{monthly_budget:.2f}"
                if monthly_budget is not None else None
            ),

            "remaining_budget": (
                f"{remaining_budget:.2f}"
                if remaining_budget is not None else None
            ),

            "budget_utilization_percent": (
                float(budget_utilization)
                if budget_utilization is not None else None
            )
        },

        "category_breakdown": category_breakdown,

        "six_month_trend": six_month_trend,

        "upcoming_recurring": upcoming_recurring,

        "recent_transactions": recent_transactions
    }