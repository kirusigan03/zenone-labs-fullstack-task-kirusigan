"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDebounce } from "@/hooks/use-debounce";
import { useTasks, useTaskStatusUpdater } from "@/features/tasks/hooks/use-tasks";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskToolbar } from "@/features/tasks/components/task-toolbar";
import { TaskPagination } from "@/features/tasks/components/task-pagination";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { ApiError } from "@/lib/api-client";
import type {
  SortDirection,
  Task,
  TaskPriority,
  TaskSortField,
  TaskStatus,
} from "@/types/api";

function TasksPageContent() {
  const searchParams = useSearchParams();
  const initialSortBy = searchParams.get("sortBy");
  const initialSortDir = searchParams.get("sortDir");
  const validSortBy: TaskSortField =
    initialSortBy === "dueDate" ||
    initialSortBy === "priority" ||
    initialSortBy === "updatedAt" ||
    initialSortBy === "title" ||
    initialSortBy === "createdAt"
      ? initialSortBy
      : "createdAt";
  const validSortDir: SortDirection = initialSortDir === "asc" ? "asc" : "desc";

  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<TaskStatus | "">("");
  const [priority, setPriority] = useState<TaskPriority | "">("");
  const [sortBy, setSortBy] = useState<TaskSortField>(validSortBy);
  const [sortDir, setSortDir] = useState<SortDirection>(validSortDir);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  const tasksQuery = useTasks({
    status,
    priority,
    search: debouncedSearch,
    page,
    size,
    sortBy,
    sortDir,
  });
  const { updatingTaskId, updateStatus } = useTaskStatusUpdater();

  const tasks = tasksQuery.data?.content ?? [];
  const totalElements = tasksQuery.data?.totalElements ?? 0;
  const totalPages = tasksQuery.data?.totalPages ?? 1;
  const hasActiveFilters = Boolean(searchInput.trim() || status || priority);

  const errorMessage =
    tasksQuery.error instanceof ApiError ? tasksQuery.error.detail : undefined;

  const handleCreate = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setStatus("");
    setPriority("");
    setPage(0);
  };

  const handleDeleted = () => {
    if (tasks.length === 1 && page > 0) {
      setPage((prev) => Math.max(0, prev - 1));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            All Tasks
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Search, filter, sort, and manage your tasks.
          </p>
        </div>

        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New task</span>
        </Button>
      </div>

      <TaskToolbar
        search={searchInput}
        onSearchChange={(value) => {
          setSearchInput(value);
          setPage(0);
        }}
        status={status}
        onStatusChange={(nextStatus) => {
          setStatus(nextStatus);
          setPage(0);
        }}
        priority={priority}
        onPriorityChange={(nextPriority) => {
          setPriority(nextPriority);
          setPage(0);
        }}
        sortBy={sortBy}
        onSortByChange={(nextField) => {
          setSortBy(nextField);
          setPage(0);
        }}
        sortDir={sortDir}
        onSortDirToggle={() => {
          setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
          setPage(0);
        }}
        totalResults={tasksQuery.data?.totalElements}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
      />

      <TaskList
        tasks={tasks}
        isLoading={tasksQuery.isPending}
        isError={tasksQuery.isError}
        errorMessage={errorMessage}
        hasActiveFilters={hasActiveFilters}
        updatingTaskId={updatingTaskId}
        onRetry={() => void tasksQuery.refetch()}
        onCreateClick={handleCreate}
        onClearFilters={handleClearFilters}
        onEdit={handleEdit}
        onDelete={setDeletingTask}
        onStatusChange={(task, nextStatus) => void updateStatus(task, nextStatus)}
      />

      <TaskPagination
        page={tasksQuery.data?.page ?? page}
        size={size}
        totalElements={totalElements}
        totalPages={totalPages}
        isFirst={tasksQuery.data?.first ?? page === 0}
        isLast={tasksQuery.data?.last ?? true}
        onPageChange={setPage}
        onSizeChange={(nextSize) => {
          setSize(nextSize);
          setPage(0);
        }}
      />

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editingTask}
      />

      <DeleteTaskDialog
        task={deletingTask}
        onOpenChange={(open) => {
          if (!open) setDeletingTask(null);
        }}
        onDeleted={handleDeleted}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[#64748B]">Loading tasks...</div>}>
      <TasksPageContent />
    </Suspense>
  );
}
