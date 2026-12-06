# Budget Management API — V2

**Project:** AI Budget & Expense Advisor  
**Module:** Budget Management  
**Base URL:** `/api/budgets`  
**Authentication:** JWT Bearer Token  
**Currency:** PKR  
**API Version:** V2

---

## 1. Overview

The Budget Management API allows authenticated users to create, update, and retrieve their monthly financial budgets.

The system supports two types of budgets:

1. **Overall Monthly Budget:** Defines the maximum amount a user plans to spend during a particular month.
2. **Category Budget:** Defines a spending limit for an individual expense category, such as Food, Transport, or Education.

The API also calculates actual expenses and compares them against the defined budget limits.

### Available endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/budgets/overall` | Create or update an overall monthly budget |
| POST | `/api/budgets/category` | Create or update a category-specific budget |
| GET | `/api/budgets` | Retrieve budgets and spending statistics |

All three endpoints require authentication.

---

# 2. Authentication

The Budget API uses JWT (JSON Web Token) authentication through Flask-JWT-Extended.

Every request must include a valid access token in its Authorization header.

### Required header

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

The backend extracts the authenticated user's ID from the JWT identity:

```python
user_id = int(get_jwt_identity())
```

### Authentication behavior

- Unauthenticated users cannot access budget endpoints.
- Every budget is associated with its owner's `user_id`.
- Users can only create, update, and retrieve their own budgets.
- The API never accepts `user_id` from the request body.
- The backend determines ownership using the authenticated JWT.

---

# 3. POST — Create or Update Overall Budget

### Endpoint

```http
POST /api/budgets/overall
```

### Purpose

Creates a new overall monthly spending budget or updates an existing one.

A user can have only one overall budget for a particular month and year.

### Request body

```json
{
  "monthly_limit": "25000.00",
  "month": 12,
  "year": 2026
}
```

### Request parameters

| Field | Type | Required | Description |
|---|---|---|---|
| monthly_limit | Decimal | Yes | Maximum monthly spending limit |
| month | Integer | Yes | Budget month (1–12) |
| year | Integer | Yes | Budget year (2020–2100) |

### Working mechanism

When a request is received:

1. JWT authentication identifies the user.
2. The request body is validated using `BudgetSchema`.
3. The service searches for an existing budget using:
   - `user_id`
   - `month`
   - `year`
4. If a matching budget exists, its `monthly_limit` is updated.
5. Otherwise, a new budget record is created.
6. Changes are committed to the database.
7. The saved budget is returned to the client.

### Creation behavior

If no matching budget exists:

**HTTP Status:** `201 Created`

Example response:

```json
{
  "success": true,
  "message": "Overall budget created successfully",
  "budget": {
    "id": 1,
    "monthly_limit": "25000.00",
    "month": 12,
    "year": 2026
  }
}
```

### Update behavior

If a budget already exists for the same user and period, the existing record is updated instead of creating a duplicate.

**HTTP Status:** `200 OK`

Example response:

```json
{
  "success": true,
  "message": "Overall budget updated successfully",
  "budget": {
    "id": 1,
    "monthly_limit": "30000.00",
    "month": 12,
    "year": 2026
  }
}
```

The budget ID remains the same during an update.

### Important rules

- A user can have only one overall budget per month.
- Updating the limit does not create another record.
- The monthly limit must be greater than zero.
- The month must be between 1 and 12.
- The year must be between 2020 and 2100.
- The database also enforces a unique constraint on `(user_id, month, year)`.
- The overall budget is independent of category budgets.
- The sum of category budgets does not have to equal the overall budget.

---

# 4. POST — Create or Update Category Budget

### Endpoint

```http
POST /api/budgets/category
```

### Purpose

Creates or updates a spending limit for a specific expense category during a particular month.

For example, a user can assign:

- PKR 8,000 to Food.
- PKR 3,000 to Transport.
- PKR 5,000 to Education.

### Request body

```json
{
  "category": "Food",
  "limit_amount": "8000.00",
  "month": 12,
  "year": 2026
}
```

### Request parameters

| Field | Type | Required | Description |
|---|---|---|---|
| category | String | Yes | Predefined expense category |
| limit_amount | Decimal | Yes | Spending limit for the category |
| month | Integer | Yes | Budget month (1–12) |
| year | Integer | Yes | Budget year (2020–2100) |

### Supported expense categories

The API accepts only the predefined expense categories:

