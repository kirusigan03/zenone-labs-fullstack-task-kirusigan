import { apiRequest } from "@/lib/api-client";
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from "@/types/api";

export const authApi = {
  register(payload: RegisterPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: payload,
      skipUnauthorizedRedirect: true,
    });
  },

  login(payload: LoginPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: payload,
      skipUnauthorizedRedirect: true,
    });
  },

  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/auth/logout", {
      method: "POST",
      skipUnauthorizedRedirect: true,
    });
  },

  getCurrentUser(): Promise<User> {
    return apiRequest<User>("/auth/me", {
      method: "GET",
      skipUnauthorizedRedirect: true,
    });
  },
};
