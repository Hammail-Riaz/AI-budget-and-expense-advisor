# SpendWise — Recurring Bills API Documentation

**Module:** Recurring Bills  
**API Base URL:** `/api/recurring-bills`  
**Authentication:** JWT access token required for every endpoint  
**Documentation Version:** 2.0 — Consolidated implementation reference  
**Implementation scope:** Five bill-management endpoints and two payment/linking endpoints  
**Verification note:** The blueprint contains all seven route handlers. The latest service implementation and live endpoint tests have not been re-reviewed in this documentation pass; service-level behavior that depends on those functions is explicitly identified below.

---

## 1. Introduction

### 1.1 What are recurring bills?

A recurring bill represents an expense that a user expects to pay repeatedly, such as rent, an internet subscription, a utility bill, or a yearly software subscription.

A recurring bill is a schedule/expectation. It is not itself proof that money has been spent.

For example, a user can save this bill:

| Property | Example |
|---|---|
| Description | Internet Subscription |
| Category | Bills |
| Expected amount | Rs. 2,000.00 |
| Frequency | monthly |
| Next due date | `2026-12-20` |
| Active | `true` |

Creating this record does not create an expense transaction and does not deduct money from the user's balance. An actual expense is recorded separately when the user records or links a payment.

### 1.2 Why the module exists

The module lets users:

- Keep expected recurring expenses separate from actual transactions.
- See whether a bill is upcoming, due, overdue, or paused.
- Create, view, update, pause, resume, and delete their own bills.
- Record a payment as an expense transaction associated with a bill.
- Associate an already-existing expense transaction with a bill without creating a second transaction.

### 1.3 Recurring bills versus transactions

| Recurring bill | Transaction |
|---|---|
| Represents an expected repeated payment. | Represents an actual recorded financial event. |
| Stores a frequency and next due date. | Stores the date on which the transaction occurred. |
| Stores the expected amount. | Stores the amount actually recorded. |
| Can be active or paused. | Is an income or expense record. |
| Does not automatically change the account balance. | Is included in transaction-based financial calculations. |

The expected bill amount and the amount actually paid do not have to be identical. For example, a bill expected to cost Rs. 2,000 may be paid as Rs. 2,150. The payment transaction should record the actual amount.

---

## 2. Implementation Scope

### 2.1 Route inventory

The blueprint defines the following seven routes:

| # | Method | Endpoint | Purpose |
|---:|---|---|---|
| 1 | `GET` | `/api/recurring-bills` | List the authenticated user's bills, with optional filters. |
| 2 | `POST` | `/api/recurring-bills` | Create a recurring bill. |
| 3 | `GET` | `/api/recurring-bills/{bill_id}` | Retrieve one bill. |
| 4 | `PATCH` | `/api/recurring-bills/{bill_id}` | Partially update, pause, or resume a bill. |
| 5 | `DELETE` | `/api/recurring-bills/{bill_id}` | Delete a bill. |
| 6 | `POST` | `/api/recurring-bills/{bill_id}/pay` | Record a payment by creating a linked expense transaction. |
| 7 | `POST` | `/api/recurring-bills/{bill_id}/link-transaction` | Link an existing expense transaction to the bill. |

The original draft reserved three unspecified endpoints. Those generic placeholders have been removed. Two concrete workflows are represented by the payment and link-transaction routes above. No third route is documented because no third route is defined in the current blueprint.

### 2.2 What is not included

The presence of recurring-bill routes does not mean that the application performs automatic bank payments or background payment processing.

The following are not described as implemented API functionality:

- Automatically charging a user's account.
- Automatically creating transactions when a due date arrives.
- Background schedulers or payment workers.
- Push notifications, email reminders, or a dedicated alerts endpoint.
- A separate payment-history table.
- A separate endpoint for listing all payment records for a bill.

Bill status is calculated from the active flag and next due date. Recording a payment is a separate, explicit API operation.

---

## 3. Backend Architecture

The module follows the existing Flask backend structure.

| Layer | File | Responsibility |
|---|---|---|
| Blueprint / routes | `app/blueprint/recurring_bills.py` | HTTP routes, JWT protection, request parsing, schema validation, service calls, JSON responses and route-level error handling. |
| Schemas | `app/schemas.py` | Validate request data and serialize recurring-bill response data. |
| Service | `app/services/recurring_bills_service.py` | Bill operations, ownership checks, status/filter logic and payment/link business logic. |
| Models | `app/models.py` | SQLAlchemy models and relationships for users, recurring bills and transactions. |

**Important filename correction:** The service module used by the blueprint is `recurring_bills_service.py` (plural `bills`), not `recurring_bill_service.py`.

### 3.1 Blueprint responsibilities

The blueprint:

1. Requires JWT authentication.
2. obtains the authenticated user's identity.
3. Checks that JSON request bodies are supplied where required.
4. Loads request data through the relevant Marshmallow schema.
5. Calls the service layer.
6. Serializes the transaction and bill data returned by payment-related workflows.
7. Returns JSON with an appropriate HTTP status.
8. Handles validation errors, service exceptions, database errors, and unexpected errors.

Business rules should remain in the service layer rather than being duplicated in route handlers.

### 3.2 Schema responsibilities

The recurring-bill request/response schemas include:

- `RecurringBillCreateSchema`
- `RecurringBillUpdateSchema`
- `RecurringBillResponseSchema`
- `RecurringBillPaymentSchema`
- `LinkRecurringBillTransactionSchema`

The ordinary `TransactionSchema` is intended for normal transaction creation and does not allow a client to freely assign the recurring-bill relationship fields. Those fields are controlled by the recurring-bill payment/link workflows.

### 3.3 Service responsibilities

The service layer is responsible for database operations and business rules, including:

- Creating, retrieving, filtering, updating, and deleting bills.
- Calculating a bill's current status.
- Ensuring a bill belongs to the authenticated user.
- Creating an expense transaction for a bill payment.
- Validating and linking an existing expense transaction.
- Preventing the same bill occurrence from being recorded twice.
- Advancing the bill's next due date after a successful payment/link operation.
- Committing successful changes and rolling back failed database operations.

The exact implementation of payment atomicity, duplicate detection, and date advancement should be confirmed against the current `recurring_bills_service.py` before these details are treated as runtime-tested guarantees.

---

## 4. Database Design

### 4.1 RecurringBill model

The `RecurringBill` model represents the recurring obligation.

| Field | Type | Nullable | Description |
|---|---|---:|---|
| `id` | Integer | No | Primary key. |
| `user_id` | Integer | No | Owner; foreign key to `users.id`. |
| `description` | String(255) | No | Name or description of the expected expense. |
| `category` | String(50) | No | Valid expense category. |
| `amount` | Numeric(12,2) | No | Expected bill amount. |
| `frequency` | String(20) | No | `weekly`, `monthly`, or `yearly`. |
| `next_due_date` | Date | No | Current scheduled due date. |
| `is_active` | Boolean | No | Whether the bill is active or paused. |
| `created_at` | DateTime | No | Creation timestamp, generated by the database default. |

The model includes a positive-amount constraint and a frequency constraint allowing `weekly`, `monthly`, and `yearly`.

### 4.2 Transaction model additions

Transactions can optionally be associated with a recurring bill.

| Field | Type | Nullable | Description |
|---|---|---:|---|
| `recurring_bill_id` | Integer | Yes | Foreign key to `recurring_bills.id`; links a transaction to its bill. |
| `recurring_bill_due_date` | Date | Yes | The scheduled occurrence date that this transaction pays. |

The transaction model also has a relationship back to `RecurringBill`, while `RecurringBill` has a collection of related transactions.

The association fields are nullable because ordinary transactions do not need to be linked to a recurring bill.

### 4.3 Deletion behavior

The transaction's recurring-bill foreign key uses `ON DELETE SET NULL`.

This is intended to preserve a historical transaction if its recurring bill is deleted. The transaction remains in the transaction table; its recurring-bill association is cleared.

This behavior depends on the database foreign-key configuration being enabled and the deployed database schema matching the model/migration.

### 4.4 Duplicate occurrence constraint

The transaction model defines a unique constraint over:

- `recurring_bill_id`
- `recurring_bill_due_date`

This is intended to prevent more than one transaction from being associated with the same bill occurrence.

Because both association fields are nullable for ordinary transactions, unlinked transactions remain valid. The service should also perform a duplicate check and handle a database uniqueness failure safely.

### 4.5 Important database deployment note

Changing SQLAlchemy models does not automatically change an existing database. The deployed database must have the corresponding columns, foreign key, and unique constraint through a valid migration or a deliberate development database recreation.

Do not delete production database files or migration history to apply these changes. Confirm the actual database schema before deployment.

---

## 5. Authentication and User Data Isolation

### 5.1 Authentication

All seven endpoints require a valid JWT access token through `@jwt_required()`.

Requests without valid authentication are rejected by the JWT layer before the route's main operation runs.

### 5.2 User identity

The backend obtains the user identity from `get_jwt_identity()`. The client must not choose the `user_id` for a recurring bill or use a request body to claim ownership.

### 5.3 Ownership rules

Every bill lookup, update, and deletion must be scoped to both the bill ID and the authenticated user's ID.

For the link-transaction endpoint, the existing transaction must also belong to the authenticated user.

A user must not be able to:

- Read another user's bill by guessing its ID.
- Update or delete another user's bill.
- Link another user's transaction to their own bill.
- Pay or link a bill that belongs to another user.

For resources that do not exist or are owned by someone else, the API should return `404 Not Found` rather than disclose another user's record.

---

## 6. Dynamic Bill Status

