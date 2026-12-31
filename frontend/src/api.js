import axios from "axios";
import API_BASE_URL from "./config";

const TOKEN_KEY = "mpms_token";
const USER_KEY = "mpms_username";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function getStoredUsername() {
  return localStorage.getItem(USER_KEY) || "Admin";
}

export function setAuthSession(token, username) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, username);
  axios.defaults.headers.common.Authorization = `Token ${token}`;
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  delete axios.defaults.headers.common.Authorization;
}

// Initialize axios default header if token already exists in storage
const existingToken = getAuthToken();
if (existingToken) {
  axios.defaults.headers.common.Authorization = `Token ${existingToken}`;
}

export async function apiFetch(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Token ${token}`;
  }

  return fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
}
