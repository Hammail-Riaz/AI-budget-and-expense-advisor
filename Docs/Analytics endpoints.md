
# **Retrieve Spending Analytics**

Retrieves spending analytics for the authenticated user, including category-wise expenses for the current month and monthly expense trends for the last six months.

**Endpoint:** `GET /api/analytics`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description             |
| --------------- | ------ | -------- | ----------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>` |

### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `GET`
- URL: `http://127.0.0.1:5000/api/analytics`
- In the **Auth** tab, select Bearer and provide the user's access token.
- No request body or query parameters are required.

### **Responses**

#### `200 OK`**&#x20;— Success**

Returns the authenticated user's spending analytics.

```
{
  "success": true,
  "message": "Analytics retrieved successfully",
  "analytics": {
    "category_expenses": [
      {
        "category": "Food",
        "total": 1500.0
      },
      {
        "category": "Transport",
        "total": 150.0
      },
      {
        "category": "Entertainment",
        "total": 150.0
      }
    ],
    "monthly_expenses": [
      {
        "month": 6,
        "year": 2026,
        "total": 0.0
      },
      {
        "month": 7,
        "year": 2026,
        "total": 0.0
      },
      {
        "month": 8,
        "year": 2026,
        "total": 0.0
      },
      {
        "month": 9,
        "year": 2026,
        "total": 0.0
      },
      {
        "month": 10,
        "year": 2026,
        "total": 0.0
      },
      {
        "month": 11,
        "year": 2026,
        "total": 1800.0
      }
    ]
  }
}
```

*The example illustrates the response structure. Actual values depend on the authenticated user's transactions and the current date.*

### **Response Fields**

**1.&#x20;**`category_expenses`

Contains current month's expenses grouped by category.

| Field      | Type   | Description                      |
| ---------- | ------ | -------------------------------- |
| `category` | string | Expense category.                |
| `total`    | number | Total spending in that category. |

**2.&#x20;**`monthly_expenses`

Contains expense totals for the current month and previous five months.

| Field   | Type    | Description                    |
| ------- | ------- | ------------------------------ |
| `month` | integer | Month number (1–12).           |
| `year`  | integer | Calendar year.                 |
| `total` | number  | Total expenses for that month. |

Months without expenses are included with a total of `0.0`.

#### **Error Responses**

| Status Code                 | Description                                |
| --------------------------- | ------------------------------------------ |
| `401 Unauthorized`          | Missing or expired authentication token.   |
| `422 Unprocessable Entity`  | Invalid JWT token.                         |
| `500 Internal Server Error` | Database error or unexpected server error. |

### **Important Notes**

- Only `Expense` transactions are included; income transactions are excluded.
- Category-wise expenses cover the current calendar month.
- Monthly expenses cover the current month and previous five calendar months.
- Months without expenses return `0.0`.
- Each user receives analytics based only on their own transactions.
- The response provides data suitable for pie/doughnut charts and monthly bar charts.
- No request body or query parameters are required.



Version 2 

# SpendWise — Analytics API V2
## Development & Implementation Documentation

**Module:** Analytics  
**Endpoint:** `GET /api/analytics`  
**Authentication:** JWT Required  
**Backend:** Flask, SQLAlchemy, SQLite  
**Status:** Planned — V2 Development

---

# 1. Overview

## 1.1 Purpose

The Analytics API provides detailed financial statistics and spending analysis for the authenticated user.

The current implementation provides:
- Category-wise expense totals.
- Monthly expense trends for the last six months.

Analytics V2 will extend these capabilities by introducing more comprehensive financial calculations, comparisons, and spending patterns.

The objective is to transform the existing endpoint from a basic data aggregation endpoint into a proper financial analytics service.

## 1.2 Main Objectives

The upgraded endpoint should provide:

1. Spending overview and transaction statistics.
2. Current-month versus previous-month comparison.
3. Detailed category-wise spending analysis.
4. Six-month spending trends and historical statistics.
5. Daily spending patterns.
6. Overall and category budget performance.

**Important:** Analytics V2 will focus on numerical and statistical analysis. Rule-based insights and AI-generated recommendations are not part of this implementation.

---

# 2. Endpoint Specification

## Endpoint

```http
GET /api/analytics
```

## Authentication

JWT authentication is mandatory.

```http
Authorization: Bearer <ACCESS_TOKEN>
```

## Query Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| month | Integer | No | Selected month (1–12) |
| year | Integer | No | Selected year (2020–2100) |

### Default Behavior

Both parameters are optional.

- If month is omitted, use the current month.
- If year is omitted, use the current year.
- If both are provided, analyze the specified period.

