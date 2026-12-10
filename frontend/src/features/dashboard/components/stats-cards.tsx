"use client";

import {
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  Clock,
  Layers,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskStats } from "@/features/tasks/hooks/use-tasks";
import { ApiError } from "@/lib/api-client";

export function StatsCards() {
  const { data, isPending, isError, error, refetch } = useTaskStats();

  if (isPending) {
    return (
      <div
        aria-label="Loading task statistics"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
          >
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-12" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    const message =
      error instanceof ApiError
        ? error.detail
        : "Failed to load dashboard statistics.";
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]"
      >
        <span>{message}</span>
        <Button variant="outline" size="sm" onClick={() => void refetch()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  const stats = {
    total: data?.total ?? 0,
    todo: data?.todo ?? 0,
    inProgress: data?.inProgress ?? 0,
    completed: data?.completed ?? 0,
    overdue: data?.overdue ?? 0,
  };

  const items = [
    {
      label: "Total Tasks",
      value: stats.total,
      icon: Layers,
      iconClass: "bg-[#EEF2FF] text-[#4F46E5]",
      valueClass: "text-[#0F172A]",
    },
    {
      label: "To Do",
      value: stats.todo,
      icon: CircleDashed,
      iconClass: "bg-[#F1F5F9] text-[#475569]",
      valueClass: "text-[#0F172A]",
    },
    {
      label: "In Progress",
      value: stats.inProgress,
      icon: Clock,
      iconClass: "bg-[#FEF3C7] text-[#D97706]",
      valueClass: "text-[#0F172A]",
    },
    {
      label: "Completed",
      value: stats.completed,
      icon: CheckCircle2,
      iconClass: "bg-[#DCFCE7] text-[#16A34A]",
      valueClass: "text-[#0F172A]",
    },
    {
      label: "Overdue",
      value: stats.overdue,
      icon: AlertTriangle,
      iconClass: stats.overdue > 0 ? "bg-[#FEE2E2] text-[#DC2626]" : "bg-[#F1F5F9] text-[#64748B]",
      valueClass: stats.overdue > 0 ? "text-[#DC2626]" : "text-[#0F172A]",
    },
  ];

  return (
    <section aria-label="Task statistics">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {items.map(({ label, value, icon: Icon, iconClass, valueClass }) => (
          <div
            key={label}
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748B]">{label}</span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${iconClass}`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className={`mt-2 text-2xl font-semibold tabular-nums ${valueClass}`}>
              {value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