1. Food
2. Transport
3. Education
4. Shopping
5. Entertainment
6. Bills
7. Healthcare
8. Other

Category matching is case-sensitive.

For example:

- `Food` — valid.
- `food` — invalid.
- `FOOD` — invalid.
- `Gaming` — invalid.

### Working mechanism

When a request is received:

1. JWT authentication identifies the user.
2. The request body is validated using `CategoryBudgetSchema`.
3. The service searches for an existing category budget using:
   - `user_id`
   - `category`
   - `month`
   - `year`
4. If a matching record exists, its `limit_amount` is updated.
5. Otherwise, a new category budget is created.
6. Changes are committed to the database.
7. The saved category budget is returned.

### Creation behavior

**HTTP Status:** `201 Created`

Example response:

```json
{
  "success": true,
  "message": "Category budget created successfully",
  "budget": {
    "id": 1,
    "category": "Food",
    "limit_amount": "8000.00",
    "month": 12,
    "year": 2026
  }
}
```

### Update behavior

**HTTP Status:** `200 OK`

Example response:

```json
{
  "success": true,
  "message": "Category budget updated successfully",
  "budget": {
    "id": 1,
    "category": "Food",
    "limit_amount": "9000.00",
    "month": 12,
    "year": 2026
  }
}
```

### Important rules

- A user can have only one budget for a particular category in a particular month.
- Updating an existing category budget does not create a duplicate.
- The category must belong to the predefined expense category list.
- The limit must be greater than zero.
- The month must be between 1 and 12.
- The year must be between 2020 and 2100.
- Category budgets are independent of the overall monthly budget.
- Users are not required to create budgets for every category.
- Categories without a budget are not automatically assigned one.
- The database enforces uniqueness using `(user_id, category, month, year)`.

---

# 5. GET — Retrieve All Budgets and Spending Statistics

### Endpoint

```http
GET /api/budgets
```

### Purpose

Retrieves the authenticated user's overall budget, category budgets, and actual spending statistics for a particular month.

This endpoint combines budget information with transaction data to provide a complete monthly spending report.

### Query parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| month | Integer | No | Month to retrieve (1–12) |
| year | Integer | No | Year to retrieve (2020–2100) |

### Example request

```http
GET /api/budgets?month=12&year=2026
```

### Default behavior

Both query parameters are optional.

- If `month` is omitted, the backend uses the current month.
- If `year` is omitted, the backend uses the current year.
- If both are omitted, the current month and year are used.

The current date is determined by the backend server.

### Working mechanism

The service performs the following operations:

**Step 1 — Determine the requested period**

It identifies the selected month and year and calculates the first day of that month and the first day of the following month.

**Step 2 — Retrieve the overall budget**

It searches for the authenticated user's overall budget for the selected period.

If no overall budget exists, the `overall` field is returned as `null`.

**Step 3 — Retrieve category budgets**

It retrieves all category budgets belonging to the authenticated user for the selected period.

If no category budgets exist, the `categories` array is empty.

**Step 4 — Calculate total expenses**

The service calculates the sum of all expense transactions belonging to the user during the selected month.

Only transactions satisfying these conditions are included:

```python
Transaction.user_id == user_id
Transaction.type == "Expense"
Transaction.date >= start_date
Transaction.date < end_date
```

Income transactions are excluded.

**Step 5 — Calculate category expenses**

The service groups expense transactions by category using SQLAlchemy's `group_by()` and calculates the total spent in each category.

This avoids performing a separate database query for every category budget.

**Step 6 — Calculate budget statistics**

For each existing budget, the service calculates:

- Total spent.
- Remaining budget.
- Usage percentage.

**Step 7 — Return the combined response**

The service returns the period, overall statistics, and category statistics.

### Successful response

**HTTP Status:** `200 OK`

Example:

```json
{
  "success": true,
  "message": "Budgets retrieved successfully",
  "period": {
    "month": 12,
    "year": 2026
  },
  "overall": {
    "monthly_limit": "30000.00",
    "total_expenses": "10000.00",
    "remaining": "20000.00",
    "usage_percentage": 33.33
  },
  "categories": [
    {
      "category": "Food",
      "limit_amount": "8000.00",
      "total_spent": "4700.00",
      "remaining": "3300.00",
      "usage_percentage": 58.75
    },
    {
      "category": "Transport",
      "limit_amount": "3000.00",
      "total_spent": "1500.00",
      "remaining": "1500.00",
      "usage_percentage": 50.0
    },
    {
      "category": "Education",
      "limit_amount": "5000.00",
      "total_spent": "2000.00",
      "remaining": "3000.00",
      "usage_percentage": 40.0
    }
  ]
}
```

