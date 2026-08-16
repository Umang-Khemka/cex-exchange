import axios from "axios";

const authInstance = axios.create({
  baseURL:
    import.meta.env.MODE === "development"
      ? "http://localhost:3000/api/auth"
      : "/api/auth",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

authInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export default authInstance;