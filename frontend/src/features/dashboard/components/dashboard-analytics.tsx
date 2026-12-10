"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import { TaskStatusBadge } from "@/features/tasks/components/task-status-badge";
import { useTaskStats } from "@/features/tasks/hooks/use-tasks";
import { formatDueDate } from "@/features/tasks/utils/task-formatters";
import { ApiError } from "@/lib/api-client";
import type { Task } from "@/types/api";

interface DashboardAnalyticsProps {
  onEditTask: (task: Task) => void;
}

const DONUT_RADIUS = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

function toPercent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function StatusDonutChart({
  total,
  todo,
  inProgress,
  completed,
  completionRate,
}: {
  total: number;
  todo: number;
  inProgress: number;
  completed: number;
  completionRate: number;
}) {
  const segments = [
    { label: "Completed", count: completed, color: "#16A34A", dotClass: "bg-[#16A34A]" },
    { label: "In Progress", count: inProgress, color: "#D97706", dotClass: "bg-[#D97706]" },
    { label: "To Do", count: todo, color: "#64748B", dotClass: "bg-[#64748B]" },
  ];

  let cumulativeLength = 0;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs flex flex-col justify-between gap-5">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              Task Completion & Status Breakdown
            </h2>
            <p className="text-xs text-[#64748B]">
              {completed} of {total} {total === 1 ? "task" : "tasks"} completed
            </p>
          </div>
          <span className="text-xl font-semibold text-[#4F46E5] tabular-nums">
            {completionRate}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Task completion rate"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(completionRate)}
          className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
        >
          <div
            className="h-full rounded-full bg-[#4F46E5]"
            style={{ width: `${Math.min(100, Math.max(0, completionRate))}%` }}
          />
        </div>
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No tasks to chart yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Create a task to view status distribution and completion insights.
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-36 w-36 shrink-0">
            <svg
              viewBox="0 0 144 144"
              className="h-full w-full"
              role="img"
              aria-label={`Task status chart: ${completed} completed, ${inProgress} in progress, ${todo} to do`}
            >
              <circle
                cx="72"
                cy="72"
                r={DONUT_RADIUS}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="16"
              />
              {segments.map((seg) => {
                if (seg.count <= 0) return null;
                const segLength = (seg.count / total) * DONUT_CIRCUMFERENCE;
                const offset = -cumulativeLength;
                cumulativeLength += segLength;
                return (
                  <circle
                    key={seg.label}
                    cx="72"
                    cy="72"
                    r={DONUT_RADIUS}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="16"
                    strokeDasharray={`${segLength} ${DONUT_CIRCUMFERENCE}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 72 72)"
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-semibold text-[#0F172A] tabular-nums">
                {completionRate}%
              </span>
              <span className="text-[11px] font-medium text-[#64748B]">
                Done
              </span>
            </div>
          </div>

          <ul className="w-full flex-1 space-y-2.5" aria-label="Status breakdown legend">
            {segments.map((seg) => (
              <li
                key={seg.label}
                className="flex items-center justify-between gap-2 text-sm"
              >
                <span className="flex items-center gap-2 text-[#334155]">
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${seg.dotClass}`}
                  />
                  <span>{seg.label}</span>
                </span>
                <span className="font-medium text-[#0F172A] tabular-nums">
                  {seg.count}{" "}
                  <span className="text-xs font-normal text-[#64748B]">
                    ({toPercent(seg.count, total)}%)
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PriorityDistributionCard({
  total,
  high,
  medium,
  low,
}: {
  total: number;
  high: number;
  medium: number;
  low: number;
}) {
  const rows = [
    { label: "High", count: high, barClass: "bg-[#DC2626]", dotClass: "bg-[#DC2626]" },
    { label: "Medium", count: medium, barClass: "bg-[#D97706]", dotClass: "bg-[#D97706]" },
    { label: "Low", count: low, barClass: "bg-[#64748B]", dotClass: "bg-[#64748B]" },
  ];

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs flex flex-col justify-between gap-4">
      <div>
        <h2 className="text-base font-semibold text-[#0F172A]">
          Priority Distribution
        </h2>
        <p className="text-xs text-[#64748B]">
          Workload breakdown across High, Medium, and Low priorities.
        </p>
      </div>

      {total === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No priority data yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Priority counts appear automatically as tasks are added.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => {
            const pct = toPercent(row.count, total);
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-[#334155]">
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full ${row.dotClass}`}
                    />
                    <span>{row.label}</span>
                  </span>
                  <span className="text-sm font-semibold text-[#0F172A] tabular-nums">
                    {row.count}{" "}
                    <span className="text-xs font-normal text-[#64748B]">
                      ({pct}%)
                    </span>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className={`h-full rounded-full ${row.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DashboardAnalytics({ onEditTask }: DashboardAnalyticsProps) {
  const { data, isPending, isError, error, refetch } = useTaskStats();

  if (isPending) {
    return (
      <div
        aria-label="Loading analytics"
        className="grid grid-cols-1 gap-5 lg:grid-cols-2"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4"
          >
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    const message =
      error instanceof ApiError
        ? error.detail
        : "Unable to load dashboard analytics.";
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

  const stats = data ?? {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
    completionRate: 0,
    priorityCounts: { high: 0, medium: 0, low: 0 },
    upcomingDeadlines: [],
    overdueTasks: [],
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StatusDonutChart
          total={stats.total}
          todo={stats.todo}
          inProgress={stats.inProgress}
          completed={stats.completed}
          completionRate={stats.completionRate}
        />
        <PriorityDistributionCard
          total={stats.total}
          high={stats.priorityCounts.high}
          medium={stats.priorityCounts.medium}
          low={stats.priorityCounts.low}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Upcoming Deadlines (Next 7 Days) */}
        <section
          aria-label="Upcoming deadlines"
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Upcoming Deadlines
              </h2>
              <p className="text-xs text-[#64748B]">
                Incomplete tasks due within the next 7 days.
              </p>
            </div>
            <Link
              href="/calendar"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:text-[#4338CA] hover:underline"
            >
              <span>Calendar</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {stats.upcomingDeadlines.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-6 text-center">
              <Calendar className="h-5 w-5 text-[#94A3B8]" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium text-[#64748B]">
                No upcoming deadlines in the next 7 days.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {stats.upcomingDeadlines.map((task) => (
                <li key={task.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-medium text-[#0F172A]">
                        {task.title}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                        <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{formatDueDate(task.dueDate)}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      <TaskPriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Overdue Tasks */}
        <section
          aria-label="Overdue tasks"
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                Overdue Tasks{" "}
                {stats.overdue > 0 && (
                  <span className="ml-1 inline-flex items-center rounded-full bg-[#FEE2E2] px-2 py-0.5 text-xs font-semibold text-[#991B1B] tabular-nums">
                    {stats.overdue}
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#64748B]">
                Incomplete tasks past their due date.
              </p>
            </div>
            <Link
              href="/tasks?sortBy=dueDate&sortDir=asc"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:text-[#4338CA] hover:underline"
            >
              <span>View tasks</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {stats.overdueTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#BBF7D0] bg-[#DCFCE7]/30 px-4 py-6 text-center">
              <CheckCircle2
                className="h-5 w-5 text-[#16A34A]"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs font-medium text-[#166534]">
                You are all caught up with zero overdue tasks.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {stats.overdueTasks.map((task) => (
                <li key={task.id} className="py-2.5 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onEditTask(task)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-[#FEF2F2]/50 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-medium text-[#0F172A]">
                        {task.title}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626]">
                        <AlertTriangle
                          className="h-3 w-3 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Due {formatDueDate(task.dueDate)}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      <TaskPriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
