import { ProfileSettingsView } from "@/features/auth/components/profile-settings-view";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage your personal details and account password security.
        </p>
      </div>

      <ProfileSettingsView />
    </div>
  );
}