### Example Requests

Current month:

```http
GET /api/analytics
```

Specific month:

```http
GET /api/analytics?month=11&year=2026
```

December 2026:

```http
GET /api/analytics?month=12&year=2026
```

### Validation Rules

- Month must be between 1 and 12.
- Year must be between 2020 and 2100.
- Both parameters must contain valid integers.
- Invalid values must return HTTP 400.
- If only one parameter is supplied, the other uses its default value.

---

# 3. Final Response Structure

The API should follow this response structure:

```json
{
    "success": true,
    "message": "Analytics retrieved successfully",
    "analytics": {
        "period": {
            "month": 12,
            "year": 2026
        },
        "overview": {},
        "comparison": {},
        "category_analysis": [],
        "monthly_analysis": {},
        "daily_analysis": {},
        "budget_performance": {}
    }
}
```

Each section has a separate analytical responsibility.

---

# 4. Analytics Components

## 4.1 Spending Overview

### Purpose

Provides a summary of the user's spending activity during the selected month.

### Required Metrics

| Field | Type | Description |
|---|---|---|
| total_expenses | String | Total expenses during the selected month |
| total_transactions | Integer | Number of expense transactions |
| average_transaction | String | Average amount spent per expense transaction |
| largest_transaction | String or null | Highest individual expense |
| smallest_transaction | String or null | Lowest individual expense |

### Example Response

```json
{
    "overview": {
        "total_expenses": "6002.00",
        "total_transactions": 4,
        "average_transaction": "1500.50",
        "largest_transaction": "3001.00",
        "smallest_transaction": "100.00"
    }
}
```

### Calculation Rules

**Total Expenses**

Sum of all expense transactions during the selected month.

```text
Total Expenses = SUM(Expense Transactions)
```

**Total Transactions**

Count of all expense transactions during the selected month.

Income transactions must not be included.

**Average Transaction**

```text
Average = Total Expenses / Total Transactions
```

If there are no expense transactions, return `0.00`.

**Largest Transaction**

Maximum amount among the selected month's expense transactions.

**Smallest Transaction**

Minimum amount among the selected month's expense transactions.

If no expense transactions exist, both largest and smallest transactions should return `null`.

---

## 4.2 Spending Comparison

### Purpose

Compares the selected month's expenses against the immediately preceding calendar month.

This allows the application to identify whether spending has increased, decreased, or remained unchanged.

### Required Metrics

| Field | Type | Description |
|---|---|---|
| current_month_expenses | String | Expenses in selected month |
| previous_month_expenses | String | Expenses in previous calendar month |
| difference | String | Absolute monetary difference |
| percentage_change | Number or null | Percentage increase or decrease |
| trend | String | increased, decreased, or unchanged |

### Example Response

```json
{
    "comparison": {
        "current_month_expenses": "6002.00",
        "previous_month_expenses": "3200.00",
        "difference": "2802.00",
        "percentage_change": 87.56,
        "trend": "increased"
    }
}
```

### Calculation Rules

**Difference**

```text
Difference = Current Expenses - Previous Expenses
```

The difference should retain its sign.

**Percentage Change**

```text
Percentage Change =
((Current - Previous) / Previous) * 100
```

### Trend Classification

| Condition | Trend |
|---|---|
| Current > Previous | increased |
| Current < Previous | decreased |
| Current = Previous | unchanged |

### Important Edge Cases

**Previous month expenses are zero:**

Percentage change must return `null` because division by zero is undefined.

The trend can still be calculated from the actual expense values.

**Previous month expenses are zero and current month expenses are positive:**

```json
{
    "percentage_change": null,
    "trend": "increased"
}
```

**Both months have zero expenses:**

```json
{
    "percentage_change": null,
    "trend": "unchanged"
}
```

The comparison must correctly handle year boundaries.

For example, January 2027 must compare against December 2026.

---

## 4.3 Category Analysis

### Purpose

Provides detailed spending statistics for each expense category.

Unlike the existing implementation, this section should provide more than just category totals.

It should help users understand where their money is going.

### Required Metrics

| Field | Type | Description |
|---|---|---|
| category | String | Expense category |
| total_spent | String | Total amount spent in category |
| transaction_count | Integer | Number of expense transactions |
| average_transaction | String | Average transaction amount |
| percentage_of_total | Number | Percentage of total expenses |
| rank | Integer | Category spending rank |

### Example Response

