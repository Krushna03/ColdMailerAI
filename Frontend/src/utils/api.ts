import axios, { InternalAxiosRequestConfig } from "axios";
import { clearAuthData } from "./localStorage";

const API_BASE_URL = import.meta.env.VITE_BASE_URL;

const AUTH_FREE_PATHS = [
  "/api/v1/user/login",
  "/api/v1/user/register",
  "/api/v1/user/logout",
  "/api/v1/user/refresh-token",
  "/api/v1/user/google",
  "/api/v1/contact",
  "/api/v1/community",
];

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "X-Requested-With": "XMLHttpRequest",
  },
});

let refreshPromise: Promise<void> | null = null;

/**
 * Calls POST /api/v1/user/refresh-token once (deduplicated across concurrent 401s).
 * Relies strictly on httpOnly cookies (withCredentials: true) — no tokens touch JS/localStorage.
 */
export async function refreshAccessToken(): Promise<void> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = axios
    .post(
      `${API_BASE_URL || ""}/api/v1/user/refresh-token`,
      {},
      {
        withCredentials: true,
        headers: { "X-Requested-With": "XMLHttpRequest" },
      }
    )
    .then(() => undefined)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const requestUrl = originalRequest?.url || "";
    const isAuthFree = AUTH_FREE_PATHS.some((path) => requestUrl.includes(path));
    const isMailboxEndpoint = requestUrl.includes("/mailboxes");

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthFree &&
      !isMailboxEndpoint
    ) {
      originalRequest._retry = true;

      try {
        await refreshAccessToken();
        return api(originalRequest);
      } catch (refreshError) {
        clearAuthData();
        const isSessionProbe = requestUrl.includes("/api/v1/user/getCurrentUser");
        if (!isSessionProbe && window.location.pathname !== "/sign-in") {
          window.location.href = "/sign-in";
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
