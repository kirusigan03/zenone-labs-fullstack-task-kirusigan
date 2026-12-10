"use client";

import React, { createContext, useCallback, useContext, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi } from "@/features/auth/api/auth-api";
import { setUnauthorizedHandler } from "@/lib/api-client";
import type { LoginPayload, RegisterPayload, User } from "@/types/api";

export const AUTH_QUERY_KEY = ["auth", "me"] as const;

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  updateSessionUser: (user: User) => void;
  clearSessionAfterPasswordChange: () => void;
  isLoggingOut: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();

  const sessionQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: () => authApi.getCurrentUser(),
    retry: false,
    staleTime: 60_000,
  });

  const handleUnauthorized = useCallback(() => {
    queryClient.setQueryData(AUTH_QUERY_KEY, null);
    queryClient.removeQueries({ queryKey: ["tasks"] });
    if (pathname !== "/login" && pathname !== "/register") {
      toast.error("Your session expired. Please sign in again.");
      router.replace("/login");
    }
  }, [pathname, queryClient, router]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (data) => {
      queryClient.removeQueries({ queryKey: ["tasks"] });
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
    },
  });

  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (data) => {
      queryClient.removeQueries({ queryKey: ["tasks"] });
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      queryClient.clear();
      router.replace("/login");
    },
  });

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await loginMutation.mutateAsync(payload);
      return response.user;
    },
    [loginMutation]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const response = await registerMutation.mutateAsync(payload);
      return response.user;
    },
    [registerMutation]
  );

  const logout = useCallback(async () => {
    await logoutMutation.mutateAsync();
  }, [logoutMutation]);

  const updateSessionUser = useCallback(
    (nextUser: User) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
    },
    [queryClient]
  );

  const clearSessionAfterPasswordChange = useCallback(() => {
    queryClient.clear();
    router.replace("/login");
  }, [queryClient, router]);

  const user = sessionQuery.data ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading: sessionQuery.isPending,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateSessionUser,
        clearSessionAfterPasswordChange,
        isLoggingOut: logoutMutation.isPending,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
