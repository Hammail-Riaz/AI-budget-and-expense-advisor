# Dashboard API – Detailed Technical Documentation

**Project:** AI Budget & Expense Advisor (SpendWise)  
**Module:** Dashboard  
**HTTP Method:** GET  
**Authentication:** JWT Required  
**Purpose:** Retrieve a comprehensive financial overview of the authenticated user's account for a selected month and year.

---

# 1. Overview

The Dashboard API provides a consolidated view of a user's financial activities and budget performance.

Instead of requiring the frontend to make separate requests for income, expenses, budgets, transactions, categories, and recurring bills, this endpoint collects the relevant information and returns it in a single structured response.

The dashboard is designed to help users understand their financial position at a glance.

It provides:

1. Monthly financial summary.
2. Spending insights.
3. Category-wise expense breakdown.
4. Category budget performance.
5. Six-month financial trend.
6. Recurring bills overview.
7. Upcoming recurring bill records.
8. Recent transaction history.

The endpoint also supports optional month and year parameters, allowing users to view historical financial statistics.

## Main design principle

The dashboard distinguishes between two types of financial information:

- **Actual financial activity:** Income and expense transactions that have already been recorded.
- **Scheduled financial obligations:** Recurring bills that are expected to be paid in the future or are currently due or overdue.

Recurring bills are not automatically treated as actual expenses. They only affect transaction-based financial statistics when a payment is recorded as a transaction.

This distinction keeps the dashboard's financial calculations accurate.

---

# 2. Endpoint Information

| Property | Value |
|---|---|
| Endpoint | Dashboard blueprint route |
| HTTP Method | GET |
| Authentication | Required |
| Content-Type | application/json |
| Request Body | Not required |
| Query Parameters | month, year |
| Success Status | 200 OK |
| Validation Error | 400 Bad Request |
| Database Error | 500 Internal Server Error |
| Unexpected Error | 500 Internal Server Error |

**URL note:** The blueprint defines an empty route (`""`). The final URL depends on the prefix used when registering the blueprint in the Flask application. For example, if registered with `/api/dashboard`, the effective endpoint is `GET /api/dashboard`.

---

# 3. Authentication

The endpoint is protected using Flask-JWT-Extended.

```python
@dashboard_bp.route("", methods=["GET"])
@jwt_required()
def get_dashboard():
```

The `@jwt_required()` decorator ensures that only authenticated users can access dashboard statistics.

The authenticated user's ID is retrieved from the JWT:

```python
user_id = int(get_jwt_identity())
```

This ID is passed to the dashboard service:

```python
statistics = get_dashboard_statistics(
    user_id=user_id,
    month=month,
    year=year
)
```

## Why is user_id retrieved from JWT?

The dashboard contains private financial information, so users must only access their own records.

The API does not accept `user_id` as a query parameter or request-body field.

Instead, it identifies the user through the authenticated JWT.

All relevant database queries are scoped to this authenticated user.

This prevents one user from accessing another user's financial information by changing a request parameter.

## Authorization header

The frontend must send the JWT access token in the Authorization header.

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

---

# 4. Query Parameters

The dashboard supports two optional query parameters.

| Parameter | Type | Required | Description |
|---|---|---|---|
| month | Integer | No | Month whose financial statistics should be retrieved |
| year | Integer | No | Year whose financial statistics should be retrieved |

## Month validation

The month must be between 1 and 12.

```python
if month is not None and not 1 <= month <= 12:
```

Valid values:

- 1 = January
- 2 = February
- 3 = March
- 4 = April
- 5 = May
- 6 = June
- 7 = July
- 8 = August
- 9 = September
- 10 = October
- 11 = November
- 12 = December

Any value outside this range returns a 400 Bad Request response.

## Year validation

The accepted year range is 2020–2100.

```python
if year is not None and not 2020 <= year <= 2100:
```

A year outside this range returns a 400 Bad Request response.

## Default behavior

If the frontend does not provide a month or year, the service uses the current date.

```python
today = date.today()

selected_month = month if month is not None else today.month
selected_year = year if year is not None else today.year
```

The month and year are handled independently.

Examples:

| Request | Behavior |
|---|---|
| No parameters | Current month and current year |
| month=11 | November of the current year |
| year=2025 | Current month of 2025 |
| month=12&year=2025 | December 2025 |

## Example requests

Retrieve the current dashboard:

```http
GET /api/dashboard
```

Retrieve December 2026:

```http
GET /api/dashboard?month=12&year=2026
```

Retrieve November 2026:

```http
GET /api/dashboard?month=11&year=2026
```

Retrieve January 2025:

```http
GET /api/dashboard?month=1&year=2025
```

No request body is required because this is a GET endpoint.

---

# 5. Internal Architecture and Data Flow

The dashboard follows the existing Flask blueprint and service-layer architecture.

The blueprint is responsible for:

- Receiving HTTP requests.
- Checking authentication.
- Reading query parameters.
- Validating month and year.
- Calling the dashboard service.
- Returning JSON responses.
- Handling exceptions.

The dashboard service is responsible for:

- Retrieving financial records.
- Performing database aggregations.
- Calculating financial statistics.
- Preparing the response structure.

The endpoint uses these existing models:

