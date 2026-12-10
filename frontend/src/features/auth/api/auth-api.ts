import { apiRequest } from "@/lib/api-client";
import type {
  AuthResponse,
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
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

  updateProfile(payload: UpdateProfilePayload): Promise<User> {
    return apiRequest<User>("/users/me", {
      method: "PATCH",
      body: payload,
    });
  },

  changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    return apiRequest<{ message: string }>("/users/me/password", {
      method: "PUT",
      body: payload,
      skipUnauthorizedRedirect: true,
    });
  },
};