The bill status is calculated at request time. It is not stored as a separate database field.

The calculation uses:

- `is_active`
- `next_due_date`
- The current date

### 6.1 Status values

| Status | Condition | Meaning |
|---|---|---|
| `paused` | `is_active` is false | The bill is inactive. |
| `overdue` | Active and due date is before today | The scheduled date has passed. |
| `due` | Active and due date is today | Payment is scheduled for today. |
| `upcoming` | Active and due date is after today | Payment is expected in the future. |

The inactive condition has priority. A paused bill remains `paused` even if its due date is in the past.

### 6.2 Example

Assume today's date is `2026-12-10`.

| Active | Next due date | Status |
|---|---|---|
| `true` | `2026-12-20` | `upcoming` |
| `true` | `2026-12-10` | `due` |
| `true` | `2026-12-05` | `overdue` |
| `false` | `2026-12-20` | `paused` |
| `false` | `2026-12-05` | `paused` |

`overdue` means that the scheduled date has passed. It does not prove that the user has not paid by another method. The payment/link workflows are what associate a recorded transaction with a scheduled bill occurrence.

---

## 7. API Conventions

### 7.1 Base path

`/api/recurring-bills`

### 7.2 Request format

For endpoints with a JSON body:

`Content-Type: application/json`

Dates use the ISO format:

`YYYY-MM-DD`

### 7.3 Authentication header

Send the JWT access token using the application's configured bearer-token convention, normally:

`Authorization: Bearer <access_token>`

### 7.4 Response conventions

Successful responses use `success: true` and a descriptive `message`. The data key depends on the endpoint, for example `recurring_bill`, `recurring_bills`, or `transaction`.

Error responses use `success: false` and a descriptive `message`. Validation responses may also contain an `errors` object.

Examples below describe the intended response contract. IDs, dates, timestamps, and exact validation messages vary with the request and database state.

---

# 8. Endpoint 1 — Get All Recurring Bills

**Method:** `GET`  
**Endpoint:** `/api/recurring-bills`  
**Authentication:** Required

### 8.1 Purpose

Returns recurring bills belonging to the authenticated user. With no query parameters, both active and paused bills are included.

### 8.2 Optional query parameters

| Parameter | Type | Accepted values | Purpose |
|---|---|---|---|
| `is_active` | Boolean text | `true`, `false` | Filter active or paused bills. |
| `frequency` | String | `weekly`, `monthly`, `yearly` | Filter by frequency. |
| `category` | String | Valid expense category | Filter by category. |
| `status` | String | `upcoming`, `due`, `overdue`, `paused` | Filter by calculated status. |

Examples:

```http
GET /api/recurring-bills
GET /api/recurring-bills?is_active=true
GET /api/recurring-bills?frequency=monthly
GET /api/recurring-bills?category=Bills
GET /api/recurring-bills?status=overdue
GET /api/recurring-bills?is_active=true&frequency=monthly&status=upcoming
```

When multiple filters are supplied, they are combined using AND logic. An empty result is a successful response with an empty array.

### 8.3 Success — `200 OK`

```json
{
  "success": true,
  "message": "Recurring bills retrieved successfully",
  "recurring_bills": [
    {
      "id": 1,
      "description": "Netflix Subscription",
      "category": "Entertainment",
      "amount": "1200.00",
      "frequency": "monthly",
      "next_due_date": "2026-12-20",
      "is_active": true,
      "status": "upcoming",
      "created_at": "2026-12-10T17:30:00"
    },
    {
      "id": 2,
      "description": "Internet Bill",
      "category": "Bills",
      "amount": "2000.00",
      "frequency": "monthly",
      "next_due_date": "2026-12-05",
      "is_active": true,
      "status": "overdue",
      "created_at": "2026-12-10T17:35:00"
    }
  ]
}
```

### 8.4 Empty result — `200 OK`

```json
{
  "success": true,
  "message": "Recurring bills retrieved successfully",
  "recurring_bills": []
}
```

### 8.5 Errors

| Status | Situation |
|---:|---|
| `400` | Invalid Boolean, frequency, category, or status filter. |
| `401` | Missing or invalid authentication. |
| `422` | JWT/token validation failure, depending on JWT configuration. |
| `500` | Database or unexpected server error. |

---

# 9. Endpoint 2 — Create a Recurring Bill

**Method:** `POST`  
**Endpoint:** `/api/recurring-bills`  
**Authentication:** Required  
**Content-Type:** `application/json`

### 9.1 Purpose

Creates a recurring bill for the authenticated user. It creates a bill record only; it does not create an expense transaction.

### 9.2 Request body

```json
{
  "description": "Netflix Subscription",
  "category": "Entertainment",
  "amount": 1200,
  "frequency": "monthly",
  "next_due_date": "2026-12-20"
}
```

### 9.3 Request fields

