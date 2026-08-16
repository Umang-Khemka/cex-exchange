import authInstance from "./authInstance";
import type { User } from "../types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}


export const authApi = {
  login: (payload: LoginPayload) =>
    authInstance.post<{ user: User }>("/login", payload).then((res) => res.data.user),

  register: (payload: RegisterPayload) =>
    authInstance.post<{ user: User }>("/register", payload).then((res) => res.data.user),

  logout: () => authInstance.post("/logout").then(() => undefined),

  me: () => authInstance.get<{ user: User }>("/me").then((res) => res.data.user),
};