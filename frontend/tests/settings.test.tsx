import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileSettingsView } from "@/features/auth/components/profile-settings-view";
import { authApi } from "@/features/auth/api/auth-api";
import { ApiError } from "@/lib/api-client";

const mockUpdateSessionUser = vi.fn();
const mockClearSessionAfterPasswordChange = vi.fn();

const mockUser = {
  id: "u-1",
  name: "Kirusigan S.",
  email: "kirusigan@taskflow.local",
  createdAt: "2026-12-09T10:00:00Z",
};

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({
    user: mockUser,
    isLoading: false,
    isAuthenticated: true,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateSessionUser: mockUpdateSessionUser,
    clearSessionAfterPasswordChange: mockClearSessionAfterPasswordChange,
    isLoggingOut: false,
  }),
}));

describe("ProfileSettingsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("displays personal details, disables save when unchanged, and updates full name", async () => {
    const user = userEvent.setup();
    const updatedUser = { ...mockUser, name: "Kirusigan Nathan" };
    const updateSpy = vi
      .spyOn(authApi, "updateProfile")
      .mockResolvedValueOnce(updatedUser);

    render(<ProfileSettingsView />);

    const nameInput = screen.getByLabelText("Full name") as HTMLInputElement;
    const emailInput = screen.getByLabelText("Email address") as HTMLInputElement;
    const saveBtn = screen.getByRole("button", { name: /save changes/i });

    expect(nameInput.value).toBe("Kirusigan S.");
    expect(emailInput.disabled).toBe(true);
    expect(saveBtn).toBeDisabled();

    await user.clear(nameInput);
    await user.type(nameInput, "A");
    expect(saveBtn).toBeEnabled();
    await user.click(saveBtn);
    expect(
      await screen.findByText(/full name must be at least 2 characters/i)
    ).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    await user.clear(nameInput);
    await user.type(nameInput, "Kirusigan Nathan");
    await user.click(saveBtn);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({ name: "Kirusigan Nathan" });
      expect(mockUpdateSessionUser).toHaveBeenCalledWith(updatedUser);
    });
  });

  it("validates change password rules, preserves error on wrong current password, and clears session on success", async () => {
    const user = userEvent.setup();
    const changeSpy = vi
      .spyOn(authApi, "changePassword")
      .mockRejectedValueOnce(new ApiError(400, "Bad Request", "Current password is incorrect"))
      .mockResolvedValueOnce({ message: "Password updated. Please sign in again." });

    render(<ProfileSettingsView />);

    // Mismatch check & password reuse check
    await user.type(screen.getByLabelText("Current password"), "OldPass123!");
    await user.type(screen.getByLabelText("New password"), "OldPass123!");
    await user.type(screen.getByLabelText("Confirm new password"), "Different123!");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    expect(
      await screen.findByText(/new password must be different/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/new passwords do not match/i)).toBeInTheDocument();
    expect(changeSpy).not.toHaveBeenCalled();

    // Incorrect current password error from backend
    await user.clear(screen.getByLabelText("New password"));
    await user.type(screen.getByLabelText("New password"), "BrandNewPass123!");
    await user.clear(screen.getByLabelText("Confirm new password"));
    await user.type(screen.getByLabelText("Confirm new password"), "BrandNewPass123!");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Current password is incorrect"
    );
    expect(mockClearSessionAfterPasswordChange).not.toHaveBeenCalled();

    // Successful password change triggers session clearing/re-login
    await user.clear(screen.getByLabelText("Current password"));
    await user.type(screen.getByLabelText("Current password"), "ValidOld123!");
    await user.click(screen.getByRole("button", { name: /change password/i }));

    await waitFor(() => {
      expect(changeSpy).toHaveBeenCalledTimes(2);
      expect(mockClearSessionAfterPasswordChange).toHaveBeenCalledTimes(1);
    });
  });
});
