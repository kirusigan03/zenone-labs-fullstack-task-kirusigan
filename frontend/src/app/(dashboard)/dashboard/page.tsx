"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { StatsCards } from "@/features/dashboard/components/stats-cards";
import { DashboardAnalytics } from "@/features/dashboard/components/dashboard-analytics";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useTasks, useTaskStatusUpdater } from "@/features/tasks/hooks/use-tasks";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import type { Task } from "@/types/api";

export default function DashboardPage() {
  const { user } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const recentTasksQuery = useTasks({
    page: 0,
    size: 5,
    sortBy: "createdAt",
    sortDir: "desc",
  });
  const { updatingTaskId, updateStatus } = useTaskStatusUpdater();

  const errorMessage =
    recentTasksQuery.error instanceof ApiError
      ? recentTasksQuery.error.detail
      : undefined;

  const handleCreate = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            {user ? `Welcome, ${user.name}` : "Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Overview of your tasks and upcoming deadlines.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New task</span>
          </Button>
          <Link href="/tasks">
            <Button variant="outline">
              <span>All tasks</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      <StatsCards />

      <DashboardAnalytics onEditTask={handleEdit} />

      <section aria-label="Recent tasks" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F172A]">
            Recent tasks
          </h2>
          <Link
            href="/tasks"
            className="text-sm font-medium text-[#4F46E5] hover:text-[#4338CA] hover:underline"
          >
            View all
          </Link>
        </div>

        <TaskList
          tasks={recentTasksQuery.data?.content ?? []}
          isLoading={recentTasksQuery.isPending}
          isError={recentTasksQuery.isError}
          errorMessage={errorMessage}
          hasActiveFilters={false}
          updatingTaskId={updatingTaskId}
          onRetry={() => void recentTasksQuery.refetch()}
          onCreateClick={handleCreate}
          onEdit={handleEdit}
          onDelete={setDeletingTask}
          onStatusChange={(task, status) => void updateStatus(task, status)}
        />
      </section>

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