---

# 6. Financial Calculation Rules

The following rules determine how the API calculates spending statistics.

### 6.1 Total expenses

Total expenses are calculated by adding all expense transactions for the selected month.

```text
Total Expenses = Sum of all monthly Expense transactions
```

Income transactions are never included.

### 6.2 Remaining budget

```text
Remaining = Budget Limit - Total Spent
```

Example:

```text
Budget Limit = 8,000
Total Spent  = 4,700

Remaining    = 3,300
```

Remaining budget can become negative if the user exceeds the limit.

### 6.3 Usage percentage

```text
Usage Percentage = (Total Spent / Budget Limit) × 100
```

Example:

```text
Total Spent  = 4,700
Budget Limit = 8,000

Usage = (4,700 / 8,000) × 100

Usage = 58.75%
```

Usage percentage is not restricted to 100%.

If a user spends more than the allocated budget, the percentage can exceed 100%.

### 6.4 Zero expenses

If no expense transactions exist for a period:

```text
Total Expenses = 0.00
```

For a category with no transactions:

```text
Total Spent = 0.00
```

Its remaining budget equals its full limit, and usage percentage is zero.

### 6.5 Zero or missing budget

A missing overall budget is represented as:

```json
"overall": null
```

A missing category budget is simply absent from the category array.

The API does not automatically create missing budgets.

### 6.6 Month boundaries

The service uses an inclusive start date and exclusive end date:

```python
Transaction.date >= start_date
Transaction.date < end_date
```

For December 2026:

```text
Start: 2026-12-01
End:   2027-01-01
```

This includes all December transactions while excluding November and January transactions.

### 6.7 Decimal precision

Monetary calculations use Python's `Decimal` type to avoid common floating-point precision problems.

Monetary values are serialized as strings with two decimal places:

```json
"monthly_limit": "30000.00"
```

Usage percentages are numeric values rounded to two decimal places.

---

# 7. Important Business Rules and Behaviors

| Rule | Behavior |
|---|---|
| User ownership | Every operation is restricted to the authenticated user |
| Overall budget | One per user, month, and year |
| Category budget | One per user, category, month, and year |
| Category selection | Predefined expense categories only |
| Income transactions | Excluded from expense calculations |
| Expense transactions | Included in monthly calculations |
| Missing overall budget | Returns `null` |
| Missing category budgets | Returns an empty array |
| Missing category expenses | Returns `0.00` spent |
| Overspending | Negative remaining balance is allowed |
| Usage percentage | Can exceed 100% |
| Overall/category limits | Independent of each other |
| Automatic category creation | Not supported |
| Recurring bills | Not included automatically; they count only when recorded as expense transactions |

---

# 8. Error Handling

All endpoints use consistent JSON error responses.

### HTTP status codes

| Status | Meaning | Common reason |
|---|---|---|
| 200 | OK | Successful update or retrieval |
| 201 | Created | New budget created |
| 400 | Bad Request | Invalid input, validation failure, or missing JSON content type |
| 401 | Unauthorized | Missing, expired, or otherwise unauthenticated access token |
| 422 | Unprocessable Entity | Invalid JWT token or claims, depending on JWT configuration |
| 500 | Internal Server Error | Database or unexpected server error |

### 8.1 Missing JSON content type

Example:

```json
{
  "success": false,
  "message": "Request must contain JSON data"
}
```

Status: `400 Bad Request`

### 8.2 Validation error

