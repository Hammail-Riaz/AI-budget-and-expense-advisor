# **1. Create a Transaction**

Creates a new income or expense transaction for the authenticated user.

**Endpoint:** `POST /api/transactions`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description                |
| --------------- | ------ | -------- | -------------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>`    |
| `Content-Type`  | string | Yes      | Must be `application/json` |

### **Request Body Parameters**

| Field         | Type   | Required | Description                                    |
| ------------- | ------ | -------- | ---------------------------------------------- |
| `amount`      | number | Yes      | Transaction amount (must be greater than 0).   |
| `category`    | string | Yes      | Transaction category.                          |
| `type`        | string | Yes      | Either `Income` or `Expense`.                  |
| `description` | string | No       | Optional description (maximum 255 characters). |
| `date`        | string | Yes      | Transaction date in `YYYY-MM-DD` format.       |

### Available Categories

**Income Categories:**
- Pocket Money
- Salary
- Freelancing
- Business Income
- Other Income

**Expense Categories:**
- Food
- Transport
- Education
- Shopping
- Entertainment
- Bills
- Healthcare
- Other

The category must match the selected transaction type.


### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `POST`
- URL: `http://127.0.0.1:5000/api/transactions`
- Add the headers shown above.
- In the **Auth** tab, select Bearer and provide the user's access token.
- In the **Body** tab, select JSON and enter:

```
{
  "amount": 1500,
  "category": "Food",
  "type": "Expense",
  "description": "Lunch",
  "date": "2026-11-20"
}
```

### **Responses**

#### `201 Created`**&#x20;— Success**

Returns the newly created transaction.

```
{
  "success": true,
  "message": "Transaction added successfully",
  "transaction": {
    "amount": "1500.00",
    "category": "Food",
    "date": "2026-11-20",
    "description": "Lunch",
    "id": 1,
    "type": "Expense"
  }
}
```

The transaction ID is generated automatically, and the transaction is linked to the authenticated user's account.

#### **Error Responses**

| Status Code                 | Description                                      |
| --------------------------- | ------------------------------------------------ |
| `400 Bad Request`           | Missing JSON data or invalid transaction fields. |
| `401 Unauthorized`          | Missing or expired authentication token.         |
| `422 Unprocessable Entity`  | Invalid JWT token.                               |
| `500 Internal Server Error` | Database error or unexpected server error.       |



# **2. Get All Transactions**

Retrieves all income and expense transactions belonging to the authenticated user.

**Endpoint:** `GET /api/transactions`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description             |
| --------------- | ------ | -------- | ----------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>` |

### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `GET`
- URL: `http://127.0.0.1:5000/api/transactions`
- In the **Auth** tab, select Bearer and provide the user's access token.
- No request body or additional parameters are required.

### **Responses**

#### `200 OK`**&#x20;— Success**

Returns all transactions belonging to the authenticated user, sorted by date in descending order. Transactions with the same date are sorted by ID in descending order.

```
{
  "success": true,
  "message": "Transactions retrieved successfully",
  "transactions": [
    {
      "id": 2,
      "amount": "10000.00",
      "category": "Pocket Money",
      "type": "Income",
      "description": "Monthly pocket money",
      "date": "2026-11-20"
    },
    {
      "id": 1,
      "amount": "1500.00",
      "category": "Food",
      "type": "Expense",
      "description": "Lunch",
      "date": "2026-11-20"
    }
  ]
}
```

If the authenticated user has no transactions, the endpoint returns an empty array.

**Example Empty Response:**

```
{
  "success": true,
  "message": "Transactions retrieved successfully",
  "transactions": []
}
```

#### **Error Responses**

| Status Code                 | Description                                |
| --------------------------- | ------------------------------------------ |
| `401 Unauthorized`          | Missing or expired authentication token.   |
| `422 Unprocessable Entity`  | Invalid JWT token.                         |
| `500 Internal Server Error` | Database error or unexpected server error. |

