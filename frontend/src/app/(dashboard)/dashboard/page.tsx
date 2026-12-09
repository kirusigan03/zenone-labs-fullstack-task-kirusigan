"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StatsCards } from "@/features/dashboard/components/stats-cards";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            {user ? `Welcome, ${user.name}` : "Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Overview of your tasks and upcoming deadlines.
          </p>
        </div>

        <Link href="/tasks">
          <Button variant="outline">
            <span>View all tasks</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      <StatsCards />
    </div>
  );
}
