import axios from "axios";

// Base URL comes from Vite env so it's easy to point at a different
// backend (staging, production) without touching code.
const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// Request interceptor — attach the JWT (if we have one) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("se_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — on 401 (expired/invalid token), clear the stored
// session and let the app react (AppContext listens for "se:unauthorized"
// and logs the user out, ProtectedRoute then redirects to /login).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem("se_token");
      localStorage.removeItem("se_user");
      window.dispatchEvent(new Event("se:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default api;

// Turns an Axios/network error into a short, user-facing message.
export function extractErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (err?.message === "Network Error") return "Can't reach the server. Check your connection and try again.";
  return fallback;
}
