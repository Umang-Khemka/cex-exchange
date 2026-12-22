import { http } from "./client";
import type { User } from "../types";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  username: string;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    http.post<{ user: User }>("/auth/login", payload).then((res) => res.data.user),
  register: (payload: RegisterPayload) =>
    http.post<{ user: User }>("/auth/register", payload).then((res) => res.data.user),
  logout: () => http.post("/auth/logout").then(() => undefined),
  me: () => http.get<{ user: User }>("/auth/me").then((res) => res.data.user),
};