# **3. Delete a Transaction**

Deletes a specific transaction belonging to the authenticated user using its unique transaction ID.

**Endpoint:** `DELETE /api/transactions/{transaction_id}`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description             |
| --------------- | ------ | -------- | ----------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>` |

### **URL Parameters**

| Parameter        | Type    | Required | Description                      |
| ---------------- | ------- | -------- | -------------------------------- |
| `transaction_id` | integer | Yes      | ID of the transaction to delete. |

**Request Body:** Not required.

### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `DELETE`
- URL: `http://127.0.0.1:5000/api/transactions/1`
- In the **Auth** tab, select Bearer and provide the user's access token.
- No request body is required.

### **Responses**

#### `200 OK`**&#x20;— Success**

Returns a confirmation message and the ID of the deleted transaction.

```
{
  "success": true,
  "message": "Transaction deleted successfully",
  "transaction_id": 1
}
```

#### **Error Responses**

`404 Not Found`**&#x20;— Transaction not found**

Returned when the transaction does not exist or does not belong to the authenticated user.

```
{
  "success": false,
  "message": "Transaction not found"
}
```

| Status Code                 | Description                                            |
| --------------------------- | ------------------------------------------------------ |
| `401 Unauthorized`          | Missing or expired authentication token.               |
| `422 Unprocessable Entity`  | Invalid JWT token.                                     |
| `404 Not Found`             | Transaction does not exist or belongs to another user. |
| `500 Internal Server Error` | Database error or unexpected server error.             |

**Important:** A user can only retrieve and delete their own transactions. The backend identifies the user through their JWT token, so no `user_id` needs to be included in the request.


# **4. Create or Update Monthly Budget**

Creates a new monthly budget or updates an existing budget for the authenticated user.

**Endpoint:** `POST /api/budget`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description                |
| --------------- | ------ | -------- | -------------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>`    |
| `Content-Type`  | string | Yes      | Must be `application/json` |

### **Request Body Parameters**

| Field           | Type    | Required | Description                                      |
| --------------- | ------- | -------- | ------------------------------------------------ |
| `monthly_limit` | number  | Yes      | Monthly spending limit (must be greater than 0). |
| `month`         | integer | Yes      | Month number (1–12).                             |
| `year`          | integer | Yes      | Year (2020–2100).                                |

### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `POST`
- URL: `http://127.0.0.1:5000/api/budget`
- In the **Auth** tab, select Bearer and provide the user's access token.
- In the **Body** tab, select JSON and enter:

```
{
  "monthly_limit": 20000,
  "month": 11,
  "year": 2026
}
```

### **Responses**

#### `200 OK`**&#x20;— Success**

Returns the newly created or updated budget.

```
{
  "success": true,
  "message": "Budget saved successfully",
  "budget": {
    "id": 1,
    "monthly_limit": "20000.00",
    "month": 11,
    "year": 2026
  }
}
```

**Create vs Update Behavior:**

- **New budget:** Creates a record if the authenticated user has no budget for the specified month and year.
- **Existing budget:** Updates the monthly limit while keeping the existing budget ID.
- Each user's budget is managed independently.

#### **Error Responses**

| Status Code                 | Description                                 |
| --------------------------- | ------------------------------------------- |
| `400 Bad Request`           | Missing JSON data or invalid budget fields. |
| `401 Unauthorized`          | Missing or expired authentication token.    |
| `422 Unprocessable Entity`  | Invalid JWT token.                          |
| `500 Internal Server Error` | Database error or unexpected server error.  |

# **5. Retrieve Monthly Budget**

Retrieves the authenticated user's budget for a specified month and year. If query parameters are omitted, the current month and year are used.

