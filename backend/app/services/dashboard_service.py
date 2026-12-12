
from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from .recurring_bills_service import (
    get_recurring_bills,
    get_bill_status
)

from .. import db
from ..models import Transaction, Budget, CategoryBudget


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
        db.func.sum(Transaction.amount).label("total"),
        db.func.count(Transaction.id).label("transaction_count")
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

    category_breakdown = []

    for category, total, transaction_count in category_results:

        category_total = Decimal(str(total))

        if total_expenses > 0:
            percentage = (
                (category_total / total_expenses) * Decimal("100")
            ).quantize(
                Decimal("0.01"),
                rounding=ROUND_HALF_UP
            )
        else:
            percentage = Decimal("0.00")

        category_breakdown.append({
            "category": category,
            "total": f"{category_total:.2f}",
            "percentage": float(percentage),
            "transaction_count": transaction_count
        })

    # --------------------------------------------------
    # 6. Spending insights
    # --------------------------------------------------

    expense_transaction_count = db.session.query(
        db.func.count(Transaction.id)
    ).filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < next_month
    ).scalar()

    average_expense = (
        total_expenses / expense_transaction_count
        if expense_transaction_count > 0
        else Decimal("0.00")
    )

    average_expense = average_expense.quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )

    highest_expense_record = Transaction.query.filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < next_month
    ).order_by(
        Transaction.amount.desc(),
        Transaction.date.desc(),
        Transaction.id.desc()
    ).first()

    lowest_expense_record = Transaction.query.filter(
        Transaction.user_id == user_id,
        Transaction.type == "Expense",
        Transaction.date >= start_date,
        Transaction.date < next_month
    ).order_by(
        Transaction.amount.asc(),
        Transaction.date.desc(),
        Transaction.id.desc()
    ).first()

    def serialize_expense(transaction):

        if transaction is None:
            return None

        return {
            "id": transaction.id,
            "amount": f"{Decimal(str(transaction.amount)):.2f}",
            "category": transaction.category,
            "description": transaction.description,
            "date": transaction.date.isoformat()
        }

    highest_spending_category = (
        category_results[0][0]
        if category_results
        else None
    )

    spending_insights = {
        "highest_expense": serialize_expense(
            highest_expense_record
        ),
        "lowest_expense": serialize_expense(
            lowest_expense_record
        ),
        "average_expense": f"{average_expense:.2f}",
        "expense_transaction_count": expense_transaction_count,
        "highest_spending_category": highest_spending_category
    }

    # --------------------------------------------------
    # 7. Category budget performance
    # --------------------------------------------------

    category_budgets = CategoryBudget.query.filter_by(
        user_id=user_id,
        month=selected_month,
        year=selected_year
    ).order_by(
        CategoryBudget.category.asc()
    ).all()

    # Reuse the category totals already retrieved above.
    category_spending_map = {
        category: {
            "total": Decimal(str(total)),
            "transaction_count": transaction_count
        }
        for category, total, transaction_count in category_results
    }

    category_budget_performance = []

    for category_budget in category_budgets:

        category = category_budget.category

        category_spending = category_spending_map.get(
            category,
            {
                "total": Decimal("0.00"),
                "transaction_count": 0
            }
        )

        spent = category_spending["total"]
        limit_amount = Decimal(str(category_budget.limit_amount))

        remaining = limit_amount - spent

        utilization = (
            (spent / limit_amount) * Decimal("100")
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP
        )

        category_budget_performance.append({
            "category": category,
            "spent": f"{spent:.2f}",
            "limit": f"{limit_amount:.2f}",
            "remaining": f"{remaining:.2f}",
            "utilization_percent": float(utilization),
            "transaction_count": category_spending["transaction_count"]
        })

    # --------------------------------------------------
    # 8. Six-month financial trend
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
    # 9. Upcoming recurring bills
    # --------------------------------------------------

    recurring_bills = get_recurring_bills(
        user_id=user_id,
        is_active=True
    )

    upcoming_recurring = [
        {
            "id": bill.id,
            "description": bill.description,
            "category": bill.category,
            "amount": str(bill.amount),
            "frequency": bill.frequency,
            "next_due_date": bill.next_due_date.isoformat(),
            "status": get_bill_status(bill, today=today)
        }
        for bill in recurring_bills
    ]

    # --------------------------------------------------
    # 10. Recurring bills summary
    # --------------------------------------------------

    recurring_summary = {
        "active_count": len(recurring_bills),
        "upcoming_count": 0,
        "due_count": 0,
        "overdue_count": 0,
        "total_scheduled_amount": "0.00"
    }

    total_scheduled_amount = Decimal("0.00")

    for bill in recurring_bills:

        status = get_bill_status(bill, today=today)

        if status == "upcoming":
            recurring_summary["upcoming_count"] += 1

        elif status == "due":
            recurring_summary["due_count"] += 1

        elif status == "overdue":
            recurring_summary["overdue_count"] += 1

        total_scheduled_amount += Decimal(str(bill.amount))

    recurring_summary["total_scheduled_amount"] = (
        f"{total_scheduled_amount:.2f}"
    )

    # --------------------------------------------------
    # 11. Recent transactions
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
    # 12. Return complete dashboard response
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

        "spending_insights": spending_insights,

        "category_breakdown": category_breakdown,

        "category_budget_performance": category_budget_performance,

        "six_month_trend": six_month_trend,

        "upcoming_recurring": upcoming_recurring,

        "recurring_summary": recurring_summary,

        "recent_transactions": recent_transactions
    }