| Field | Type | Required | Validation |
|---|---|---:|---|
| `description` | String | Yes | Non-empty; maximum 255 characters. |
| `category` | String | Yes | Must be in `EXPENSE_CATEGORIES`. |
| `amount` | Decimal/number | Yes | Must be greater than zero. |
| `frequency` | String | Yes | `weekly`, `monthly`, or `yearly`. |
| `next_due_date` | Date string | Yes | `YYYY-MM-DD`. |
| `is_active` | Boolean | No | Defaults to `true` when omitted. |

The owner ID is obtained from the JWT and is not accepted as a client-controlled field.

### 9.4 Success — `201 Created`

```json
{
  "success": true,
  "message": "Recurring bill created successfully",
  "recurring_bill": {
    "id": 1,
    "description": "Netflix Subscription",
    "category": "Entertainment",
    "amount": "1200.00",
    "frequency": "monthly",
    "next_due_date": "2026-12-20",
    "is_active": true,
    "status": "upcoming",
    "created_at": "2026-12-10T17:30:00"
  }
}
```

### 9.5 Errors

| Status | Situation |
|---:|---|
| `400` | Missing JSON body, missing required field, invalid value, category, amount, frequency, or date. |
| `401` | Missing or invalid authentication. |
| `422` | JWT/token validation failure, depending on configuration. |
| `500` | Database or unexpected server error. |

