import { create } from "zustand";
import type { LoginPayload, RegisterPayload } from "../api/auth";
import { authApi } from "../api/auth";
import type { User } from "../types";

type AuthStatus = "idle" | "checking" | "authenticated" | "unauthenticated";

interface AuthState {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  login: (payload: LoginPayload) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",
  error: null,

  // Call once on app mount. Relies purely on the cookie — no token in
  // localStorage/Zustand persistence needed, which is correct for httpOnly cookies.
  checkAuth: async () => {
    set({ status: "checking" });
    try {
      const user = await authApi.me();
      set({ user, status: "authenticated", error: null });
    } catch {
      set({ user: null, status: "unauthenticated" });
    }
  },

  login: async (payload) => {
    set({ error: null });
    try {
      const user = await authApi.login(payload);
      set({ user, status: "authenticated" });
      return true;
    } catch (err: any) {
      set({
        status: "unauthenticated",
        error: err?.response?.data?.message ?? "Invalid username or password",
      });
      return false;
    }
  },

  register: async (payload) => {
    set({ error: null });
    try {
      const user = await authApi.register(payload);
      set({ user, status: "authenticated" });
      return true;
    } catch (err: any) {
      set({
        status: "unauthenticated",
        error: err?.response?.data?.message ?? "Could not create account",
      });
      return false;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } finally {
      set({ user: null, status: "unauthenticated" });
    }
  },

  clearError: () => set({ error: null }),
}));

// Global session-death handler — fires from the axios interceptor above.
window.addEventListener("auth:unauthorized", () => {
  useAuthStore.setState({ user: null, status: "unauthenticated" });
});