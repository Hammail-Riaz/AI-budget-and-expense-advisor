// const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

// export async function api(endpoint, { method = "GET", body, headers = {}, signal } = {}) {
//   const token = localStorage.getItem("spendwise_token");

//   const config = {
//     method,
//     headers: {
//       "Content-Type": "application/json",
//       ...(token ? { Authorization: `Bearer ${token}` } : {}),
//       ...headers,
//     },
//     signal,
//   };

//   if (body !== undefined) {
//     config.body = typeof body === "string" ? body : JSON.stringify(body);
//   }

//   const response = await fetch(`${BASE_URL}${endpoint}`, config);

//   let payload = null;
//   const contentType = response.headers.get("content-type");
//   if (contentType && contentType.includes("application/json")) {
//     payload = await response.json();
//   }

//   if (!response.ok) {
//     throw new Error(payload?.message || `API Error (${response.status})`);
//   }

//   return payload;
// }
// const BASE_URL =
//   import.meta.env.VITE_API_BASE_URL ||
//   "http://127.0.0.1:5000/api";

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:5000"
).replace(/\/+$/, "");

const BASE_URL = `${API_ORIGIN}/api`;



// const BASE_URL = (
//   import.meta.env.VITE_API_BASE_URL || "/api"
// ).replace(/\/$/, "");

export async function api(
  endpoint,
  {
    method = "GET",
    body,
    headers = {},
    signal,
  } = {}
) {
  const token = localStorage.getItem("spendwise_token");

  const config = {
    method,
    headers: {
      ...(body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...headers,
    },
    signal,
  };

  if (body !== undefined) {
    config.body =
      typeof body === "string"
        ? body
        : JSON.stringify(body);
  }

  let response;

  try {
    response = await fetch(
      `${BASE_URL}${endpoint}`,
      config
    );
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Unable to connect to the server. Please try again."
    );
  }

  const contentType = response.headers.get("content-type");

  let payload = null;

  if (contentType?.includes("application/json")) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new Error(
      payload?.message ||
      payload?.error ||
      `API Error (${response.status})`
    );
  }

  return payload;
}