Example validation response:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "amount": [
      "Must be greater than or equal to 0.01."
    ],
    "frequency": [
      "Must be one of: weekly, monthly, yearly."
    ]
  }
}
```

---

# 10. Endpoint 3 — Get One Recurring Bill

**Method:** `GET`  
**Endpoint:** `/api/recurring-bills/{bill_id}`  
**Authentication:** Required

### 10.1 Path parameter

| Parameter | Type | Required | Description |
|---|---|---:|---|
| `bill_id` | Integer | Yes | ID of the requested recurring bill. |

Example:

```http
GET /api/recurring-bills/1
```

### 10.2 Success — `200 OK`

```json
{
  "success": true,
  "message": "Recurring bill retrieved successfully",
  "recurring_bill": {
    "id": 1,
    "description": "Netflix Subscription",
    "category": "Entertainment",
    "amount": "1200.00",
    "frequency": "monthly",
    "next_due_date": "2026-12-20",
    "is_active": true,
    "status": "upcoming",
    "created_at": "2026-12-10T17:30:00"
  }
}
```

### 10.3 Not found — `404 Not Found`

Returned if the bill does not exist, has been deleted, or does not belong to the authenticated user.

```json
{
  "success": false,
  "message": "Recurring bill not found"
}
```

### 10.4 Errors

`401` authentication failure; `404` bill not found or not owned by the user; `422` token validation failure; `500` server/database error.

---

# 11. Endpoint 4 — Update, Pause, or Resume a Recurring Bill

**Method:** `PATCH`  
**Endpoint:** `/api/recurring-bills/{bill_id}`  
**Authentication:** Required  
**Content-Type:** `application/json`

### 11.1 Purpose

Partially updates a bill. Only supplied fields are changed; omitted fields remain unchanged.

### 11.2 Supported fields

| Field | Type | Validation |
|---|---|---|
| `description` | String | Non-empty; maximum 255 characters. |
| `category` | String | Must be a valid expense category. |
| `amount` | Decimal/number | Greater than zero. |
| `frequency` | String | `weekly`, `monthly`, or `yearly`. |
| `next_due_date` | Date string | `YYYY-MM-DD`. |
| `is_active` | Boolean | `true` or `false`. |

At least one valid field must be supplied.

### 11.3 Update one field

```json
{
  "amount": 1500
}
```

Only the amount changes.

### 11.4 Update multiple fields

```json
{
  "description": "Updated Internet Subscription",
  "amount": 2500,
  "frequency": "monthly",
  "next_due_date": "2027-01-05"
}
```

Only the supplied properties are updated.

### 11.5 Pause a bill

```json
{
  "is_active": false
}
```

The record remains in the database and its calculated status becomes `paused`.

### 11.6 Resume a bill

```json
{
  "is_active": true
}
```

The status is recalculated from the existing next due date. Resuming does not itself move the due date forward.

### 11.7 Update behavior

Changing bill details does not rewrite transactions already recorded. Changing the frequency does not, by itself, define a new due date; supply `next_due_date` as well if the schedule needs to be changed.

### 11.8 Success — `200 OK`

```json
{
  "success": true,
  "message": "Recurring bill updated successfully",
  "recurring_bill": {
    "id": 1,
    "description": "Netflix Subscription",
    "category": "Entertainment",
    "amount": "1500.00",
    "frequency": "monthly",
    "next_due_date": "2026-12-20",
    "is_active": true,
    "status": "upcoming",
    "created_at": "2026-12-10T17:30:00"
  }
}
```

### 11.9 Empty PATCH body

An empty object is not a valid update:

```json
{}
```

Expected response:

```json
{
  "success": false,
  "message": "At least one field is required."
}
```

### 11.10 Errors

`400` invalid/missing JSON or validation failure; `401` authentication failure; `404` bill not found or not owned by the user; `422` token validation failure; `500` server/database error.

---

# 12. Endpoint 5 — Delete a Recurring Bill

**Method:** `DELETE`  
**Endpoint:** `/api/recurring-bills/{bill_id}`  
**Authentication:** Required

### 12.1 Purpose

Permanently deletes the recurring bill record belonging to the authenticated user.

Example:

```http
DELETE /api/recurring-bills/1
```

### 12.2 Success — `200 OK`

```json
{
  "success": true,
  "message": "Recurring bill deleted successfully"
}
```

### 12.3 Not found — `404 Not Found`

```json
{
  "success": false,
  "message": "Recurring bill not found"
}
```

### 12.4 Effect on linked transactions

Deleting a bill should not delete historical expense transactions. The transaction foreign key is designed with `ON DELETE SET NULL`, so the transaction can remain while its association to the deleted bill is cleared.

This behavior must be verified against the actual migrated database and SQLite foreign-key enforcement configuration.

---

# 13. Endpoint 6 — Pay a Recurring Bill

**Method:** `POST`  
**Endpoint:** `/api/recurring-bills/{bill_id}/pay`  
**Authentication:** Required  
**Content-Type:** `application/json`

### 13.1 Purpose

Records a payment for the bill's current scheduled occurrence by creating a new ordinary `Expense` transaction and linking it to the recurring bill.

This endpoint is different from automatic payment processing: the API records a payment submitted by the client. It does not transfer money or charge an external account.

### 13.2 Request body

```json
{
  "amount": 1250,
  "date": "2026-12-20"
}
```

### 13.3 Request fields

| Field | Type | Required | Description |
|---|---|---:|---|
| `amount` | Decimal/number | Yes | Actual amount paid; must be greater than zero. |
| `date` | Date string | Yes | Actual payment date in `YYYY-MM-DD` format. |

The actual payment amount may differ from the bill's expected amount.

### 13.4 Intended business flow

1. Authenticate the user.
2. Find the requested bill belonging to that user.
3. Ensure the bill is active.
4. Identify the bill's current `next_due_date` as the occurrence being paid.
5. Ensure that occurrence has not already been recorded as paid.
6. Create an `Expense` transaction for the authenticated user.
7. Copy the bill's description and category to the transaction.
8. Store the submitted actual amount and payment date.
9. Link the transaction using `recurring_bill_id`.
10. Store the scheduled occurrence date in `recurring_bill_due_date`.
11. Advance the bill's `next_due_date` according to its frequency.
12. Commit the related changes and return the transaction and updated bill.

The precise commit/rollback and duplicate-conflict implementation must be checked in the current service file before being considered verified.

### 13.5 Success response — `200 OK`

The blueprint's payment response contains a serialized transaction and the updated recurring bill. A representative response is:

```json
{
  "success": true,
  "message": "Recurring bill payment recorded successfully",
  "transaction": {
    "id": 105,
    "amount": "1250.00",
    "category": "Entertainment",
    "type": "Expense",
    "description": "Netflix Subscription",
    "date": "2026-12-20",
    "recurring_bill_id": 1,
    "recurring_bill_due_date": "2026-12-20"
  },
  "recurring_bill": {
    "id": 1,
    "description": "Netflix Subscription",
    "category": "Entertainment",
    "amount": "1200.00",
    "frequency": "monthly",
    "next_due_date": "2027-01-20",
    "is_active": true,
    "status": "upcoming",
    "created_at": "2026-12-10T17:30:00"
  }
}
```

The IDs and dates above are illustrative. The actual next due date depends on the bill's schedule and the service's date calculation.

### 13.6 Expected errors

| Status | Situation |
|---:|---|
| `400` | Missing JSON, invalid amount/date, or invalid payment data. |
| `401` | Missing or invalid authentication. |
| `404` | Bill does not exist or does not belong to the user. |
| `409` | Bill is inactive or the current occurrence has already been recorded, where mapped by the service. |
| `422` | JWT/token validation failure, depending on configuration. |
| `500` | Database or unexpected server error. |

The exact service exception-to-status mapping must match the current service implementation.

### 13.7 Important rules

- The transaction type is `Expense`.
- The transaction belongs to the authenticated user.
- The bill's expected amount is not substituted for the actual submitted payment amount.
- The payment is linked to the bill's current scheduled occurrence.
- The client does not submit `recurring_bill_id` or `recurring_bill_due_date`; the backend controls those association fields.
- This route records a payment; it does not make an external payment.

---

# 14. Endpoint 7 — Link an Existing Transaction to a Recurring Bill

**Method:** `POST`  
**Endpoint:** `/api/recurring-bills/{bill_id}/link-transaction`  
**Authentication:** Required  
**Content-Type:** `application/json`

### 14.1 Purpose

Associates an already-existing expense transaction with the bill's current scheduled occurrence.

Unlike `/pay`, this endpoint must not create a second transaction. It links the transaction identified by the client.

### 14.2 Request body

```json
{
  "transaction_id": 105
}
```

### 14.3 Request fields

| Field | Type | Required | Description |
|---|---|---:|---|
| `transaction_id` | Integer | Yes | ID of the existing transaction to associate with the bill. Must be a positive integer. |

### 14.4 Intended business flow

1. Authenticate the user.
2. Find the requested bill belonging to that user.
3. Ensure the bill is active.
4. Find the transaction using both its ID and the authenticated user's ID.
5. Confirm that the transaction is an `Expense`.
6. Confirm that it is not already linked to another recurring bill.
7. Identify the bill's current `next_due_date` as the occurrence being linked.
8. Ensure that occurrence has not already been recorded.
9. Set the transaction's `recurring_bill_id` and `recurring_bill_due_date`.
10. Advance the bill's `next_due_date` according to its frequency.
11. Commit the changes and return the linked transaction and updated bill.

This endpoint should not modify the existing transaction's amount, category, description, or actual transaction date.

The exact transaction ownership checks, duplicate handling, and commit/rollback behavior must be confirmed against the latest service implementation.

### 14.5 Success response — `200 OK`

```json
{
  "success": true,
  "message": "Transaction linked to recurring bill successfully",
  "transaction": {
    "id": 105,
    "amount": "1250.00",
    "category": "Entertainment",
    "type": "Expense",
    "description": "Netflix Subscription",
    "date": "2026-12-20",
    "recurring_bill_id": 1,
    "recurring_bill_due_date": "2026-12-20"
  },
  "recurring_bill": {
    "id": 1,
    "description": "Netflix Subscription",
    "category": "Entertainment",
    "amount": "1200.00",
    "frequency": "monthly",
    "next_due_date": "2027-01-20",
    "is_active": true,
    "status": "upcoming",
    "created_at": "2026-12-10T17:30:00"
  }
}
```

This is an illustrative response. Exact message text and serialization must match the route and service output.

### 14.6 Expected errors

| Status | Situation |
|---:|---|
| `400` | Missing JSON, invalid transaction ID, transaction is not an expense, or invalid link data. |
| `401` | Missing or invalid authentication. |
| `404` | Bill or transaction does not exist for the authenticated user. |
| `409` | Bill is inactive, transaction is already linked, or the bill occurrence has already been recorded, where mapped by the service. |
| `422` | JWT/token validation failure, depending on configuration. |
| `500` | Database or unexpected server error. |

### 14.7 Pay versus link-transaction

| Behavior | `/pay` | `/link-transaction` |
|---|---|---|
| Creates a new transaction | Yes | No |
| Requires an existing transaction ID | No | Yes |
| Uses actual amount supplied in request | Yes | Keeps the existing transaction amount |
| Sets transaction type | `Expense` | Validates that it is already `Expense` |
| Associates bill ID and scheduled occurrence | Yes | Yes |
| Advances the bill's next due date | Intended | Intended |

Use `/pay` when recording a payment that has not yet been entered as a transaction. Use `/link-transaction` when the expense transaction already exists and should be associated with the bill.

---

## 15. Recurrence and Due-Date Advancement

The supported frequencies are:

- `weekly`
- `monthly`
- `yearly`

After a successful payment or link operation, the bill's next due date is intended to move forward by one frequency interval from the scheduled occurrence date—not from the actual payment date.

| Frequency | Expected interval |
|---|---|
| `weekly` | 7 days |
| `monthly` | One calendar month |
| `yearly` | One calendar year |

Calendar edge cases require an explicit policy. For example, a monthly bill scheduled on the 31st may encounter a month with fewer than 31 days. A yearly bill scheduled on February 29 may encounter a non-leap year.

The exact month-end/leap-day clamping behavior should be documented from the final `calculate_next_due_date` implementation. It is not safe to promise a particular clamping or date-drift policy without reviewing that code.

---

## 16. Business Rules

1. Every recurring bill belongs to one user.
2. The user ID comes from the JWT, not from the request body.
3. Recurring bill categories must be valid expense categories.
4. Bill amounts must be greater than zero.
5. Supported frequencies are `weekly`, `monthly`, and `yearly`.
6. Bill status is calculated dynamically.
7. Pausing a bill does not delete it.
8. Resuming a bill does not automatically change its due date.
9. Creating a bill does not create a transaction.
10. Updating bill details does not rewrite historical transactions.
11. Payment recording creates an `Expense` transaction linked to the bill.
12. Linking an existing transaction must not create a duplicate transaction.
13. Only an authenticated user's own expense transaction may be linked.
14. A transaction can be linked to at most one recurring bill occurrence.
15. A bill payment/link operation is intended to advance the next scheduled due date once.
16. Deleting a bill should preserve its historical transactions by clearing the optional bill association, subject to database foreign-key enforcement.
17. A due or overdue status does not itself prove whether payment has been made.

---

## 17. Error and HTTP Status Reference

| Status | Meaning | Typical recurring-bill use |
|---:|---|---|
| `200` | OK | Retrieve, update, delete, pay, or link operation completed. |
| `201` | Created | New recurring bill created. |
| `400` | Bad Request | Invalid JSON, missing fields, invalid filters, or validation failure. |
| `401` | Unauthorized | Missing or invalid JWT access token. |
| `404` | Not Found | Bill/transaction not found within the authenticated user's scope. |
| `409` | Conflict | Duplicate occurrence, already-linked transaction, or inactive bill, if mapped by service exceptions. |
| `422` | Unprocessable Entity | JWT/token validation failure depending on application configuration. |
| `500` | Internal Server Error | Unexpected server or database failure. |

The exact response message and status for service exceptions must be kept synchronized with the exception classes and handlers in the current code.

### 17.1 General error response

```json
{
  "success": false,
  "message": "An error occurred"
}
```

### 17.2 Validation error response

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "description": [
      "Shorter than minimum length."
    ]
  }
}
```

