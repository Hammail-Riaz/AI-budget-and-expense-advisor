# 1. Register User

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

# 2. Login User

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

# 3. Get Current User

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