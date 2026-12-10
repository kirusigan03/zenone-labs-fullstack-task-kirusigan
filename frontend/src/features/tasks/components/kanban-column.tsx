"use client";

import { useDroppable } from "@dnd-kit/core";
import { Loader2, Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { KanbanCard } from "@/features/tasks/components/kanban-card";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/api";

interface KanbanColumnProps {
  status: TaskStatus;
  label: string;
  accentDotClass: string;
  accentBorderClass: string;
  tasks: Task[];
  totalElements: number;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onFetchNextPage: () => void;
  onRetry: () => void;
  onAddClick: (status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMoveStatus: (task: Task, nextStatus: TaskStatus) => void;
}

export function KanbanColumn({
  status,
  label,
  accentDotClass,
  accentBorderClass,
  tasks,
  totalElements,
  isLoading,
  isError,
  errorMessage,
  hasNextPage,
  isFetchingNextPage,
  onFetchNextPage,
  onRetry,
  onAddClick,
  onEdit,
  onDelete,
  onMoveStatus,
}: KanbanColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: status,
  });

  const remaining = Math.max(0, totalElements - tasks.length);

  return (
    <section
      ref={setNodeRef}
      aria-label={`${label} column`}
      data-testid={`kanban-column-${status}`}
      className={cn(
        "flex flex-col rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 min-h-[26rem] transition-colors motion-reduce:transition-none",
        accentBorderClass,
        isOver && "border-[#4F46E5] ring-2 ring-[#4F46E5] bg-[#EEF2FF]/70 shadow-sm"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={cn("h-2.5 w-2.5 shrink-0 rounded-full", accentDotClass)}
          />
          <h2 className="truncate text-sm font-semibold text-[#0F172A]">
            {label}
          </h2>
          <span className="inline-flex min-w-[1.5rem] items-center justify-center rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 text-xs font-medium text-[#475569] tabular-nums">
            {totalElements}
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-[#475569] hover:text-[#0F172A]"
          onClick={() => onAddClick(status)}
          aria-label={`Add task to ${label}`}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add</span>
        </Button>
      </div>

      <div className="flex-1 space-y-3">
        {isLoading ? (
          <div className="space-y-3" aria-label={`Loading ${label} tasks`}>
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 space-y-2.5"
              >
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <div className="flex justify-between pt-1">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-center"
          >
            <p className="text-xs font-medium text-[#DC2626]">
              {errorMessage || `Failed to load ${label} tasks.`}
            </p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        ) : tasks.length === 0 ? (
          <div
            className={cn(
              "flex flex-col items-center justify-center rounded-xl border border-dashed bg-white/60 px-4 py-8 text-center transition-colors motion-reduce:transition-none",
              isOver
                ? "border-[#4F46E5] bg-[#EEF2FF]/60"
                : "border-[#CBD5E1]"
            )}
          >
            <p className="text-xs font-medium text-[#64748B]">
              {isOver
                ? `Drop here to move to ${label}`
                : `No ${label.toLowerCase()} tasks`}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => onAddClick(status)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add task</span>
            </Button>
          </div>
        ) : (
          tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
              onMoveStatus={onMoveStatus}
            />
          ))
        )}
      </div>

      {hasNextPage && !isLoading && (
        <div className="pt-3">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            disabled={isFetchingNextPage}
            onClick={onFetchNextPage}
          >
            {isFetchingNextPage ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Loading...</span>
              </>
            ) : (
              <span>Load more ({remaining} remaining)</span>
            )}
          </Button>
        </div>
      )}
    </section>
  );
}