### 17.3 Error handling principle

Internal database exception details should be logged on the server and not exposed to the API client. The client should receive a safe, predictable error response.

---

## 18. Request and Data-Flow Summary

### 18.1 Create bill

1. Client sends an authenticated `POST`.
2. Blueprint checks JSON input.
3. `RecurringBillCreateSchema` validates the fields.
4. Backend obtains the owner ID from JWT.
5. Service creates the bill.
6. Database operation is committed.
7. Response schema serializes the bill.
8. API returns `201 Created`.

### 18.2 List bills

1. Client sends an authenticated `GET`.
2. Blueprint reads optional query filters.
3. Service scopes the query to the authenticated user.
4. Service applies supplied filters and calculates status where needed.
5. Response schema serializes the matching bills.
6. API returns `200 OK`, including an empty array when no records match.

### 18.3 Pay a bill

1. Client sends an authenticated payment request.
2. Payment schema validates `amount` and `date`.
3. Service checks bill ownership and payment eligibility.
4. Service creates and links an expense transaction for the current scheduled occurrence.
5. Service advances the bill's due date.
6. Related changes are committed.
7. Blueprint returns the transaction and updated bill.

### 18.4 Link an existing transaction

1. Client sends an authenticated request containing `transaction_id`.
2. Link schema validates the ID.
3. Service checks bill ownership and transaction ownership.
4. Service confirms the transaction is an expense and is eligible for linking.
5. Service associates it with the current scheduled occurrence.
6. Service advances the bill's due date.
7. Related changes are committed.
8. Blueprint returns the linked transaction and updated bill.

