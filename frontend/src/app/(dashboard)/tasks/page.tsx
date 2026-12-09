"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTasks, useTaskStatusUpdater } from "@/features/tasks/hooks/use-tasks";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { ApiError } from "@/lib/api-client";
import type { Task } from "@/types/api";

export default function TasksPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const tasksQuery = useTasks({ page: 0, size: 20, sortBy: "createdAt", sortDir: "desc" });
  const { updatingTaskId, updateStatus } = useTaskStatusUpdater();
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            All Tasks
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Search, filter, and manage your tasks.
          </p>
        </div>

        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New task</span>
        </Button>
      </div>

      <TaskList
        tasks={tasksQuery.data?.content ?? []}
        isLoading={tasksQuery.isPending}
        isError={tasksQuery.isError}
        errorMessage={errorMessage}
        hasActiveFilters={false}
        updatingTaskId={updatingTaskId}
        onRetry={() => void tasksQuery.refetch()}
        onCreateClick={handleCreate}
        onEdit={handleEdit}
        onDelete={setDeletingTask}
        onStatusChange={(task, status) => void updateStatus(task, status)}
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
      />
    </div>
  );
}
