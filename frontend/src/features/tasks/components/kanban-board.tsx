"use client";

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  type DragEndEvent,
  type DragStartEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { KanbanCard } from "@/features/tasks/components/kanban-card";
import { KanbanColumn } from "@/features/tasks/components/kanban-column";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import {
  useBoardColumnTasks,
  useOptimisticMoveTask,
} from "@/features/tasks/hooks/use-tasks";
import { TASK_PRIORITY_OPTIONS } from "@/features/tasks/utils/task-formatters";
import { useDebounce } from "@/hooks/use-debounce";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority, TaskStatus } from "@/types/api";

const BOARD_COLUMNS: ReadonlyArray<{
  status: TaskStatus;
  label: string;
  accentDotClass: string;
  accentBorderClass: string;
}> = [
  {
    status: "TODO",
    label: "To Do",
    accentDotClass: "bg-[#64748B]",
    accentBorderClass: "border-t-2 border-t-[#64748B]",
  },
  {
    status: "IN_PROGRESS",
    label: "In Progress",
    accentDotClass: "bg-[#D97706]",
    accentBorderClass: "border-t-2 border-t-[#D97706]",
  },
  {
    status: "COMPLETED",
    label: "Completed",
    accentDotClass: "bg-[#16A34A]",
    accentBorderClass: "border-t-2 border-t-[#16A34A]",
  },
];

function flattenColumnTasks(
  pages: Array<{ content: Task[] }> | undefined
): Task[] {
  if (!pages) return [];
  const seen = new Set<string>();
  const merged: Task[] = [];
  for (const page of pages) {
    for (const task of page.content) {
      if (!seen.has(task.id)) {
        seen.add(task.id);
        merged.push(task);
      }
    }
  }
  return merged;
}

export function KanbanBoard() {
  const [searchInput, setSearchInput] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "">("");
  const [mobileStatusTab, setMobileStatusTab] = useState<TaskStatus>("TODO");
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDefaultStatus, setDialogDefaultStatus] =
    useState<TaskStatus>("TODO");
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const debouncedSearch = useDebounce(searchInput, 250);
  const filters = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      priority: priorityFilter,
    }),
    [debouncedSearch, priorityFilter]
  );

  const todoQuery = useBoardColumnTasks("TODO", filters);
  const inProgressQuery = useBoardColumnTasks("IN_PROGRESS", filters);
  const completedQuery = useBoardColumnTasks("COMPLETED", filters);
  const moveMutation = useOptimisticMoveTask();

  const columnQueries: Record<TaskStatus, typeof todoQuery> = {
    TODO: todoQuery,
    IN_PROGRESS: inProgressQuery,
    COMPLETED: completedQuery,
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = event.active.data.current?.task as Task | undefined;
    setActiveDragTask(task ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragTask(null);
    const { active, over } = event;
    if (!over) return;

    const task = active.data.current?.task as Task | undefined;
    const targetStatus = over.id as TaskStatus;
    if (
      !task ||
      (targetStatus !== "TODO" &&
        targetStatus !== "IN_PROGRESS" &&
        targetStatus !== "COMPLETED")
    ) {
      return;
    }

    if (task.status !== targetStatus) {
      moveMutation.mutate({ task, nextStatus: targetStatus });
    }
  };

  const handleAddFromColumn = (status: TaskStatus) => {
    setEditingTask(null);
    setDialogDefaultStatus(status);
    setDialogOpen(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setDialogDefaultStatus(task.status);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Compact filter bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search board tasks"
            placeholder="Search board by title or description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchInput.length > 0 && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear board search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          aria-label="Filter board by priority"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as TaskPriority | "")
          }
          className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 cursor-pointer"
        >
          <option value="">All priorities</option>
          {TASK_PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label} priority
            </option>
          ))}
        </select>
      </div>

      {/* Mobile & Tablet Status Tabs */}
      <div
        role="tablist"
        aria-label="Board status columns"
        className="grid grid-cols-3 gap-2 rounded-xl border border-[#E2E8F0] bg-white p-1.5 lg:hidden"
      >
        {BOARD_COLUMNS.map((col) => {
          const total = columnQueries[col.status].data?.pages[0]?.totalElements ?? 0;
          const active = mobileStatusTab === col.status;
          return (
            <button
              key={col.status}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileStatusTab(col.status)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition-colors cursor-pointer",
                active
                  ? "bg-[#EEF2FF] text-[#4F46E5]"
                  : "text-[#475569] hover:bg-[#F8FAFC]"
              )}
            >
              <span className="truncate">{col.label}</span>
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] font-semibold text-[#334155] tabular-nums border border-[#E2E8F0]">
                {total}
              </span>
            </button>
          );
        })}
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-start">
          {BOARD_COLUMNS.map((col) => {
            const query = columnQueries[col.status];
            const tasks = flattenColumnTasks(query.data?.pages);
            const totalElements = query.data?.pages[0]?.totalElements ?? 0;
            const visibleOnMobile = mobileStatusTab === col.status;

            return (
              <div
                key={col.status}
                className={cn(visibleOnMobile ? "block" : "hidden lg:block")}
              >
                <KanbanColumn
                  status={col.status}
                  label={col.label}
                  accentDotClass={col.accentDotClass}
                  accentBorderClass={col.accentBorderClass}
                  tasks={tasks}
                  totalElements={totalElements}
                  isLoading={query.isPending}
                  isError={query.isError}
                  errorMessage={
                    query.error instanceof ApiError
                      ? query.error.detail
                      : undefined
                  }
                  hasNextPage={Boolean(query.hasNextPage)}
                  isFetchingNextPage={query.isFetchingNextPage}
                  onFetchNextPage={() => void query.fetchNextPage()}
                  onRetry={() => void query.refetch()}
                  onAddClick={handleAddFromColumn}
                  onEdit={handleEdit}
                  onDelete={setDeletingTask}
                  onMoveStatus={(task, nextStatus) =>
                    moveMutation.mutate({ task, nextStatus })
                  }
                />
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeDragTask ? (
            <div className="w-[320px] max-w-[90vw]">
              <KanbanCard
                task={activeDragTask}
                isOverlay={true}
                onEdit={handleEdit}
                onDelete={setDeletingTask}
                onMoveStatus={() => undefined}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editingTask}
        defaultStatus={dialogDefaultStatus}
      />

      <DeleteTaskDialog
        task={deletingTask}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null);
        }}
      />
    </div>
  );
}
