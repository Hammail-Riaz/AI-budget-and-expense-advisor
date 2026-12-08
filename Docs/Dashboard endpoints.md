# **Get Dashboard Statistics**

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
