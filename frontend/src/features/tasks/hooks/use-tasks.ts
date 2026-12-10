"use client";

import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { ApiError } from "@/lib/api-client";
import type { Task, TaskPayload, TaskQueryParams, TaskStatus } from "@/types/api";

export const TASK_QUERY_KEYS = {
  all: ["tasks"] as const,
  list: (params: TaskQueryParams) => ["tasks", "list", params] as const,
  detail: (id: string) => ["tasks", "detail", id] as const,
  stats: () => ["tasks", "stats"] as const,
};

export function useTasks(params: TaskQueryParams) {
  return useQuery({
    queryKey: TASK_QUERY_KEYS.list(params),
    queryFn: () => tasksApi.getTasks(params),
  });
}

export function useTaskStats() {
  return useQuery({
    queryKey: TASK_QUERY_KEYS.stats(),
    queryFn: () => tasksApi.getStats(),
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: TaskPayload) => tasksApi.createTask(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: TaskPayload }) =>
      tasksApi.updateTask(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tasksApi.deleteTask(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}

export function useTaskStatusUpdater() {
  const updateTaskMutation = useUpdateTask();
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const updateStatus = useCallback(
    async (task: Task, status: TaskStatus) => {
      if (task.status === status) return;
      setUpdatingTaskId(task.id);
      try {
        await updateTaskMutation.mutateAsync({
          id: task.id,
          payload: {
            title: task.title,
            description: task.description,
            status,
            priority: task.priority,
            dueDate: task.dueDate,
          },
        });
        toast.success("Task status updated.");
      } catch (error) {
        toast.error(
          error instanceof ApiError ? error.detail : "Failed to update task status."
        );
      } finally {
        setUpdatingTaskId(null);
      }
    },
    [updateTaskMutation]
  );

  return { updatingTaskId, updateStatus };
}