| Model | Purpose |
|---|---|
| User | Identifies the authenticated user |
| Transaction | Stores income and expense records |
| Budget | Stores the overall monthly budget |
| CategoryBudget | Stores individual category budget limits |
| RecurringBill | Stores scheduled recurring bills |

The recurring-bill service is also reused for retrieving active bills and calculating their statuses.

## Overall data flow

1. Frontend sends an authenticated GET request.
2. Flask verifies the JWT.
3. Blueprint retrieves the authenticated user's ID.
4. Blueprint reads and validates the optional month and year.
5. Blueprint calls `get_dashboard_statistics()`.
6. Dashboard service calculates monthly income and expenses.
7. Service retrieves the overall monthly budget.
8. Service calculates category breakdown and spending insights.
9. Service calculates category budget performance.
10. Service calculates the six-month trend.
11. Service retrieves active recurring bills and calculates their summary.
12. Service retrieves the latest five transactions.
13. Service returns the consolidated dashboard object.
14. Blueprint wraps the result in a success response.

---

# 6. Date Range Calculation

The dashboard uses a helper function to calculate the selected month's date range.

```python
def get_month_date_range(year, month):

    start_date = date(year, month, 1)

    if month == 12:
        next_month = date(year + 1, 1, 1)
    else:
        next_month = date(year, month + 1, 1)

    return start_date, next_month
```

This function returns two dates:

- `start_date`: First day of the selected month.
- `next_month`: First day of the following month.

For December 2026:

```python
start_date = date(2026, 12, 1)
next_month = date(2027, 1, 1)
```

The transaction queries use:

```python
Transaction.date >= start_date
Transaction.date < next_month
```

This is a half-open date interval:

`[start_date, next_month)`

It includes every day of the selected month without needing to calculate whether the month has 28, 29, 30, or 31 days.

It also handles the December-to-January year transition correctly.

**Important:** This date range is used for selected-month financial calculations. It is not automatically applied to recent transactions or recurring bills.

---

# 7. Dashboard Response Structure

The successful response follows this structure:

```json
{
    "success": true,
    "message": "Dashboard statistics retrieved successfully",
    "dashboard": {
        "period": {},
        "summary": {},
        "spending_insights": {},
        "category_breakdown": [],
        "category_budget_performance": [],
        "six_month_trend": [],
        "upcoming_recurring": [],
        "recurring_summary": {},
        "recent_transactions": []
    }
}
```

The `dashboard` object contains all financial information required by the frontend.

The following sections explain each property in detail.

---

# 8. Period

```json
{
    "period": {
        "month": 12,
        "year": 2026
    }
}
```

The period identifies which month and year were used for the selected-month calculations.

| Field | Type | Description |
|---|---|---|
| month | Integer | Selected month |
| year | Integer | Selected year |

The frontend can use these values to display the currently selected reporting period.

This is particularly useful when users navigate between historical months.

---

# 9. Summary

The `summary` object contains the main financial figures for the selected month.

Example:

```json
{
    "summary": {
        "total_income": "0.00",
        "total_expenses": "4250.00",
        "net_balance": "-4250.00",
        "monthly_budget": "25000.00",
        "remaining_budget": "20750.00",
        "budget_utilization_percent": 17.0
    }
}
```

## 9.1 total_income

**Type:** Decimal represented as a string.

Represents the total income transactions recorded during the selected month.

Calculation:

\[
\text{Total Income} = \sum \text{Income Transactions}
\]

Database conditions:

- Transaction belongs to the authenticated user.
- Transaction type is `Income`.
- Transaction date is within the selected month.

## 9.2 total_expenses

**Type:** Decimal represented as a string.

Represents the total expense transactions recorded during the selected month.

Calculation:

\[
\text{Total Expenses} = \sum \text{Expense Transactions}
\]

Database conditions:

- Transaction belongs to the authenticated user.
- Transaction type is `Expense`.
- Transaction date is within the selected month.

Recurring bill records are not added directly to this value.

Only actual expense transactions affect this calculation.

## 9.3 net_balance

**Type:** Decimal represented as a string.

Represents the difference between income and expenses during the selected month.

Calculation:

\[
\text{Net Balance} =
\text{Total Income} - \text{Total Expenses}
\]

Interpretation:

- Positive value: Income exceeds expenses.
- Negative value: Expenses exceed income.
- Zero: Income and expenses are equal.

This is a monthly net balance, not the user's complete bank or wallet balance.

## 9.4 monthly_budget

**Type:** Decimal string or null.

Represents the overall monthly budget configured for the authenticated user.

The service retrieves the budget using:

- user_id
- selected month
- selected year

If no budget exists, the value is `null`.

## 9.5 remaining_budget

**Type:** Decimal string or null.

Represents the difference between the overall monthly budget and actual monthly expenses.

Calculation:

\[
\text{Remaining Budget} =
\text{Monthly Budget} - \text{Total Expenses}
\]

Example:

\[
25000 - 4250 = 20750
\]

If expenses exceed the monthly budget, the remaining budget becomes negative.

A negative value indicates that the user has exceeded the configured budget.

If no overall monthly budget exists, the value is `null`.

## 9.6 budget_utilization_percent

