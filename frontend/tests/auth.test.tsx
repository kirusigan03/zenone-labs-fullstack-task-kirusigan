import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError, apiRequest, setUnauthorizedHandler } from "@/lib/api-client";
import { LoginForm } from "@/features/auth/components/login-form";
import { RegisterForm } from "@/features/auth/components/register-form";
import { ProtectedRoute } from "@/features/auth/components/protected-route";

const mockReplace = vi.fn();
const mockLogin = vi.fn();
const mockRegister = vi.fn();
let mockAuthState = {
  user: null as { id: string; name: string; email: string; createdAt: string } | null,
  isLoading: false,
  isAuthenticated: false,
  login: mockLogin,
  register: mockRegister,
  logout: vi.fn(),
  isLoggingOut: false,
};

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => "/dashboard",
}));

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => mockAuthState,
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("API client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setUnauthorizedHandler(null);
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
  });

  it("attaches X-XSRF-TOKEN header on mutations and parses ProblemDetail errors", async () => {
    document.cookie = "XSRF-TOKEN=csrf-test-token; path=/";
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          title: "Invalid Credentials",
          status: 401,
          detail: "Invalid email or password",
        }),
        { status: 401, headers: { "Content-Type": "application/problem+json" } }
      )
    );

    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    await expect(
      apiRequest("/tasks", {
        method: "POST",
        body: { title: "Test" },
      })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      detail: "Invalid email or password",
    });

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("X-XSRF-TOKEN")).toBe("csrf-test-token");
  });

  it("returns friendly ApiError on network failure", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(apiRequest("/tasks")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("LoginForm", () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockLogin.mockReset();
  });

  it("validates email and password inline", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(mockLogin).not.toHaveBeenCalled();
  });

  it("displays invalid credential feedback from backend", async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(
      new ApiError(401, "Invalid Credentials", "Invalid email or password")
    );
    renderWithQuery(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), "user@example.com");
    await user.type(screen.getByLabelText("Password"), "WrongPass123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("toggles password visibility and redirects on success", async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce({
      id: "1",
      name: "Alex",
      email: "alex@example.com",
      createdAt: "2026-12-09T00:00:00Z",
    });
    renderWithQuery(<LoginForm />);

    const passwordInput = screen.getByLabelText("Password");
    expect(passwordInput).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    await user.type(screen.getByLabelText(/email/i), "alex@example.com");
    await user.type(passwordInput, "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/dashboard");
    });
  });
});

describe("RegisterForm", () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockRegister.mockReset();
  });

  it("validates password mismatch and shows duplicate email errors", async () => {
    const user = userEvent.setup();
    renderWithQuery(<RegisterForm />);

    await user.type(screen.getByLabelText(/full name/i), "Alex Fernando");
    await user.type(screen.getByLabelText(/email/i), "alex@example.com");
    await user.type(screen.getByLabelText("Password"), "Password123!");
    await user.type(screen.getByLabelText("Confirm password"), "Different123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mockRegister).not.toHaveBeenCalled();

    mockRegister.mockRejectedValueOnce(
      new ApiError(409, "Duplicate Email", "An account with this email already exists")
    );
    await user.clear(screen.getByLabelText("Confirm password"));
    await user.type(screen.getByLabelText("Confirm password"), "Password123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with this email already exists"
    );
  });
});

describe("ProtectedRoute", () => {
  beforeEach(() => {
    mockReplace.mockReset();
  });

  it("redirects unauthenticated users to /login", async () => {
    mockAuthState = {
      ...mockAuthState,
      isLoading: false,
      isAuthenticated: false,
      user: null,
    };

    render(
      <ProtectedRoute>
        <div>Secret Dashboard</div>
      </ProtectedRoute>
    );

    expect(screen.queryByText("Secret Dashboard")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/login");
    });
  });

  it("renders protected content when authenticated", () => {
    mockAuthState = {
      ...mockAuthState,
      isLoading: false,
      isAuthenticated: true,
      user: {
        id: "u1",
        name: "Alex",
        email: "alex@example.com",
        createdAt: "2026-12-09T00:00:00Z",
      },
    };

    render(
      <ProtectedRoute>
        <div>Secret Dashboard</div>
      </ProtectedRoute>
    );

    expect(screen.getByText("Secret Dashboard")).toBeInTheDocument();
  });
});