---

## 19. Testing Checklist

The existence of route handlers is not the same as proof that all database and service workflows have passed runtime tests. Use this checklist to verify the complete module.

### 19.1 List bills

- [ ] List all bills for an authenticated user.
- [ ] Confirm an empty list returns `200`.
- [ ] Filter by `is_active=true`.
- [ ] Filter by `is_active=false`.
- [ ] Filter by each supported frequency.
- [ ] Filter by category.
- [ ] Filter by each status.
- [ ] Combine multiple filters and confirm AND behavior.
- [ ] Reject invalid Boolean, frequency, category, and status filters.
- [ ] Confirm one user cannot see another user's bills.
- [ ] Confirm unauthenticated requests are rejected.

### 19.2 Create bill

- [ ] Create weekly, monthly, and yearly bills.
- [ ] Confirm `is_active` defaults to true.
- [ ] Test missing required fields.
- [ ] Test zero and negative amounts.
- [ ] Test invalid expense category.
- [ ] Test unsupported frequency.
- [ ] Test invalid date format.
- [ ] Confirm owner ID comes from JWT.
- [ ] Confirm creating a bill does not create a transaction.

### 19.3 Get one bill

- [ ] Retrieve an existing bill.
- [ ] Retrieve a nonexistent bill.
- [ ] Attempt to retrieve another user's bill.
- [ ] Retrieve a deleted bill.
- [ ] Test without authentication.

### 19.4 Update, pause, and resume

- [ ] Update each supported field individually.
- [ ] Update multiple fields together.
- [ ] Confirm omitted fields remain unchanged.
- [ ] Pause an active bill.
- [ ] Confirm paused status takes priority over overdue status.
- [ ] Resume a paused bill.
- [ ] Confirm resuming does not silently change the due date.
- [ ] Reject an empty PATCH body.
- [ ] Reject invalid field values.
- [ ] Attempt to update another user's bill.
- [ ] Confirm existing transactions are not rewritten.

