
const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:5000"
).replace(/\/+$/, "");

const BASE_URL = `${API_ORIGIN}/api`;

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
    cache: "no-store",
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

  let payload = null;

  if (response.status !== 204) {
    const contentType = response.headers.get("content-type");

    if (contentType?.includes("application/json")) {
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
    }
  }

  if (!response.ok || payload?.success === false) {
    throw new Error(
      payload?.message ||
      payload?.error ||
      `API Error (${response.status})`
    );
  }

  return payload;
}