Example: Monthly limit is zero.

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "monthly_limit": [
      "Must be greater than or equal to 0.01."
    ]
  }
}
```

Status: `400 Bad Request`

The exact validation message depends on Marshmallow's validators.

### 8.3 Invalid month

Example:

```json
{
  "success": false,
  "message": "Month must be between 1 and 12"
}
```

Status: `400 Bad Request`

### 8.4 Invalid year

Example:

```json
{
  "success": false,
  "message": "Year must be between 2020 and 2100"
}
```

Status: `400 Bad Request`

### 8.5 Invalid month/year format

Example request:

```http
GET /api/budgets?month=abc&year=xyz
```

Response:

```json
{
  "success": false,
  "message": "Month and year must be valid integers"
}
```

Status: `400 Bad Request`

### 8.6 Database error

If a SQLAlchemy database operation fails:

```json
{
  "success": false,
  "message": "Database error while retrieving budgets"
}
```

The corresponding endpoint may use a different message, such as:

- `Database error while saving budget`
- `Database error while saving category budget`

Status: `500 Internal Server Error`

The actual exception is recorded using Flask's application logger.

### 8.7 Unexpected server error

If an unexpected exception occurs:

```json
{
  "success": false,
  "message": "An unexpected server error occurred"
}
```

Status: `500 Internal Server Error`

Internal exception details are logged rather than exposed to the client.

---

# 9. Database Structure and Relationships

The API uses two SQLAlchemy models for budget management.

### Budget model

Table: `budgets`

| Column | Description |
|---|---|
| id | Primary key |
| user_id | Foreign key referencing users.id |
| monthly_limit | Overall monthly spending limit |
| month | Budget month |
| year | Budget year |

Unique constraint:

```text
(user_id, month, year)
```

### CategoryBudget model

Table: `category_budgets`

| Column | Description |
|---|---|
| id | Primary key |
| user_id | Foreign key referencing users.id |
| category | Expense category |
| month | Budget month |
| year | Budget year |
| limit_amount | Category spending limit |

Unique constraint:

```text
(user_id, category, month, year)
```

### Transaction model dependency

The GET endpoint reads the `transactions` table to calculate actual expenses.

It uses:

- `user_id`
- `amount`
- `category`
- `type`
- `date`

Only transactions with `type = 'Expense'` contribute to spending statistics.

---

# 10. Thunder Client Testing Guide

Use the following test sequence to verify the API.

All POST requests require a valid JWT access token and JSON content type.

### Test 1 — Create overall budget

```http
POST /api/budgets/overall
```

```json
{
  "monthly_limit": "25000.00",
  "month": 12,
  "year": 2026
}
```

Expected: `201 Created`

### Test 2 — Update overall budget

```json
{
  "monthly_limit": "30000.00",
  "month": 12,
  "year": 2026
}
```

Expected: `200 OK`

### Test 3 — Create category budget

```http
POST /api/budgets/category
```

```json
{
  "category": "Food",
  "limit_amount": "8000.00",
  "month": 12,
  "year": 2026
}
```

Expected: `201 Created`

### Test 4 — Update category budget

```json
{
  "category": "Food",
  "limit_amount": "9000.00",
  "month": 12,
  "year": 2026
}
```

Expected: `200 OK`

### Test 5 — Retrieve all budgets

```http
GET /api/budgets?month=12&year=2026
```

Expected: `200 OK`

Verify that overall expenses, category spending, remaining amounts, and percentages are correct.

### Test 6 — Invalid category

```json
{
  "category": "Gaming",
  "limit_amount": "3000.00",
  "month": 12,
  "year": 2026
}
```

Expected: `400 Bad Request`

### Test 7 — Invalid monthly limit

```json
{
  "monthly_limit": "0",
  "month": 12,
  "year": 2026
}
```

Expected: `400 Bad Request`

### Test 8 — Missing authentication

Send a request without the Authorization header.

Expected: `401 Unauthorized`

### Test 9 — User data isolation

Log in using a second user account and retrieve December budgets.

Verify that the second user cannot see the first user's budgets or transactions.

### Test 10 — Month boundary verification

Create transactions on:

```text
2026-11-30
2026-12-01
2026-12-31
2027-01-01
```

Request December 2026 statistics.

Only December 1 and December 31 transactions should be included.

---

# 11. Expected API Behavior Summary

The Budget Management API provides a centralized way to manage monthly financial limits and monitor actual expenses.

Its main responsibilities are:

1. Create and update overall monthly budgets.
2. Create and update category-specific budgets.
3. Retrieve combined budget and spending statistics.
4. Calculate remaining amounts and usage percentages.
5. Prevent duplicate budgets using database constraints.
6. Validate predefined expense categories.
7. Enforce JWT-based user ownership.
8. Keep financial calculations accurate using Decimal arithmetic.
9. Handle missing budgets and overspending gracefully.
10. Keep users' financial records isolated from one another.

**Design principle:** The budget defines how much a user intends to spend; transactions record how much the user actually spends. The GET endpoint compares these two sources of information to produce monthly financial statistics.

---

**End of Budget Management API Documentation**