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
