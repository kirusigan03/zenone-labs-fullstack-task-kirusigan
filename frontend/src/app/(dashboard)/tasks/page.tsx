"use client";

import { useTasks } from "@/features/tasks/hooks/use-tasks";
import { TaskList } from "@/features/tasks/components/task-list";
import { ApiError } from "@/lib/api-client";

export default function TasksPage() {
  const tasksQuery = useTasks({ page: 0, size: 20, sortBy: "createdAt", sortDir: "desc" });
  const errorMessage =
    tasksQuery.error instanceof ApiError ? tasksQuery.error.detail : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
          All Tasks
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Search, filter, and manage your tasks.
        </p>
      </div>

      <TaskList
        tasks={tasksQuery.data?.content ?? []}
        isLoading={tasksQuery.isPending}
        isError={tasksQuery.isError}
        errorMessage={errorMessage}
        hasActiveFilters={false}
        onRetry={() => void tasksQuery.refetch()}
      />
    </div>
  );
}