```json
{
    "category_analysis": [
        {
            "category": "Food",
            "total_spent": "3001.00",
            "transaction_count": 2,
            "average_transaction": "1500.50",
            "percentage_of_total": 50.00,
            "rank": 1
        },
        {
            "category": "Transport",
            "total_spent": "3001.00",
            "transaction_count": 2,
            "average_transaction": "1500.50",
            "percentage_of_total": 50.00,
            "rank": 1
        }
    ]
}
```

### Calculation Rules

**Total Spent**

Sum of expense transactions belonging to a particular category.

**Transaction Count**

Number of expense transactions in that category.

**Average Transaction**

```text
Category Average =
Category Total / Category Transaction Count
```

**Percentage of Total**

```text
Category Percentage =
(Category Total / Total Expenses) * 100
```

If total expenses are zero, return zero percentages.

**Category Ranking**

Categories should be ranked according to their total spending in descending order.

Categories with equal spending should receive equal ranks.

### Important Business Rule

Category analysis must be transaction-centric.

All categories containing expense transactions should appear, even if the user has not created a category budget for them.

This prevents actual spending from disappearing simply because a budget was never allocated.

---

## 4.4 Monthly Analysis

### Purpose

Provides historical spending trends for the selected month and the previous five calendar months.

This section supports monthly charts and historical financial comparisons.

### Required Metrics

| Field | Type | Description |
|---|---|---|
| monthly_expenses | Array | Monthly spending records |
| total_six_months | String | Combined expenses across six months |
| average_monthly_expenses | String | Average monthly expenses |
| highest_spending_month | Object or null | Month with highest expenses |
| lowest_spending_month | Object or null | Month with lowest expenses |

### Example Response

```json
{
    "monthly_analysis": {
        "monthly_expenses": [
            {
                "month": 7,
                "year": 2026,
                "total": "0.00"
            },
            {
                "month": 8,
                "year": 2026,
                "total": "0.00"
            },
            {
                "month": 9,
                "year": 2026,
                "total": "0.00"
            },
            {
                "month": 10,
                "year": 2026,
                "total": "0.00"
            },
            {
                "month": 11,
                "year": 2026,
                "total": "3200.00"
            },
            {
                "month": 12,
                "year": 2026,
                "total": "6002.00"
            }
        ],
        "total_six_months": "9202.00",
        "average_monthly_expenses": "1533.67",
        "highest_spending_month": {
            "month": 12,
            "year": 2026,
            "total": "6002.00"
        },
        "lowest_spending_month": {
            "month": 7,
            "year": 2026,
            "total": "0.00"
        }
    }
}
```

### Calculation Rules

**Six-Month History**

The selected month must be included as the sixth and most recent period.

The previous five calendar months must also be included.

**Total Six Months**

Sum of all six monthly expense totals.

**Average Monthly Expenses**

```text
Average = Total Six-Month Expenses / 6
```

Months without transactions must still count as zero.

**Highest Spending Month**

Month with the highest expense total.

**Lowest Spending Month**

Month with the lowest expense total.

For this implementation, zero-spending months are included when finding the lowest month.

If multiple months share the same minimum or maximum, use the earliest month in chronological order.

---

## 4.5 Daily Analysis

### Purpose

Provides a breakdown of spending throughout the selected month.

This section supports daily spending charts and helps users understand their spending patterns.

### Required Metrics

| Field | Type | Description |
|---|---|---|
| daily_expenses | Array | Daily expense records |
| highest_spending_day | Object or null | Day with the highest expenses |
| average_daily_expenses | String | Average spending per calendar day |

### Example Response

```json
{
    "daily_analysis": {
        "daily_expenses": [
            {
                "date": "2026-12-01",
                "total": "1500.00"
            },
            {
                "date": "2026-12-02",
                "total": "300.00"
            },
            {
                "date": "2026-12-03",
                "total": "200.00"
            }
        ],
        "highest_spending_day": {
            "date": "2026-12-01",
            "total": "1500.00"
        },
        "average_daily_expenses": "..."
    }
}
```

### Calculation Rules

**Daily Expenses**

Group expense transactions by their transaction date.

Every calendar date in the selected month should be represented, including dates with zero expenses.

**Highest Spending Day**

Find the date with the highest total expenses.

**Average Daily Expenses**

```text
Average Daily Expenses =
Total Monthly Expenses / Number of Calendar Days
```

Use the actual number of days in the selected month, including leap-year February.

If there are no expenses, return `0.00`.

---

## 4.6 Budget Performance

### Purpose

Combines existing budget information with actual transaction spending.

This section measures how effectively the user is managing allocated budgets.

It reuses the existing budget functionality rather than duplicating budget management logic.