**Endpoint:** `GET /api/budget`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description             |
| --------------- | ------ | -------- | ----------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>` |

### **Query Parameters**

| Parameter | Type    | Required | Description                                         |
| --------- | ------- | -------- | --------------------------------------------------- |
| `month`   | integer | No       | Month number (1–12). Defaults to the current month. |
| `year`    | integer | No       | Year (2020–2100). Defaults to the current year.     |

### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `GET`
- URL: `http://127.0.0.1:5000/api/budget?month=11&year=2026`
- In the **Auth** tab, select Bearer and provide the user's access token.
- No request body is required.

**To retrieve the current month's budget:**

```
GET http://127.0.0.1:5000/api/budget
```

### **Responses**

#### `200 OK`**&#x20;— Success**

Returns the requested monthly budget.

```
{
  "success": true,
  "message": "Budget retrieved successfully",
  "budget": {
    "id": 1,
    "monthly_limit": "25000.00",
    "month": 11,
    "year": 2026
  }
}
```

#### **Error Responses**

`400 Bad Request`**&#x20;— Invalid parameters**

Invalid month:

```
{
  "success": false,
  "message": "Month must be between 1 and 12"
}
```

Invalid year:

```
{
  "success": false,
  "message": "Year must be between 2020 and 2100"
}
```

Invalid integer values:

```
{
  "success": false,
  "message": "Month and year must be valid integers"
}
```

`404 Not Found`**&#x20;— Budget not found**

Returned when the authenticated user has no budget for the requested month and year.

```
{
  "success": false,
  "message": "Budget not found"
}
```

| Status Code                 | Description                                |
| --------------------------- | ------------------------------------------ |
| `401 Unauthorized`          | Missing or expired authentication token.   |
| `422 Unprocessable Entity`  | Invalid JWT token.                         |
| `500 Internal Server Error` | Database error or unexpected server error. |

**Important:** Both endpoints operate on the authenticated user's budgets only. The backend identifies the user through the JWT token, so there is no need to send a `user_id`.

Also, when only one query parameter is provided, the other defaults to the current month or year. For example, `?month=11` uses November of the current year.


# **6. Get Dashboard Statistics**

Retrieves the authenticated user's current month's financial overview, including total income, total expenses, balance, monthly budget, and remaining budget.

**Endpoint:** `GET /api/dashboard`\
**Authentication:** Bearer Token (JWT required)

### **Headers**

| Name            | Type   | Required | Description             |
| --------------- | ------ | -------- | ----------------------- |
| `Authorization` | string | Yes      | `Bearer <ACCESS_TOKEN>` |

### **Example Request**

**Using Thunder Client (VS Code):**

- Method: `GET`
- URL: `http://127.0.0.1:5000/api/dashboard`
- In the **Auth** tab, select Bearer and provide the user's access token.
- No request body or additional parameters are required.

### **Responses**

#### `200 OK`**&#x20;— Success**

Returns the authenticated user's current month's financial statistics.

```
{
  "success": true,
  "message": "Dashboard statistics retrieved successfully",
  "dashboard": {
    "period": {
      "month": 11,
      "year": 2026
    },
    "total_income": "10000.00",
    "total_expenses": "1500.00",
    "balance": "8500.00",
    "monthly_budget": null,
    "remaining_budget": null
  }
}
```

### **Response Fields**

| Field              | Description                                                         |
| ------------------ | ------------------------------------------------------------------- |
| `period`           | Current month and year.                                             |
| `total_income`     | Total income transactions for the current month.                    |
| `total_expenses`   | Total expense transactions for the current month.                   |
| `balance`          | Total income minus total expenses.                                  |
| `monthly_budget`   | Monthly budget limit, or `null` if no budget exists.                |
| `remaining_budget` | Monthly budget minus total expenses, or `null` if no budget exists. |

**Note:** Monetary values are returned as decimal strings with two decimal places.

### **Calculation Logic**

The backend calculates the dashboard statistics using the following formulas:

- **Total Income:** Sum of current month's income transactions.
- **Total Expenses:** Sum of current month's expense transactions.
- **Balance:** Total Income − Total Expenses.
- **Remaining Budget:** Monthly Budget − Total Expenses.

If no monthly budget exists, `monthly_budget` and `remaining_budget` return `null`.

#### **Error Responses**

| Status Code                 | Description                                |
| --------------------------- | ------------------------------------------ |
| `401 Unauthorized`          | Missing or expired authentication token.   |
| `422 Unprocessable Entity`  | Invalid JWT token.                         |
| `500 Internal Server Error` | Database error or unexpected server error. |

**Important:**

- Statistics are calculated for the current month automatically.
- Each user receives statistics based only on their own transactions and budget.
- No request body or query parameters are required.
- A negative balance is valid and means expenses exceed income.

# **7. Retrieve Spending Analytics**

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

## 8. Generate AI Financial Advice

Generates personalized financial advice using the authenticated user's financial data and the Groq AI API.

**Endpoint:** `POST /api/ai/advice`  
**Authentication:** Bearer Token (JWT required)

---

### Headers

| Name | Type | Required | Description |
|---|---|---|---|
| Authorization | Bearer Token | Yes | JWT access token of the authenticated user |

### Request Body Parameters

No request body is required.

The endpoint automatically retrieves the authenticated user's financial data using their JWT identity.

### Query Parameters

None.

### Example Request

**Using Thunder Client (VS Code):**

- **Method:** `POST`
- **URL:** `http://127.0.0.1:5000/api/ai/advice`
- **Auth:** Select Bearer and provide the user's access token.
- **Body:** No body required.

### Responses

#### `200 OK` — Success

AI financial advice was generated successfully.

**Example Response:**

```json
{
  "success": true,
  "message": "AI financial advice generated successfully",
  "financial_report": {
    "month": "...",
    "year": "...",
    "total_income": "...",
    "total_expenses": "...",
    "budget": "...",
    "category_breakdown": "..."
  },
  "advice": "AI-generated financial advice..."
}
```

*Note: The financial report fields above illustrate the report's main data categories. Refer to the actual API response for the complete structure.*

#### Error Responses

| Status Code | Description |
|---|---|
| `401 Unauthorized` | Missing or invalid authentication token |
| `422 Unprocessable Entity` | Invalid JWT token format or claims |
| `503 Service Unavailable` | Groq API key is not configured |
| `500 Internal Server Error` | Database error or unexpected server error |
| Other AI service error codes | Errors returned by the AI service, such as authentication, rate-limit, or connection failures |

### Important Notes

- JWT authentication is required to access this endpoint.
- The user's ID is extracted from the JWT token using `get_jwt_identity()`.
- The endpoint retrieves only the authenticated user's financial data.
- The financial report includes current-month income, expenses, budget information, and category-wise expense breakdown.
- The financial report is passed to the Groq AI API to generate personalized financial advice.
- Users cannot provide another user's ID to access their financial information.
- The endpoint does not create or modify any database records.
- A valid `GROQ_API_KEY` must be configured in the backend environment.

# 8. Register User

Creates a new user account, securely hashes their password, and generates a JWT access token for authentication.

**Endpoint:** `POST /api/auth/register`  
**Authentication:** Not required (Public endpoint)

---

### Headers

| Name | Type | Required | Description |
|---|---|---|---|
| Content-Type | application/json | Yes | Specifies JSON request data |

### Request Body Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| full_name | String | Yes | User's full name (maximum 100 characters) |
| email | String | Yes | User's email address (maximum 255 characters) |
| password | String | Yes | User's password (minimum 8 characters) |

### Example Request

**Using Thunder Client (VS Code):**

- **Method:** `POST`
- **URL:** `http://127.0.0.1:5000/api/auth/register`
- **Body:** Select JSON and provide:

```json
{
  "full_name": "Ahmed Khan",
  "email": "ahmed@example.com",
  "password": "password123"
}
```