**Type:** Float or null.

Represents the percentage of the overall monthly budget already consumed by actual expenses.

Calculation:

\[
\text{Budget Utilization} =
\frac{\text{Total Expenses}}{\text{Monthly Budget}}
\times 100
\]

Example:

\[
\frac{4250}{25000} \times 100 = 17\%
\]

The calculation is rounded to two decimal places using `ROUND_HALF_UP`.

If no monthly budget exists, the result is `null`.

Utilization can exceed 100% when the user exceeds the budget.

### Why are monetary values returned as strings?

Most monetary values are calculated using Python's `Decimal` type.

The service converts them to formatted strings, usually with two decimal places.

For example:

```json
{
    "total_expenses": "4250.00"
}
```

This avoids losing decimal precision through floating-point serialization.

The frontend should format these values for display using the appropriate currency and locale.

---

# 10. Spending Insights

The `spending_insights` object provides additional interpretation of the user's expense transactions.

Instead of displaying only totals, it identifies important characteristics of the user's spending.

Example:

```json
{
    "spending_insights": {
        "highest_expense": {
            "id": 2,
            "amount": "1500.00",
            "category": "Transport",
            "description": "Lunch",
            "date": "2026-12-20"
        },
        "lowest_expense": {
            "id": 3,
            "amount": "1250.00",
            "category": "Food",
            "description": "Grocerys",
            "date": "2026-12-20"
        },
        "average_expense": "1416.67",
        "expense_transaction_count": 3,
        "highest_spending_category": "Food"
    }
}
```

All spending insights are calculated from expense transactions belonging to the authenticated user and falling within the selected month.

## 10.1 highest_expense

**Type:** Object or null.

Identifies the largest individual expense transaction in the selected month.

It contains:

| Field | Type | Description |
|---|---|---|
| id | Integer | Transaction ID |
| amount | Decimal string | Transaction amount |
| category | String | Expense category |
| description | String or null | Transaction description |
| date | String | Transaction date in ISO format |

The service orders matching expense transactions by:

1. Amount descending.
2. Transaction date descending.
3. Transaction ID descending.

The first matching record is selected.

The additional ordering makes the result deterministic when multiple transactions have the same amount.

If no expense transactions exist, the result is `null`.

## 10.2 lowest_expense

**Type:** Object or null.

Identifies the smallest individual expense transaction in the selected month.

The service orders transactions by:

1. Amount ascending.
2. Transaction date descending.
3. Transaction ID descending.

The first matching record is selected.

If no expense transactions exist, the result is `null`.

## 10.3 average_expense

**Type:** Decimal string.

Represents the average amount spent per expense transaction.

Calculation:

\[
\text{Average Expense} =
\frac{\text{Total Expenses}}
{\text{Expense Transaction Count}}
\]

Example:

Transactions:

- Rs. 1,500
- Rs. 1,500
- Rs. 1,250

Total:

\[
1500 + 1500 + 1250 = 4250
\]

Average:

\[
\frac{4250}{3} = 1416.67
\]

The result is rounded to two decimal places.

If there are no expense transactions, the average is:

```json
{
    "average_expense": "0.00"
}
```

This prevents division by zero.

**Important:** This is an average per transaction, not an average per day.

## 10.4 expense_transaction_count

**Type:** Integer.

Represents the number of expense transactions recorded during the selected month.

Income transactions are excluded.

This value helps the frontend display how many individual expense records contributed to the financial calculations.

## 10.5 highest_spending_category

**Type:** String or null.

Identifies the category with the highest total spending.

It uses the already calculated category aggregation.

Since category results are ordered by total expense descending, the first category is the highest-spending category.

If no expense categories exist, the value is `null`.

---

# 11. Enhanced Category Breakdown

The `category_breakdown` array provides a category-wise view of the user's expenses.

Example:

```json
{
    "category_breakdown": [
        {
            "category": "Food",
            "total": "2750.00",
            "percentage": 64.71,
            "transaction_count": 2
        },
        {
            "category": "Transport",
            "total": "1500.00",
            "percentage": 35.29,
            "transaction_count": 1
        }
    ]
}
```

Each object contains:

| Field | Type | Description |
|---|---|---|
| category | String | Expense category |
| total | Decimal string | Total amount spent in the category |
| percentage | Float | Category's share of total expenses |
| transaction_count | Integer | Number of expense transactions in the category |

## 11.1 Category aggregation

The service groups expense transactions by category.

Conceptually:

```sql
SELECT
    category,
    SUM(amount),
    COUNT(id)
FROM transactions
WHERE user_id = authenticated_user
  AND type = 'Expense'
  AND date >= selected_month_start
  AND date < next_month_start
GROUP BY category
ORDER BY SUM(amount) DESC;
```

This allows the backend to retrieve the total spending and transaction count for every category in a single aggregation query.

## 11.2 total

Represents the total amount spent in a particular category.

Calculation:

\[
\text{Category Total} =
\sum \text{Expenses in Category}
\]

## 11.3 percentage

Represents the percentage of the user's total monthly expenses belonging to a particular category.

Calculation:

\[
\text{Category Percentage} =
\frac{\text{Category Total}}{\text{Total Expenses}}
\times 100
\]

Example:

Food:

\[
\frac{2750}{4250} \times 100 = 64.71\%
\]

Transport:

\[
\frac{1500}{4250} \times 100 = 35.29\%
\]

The percentage is rounded to two decimal places.

If total expenses are zero, the percentage is set to `0.00`.

## 11.4 transaction_count

Counts how many expense transactions belong to the category.

This allows the frontend to display both the financial contribution and transaction frequency of each category.

## Why is category breakdown important?

It helps users understand where their money is going.

The frontend can use this information for:

- Donut charts.
- Pie charts.
- Horizontal bar charts.
- Category comparison cards.
- Spending distribution indicators.

The categories are ordered from highest total spending to lowest.

---

# 12. Category Budget Performance

The `category_budget_performance` array compares actual category spending with the user's configured category budget limits.

Example:

```json
{
    "category_budget_performance": [
        {
            "category": "Food",
            "spent": "2750.00",
            "limit": "8000.00",
            "remaining": "5250.00",
            "utilization_percent": 34.38,
            "transaction_count": 2
        },
        {
            "category": "Transport",
            "spent": "1500.00",
            "limit": "5000.00",
            "remaining": "3500.00",
            "utilization_percent": 30.0,
            "transaction_count": 1
        }
    ]
}
```

The service retrieves category budget records using:

- authenticated user ID
- selected month
- selected year

Only categories with configured category budgets appear in this array.

## 12.1 category

**Type:** String.

Identifies the category to which the budget belongs.

## 12.2 spent

**Type:** Decimal string.

Represents the actual expense transactions recorded in that category during the selected month.

The service reuses the category totals already retrieved for `category_breakdown`.

This avoids performing another expense aggregation query for every category budget.

If a category budget exists but there are no expense transactions for that category, its spending is:

```json
{
    "spent": "0.00"
}
```

## 12.3 limit

**Type:** Decimal string.

Represents the configured spending limit for that category.

It comes from the `CategoryBudget.limit_amount` field.

## 12.4 remaining

**Type:** Decimal string.

Represents how much budget remains in the category.

Calculation:

\[
\text{Category Remaining} =
\text{Category Limit} - \text{Category Spending}
\]

Example:

\[
8000 - 2750 = 5250
\]

If spending exceeds the limit, the remaining value becomes negative.

This is intentional because it communicates how much the user has exceeded the configured budget.

## 12.5 utilization_percent

**Type:** Float.

Represents the percentage of the category budget consumed by actual spending.

Calculation:

\[
\text{Category Utilization} =
\frac{\text{Category Spending}}{\text{Category Limit}}
\times 100
\]

Example:

\[
\frac{2750}{8000} \times 100 = 34.375\%
\]

Rounded result:

```json
{
    "utilization_percent": 34.38
}
```

Because category budget limits must be greater than zero according to the model constraints, division by zero is not expected for valid database records.

The percentage can exceed 100%.

## 12.6 transaction_count

**Type:** Integer.

Represents the number of expense transactions recorded in that budgeted category during the selected month.

A category budget with no matching expense transactions returns zero.

## Important behavior

The category budget performance array does not automatically include every spending category.

It only includes categories for which a category budget has been configured.

For example:

- Food has a budget and expenses: Food appears.
- Transport has a budget but no expenses: Transport appears with zero spending.
- Entertainment has expenses but no category budget: Entertainment does not appear in this array.

This is intentional because the section is specifically about budget performance, not general category spending.

The frontend should use `category_breakdown` for general spending distribution and `category_budget_performance` for budget tracking.

---

# 13. Six-Month Financial Trend

The `six_month_trend` array provides income and expense totals for six consecutive months.

Example:

```json
{
    "six_month_trend": [
        {
            "month": 7,
            "year": 2026,
            "total_income": "0.00",
            "total_expenses": "0.00"
        },
        {
            "month": 8,
            "year": 2026,
            "total_income": "0.00",
            "total_expenses": "0.00"
        },
        {
            "month": 9,
            "year": 2026,
            "total_income": "0.00",
            "total_expenses": "0.00"
        },
        {
            "month": 10,
            "year": 2026,
            "total_income": "0.00",
            "total_expenses": "0.00"
        },
        {
            "month": 11,
            "year": 2026,
            "total_income": "0.00",
            "total_expenses": "0.00"
        },
        {
            "month": 12,
            "year": 2026,
            "total_income": "0.00",
            "total_expenses": "4250.00"
        }
    ]
}
```

Each object contains:

| Field | Type | Description |
|---|---|---|
| month | Integer | Month number |
| year | Integer | Calendar year |
| total_income | Decimal string | Total income for that month |
| total_expenses | Decimal string | Total expenses for that month |

## Calculation logic

The selected month is used as the final month of the six-month reporting period.

The service loops through six consecutive months:

```python
for offset in range(5, -1, -1):
```

It calculates the month and year for each iteration.

The calculation also handles year transitions.

For example, if the selected month is March 2027, the trend covers:

- October 2026
- November 2026
- December 2026
- January 2027
- February 2027
- March 2027

For every month, the service performs separate income and expense aggregations.

If a month has no transactions, its totals are returned as `"0.00"`.

## Frontend usage

The frontend can use this array to display:

- Monthly income and expense line charts.
- Comparative bar charts.
- Financial activity over time.

The months are already ordered chronologically.

---

# 14. Upcoming Recurring Bills

The `upcoming_recurring` array contains individual active recurring bill records.

Example:

```json
{
    "upcoming_recurring": [
        {
            "id": 3,
            "description": "Netflix Subscription",
            "category": "Entertainment",
            "amount": "1200.00",
            "frequency": "monthly",
            "next_due_date": "2026-12-20",
            "status": "upcoming"
        }
    ]
}
```

Each object contains:

| Field | Type | Description |
|---|---|---|
| id | Integer | Recurring bill ID |
| description | String | Bill description |
| category | String | Expense category |
| amount | Decimal string | Scheduled bill amount |
| frequency | String | weekly, monthly, or yearly |
| next_due_date | String | Next scheduled due date |
| status | String | Dynamically calculated bill status |

## Data retrieval

The dashboard reuses the existing recurring-bill service:

```python
recurring_bills = get_recurring_bills(
    user_id=user_id,
    is_active=True
)
```

This ensures:

- Only the authenticated user's bills are retrieved.
- Paused bills are excluded.
- Bills are ordered by next due date.
- Existing recurring-bill retrieval logic is reused.

## Status calculation

The dashboard uses the existing `get_bill_status()` function.

Possible statuses:

| Status | Meaning |
|---|---|
| upcoming | Bill is active and its due date is in the future |
| due | Bill is active and its due date is today |
| overdue | Bill is active and its due date is before today |
| paused | Bill is inactive |

The dashboard only retrieves active bills, so paused bills do not appear in this array.

The status is calculated dynamically using the current date.

The dashboard passes the same `today` value to the status function so the bill list and recurring summary use a consistent date during one request.

## Important distinction

An overdue status means that the scheduled due date has passed.

It does not independently prove that the user has failed to pay the bill.

Payment confirmation and transaction linking are handled by the recurring-bill payment functionality.

Also, the name `upcoming_recurring` is retained for compatibility with the existing dashboard response. The array can contain upcoming, due, and overdue active bills.

There is no seven-day or thirty-day cutoff in the current implementation. All active bills are included.

---

# 15. Recurring Bills Summary

The `recurring_summary` object provides aggregated information about active recurring bills.

Example:

```json
{
    "recurring_summary": {
        "active_count": 4,
        "upcoming_count": 2,
        "due_count": 1,
        "overdue_count": 1,
        "total_scheduled_amount": "4800.00"
    }
}
```

## 15.1 active_count

**Type:** Integer.

Represents the number of active recurring bills belonging to the authenticated user.

Paused bills are excluded.

## 15.2 upcoming_count

**Type:** Integer.

Counts active bills whose next due date is after today.

## 15.3 due_count

**Type:** Integer.

Counts active bills whose next due date equals today.

## 15.4 overdue_count

**Type:** Integer.

Counts active bills whose next due date is before today.

## 15.5 total_scheduled_amount

**Type:** Decimal string.

Represents the sum of the scheduled amounts of all active recurring bills.

Calculation:

\[
\text{Total Scheduled Amount} =
\sum \text{Active Bill Amounts}
\]

Example:

- Netflix: Rs. 1,200
- Spotify: Rs. 1,200
- Grocery subscription: Rs. 1,200
- Bus service: Rs. 1,200

Total:

\[
1200 + 1200 + 1200 + 1200 = 4800
\]

**Important:** This is not a monthly recurring expense estimate.

The sum includes all active bills regardless of whether their frequency is weekly, monthly, or yearly.

It represents the sum of their next scheduled occurrence amounts.

It must not be added to actual expenses or deducted from the user's balance.

## Why have both recurring sections?

`upcoming_recurring` gives the frontend individual bill information.

`recurring_summary` gives the frontend aggregated counts and totals.

This allows the frontend to display a compact recurring-bills overview while also providing a detailed list.

---

# 16. Recent Transactions

The `recent_transactions` array returns the five most recent transactions belonging to the authenticated user.

Example:

```json
{
    "recent_transactions": [
        {
            "id": 3,
            "amount": "1250.00",
            "category": "Food",
            "type": "Expense",
            "description": "Grocerys",
            "date": "2026-12-20"
        },
        {
            "id": 2,
            "amount": "1500.00",
            "category": "Transport",
            "type": "Expense",
            "description": "Lunch",
            "date": "2026-12-20"
        }
    ]
}
```

Each object contains:

| Field | Type | Description |
|---|---|---|
| id | Integer | Transaction ID |
| amount | Decimal string | Transaction amount |
| category | String | Transaction category |
| type | String | Income or Expense |
| description | String or null | Transaction description |
| date | String | Transaction date |

## Retrieval logic

The service retrieves transactions using:

```python
recent_records = Transaction.query.filter_by(
    user_id=user_id
).order_by(
    Transaction.date.desc(),
    Transaction.id.desc()
).limit(5).all()
```

The records are ordered by:

1. Transaction date descending.
2. Transaction ID descending.

The ID provides a deterministic ordering when multiple transactions share the same date.

The query does not filter by the selected month.

This means the recent transaction section always displays the latest five transactions across the user's entire transaction history.

