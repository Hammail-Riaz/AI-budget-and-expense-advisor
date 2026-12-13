
# Generate AI Financial Advice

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
