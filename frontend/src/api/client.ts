import axios from "axios";

// Same-origin: Vite proxies /api to the backend in development.
export const http = axios.create({ baseURL: "/api", withCredentials: true });

http.interceptors.response.use(undefined, (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    window.dispatchEvent(new CustomEvent("auth:unauthorized"));
  }
  return Promise.reject(error);
});

export function errorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;
  const message = error.response?.data?.message;
  if (typeof message === "string") return message;
  return error.response && error.response.status < 500
    ? fallback
    : "Can't reach the server. Check your connection and try again.";
}

/** True only when the server actually said there is no valid session. */
export function isSignedOut(error: unknown): boolean {
  return axios.isAxiosError(error) && [401, 404].includes(error.response?.status ?? 0);
}