### Overall Budget Metrics

| Field | Type | Description |
|---|---|---|
| budget_limit | String | Monthly overall budget |
| total_spent | String | Actual monthly expenses |
| remaining | String | Amount remaining |
| utilization_percentage | Number | Percentage of budget consumed |

### Example Response

```json
{
    "budget_performance": {
        "overall": {
            "budget_limit": "250000.00",
            "total_spent": "6002.00",
            "remaining": "243998.00",
            "utilization_percentage": 2.40
        },
        "categories": [
            {
                "category": "Food",
                "budget_limit": "8000.00",
                "total_spent": "3001.00",
                "remaining": "4999.00",
                "utilization_percentage": 37.51
            }
        ]
    }
}
```

### Calculation Rules

**Remaining Budget**

```text
Remaining = Budget Limit - Total Spent
```

**Utilization Percentage**

```text
Utilization =
(Total Spent / Budget Limit) * 100
```

If the budget limit is zero or the budget does not exist, handle it without division by zero.

### Category Budget Performance

For every existing category budget, calculate:

- Budget limit.
- Total spent.
- Remaining amount.
- Utilization percentage.

### Important Rules

- A missing overall budget should return `overall: null`.
- Categories without allocated budgets should still appear in category analysis, but not in category budget performance.
- Categories with budgets but no expenses should have zero spending.
- Overspending is allowed to produce negative remaining balances.
- Utilization can exceed 100%.
- Income transactions are excluded.

### Code Reuse

The existing `budget_service.py` already contains budget retrieval and spending calculations.

We should reuse shared calculation logic where appropriate rather than implementing separate, potentially inconsistent budget calculations inside analytics.

---

# 5. Financial Calculation Rules

These rules apply throughout Analytics V2.

## 5.1 Transaction Filtering

Only transactions satisfying these conditions are included:

```python
Transaction.user_id == user_id
Transaction.type == "Expense"
```

Income transactions must never contribute to expense analytics.

## 5.2 Date Filtering

Use inclusive start dates and exclusive end dates:

```python
Transaction.date >= start_date
Transaction.date < end_date
```

Example for December 2026:

```text
Start Date: 2026-12-01
End Date:   2027-01-01
```

## 5.3 User Isolation

Every analytics query must be restricted to the authenticated user's ID.

Never expose another user's transactions or budget information.

## 5.4 Decimal Precision

Use Python's `Decimal` for monetary calculations.

Avoid unnecessary floating-point arithmetic in financial calculations.

Monetary values should be returned as strings with two decimal places.

Percentages should be numeric values rounded to two decimal places.

## 5.5 Empty Data Handling

| Situation | Expected Behavior |
|---|---|
| No expense transactions | All spending totals return zero |
| No transactions in a category | Category spending is zero where a budget record exists |
| No category budgets | Budget categories return an empty array |
| No overall budget | Overall budget performance returns null |
| No transactions in a month | Monthly total returns 0.00 |
| No transactions on a day | Daily total returns 0.00 |
| No transactions in selected month | Largest/smallest transaction return null |
| Previous month expenses are zero | Percentage change returns null |

---

# 6. Backend Architecture

We should avoid implementing all calculations inside the route function.

The route should remain responsible for HTTP-level operations, while the service handles financial calculations.

### Proposed Structure

```text
app/
│
├── blueprint/
│   ├── analytics.py
│   └── budget.py
│
├── services/
│   ├── analytics_service.py
│   ├── budget_service.py
│   └── ...
│
├── models.py
├── schemas.py
└── ...
```

### File Responsibilities

**analytics.py**

Responsibilities:

- Define `/api/analytics`.
- Apply JWT authentication.
- Read month and year parameters.
- Validate query parameters.
- Call the analytics service.
- Return standardized JSON responses.
- Handle exceptions.

**analytics_service.py**

Responsibilities:

- Retrieve selected-period transactions.
- Calculate spending overview.
- Calculate month-to-month comparison.
- Generate category analysis.
- Generate monthly statistics.
- Generate daily statistics.
- Retrieve and combine budget performance.
- Construct the final analytics response.

**budget_service.py**

Responsibilities:

- Continue handling existing budget functionality.
- Provide reusable budget calculations where appropriate.

### Important Architectural Rule

Do not create unnecessary service files or duplicate database queries.

Use SQLAlchemy aggregation functions such as:

```python
func.sum()
func.count()
func.avg()
func.max()
func.min()
```

Use `group_by()` when calculating category, monthly, or daily totals.

Retrieve data efficiently and reuse intermediate results where possible.

---

