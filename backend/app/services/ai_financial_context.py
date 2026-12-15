
from datetime import date
from decimal import Decimal

from sqlalchemy import func

from .. import db
from ..models import (
    User,
    Transaction,
    Budget,
    CategoryBudget,
    RecurringBill,
)


# ---------------------------------------------------------
# General helpers
# ---------------------------------------------------------

def _money(value):
    """Convert database Decimal values into JSON-friendly numbers."""
    if value is None:
        return 0.0

    return round(float(value), 2)


def _month_key(year, month):
    """Return a consistent YYYY-MM month identifier."""
    return f"{year:04d}-{month:02d}"


def _shift_month(year, month, offset):
    """Move a year/month pair forward or backward."""
    total = year * 12 + (month - 1) + offset

    return total // 12, (total % 12) + 1


def _month_start(year, month):
    return date(year, month, 1)


def _percentage(amount, limit):
    if not limit:
        return None

    return round((amount / limit) * 100, 2)


def _monthly_equivalent(amount, frequency):
    """Convert a recurring payment into its monthly equivalent."""

    amount = Decimal(str(amount or 0))

    if frequency == "weekly":
        return amount * Decimal("52") / Decimal("12")

    if frequency == "monthly":
        return amount

    if frequency == "yearly":
        return amount / Decimal("12")

    return Decimal("0")


# ---------------------------------------------------------
# Transaction aggregation
# ---------------------------------------------------------

def _get_transaction_aggregates(user_id, start_date, today):
    """
    Aggregate transactions by month, category and type.

    Future-dated transactions are excluded.
    Raw transaction records are never sent to the AI.
    """

    month_expression = func.strftime(
        "%Y-%m",
        Transaction.date
    )

    results = (
        db.session.query(
            month_expression.label("month"),
            Transaction.category,
            Transaction.type,
            func.sum(Transaction.amount).label("total"),
            func.count(Transaction.id).label("count"),
        )
        .filter(
            Transaction.user_id == user_id,
            Transaction.date >= start_date,
            Transaction.date <= today,
        )
        .group_by(
            month_expression,
            Transaction.category,
            Transaction.type,
        )
        .all()
    )

    return results


def _build_monthly_totals(aggregates):
    """Build income and expense totals for each month."""

    monthly_totals = {}

    for row in aggregates:
        month = row.month

        if month not in monthly_totals:
            monthly_totals[month] = {
                "income": Decimal("0"),
                "expenses": Decimal("0"),
                "transaction_count": 0,
            }

        amount = Decimal(str(row.total or 0))

        if row.type == "Income":
            monthly_totals[month]["income"] += amount

        elif row.type == "Expense":
            monthly_totals[month]["expenses"] += amount

        monthly_totals[month]["transaction_count"] += row.count

    return monthly_totals


def _build_category_totals(aggregates):
    """Build category spending totals for each month."""

    category_totals = {}

    for row in aggregates:

        if row.type != "Expense":
            continue

        key = (row.month, row.category)

        if key not in category_totals:
            category_totals[key] = {
                "total": Decimal("0"),
                "count": 0,
            }

        category_totals[key]["total"] += Decimal(
            str(row.total or 0)
        )

        category_totals[key]["count"] += row.count

    return category_totals


# ---------------------------------------------------------
# Main context builder
# ---------------------------------------------------------