### 19.5 Delete bill

- [ ] Delete an existing bill.
- [ ] Delete a nonexistent bill.
- [ ] Attempt to delete another user's bill.
- [ ] Confirm the bill record is removed.
- [ ] Confirm linked transaction records remain.
- [ ] Confirm `recurring_bill_id` becomes null after deletion.
- [ ] Verify SQLite foreign-key enforcement and deployed schema.

### 19.6 Pay bill

- [ ] Record a valid payment.
- [ ] Reject missing amount or date.
- [ ] Reject zero/negative amount.
- [ ] Reject invalid date format.
- [ ] Confirm the new transaction type is `Expense`.
- [ ] Confirm transaction owner is the authenticated user.
- [ ] Confirm description and category are copied from the bill.
- [ ] Confirm actual amount and actual payment date are stored.
- [ ] Confirm bill ID and scheduled occurrence date are stored on the transaction.
- [ ] Confirm next due date advances exactly once.
- [ ] Reject payment for another user's bill.
- [ ] Reject payment for an inactive bill if that is the service rule.
- [ ] Reject a duplicate payment for the same scheduled occurrence.
- [ ] Confirm a failed operation does not leave a partial transaction or due-date update.

### 19.7 Link existing transaction

- [ ] Link an existing expense transaction.
- [ ] Reject a missing transaction ID.
- [ ] Reject an invalid/non-positive transaction ID.
- [ ] Reject a nonexistent transaction.
- [ ] Reject a transaction belonging to another user.
- [ ] Reject an income transaction.
- [ ] Reject a transaction already linked to a recurring bill.
- [ ] Confirm the existing transaction amount is unchanged.
- [ ] Confirm category, description, and actual date are unchanged.
- [ ] Confirm bill ID and scheduled occurrence date are set.
- [ ] Confirm next due date advances exactly once.
- [ ] Reject a duplicate payment for the same occurrence.
- [ ] Confirm failed linking does not leave a partial update.

### 19.8 Cross-cutting checks

- [ ] Test all seven routes without authentication.
- [ ] Confirm validation errors use the documented response structure.
- [ ] Confirm service exceptions map to the intended HTTP statuses.
- [ ] Confirm database exceptions are rolled back and safely reported.
- [ ] Confirm the deployed database contains all model changes.
- [ ] Confirm the frontend uses the documented request and response keys.

---

## 20. Current Limitations and Non-Goals

The recurring-bill module manages schedules and records associations with transactions. It is not a payment gateway or an automatic debit system.

The following distinctions should remain clear:

| Capability | Scope |
|---|---|
| Create and manage recurring bills | Included |
| Dynamic upcoming/due/overdue/paused status | Included |
| Record a payment as a linked expense | Included as a route workflow |
| Link an already-created expense transaction | Included as a route workflow |
| Automatic external payment | Not included |
| Automatic bank/account debit | Not included |
| Background scheduler that pays bills | Not included |
| Dedicated notifications/reminders system | Not established by these routes |
| Separate payment-history table | Not used in the described design |
| Third additional endpoint beyond the two payment/link routes | Not defined in the current blueprint |

---

## 21. Implementation Verification Notes

This document consolidates the five CRUD routes and the two additional route handlers present in the recurring-bills blueprint.

Before marking the entire module as fully tested, review the current `app/services/recurring_bills_service.py` and run the checklist in Section 19. In particular, verify:

1. The payment service checks ownership and active status.
2. The link service checks transaction ownership, expense type, and existing linkage.
3. Both workflows use the bill's current scheduled occurrence.
4. Duplicate occurrence checks and the database unique constraint agree.
5. The bill's next due date advances only after a successful operation.
6. Failed operations roll back all related database changes.
7. Monthly and yearly date edge cases follow a deliberate, documented policy.
8. The deployed database has the new transaction columns and constraints.

Do not describe these checks as passed until the service code and runtime tests confirm them.

---

## 22. Final Summary

The SpendWise Recurring Bills module separates expected recurring expenses from actual financial transactions.

The API blueprint defines seven routes:

- List recurring bills with optional filters.
- Create a recurring bill.
- Retrieve one recurring bill.
- Partially update, pause, or resume a bill.
- Delete a recurring bill.
- Record a payment by creating a linked expense transaction.
- Link an existing expense transaction to a bill.

The data model supports optional transaction-to-bill associations and stores the scheduled occurrence date associated with a payment. The module uses JWT authentication, user-scoped operations, Marshmallow validation, SQLAlchemy models, and a service layer.

The two payment-related routes are part of the documented API surface, but their service-level guarantees and full runtime behavior must be confirmed against the latest service implementation and tests before the module is labelled fully verified.

**Document status:** Consolidated API reference for the seven blueprint routes.  
**Next verification step:** Review the latest `app/services/recurring_bills_service.py` and execute the Section 19 test checklist.
