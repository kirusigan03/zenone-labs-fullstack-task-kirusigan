"use client";

import { useCallback, useState } from "react";
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { getStatusLabel } from "@/features/tasks/utils/task-formatters";
import { ApiError } from "@/lib/api-client";
import type {
  Task,
  TaskPageResponse,
  TaskPayload,
  TaskPriority,
  TaskQueryParams,
  TaskStats,
  TaskStatus,
} from "@/types/api";

export const TASK_QUERY_KEYS = {
  all: ["tasks"] as const,
  list: (params: TaskQueryParams) => ["tasks", "list", params] as const,
  board: () => ["tasks", "board"] as const,
  boardColumn: (
    status: TaskStatus,
    filters: { search?: string; priority?: TaskPriority | "" }
  ) => ["tasks", "board", status, filters] as const,
  detail: (id: string) => ["tasks", "detail", id] as const,
  stats: () => ["tasks", "stats"] as const,
};

const BOARD_PAGE_SIZE = 20;

export function useBoardColumnTasks(
  status: TaskStatus,
  filters: { search?: string; priority?: TaskPriority | "" } = {}
) {
  return useInfiniteQuery({
    queryKey: TASK_QUERY_KEYS.boardColumn(status, filters),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      tasksApi.getTasks({
        status,
        priority: filters.priority || undefined,
        search: filters.search || undefined,
        page: pageParam,
        size: BOARD_PAGE_SIZE,
        sortBy: "priority",
        sortDir: "desc",
      }),
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.page + 1,
  });
}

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

function getStatField(status: TaskStatus): "todo" | "inProgress" | "completed" {
  switch (status) {
    case "TODO":
      return "todo";
    case "IN_PROGRESS":
      return "inProgress";
    case "COMPLETED":
      return "completed";
  }
}

export function useOptimisticMoveTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ task, nextStatus }: { task: Task; nextStatus: TaskStatus }) =>
      tasksApi.updateTask(task.id, {
        title: task.title,
        description: task.description,
        status: nextStatus,
        priority: task.priority,
        dueDate: task.dueDate,
      }),
    onMutate: async ({ task, nextStatus }) => {
      if (task.status === nextStatus) {
        return { previousBoardQueries: [], previousStats: undefined };
      }

      await queryClient.cancelQueries({ queryKey: TASK_QUERY_KEYS.all });

      const previousBoardQueries = queryClient.getQueriesData<
        InfiniteData<TaskPageResponse>
      >({
        queryKey: TASK_QUERY_KEYS.board(),
      });
      const previousStats = queryClient.getQueryData<TaskStats>(
        TASK_QUERY_KEYS.stats()
      );

      const todayUtc = new Date().toISOString().slice(0, 10);
      const updatedTask: Task = {
        ...task,
        status: nextStatus,
        overdue:
          nextStatus !== "COMPLETED" &&
          Boolean(task.dueDate && task.dueDate < todayUtc),
      };

      for (const [key, data] of previousBoardQueries) {
        if (!data || !Array.isArray(key)) continue;
        const columnStatus = key[2] as TaskStatus | undefined;

        if (columnStatus === task.status) {
          queryClient.setQueryData<InfiniteData<TaskPageResponse>>(key, {
            ...data,
            pages: data.pages.map((page, index) => ({
              ...page,
              content: page.content.filter((item) => item.id !== task.id),
              totalElements:
                index === 0
                  ? Math.max(0, page.totalElements - 1)
                  : page.totalElements,
            })),
          });
        } else if (columnStatus === nextStatus) {
          queryClient.setQueryData<InfiniteData<TaskPageResponse>>(key, {
            ...data,
            pages: data.pages.map((page, index) => {
              if (index !== 0) return page;
              const deduped = page.content.filter((item) => item.id !== task.id);
              return {
                ...page,
                content: [updatedTask, ...deduped],
                totalElements: page.totalElements + 1,
              };
            }),
          });
        }
      }

      if (previousStats) {
        const fromField = getStatField(task.status);
        const toField = getStatField(nextStatus);
        const nextStats = {
          ...previousStats,
          [fromField]: Math.max(0, previousStats[fromField] - 1),
          [toField]: previousStats[toField] + 1,
        };
        if (task.dueDate && task.dueDate < todayUtc) {
          if (task.status !== "COMPLETED" && nextStatus === "COMPLETED") {
            nextStats.overdue = Math.max(0, previousStats.overdue - 1);
          } else if (task.status === "COMPLETED" && nextStatus !== "COMPLETED") {
            nextStats.overdue = previousStats.overdue + 1;
          }
        }
        queryClient.setQueryData<TaskStats>(TASK_QUERY_KEYS.stats(), nextStats);
      }

      return { previousBoardQueries, previousStats };
    },
    onError: (error, _variables, context) => {
      if (context) {
        for (const [key, data] of context.previousBoardQueries) {
          queryClient.setQueryData(key, data);
        }
        if (context.previousStats !== undefined) {
          queryClient.setQueryData(TASK_QUERY_KEYS.stats(), context.previousStats);
        }
      }
      toast.error(
        error instanceof ApiError
          ? error.detail
          : "Unable to move task. Changes were reverted."
      );
    },
    onSuccess: (_data, variables) => {
      toast.success(`Moved task to ${getStatusLabel(variables.nextStatus)}.`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: TASK_QUERY_KEYS.all });
    },
  });
}