def build_ai_financial_context(user_id, today=None):
    """
    Collect and prepare financial information
    for AI-powered financial analysis.

    Returns seven sections:

    A. financial_overview
    B. category_analysis
    C. historical_trends
    D. budget_analysis
    E. recurring_obligations
    F. financial_observations
    G. data_quality

    This function is read-only.
    """

    today = today or date.today()

    current_year = today.year
    current_month = today.month

    current_month_key = _month_key(
        current_year,
        current_month
    )

    current_month_start = _month_start(
        current_year,
        current_month
    )

    previous_year, previous_month = _shift_month(
        current_year,
        current_month,
        -1
    )

    previous_month_key = _month_key(
        previous_year,
        previous_month
    )

    # Six completed months before the current month.
    historical_months = []

    for offset in range(-6, 0):
        year, month = _shift_month(
            current_year,
            current_month,
            offset
        )

        historical_months.append(
            _month_key(year, month)
        )

    historical_start_year, historical_start_month = (
        _shift_month(current_year, current_month, -6)
    )

    historical_start = _month_start(
        historical_start_year,
        historical_start_month
    )

    # -----------------------------------------------------
    # 1. Get user and transaction aggregates
    # -----------------------------------------------------

    user = db.session.get(User, user_id)

    if user is None:
        raise ValueError("User not found.")

    aggregates = _get_transaction_aggregates(
        user_id=user_id,
        start_date=historical_start,
        today=today,
    )

    monthly_totals = _build_monthly_totals(aggregates)

    category_totals = _build_category_totals(aggregates)

    # -----------------------------------------------------
    # 2. Financial overview
    # -----------------------------------------------------

    current_totals = monthly_totals.get(
        current_month_key,
        {
            "income": Decimal("0"),
            "expenses": Decimal("0"),
            "transaction_count": 0,
        }
    )

    current_income = current_totals["income"]
    current_expenses = current_totals["expenses"]

    net_balance = current_income - current_expenses

    overall_budget = Budget.query.filter_by(
        user_id=user_id,
        month=current_month,
        year=current_year,
    ).first()

    monthly_budget = (
        Decimal(str(overall_budget.monthly_limit))
        if overall_budget
        else None
    )

    remaining_budget = (
        monthly_budget - current_expenses
        if monthly_budget is not None
        else None
    )

    budget_utilization = (
        _percentage(
            float(current_expenses),
            float(monthly_budget)
        )
        if monthly_budget is not None
        else None
    )

    financial_overview = {
        "currency": "PKR",
        "period": current_month_key,
        "monthly_income": _money(current_income),
        "current_month_expenses": _money(current_expenses),
        "net_balance": _money(net_balance),
        "monthly_budget": (
            _money(monthly_budget)
            if monthly_budget is not None
            else None
        ),
        "remaining_budget": (
            _money(remaining_budget)
            if remaining_budget is not None
            else None
        ),
        "budget_utilization_percent": budget_utilization,
    }

    # -----------------------------------------------------
    # 3. Category analysis
    # -----------------------------------------------------

    current_category_budgets = CategoryBudget.query.filter_by(
        user_id=user_id,
        month=current_month,
        year=current_year,
    ).all()

    category_budget_map = {
        item.category: Decimal(str(item.limit_amount))
        for item in current_category_budgets
    }

    categories = set(category_budget_map.keys())

    for month, category in category_totals.keys():
        if month == current_month_key:
            categories.add(category)

    category_analysis = []

    for category in sorted(categories):

        current_data = category_totals.get(
            (current_month_key, category),
            {"total": Decimal("0"), "count": 0}
        )

        previous_data = category_totals.get(
            (previous_month_key, category),
            {"total": Decimal("0"), "count": 0}
        )

        current_spending = current_data["total"]
        previous_spending = previous_data["total"]

        # Average across the three completed months
        # immediately before the current month.
        three_month_values = []

        for offset in range(-3, 0):
            year, month = _shift_month(
                current_year,
                current_month,
                offset
            )

            month_key = _month_key(year, month)

            data = category_totals.get(
                (month_key, category),
                {"total": Decimal("0")}
            )

            three_month_values.append(data["total"])

        three_month_average = (
            sum(three_month_values, Decimal("0"))
            / Decimal("3")
        )

        category_limit = category_budget_map.get(category)

        category_analysis.append({
            "category": category,
            "current_month_spending": _money(
                current_spending
            ),
            "previous_month_spending": _money(
                previous_spending
            ),
            "three_month_average": _money(
                three_month_average
            ),
            "budget_limit": (
                _money(category_limit)
                if category_limit is not None
                else None
            ),
            "budget_utilization_percent": (
                _percentage(
                    float(current_spending),
                    float(category_limit)
                )
                if category_limit is not None
                else None
            ),
            "transaction_count": current_data["count"],
        })

    # -----------------------------------------------------
    # 4. Historical trends
    # -----------------------------------------------------

    historical_trends = []

    for month_key in historical_months:

        totals = monthly_totals.get(
            month_key,
            {
                "income": Decimal("0"),
                "expenses": Decimal("0"),
                "transaction_count": 0,
            }
        )

        historical_trends.append({
            "month": month_key,
            "total_income": _money(totals["income"]),
            "total_expenses": _money(totals["expenses"]),
            "transaction_count": totals["transaction_count"],
            "has_transaction_data": (
                totals["transaction_count"] > 0
            ),
        })

    # -----------------------------------------------------
    # 5. Budget analysis
    # -----------------------------------------------------

    historical_category_budgets = CategoryBudget.query.filter(
        CategoryBudget.user_id == user_id,
        CategoryBudget.year * 100 + CategoryBudget.month
        >= historical_start_year * 100 + historical_start_month,
        CategoryBudget.year * 100 + CategoryBudget.month
        < current_year * 100 + current_month,
    ).all()

    historical_budget_map = {
        (
            _month_key(item.year, item.month),
            item.category
        ): Decimal(str(item.limit_amount))
        for item in historical_category_budgets
    }

    budget_analysis = []

    for item in current_category_budgets:

        category = item.category
        limit = Decimal(str(item.limit_amount))

        spent = category_totals.get(
            (current_month_key, category),
            {"total": Decimal("0")}
        )["total"]

        historically_exceeded = False

        for month_key in historical_months:

            past_limit = historical_budget_map.get(
                (month_key, category)
            )

            past_spending = category_totals.get(
                (month_key, category),
                {"total": Decimal("0")}
            )["total"]

            if (
                past_limit is not None
                and past_spending > past_limit
            ):
                historically_exceeded = True
                break

        if spent > limit:
            status = "exceeded"
        elif spent >= limit * Decimal("0.8"):
            status = "near_limit"
        else:
            status = "within_limit"

        budget_analysis.append({
            "category": category,
            "budget_limit": _money(limit),
            "current_spending": _money(spent),
            "remaining_budget": _money(limit - spent),
            "utilization_percent": _percentage(
                float(spent),
                float(limit)
            ),
            "status": status,
            "historically_exceeded": historically_exceeded,
        })

    # -----------------------------------------------------
    # 6. Recurring obligations
    # -----------------------------------------------------

    active_bills = RecurringBill.query.filter_by(
        user_id=user_id,
        is_active=True,
    ).all()

    monthly_commitment = Decimal("0")

    upcoming_obligations = []

    upcoming_count = 0
    due_count = 0
    overdue_count = 0

    for bill in active_bills:

        amount = Decimal(str(bill.amount))

        monthly_commitment += _monthly_equivalent(
            amount,
            bill.frequency
        )

        if bill.next_due_date < today:
            status = "overdue"
            overdue_count += 1

        elif bill.next_due_date == today:
            status = "due"
            due_count += 1

        else:
            status = "upcoming"

            if (bill.next_due_date - today).days <= 30:
                upcoming_count += 1

        # Include overdue obligations and those due
        # within the next 30 days.
        if (
            status in ("overdue", "due")
            or (
                status == "upcoming"
                and (bill.next_due_date - today).days <= 30
            )
        ):
            upcoming_obligations.append({
                "description": bill.description,
                "category": bill.category,
                "amount": _money(amount),
                "frequency": bill.frequency,
                "next_due_date": bill.next_due_date.isoformat(),
                "status": status,
            })

    upcoming_obligations.sort(
        key=lambda item: item["next_due_date"]
    )

    recurring_obligations = {
        "active_bill_count": len(active_bills),
        "monthly_equivalent_commitment": _money(
            monthly_commitment
        ),
        "upcoming_count": upcoming_count,
        "due_count": due_count,
        "overdue_count": overdue_count,
        "upcoming_obligations": upcoming_obligations[:10],
    }

    # -----------------------------------------------------
    # 7. Financial observations
    # -----------------------------------------------------

    financial_observations = []

    if current_expenses > 0:
        financial_observations.append(
            f"Recorded expenses this month are "
            f"PKR {_money(current_expenses):.2f}."
        )

    if current_income == 0:
        financial_observations.append(
            "No income transactions have been recorded "
            "for the current month."
        )

    if monthly_budget is not None:

        if current_expenses > monthly_budget:
            financial_observations.append(
                "Current expenses have exceeded the "
                "overall monthly budget."
            )

        elif budget_utilization is not None:
            if budget_utilization >= 80:
                financial_observations.append(
                    "Overall monthly budget utilization "
                    "has reached at least 80%."
                )

    for item in budget_analysis:

        if item["status"] == "exceeded":
            financial_observations.append(
                f"{item['category']} spending has exceeded "
                "its current category budget."
            )

        elif item["status"] == "near_limit":
            financial_observations.append(
                f"{item['category']} spending is close "
                "to its category budget."
            )

        if item["historically_exceeded"]:
            financial_observations.append(
                f"{item['category']} has exceeded its "
                "budget in at least one of the previous "
                "six completed months."
            )

    if overdue_count:
        financial_observations.append(
            f"There are {overdue_count} overdue recurring "
            "obligations."
        )

    if not aggregates:
        financial_observations.append(
            "No transactions have been recorded in the "
            "available analysis period."
        )

    # -----------------------------------------------------
    # 8. Data quality and sufficiency
    # -----------------------------------------------------

    observed_months = {
        row.month
        for row in aggregates
        if row.transaction_count > 0
    }
    

    completed_months_with_data = sum(
        1
        for month in historical_months
        if month in observed_months
    )

    available_months = len(observed_months)

    has_income_records = (
        db.session.query(Transaction.id)
        .filter(
            Transaction.user_id == user_id,
            Transaction.type == "Income",
            Transaction.date <= today,
        )
        .first()
        is not None
    )

    has_historical_comparison = (
        completed_months_with_data > 0
    )

    if completed_months_with_data >= 3:
        data_sufficiency = "high"

    elif completed_months_with_data >= 1:
        data_sufficiency = "medium"

    else:
        data_sufficiency = "low"

    data_quality = {
        "available_months": available_months,
        "completed_months_analyzed": 6,
        "completed_months_with_transaction_data": (
            completed_months_with_data
        ),
        "current_month_is_complete": False,
        "has_income_records_to_date": has_income_records,
        "has_historical_comparison": (
            has_historical_comparison
        ),
        "data_sufficiency": data_sufficiency,
        "future_dated_transactions_excluded": True,
    }

    # -----------------------------------------------------
    # Final context
    # -----------------------------------------------------

    financial_context = {
        "financial_overview": financial_overview,
        "category_analysis": category_analysis,
        "historical_trends": historical_trends,
        "budget_analysis": budget_analysis,
        "recurring_obligations": recurring_obligations,
        "financial_observations": financial_observations,
        "data_quality": data_quality,
    }

    return financial_context
