import { create } from "zustand";
import { authApi, type LoginPayload, type RegisterPayload } from "../api/auth";
import { errorMessage, isSignedOut } from "../api/client";
import { socket } from "../lib/websocket";
import type { User } from "../types";
import { useUiStore } from "./uiStore";

interface AuthState {
  user: User | null;
  /** "checking" until the server has confirmed whether there is a session. */
  status: "checking" | "authenticated" | "guest";
  /** The session ran out while the app was open. */
  expired: boolean;
  clearExpired: () => void;
  checkAuth: () => Promise<void>;
  /** Both resolve to an error message, or null on success. */
  login: (payload: LoginPayload) => Promise<string | null>;
  register: (payload: RegisterPayload) => Promise<string | null>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => {
  const signIn = async (request: Promise<User>, fallback: string) => {
    try {
      set({ user: await request, status: "authenticated" });
      socket.reconnect(); // the live feed reads the user from the new session cookie
      return null;
    } catch (error) {
      return errorMessage(error, fallback);
    }
  };

  return {
    user: null,
    status: "checking",
    expired: false,
    clearExpired: () => set({ expired: false }),

    // The session lives in an httpOnly cookie, so the server is the only source
    // of truth. A network or server error is retried, not treated as a logout.
    checkAuth: async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          set({ user: await authApi.me(), status: "authenticated" });
          return;
        } catch (error) {
          if (isSignedOut(error)) {
            set({ user: null, status: "guest" });
            return;
          }
          await new Promise((r) => setTimeout(r, Math.min(1000 * 2 ** attempt, 15_000)));
          if (useAuthStore.getState().status !== "checking") return;
        }
      }
    },

    login: (payload) => signIn(authApi.login(payload), "Email or password is incorrect."),
    register: (payload) => signIn(authApi.register(payload), "Could not create the account."),

    logout: async () => {
      try {
        await authApi.logout();
        set({ user: null, status: "guest" });
        socket.reconnect();
      } catch (error) {
        useUiStore.getState().notify(errorMessage(error, "Could not log out."), "error");
      }
    },
  };
});

// Any 401 while signed in means the session ran out.
window.addEventListener("auth:unauthorized", () => {
  if (useAuthStore.getState().status !== "authenticated") return;
  useAuthStore.setState({ user: null, status: "guest", expired: true });
});