This is intentional because recent activity should remain useful even when a user selects an older reporting month.

---

# 17. Complete Response Example

The following is an illustrative successful response showing all dashboard sections together.

Actual values depend on the authenticated user's database records and the selected reporting period.

```json
{
    "success": true,
    "message": "Dashboard statistics retrieved successfully",
    "dashboard": {
        "period": {
            "month": 12,
            "year": 2026
        },
        "summary": {
            "total_income": "0.00",
            "total_expenses": "4250.00",
            "net_balance": "-4250.00",
            "monthly_budget": "25000.00",
            "remaining_budget": "20750.00",
            "budget_utilization_percent": 17.0
        },
        "spending_insights": {
            "highest_expense": {
                "id": 2,
                "amount": "1500.00",
                "category": "Transport",
                "description": "Lunch",
                "date": "2026-12-20"
            },
            "lowest_expense": {
                "id": 3,
                "amount": "1250.00",
                "category": "Food",
                "description": "Grocerys",
                "date": "2026-12-20"
            },
            "average_expense": "1416.67",
            "expense_transaction_count": 3,
            "highest_spending_category": "Food"
        },
        "category_breakdown": [
            {
                "category": "Food",
                "total": "2750.00",
                "percentage": 64.71,
                "transaction_count": 2
            },
            {
                "category": "Transport",
                "total": "1500.00",
                "percentage": 35.29,
                "transaction_count": 1
            }
        ],
        "category_budget_performance": [
            {
                "category": "Food",
                "spent": "2750.00",
                "limit": "8000.00",
                "remaining": "5250.00",
                "utilization_percent": 34.38,
                "transaction_count": 2
            },
            {
                "category": "Transport",
                "spent": "1500.00",
                "limit": "5000.00",
                "remaining": "3500.00",
                "utilization_percent": 30.0,
                "transaction_count": 1
            }
        ],
        "six_month_trend": [
            {
                "month": 7,
                "year": 2026,
                "total_income": "0.00",
                "total_expenses": "0.00"
            },
            {
                "month": 8,
                "year": 2026,
                "total_income": "0.00",
                "total_expenses": "0.00"
            },
            {
                "month": 9,
                "year": 2026,
                "total_income": "0.00",
                "total_expenses": "0.00"
            },
            {
                "month": 10,
                "year": 2026,
                "total_income": "0.00",
                "total_expenses": "0.00"
            },
            {
                "month": 11,
                "year": 2026,
                "total_income": "0.00",
                "total_expenses": "0.00"
            },
            {
                "month": 12,
                "year": 2026,
                "total_income": "0.00",
                "total_expenses": "4250.00"
            }
        ],
        "upcoming_recurring": [
            {
                "id": 3,
                "description": "Netflix Subscription",
                "category": "Entertainment",
                "amount": "1200.00",
                "frequency": "monthly",
                "next_due_date": "2026-12-20",
                "status": "upcoming"
            }
        ],
        "recurring_summary": {
            "active_count": 4,
            "upcoming_count": 2,
            "due_count": 1,
            "overdue_count": 1,
            "total_scheduled_amount": "4800.00"
        },
        "recent_transactions": [
            {
                "id": 3,
                "amount": "1250.00",
                "category": "Food",
                "type": "Expense",
                "description": "Grocerys",
                "date": "2026-12-20"
            }
        ]
    }
}
```

Note: The sample values are illustrative and are not intended to represent a single verified database snapshot.

---

# 18. Error Handling

The blueprint handles request validation and server-side exceptions.

## 18.1 Invalid month or year format

**HTTP Status:** 400 Bad Request

Occurs when the frontend sends a month or year that cannot be converted into an integer.

Example request:

```http
GET /api/dashboard?month=abc&year=2026
```

Response:

```json
{
    "success": false,
    "message": "Month and year must be valid integers"
}
```

## 18.2 Invalid month range

**HTTP Status:** 400 Bad Request

Occurs when the month is outside the range 1–12.

Example:

```http
GET /api/dashboard?month=13&year=2026
```

Response:

```json
{
    "success": false,
    "message": "Month must be between 1 and 12"
}
```

## 18.3 Invalid year range

**HTTP Status:** 400 Bad Request

Occurs when the year is outside the supported range of 2020–2100.

Example:

```http
GET /api/dashboard?month=12&year=2010
```

Response:

```json
{
    "success": false,
    "message": "Year must be between 2020 and 2100"
}
```

## 18.4 Missing or invalid authentication

**HTTP Status:** Normally 401 Unauthorized for missing, expired, or invalid JWT credentials.

The request is rejected by the `@jwt_required()` decorator before the dashboard service runs.

The precise JSON error structure depends on the Flask-JWT-Extended error handlers configured in the application.

Example of a typical response:

```json
{
    "msg": "Missing Authorization Header"
}
```

The above is illustrative; the exact message depends on the authentication error.

## 18.5 Database error

**HTTP Status:** 500 Internal Server Error

Occurs when a SQLAlchemy database operation raises `SQLAlchemyError`.

The exception is logged:

```python
current_app.logger.exception(
    "Database error while retrieving dashboard statistics"
)
```

Response:

```json
{
    "success": false,
    "message": "Database error while retrieving dashboard statistics"
}
```

The detailed exception is recorded in the server logs rather than exposed to the frontend.

## 18.6 Unexpected server error

**HTTP Status:** 500 Internal Server Error

Handles unexpected exceptions that are not already caught by the database exception handler.

Response:

```json
{
    "success": false,
    "message": "An unexpected server error occurred"
}
```

The exception is logged for debugging:

```python
current_app.logger.exception(
    "Unexpected error retrieving dashboard statistics"
)
```

## Error response summary

| Error | HTTP Status | Message |
|---|---:|---|
| Invalid month/year format | 400 | Month and year must be valid integers |
| Month outside range | 400 | Month must be between 1 and 12 |
| Year outside range | 400 | Year must be between 2020 and 2100 |
| Missing/invalid JWT | Normally 401 | Authentication error from JWT handler |
| Database failure | 500 | Database error while retrieving dashboard statistics |
| Unexpected exception | 500 | An unexpected server error occurred |

The frontend should check the HTTP status and the `success` field before attempting to render the dashboard data.

---

# 19. Frontend Integration Guide

The dashboard endpoint is designed to provide the frontend with all the necessary information in a single request.

The frontend should not need to calculate financial totals or category percentages independently.

## Suggested frontend mapping

| Dashboard field | Suggested UI component |
|---|---|
| summary | Financial summary cards |
| spending_insights | Spending insight cards |
| category_breakdown | Donut chart or category list |
| category_budget_performance | Budget progress bars |
| six_month_trend | Income/expense line or bar chart |
| upcoming_recurring | Upcoming bills list |
| recurring_summary | Recurring bills summary cards |
| recent_transactions | Recent transaction table or list |
| period | Month/year selector |

## 19.1 Summary cards

Use these fields:

- `total_income`
- `total_expenses`
- `net_balance`
- `remaining_budget`
- `budget_utilization_percent`

These are the primary figures users should see when opening the dashboard.

## 19.2 Spending insights

Display:

- Highest expense.
- Lowest expense.
- Average expense.
- Highest spending category.
- Number of expense transactions.

If `highest_expense` or `lowest_expense` is `null`, display an appropriate empty state instead of trying to access object properties.

## 19.3 Category charts

Use:

- `category`
- `total`
- `percentage`
- `transaction_count`

The `percentage` field can directly determine the relative size of each category in a donut or pie chart.

## 19.4 Category budget progress

Use:

- `spent`
- `limit`
- `remaining`
- `utilization_percent`

The frontend can visually indicate:

- Spending below the limit.
- Spending approaching the limit.
- Spending exceeding the limit.

Do not assume utilization is always between 0 and 100.

## 19.5 Recurring bills

Use `recurring_summary` for aggregate information and `upcoming_recurring` for individual bills.

The frontend should distinguish between:

- Upcoming.
- Due today.
- Overdue.

It should not label an overdue bill as confirmed unpaid unless payment records or another payment-confirmation mechanism establish that fact.

## 19.6 Empty states

The API can legitimately return empty arrays or zero values.

Examples:

```json
{
    "category_breakdown": [],
    "category_budget_performance": [],
    "upcoming_recurring": [],
    "recent_transactions": []
}
```

The frontend should display appropriate empty states rather than treating these responses as errors.

Other examples:

- No overall monthly budget: `monthly_budget` is `null`.
- No expenses: highest and lowest expenses are `null`.
- No expenses: average expense is `"0.00"`.
- No category budgets: `category_budget_performance` is an empty array.
- No active recurring bills: recurring counts are zero and scheduled amount is `"0.00"`.

## 19.7 Monetary formatting

The API returns most monetary values as strings.

The frontend should convert them to numeric values only when performing presentation calculations, and use suitable currency formatting when displaying them.

For example, the frontend may display:

```text
4250.00 → Rs. 4,250.00
```

The backend remains responsible for authoritative financial calculations.

---

# 20. Important Business Rules

These rules should be preserved when modifying or extending the dashboard.

### Rule 1: User isolation

All dashboard records must belong to the authenticated user.

Never accept a user ID from frontend query parameters to determine whose financial data should be retrieved.

### Rule 2: Actual transactions determine financial totals

Income and expenses are calculated from the `Transaction` table.

Recurring bill records do not directly change these figures.

### Rule 3: Monthly financial calculations use the selected period

The selected month and year determine the date range for:

- Income.
- Expenses.
- Overall budget.
- Category breakdown.
- Spending insights.
- Category budget performance.

### Rule 4: Recent transactions are independent of the selected month

The latest five transactions are retrieved across the user's transaction history.

### Rule 5: Six-month trend ends at the selected month

It is not necessarily the current six months.

If the user selects an older month, the trend is calculated relative to that month.

### Rule 6: Category breakdown includes categories with expenses

Categories with no expense transactions do not appear in the category breakdown.

### Rule 7: Category budget performance includes configured category budgets

A category without a configured category budget does not appear in that section, even if the user has spent money in it.

### Rule 8: Recurring bill statuses are calculated dynamically

Statuses depend on the current date and the bill's active state.

### Rule 9: Scheduled bill amounts are not actual expenses

