"use client";

import React, { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Calendar,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi } from "@/features/auth/api/auth-api";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
  updateProfileSchema,
  type UpdateProfileFormValues,
} from "@/features/auth/schemas/auth-schemas";
import { formatDueDate } from "@/features/tasks/utils/task-formatters";
import { ApiError } from "@/lib/api-client";
import { getInitials } from "@/lib/utils";

export function ProfileSettingsView() {
  const { user, updateSessionUser, clearSessionAfterPasswordChange } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
      <PersonalInfoSection
        key={`${user.id}-${user.name}`}
        name={user.name}
        email={user.email}
        createdAt={user.createdAt}
        onUpdated={updateSessionUser}
      />

      <AccountSecuritySection onPasswordChanged={clearSessionAfterPasswordChange} />
    </div>
  );
}

function PersonalInfoSection({
  name,
  email,
  createdAt,
  onUpdated,
}: {
  name: string;
  email: string;
  createdAt: string;
  onUpdated: (user: Awaited<ReturnType<typeof authApi.updateProfile>>) => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name },
  });

  const watchedName = useWatch({ control, name: "name" }) ?? "";
  const isUnchanged = watchedName.trim() === name.trim();
  const createdDateOnly = createdAt ? createdAt.slice(0, 10) : null;

  const onSubmit = async (values: UpdateProfileFormValues) => {
    setServerError(null);
    try {
      const updated = await authApi.updateProfile({ name: values.name.trim() });
      onUpdated(updated);
      toast.success("Profile updated successfully.");
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors?.name) {
          setError("name", { message: error.fieldErrors.name });
        }
        setServerError(error.detail);
      } else {
        setServerError("Unable to update your profile. Please try again.");
      }
    }
  };

  return (
    <section
      aria-labelledby="personal-info-heading"
      className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-base font-semibold text-[#4F46E5] ring-1 ring-[#E0E7FF]"
          >
            {getInitials(name)}
          </div>
          <div className="min-w-0">
            <h2
              id="personal-info-heading"
              className="text-base font-semibold text-[#0F172A] flex items-center gap-2"
            >
              <UserIcon className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
              <span>Personal Information</span>
            </h2>
            <p className="truncate text-xs text-[#64748B]" title={email}>
              {email}
            </p>
            {createdDateOnly && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#64748B]">
                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Member since {formatDueDate(createdDateOnly)}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="settings-name">Full name</Label>
          <Input
            id="settings-name"
            placeholder="Your full name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "settings-name-error" : undefined}
            {...register("name")}
          />
          {errors.name && (
            <p id="settings-name-error" className="text-xs text-[#DC2626]">
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="settings-email">Email address</Label>
          <Input
            id="settings-email"
            type="email"
            value={email}
            readOnly
            disabled
            aria-describedby="settings-email-hint"
          />
          <p id="settings-email-hint" className="text-xs text-[#64748B]">
            Email address is read-only for your account.
          </p>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            disabled={isSubmitting || isUnchanged}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Saving changes...</span>
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}

function AccountSecuritySection({
  onPasswordChanged,
}: {
  onPasswordChanged: () => void;
}) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setServerError(null);
    try {
      await authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmNewPassword,
      });
      toast.success("Password updated. Please sign in again.");
      onPasswordChanged();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          for (const [field, message] of Object.entries(error.fieldErrors)) {
            if (
              field === "currentPassword" ||
              field === "newPassword" ||
              field === "confirmNewPassword"
            ) {
              setError(field, { message });
            }
          }
        }
        setServerError(error.detail);
      } else {
        setServerError("Unable to change password. Please try again.");
      }
    }
  };

  return (
    <section
      aria-labelledby="account-security-heading"
      className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-5"
    >
      <div className="border-b border-[#E2E8F0] pb-4">
        <h2
          id="account-security-heading"
          className="text-base font-semibold text-[#0F172A] flex items-center gap-2"
        >
          <KeyRound className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
          <span>Account Security</span>
        </h2>
        <p className="mt-1 text-xs text-[#64748B]">
          Changing your password revokes existing sessions and requires signing in again.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <PasswordField
          id="current-password"
          label="Current password"
          visible={showCurrent}
          onToggle={() => setShowCurrent((p) => !p)}
          error={errors.currentPassword?.message}
          registration={register("currentPassword")}
        />

        <div className="space-y-1.5">
          <PasswordField
            id="new-password"
            label="New password"
            visible={showNew}
            onToggle={() => setShowNew((p) => !p)}
            error={errors.newPassword?.message}
            registration={register("newPassword")}
          />
          <p className="text-xs text-[#64748B]">
            Must be at least 8 characters and differ from your current password.
          </p>
        </div>

        <PasswordField
          id="confirm-new-password"
          label="Confirm new password"
          visible={showConfirm}
          onToggle={() => setShowConfirm((p) => !p)}
          error={errors.confirmNewPassword?.message}
          registration={register("confirmNewPassword")}
        />

        <div className="pt-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Updating password...</span>
              </>
            ) : (
              "Change Password"
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}

function PasswordField({
  id,
  label,
  visible,
  onToggle,
  error,
  registration,
}: {
  id: string;
  label: string;
  visible: boolean;
  onToggle: () => void;
  error?: string;
  registration: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={id === "current-password" ? "current-password" : "new-password"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="pr-10"
          {...registration}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-xs text-[#DC2626]">
          {error}
        </p>
      )}
    </div>
  );
}
