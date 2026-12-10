"use client";

import {
  AlertTriangle,
  Calendar,
  ClipboardList,
  Pencil,
  Plus,
  RefreshCw,
  SearchX,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskStatusBadge } from "@/features/tasks/components/task-status-badge";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import {
  TASK_STATUS_OPTIONS,
  formatDueDate,
} from "@/features/tasks/utils/task-formatters";
import type { Task, TaskStatus } from "@/types/api";
import { cn } from "@/lib/utils";

interface TaskListProps {
  tasks: Task[];
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  hasActiveFilters: boolean;
  updatingTaskId?: string | null;
  onRetry: () => void;
  onCreateClick?: () => void;
  onClearFilters?: () => void;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onStatusChange?: (task: Task, status: TaskStatus) => void;
}

export function TaskList({
  tasks,
  isLoading,
  isError,
  errorMessage,
  hasActiveFilters,
  updatingTaskId,
  onRetry,
  onCreateClick,
  onClearFilters,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskListProps) {
  if (isLoading) {
    return (
      <div
        aria-label="Loading tasks"
        className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-3.5 w-72 max-w-full" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-4 w-24 hidden sm:block" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-8 text-center"
      >
        <p className="text-sm font-medium text-[#DC2626]">
          {errorMessage || "Unable to load tasks. Please try again."}
        </p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  if (tasks.length === 0) {
    if (hasActiveFilters) {
      return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-[#0F172A]">
            No matching tasks
          </h3>
          <p className="mt-1 max-w-sm text-sm text-[#64748B]">
            Try adjusting your search query or status filter to see more tasks.
          </p>
          {onClearFilters && (
            <Button variant="outline" className="mt-4" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-10 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF2FF] text-[#4F46E5]">
          <ClipboardList className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-3 text-base font-semibold text-[#0F172A]">
          No tasks yet
        </h3>
        <p className="mt-1 max-w-sm text-sm text-[#64748B]">
          Create your first task to start tracking deadlines and progress.
        </p>
        {onCreateClick && (
          <Button className="mt-4" onClick={onCreateClick}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New task</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <th className="w-[34%] px-4 py-3">Task</th>
              <th className="w-[14%] px-4 py-3">Priority</th>
              <th className="w-[16%] px-4 py-3">Status</th>
              <th className="w-[16%] px-4 py-3">Due date</th>
              <th className="w-[20%] px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {tasks.map((task) => {
              const isOverdue = task.overdue && task.status !== "COMPLETED";
              const isUpdating = updatingTaskId === task.id;
              return (
                <tr
                  key={task.id}
                  className={cn(
                    "transition-colors hover:bg-[#F8FAFC]/80",
                    isOverdue && "bg-[#FEF2F2]/40"
                  )}
                >
                  <td className="px-4 py-3.5 align-top">
                    <p
                      className={cn(
                        "truncate text-sm font-medium text-[#0F172A]",
                        task.status === "COMPLETED" && "line-through text-[#64748B]"
                      )}
                      title={task.title}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p
                        className="mt-0.5 truncate text-xs text-[#64748B]"
                        title={task.description}
                      >
                        {task.description}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <TaskPriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    {onStatusChange ? (
                      <select
                        aria-label={`Status for ${task.title}`}
                        value={task.status}
                        disabled={isUpdating}
                        onChange={(e) =>
                          onStatusChange(task, e.target.value as TaskStatus)
                        }
                        className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none disabled:opacity-60 cursor-pointer"
                      >
                        {TASK_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <TaskStatusBadge status={task.status} />
                  <TaskPriorityBadge priority={task.priority} />
                </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-middle">
                    <div className="flex flex-col gap-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs",
                          isOverdue
                            ? "font-medium text-[#DC2626]"
                            : "text-[#475569]"
                        )}
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{formatDueDate(task.dueDate)}</span>
                      </span>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626]">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Overdue</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-middle text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {onEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEdit(task)}
                          aria-label={`Edit ${task.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-[#DC2626] hover:bg-[#FEE2E2]/60 hover:text-[#B91C1C]"
                          onClick={() => onDelete(task)}
                          aria-label={`Delete ${task.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="grid gap-3 md:hidden">
        {tasks.map((task) => {
          const isOverdue = task.overdue && task.status !== "COMPLETED";
          const isUpdating = updatingTaskId === task.id;
          return (
            <article
              key={task.id}
              className={cn(
                "rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3",
                isOverdue && "border-[#FECACA] bg-[#FEF2F2]/30"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3
                    className={cn(
                      "break-words text-sm font-semibold text-[#0F172A]",
                      task.status === "COMPLETED" && "line-through text-[#64748B]"
                    )}
                  >
                    {task.title}
                  </h3>
                  {task.description && (
                    <p className="mt-1 line-clamp-2 break-words text-xs text-[#64748B]">
                      {task.description}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <TaskStatusBadge status={task.status} />
                  <TaskPriorityBadge priority={task.priority} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5",
                    isOverdue ? "font-medium text-[#DC2626]" : "text-[#475569]"
                  )}
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatDueDate(task.dueDate)}</span>
                </span>
                {isOverdue && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626]">
                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Overdue</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                {onStatusChange ? (
                  <select
                    aria-label={`Status for ${task.title}`}
                    value={task.status}
                    disabled={isUpdating}
                    onChange={(e) =>
                      onStatusChange(task, e.target.value as TaskStatus)
                    }
                    className="h-9 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none disabled:opacity-60"
                  >
                    {TASK_STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-1.5">
                  {onEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(task)}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-[#DC2626] border-[#FECACA] hover:bg-[#FEE2E2]/50"
                      onClick={() => onDelete(task)}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
