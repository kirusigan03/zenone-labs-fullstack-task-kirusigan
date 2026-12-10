"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Kanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Plus,
  Settings,
  X,
} from "lucide-react";
import { TaskFlowLogo } from "@/components/shared/taskflow-logo";
import { Button } from "@/components/ui/button";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { cn, getInitials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "All Tasks", icon: ListTodo },
  { href: "/board", label: "Board", icon: Kanban },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

interface SidebarProfileFooterProps {
  user: { name: string; email: string } | null | undefined;
  initials: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

function SidebarProfileFooter({
  user,
  initials,
  isLoggingOut,
  onLogout,
}: SidebarProfileFooterProps) {
  return (
    <div className="mt-auto border-t border-[#E2E8F0] bg-white p-4 space-y-3">
      {user && (
        <div className="flex items-center gap-3 min-w-0">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-sm font-semibold text-[#4F46E5] ring-1 ring-[#E0E7FF] select-none"
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p
              title={user.name}
              className="truncate text-sm font-semibold leading-5 text-[#0F172A]"
            >
              {user.name}
            </p>
            <p
              title={user.email}
              className="truncate text-xs leading-4 text-[#64748B]"
            >
              {user.email}
            </p>
          </div>
        </div>
      )}

      <Button
        variant="outline"
        size="md"
        className="w-full h-10 rounded-lg border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#334155] shadow-2xs hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A] active:bg-[#F1F5F9]"
        onClick={onLogout}
        disabled={isLoggingOut}
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
      </Button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout, isLoggingOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);

  const initials = user ? getInitials(user.name) : "U";

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] lg:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#4F46E5] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-md"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E2E8F0] lg:bg-white">
        <div className="flex h-16 shrink-0 items-center border-b border-[#E2E8F0] px-6">
          <Link href="/dashboard" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2">
            <TaskFlowLogo />
          </Link>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto space-y-1 p-4">
          <Button
            className="mb-3 w-full justify-center"
            onClick={() => setNewTaskOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Task</span>
          </Button>
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#EEF2FF] text-[#4F46E5]"
                    : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <SidebarProfileFooter
          user={user}
          initials={initials}
          isLoggingOut={isLoggingOut}
          onLogout={() => void logout()}
        />
      </aside>

      {/* Mobile Header */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/dashboard">
              <TaskFlowLogo />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <div
              id="mobile-navigation-drawer"
              className="border-t border-[#E2E8F0] bg-white"
            >
              <nav aria-label="Mobile navigation" className="p-4 space-y-1">
                <Button
                  className="mb-3 w-full justify-center"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setNewTaskOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>New Task</span>
                </Button>
                {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-[#EEF2FF] text-[#4F46E5]"
                          : "text-[#475569] hover:bg-[#F8FAFC]"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </nav>

              <SidebarProfileFooter
                user={user}
                initials={initials}
                isLoggingOut={isLoggingOut}
                onLogout={() => {
                  setMobileMenuOpen(false);
                  void logout();
                }}
              />
            </div>
          )}
        </header>

        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      <TaskFormDialog
        open={newTaskOpen}
        onOpenChange={setNewTaskOpen}
        task={null}
      />
    </div>
  );
}