# 7. Error Handling

The endpoint should maintain consistent JSON error responses.

| HTTP Status | Meaning | Common Reason |
|---|---|---|
| 200 | OK | Analytics retrieved successfully |
| 400 | Bad Request | Invalid month or year |
| 401 | Unauthorized | Missing or expired JWT |
| 422 | Unprocessable Entity | Invalid JWT or claims |
| 500 | Internal Server Error | Database or unexpected server error |

### Example: Invalid Month

```json
{
    "success": false,
    "message": "Month must be between 1 and 12"
}
```

### Example: Invalid Year

```json
{
    "success": false,
    "message": "Year must be between 2020 and 2100"
}
```

### Example: Invalid Parameter Type

```json
{
    "success": false,
    "message": "Month and year must be valid integers"
}
```

Database exceptions and unexpected exceptions should be logged on the backend without exposing internal traceback information to API clients.

---

# 8. Testing Strategy

Every component must be tested before moving to the next development stage.

Testing will be performed using Thunder Client.

## 8.1 Endpoint and Parameter Tests

| Test Case | Expected Result |
|---|---|
| GET without parameters | Current month analytics |
| GET with valid month/year | Selected period analytics |
| Month = 0 | HTTP 400 |
| Month = 13 | HTTP 400 |
| Year below 2020 | HTTP 400 |
| Year above 2100 | HTTP 400 |
| Non-numeric month | HTTP 400 |
| Missing JWT | HTTP 401 |
| Invalid JWT | Appropriate JWT error response |

## 8.2 Spending Overview Tests

- Multiple expense transactions.
- Only income transactions.
- No transactions.
- One expense transaction.
- Multiple transactions with different amounts.
- Verify average, maximum, minimum and count.

## 8.3 Comparison Tests

- Current month spending greater than previous month.
- Current month spending lower than previous month.
- Equal monthly spending.
- Previous month has zero expenses.
- Both months have zero expenses.
- January compared with previous December.

## 8.4 Category Analysis Tests

- Multiple transactions in the same category.
- Transactions across different categories.
- Categories without allocated budgets.
- Equal spending across categories.
- No expense transactions.
- Verify category percentages add up to approximately 100%.

## 8.5 Monthly Analysis Tests

- Six months with different spending totals.
- Months with no transactions.
- Year transition.
- Highest and lowest spending month.
- Average calculation.
- Verify exactly six chronological monthly records.

## 8.6 Daily Analysis Tests

- Multiple transactions on the same day.
- Transactions on different dates.
- Dates without transactions.
- February in a leap year.
- Highest spending day.
- Average daily expenses.

## 8.7 Budget Performance Tests

- Overall budget exists.
- Overall budget does not exist.
- Category budget exists.
- Category budget does not exist.
- Category has zero expenses.
- Budget overspending.
- Zero budget limit.

## 8.8 User Isolation Tests

Create two users with separate transactions and budgets.

Verify that:

- User A receives only User A's analytics.
- User B receives only User B's analytics.
- User A cannot access User B's financial information.

---

# 9. Development Roadmap

Implementation will be divided into manageable stages.

| Stage | Development Task | Status |
|---|---|---|
| 1 | Spending overview | Pending |
| 2 | Spending comparison | Pending |
| 3 | Category analysis | Pending |
| 4 | Monthly analysis | Pending |
| 5 | Daily analysis | Pending |
| 6 | Budget performance integration | Pending |
| 7 | Complete response integration | Pending |
| 8 | Full endpoint testing | Pending |
| 9 | Update API documentation | Pending |

### Implementation Rules

1. Implement one component at a time.
2. Understand the SQLAlchemy queries before writing them.
3. Keep route and service responsibilities separate.
4. Test each component independently.
5. Test edge cases, not just successful requests.
6. Avoid unnecessary database queries.
7. Maintain user isolation.
8. Preserve existing API conventions.
9. Document the final implementation and actual behavior.

---

# 10. Final Definition of Done

Analytics V2 will be considered complete when:

- All six analytical components work correctly.
- Month and year filtering work correctly.
- Financial calculations are accurate.
- Income transactions are excluded from spending statistics.
- All date boundaries work correctly.
- Empty datasets are handled safely.
- Budget calculations are consistent with the Budget API.
- User data isolation is verified.
- All test cases pass.
- The endpoint returns the agreed response structure.
- Final API documentation reflects the actual implementation.

**Final objective:** Build a reliable, maintainable financial analytics layer that provides SpendWise with accurate spending statistics and meaningful historical financial analysis, ready for frontend charts and future AI-powered features.