### Responses

#### `201 Created` — Success

Account created successfully. Returns the user's profile and JWT access token.

```json
{
  "message": "Account created successfully",
  "user": {
    "id": 1,
    "full_name": "Ahmed Khan",
    "email": "ahmed@example.com"
  },
  "access_token": "your_jwt_access_token"
}
```

#### Error Responses

| Status Code | Description |
|---|---|
| `400 Bad Request` | Invalid JSON, missing fields, incorrect field types, or invalid input |
| `409 Conflict` | Email address is already registered |

### Important Notes

- Registration does not require authentication.
- Email addresses are converted to lowercase before saving.
- Passwords are securely hashed before being stored in the database.
- Duplicate email addresses are not allowed.
- The response never exposes the user's password or password hash.
- A JWT access token is generated immediately after successful registration, so the user can access protected endpoints without logging in again.

---

# 9. Login User

Authenticates an existing user using their email and password and generates a JWT access token.

**Endpoint:** `POST /api/auth/login`  
**Authentication:** Not required (Public endpoint)

---

### Headers

| Name | Type | Required | Description |
|---|---|---|---|
| Content-Type | application/json | Yes | Specifies JSON request data |

### Request Body Parameters

| Parameter | Type | Required | Description |
|---|---|---|---|
| email | String | Yes | Registered user's email address |
| password | String | Yes | User's account password |

### Example Request

**Using Thunder Client (VS Code):**

- **Method:** `POST`
- **URL:** `http://127.0.0.1:5000/api/auth/login`
- **Body:** Select JSON and provide:

```json
{
  "email": "ahmed@example.com",
  "password": "password123"
}
```

### Responses

#### `200 OK` — Success

Login successful. Returns the user's profile and a new JWT access token.

```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "full_name": "Ahmed Khan",
    "email": "ahmed@example.com"
  },
  "access_token": "your_jwt_access_token"
}
```

#### Error Responses

| Status Code | Description |
|---|---|
| `400 Bad Request` | Invalid JSON, missing fields, incorrect field types, or invalid email |
| `401 Unauthorized` | Incorrect email or password |

### Important Notes

- Login does not require authentication.
- Email addresses are normalized to lowercase before searching.
- Passwords are verified against their stored hashes.
- The same error message is returned for an incorrect email or password.
- A new JWT access token is generated after successful authentication.
- The response never exposes the user's password or password hash.

---

# 10. Get Current User

Retrieves the profile information of the currently authenticated user using their JWT access token.

**Endpoint:** `GET /api/auth/me`  
**Authentication:** Bearer Token (JWT required)

---

### Headers

| Name | Type | Required | Description |
|---|---|---|---|
| Authorization | Bearer Token | Yes | JWT access token of the authenticated user |

### Request Body Parameters

No request body is required.

### Example Request

**Using Thunder Client (VS Code):**

- **Method:** `GET`
- **URL:** `http://127.0.0.1:5000/api/auth/me`
- **Auth:** Select Bearer and provide the user's access token.
- **Body:** No body required.

### Responses

#### `200 OK` — Success

Returns the authenticated user's profile information.

```json
{
  "user": {
    "id": 1,
    "full_name": "Ahmed Khan",
    "email": "ahmed@example.com"
  }
}
```

#### Error Responses

| Status Code | Description |
|---|---|
| `401 Unauthorized` | Missing or invalid authentication token |
| `422 Unprocessable Entity` | Invalid JWT token format or claims |
| `404 Not Found` | Authenticated user's account does not exist |

### Important Notes

- A valid JWT access token is required.
- The user's ID is extracted from the verified JWT token using `get_jwt_identity()`.
- The endpoint retrieves the user directly from the database using their ID.
- Users can only retrieve their own profile.
- This endpoint is useful for retrieving the logged-in user's information when the application needs to verify the current session.
- The response never exposes the user's password or password hash.