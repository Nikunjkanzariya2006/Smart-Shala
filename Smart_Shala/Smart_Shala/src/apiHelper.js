// =============================================
//  API HELPER — Auth-aware fetch wrapper
//  401/403 milne par auto-logout karo
// =============================================

import BASE_URL from "./api";

/**
 * Authenticated fetch — token automatically attach hota hai.
 * 401 ya 403 milne par localStorage clear karke /login pe redirect.
 */
export async function authFetch(path, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 || response.status === 403) {
    localStorage.clear();
    window.location.href = "/login";
    throw new Error("Session expired. Please login again.");
  }

  return response;
}