The recurring summary is separate from the transaction-based summary.

### Rule 10: Decimal precision should be preserved

Continue using `Decimal` for monetary calculations rather than relying on binary floating-point arithmetic.

---

# 21. Current Implementation Limitations and Considerations

The following are important characteristics of the current implementation.

1. **No daily spending array:** The endpoint currently provides a six-month trend, but not a day-by-day spending chart.

2. **No month-over-month comparison object:** The frontend can compare trend entries if needed, but the backend does not currently provide a dedicated comparison section.

3. **No AI-generated financial advice:** The dashboard provides deterministic statistics. AI-generated recommendations belong in the separate AI service.

4. **No monthly normalization of recurring bills:** `total_scheduled_amount` adds all active bill amounts without converting weekly, monthly, and yearly frequencies into a common monthly equivalent.

5. **No seven-day filter on recurring bills:** Every active recurring bill is returned, including those due much later.

6. **No payment verification from overdue status alone:** The recurring bill status does not independently prove that payment was missed.

7. **No historical snapshot:** The dashboard calculates results from the current database records. If a transaction is edited or deleted later, historical dashboard figures may change.

8. **No pagination for dashboard collections:** The recurring bill list is returned without pagination, and recent transactions are limited to five records.

9. **No future-date exclusion:** The selected-month transaction calculations use the entire calendar month. They do not automatically exclude transactions dated later than today. The current implementation assumes recorded transaction dates are valid.

10. **No currency conversion:** Amounts are returned in the application's configured currency context. The dashboard does not convert between currencies.

These limitations are not necessarily problems. They describe the current scope of the endpoint and help prevent frontend developers from assuming functionality that has not been implemented.

---

# 22. Database Query and Performance Considerations

The dashboard uses SQLAlchemy queries to aggregate and retrieve the required records.

The implementation reuses category aggregation results for both category breakdown and category budget performance.

This avoids repeating the same category calculations for each category budget.

However, the endpoint still performs multiple database queries:

- Income aggregation.
- Expense aggregation.
- Overall budget retrieval.
- Category aggregation.
- Expense transaction count.
- Highest expense retrieval.
- Lowest expense retrieval.
- Category budget retrieval.
- Twelve trend aggregations (income and expense for six months).
- Recurring bill retrieval.
- Recent transaction retrieval.

The dashboard is a consolidated endpoint, but it is not a single database query.

For the current project scale, this approach keeps the logic relatively clear and maintainable.

If the application grows significantly, query optimization, indexing, and aggregation consolidation can be considered separately without changing the API's external response structure.

---

# 23. Testing Checklist

The following cases should be tested before considering the dashboard endpoint complete.

## Authentication

- Request without JWT.
- Request with invalid JWT.
- Request with expired JWT.
- Request with valid JWT.

## Query parameter validation

- No parameters.
- Valid month and year.
- Month below 1.
- Month above 12.
- Year below 2020.
- Year above 2100.
- Non-integer month.
- Non-integer year.
- Only month supplied.
- Only year supplied.

## Summary

- User with income and expenses.
- User with income but no expenses.
- User with expenses but no income.
- User with no transactions.
- User with an overall monthly budget.
- User without an overall monthly budget.
- User whose expenses exceed the monthly budget.

## Spending insights

- Multiple expense transactions.
- One expense transaction.
- No expense transactions.
- Multiple transactions with the same highest amount.
- Multiple transactions with the same lowest amount.
- Transactions belonging to another user must not be included.

## Category breakdown

- Multiple expense categories.
- Multiple transactions in the same category.
- Zero expense transactions.
- Percentage calculations.
- Correct transaction counts.
- Correct descending ordering.

## Category budget performance

- Category with budget and expenses.
- Category with budget but no expenses.
- Category with expenses but no budget.
- Category exceeding its limit.
- User without category budgets.

## Six-month trend

- Transactions in all six months.
- Empty months.
- December-to-January year transition.
- Historical selected month.

## Recurring bills

- Active upcoming bills.
- Due-today bills.
- Overdue bills.
- Paused bills.
- No recurring bills.
- Bills belonging to another user.
- Multiple bills with the same due date.

## Recent transactions

- More than five transactions.
- Fewer than five transactions.
- Transactions sharing the same date.
- Recent transactions from months other than the selected month.

---

# 24. Final Summary

The Dashboard API acts as the central financial overview endpoint of the SpendWise application.

It combines transaction records, budget records, category-level statistics, and recurring bill information into one structured response.

Its main responsibilities are:

- Summarizing the user's financial activity.
- Identifying important spending patterns.
- Showing category-wise financial distribution.
- Tracking budget consumption.
- Comparing financial activity over six months.
- Displaying recurring bill obligations.
- Providing recent transaction history.

The endpoint intentionally separates actual financial activity from scheduled obligations.

This keeps the dashboard accurate while providing enough information for a frontend developer to build a meaningful financial overview.

**Maintenance principle:** When adding new dashboard statistics, reuse existing models, services, and calculations wherever possible. Keep user isolation, date-range handling, Decimal precision, and the distinction between actual transactions and scheduled recurring bills intact.

This documentation describes the current dashboard implementation and should be updated whenever the endpoint's response structure or calculation logic changes.