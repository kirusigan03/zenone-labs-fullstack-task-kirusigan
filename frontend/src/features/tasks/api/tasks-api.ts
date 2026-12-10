import { apiRequest } from "@/lib/api-client";
import type {
  Task,
  TaskPageResponse,
  TaskPayload,
  TaskQueryParams,
  TaskStats,
} from "@/types/api";

export const tasksApi = {
  getTasks(params: TaskQueryParams = {}): Promise<TaskPageResponse> {
    const searchParams = new URLSearchParams();
    if (params.status) searchParams.set("status", params.status);
    if (params.priority) searchParams.set("priority", params.priority);
    if (params.search && params.search.trim().length > 0) {
      searchParams.set("search", params.search.trim());
    }
    if (params.dueFrom) searchParams.set("dueFrom", params.dueFrom);
    if (params.dueTo) searchParams.set("dueTo", params.dueTo);
    if (params.page !== undefined) searchParams.set("page", String(params.page));
    if (params.size !== undefined) searchParams.set("size", String(params.size));
    if (params.sortBy) searchParams.set("sortBy", params.sortBy);
    if (params.sortDir) searchParams.set("sortDir", params.sortDir);

    const qs = searchParams.toString();
    return apiRequest<TaskPageResponse>(qs ? `/tasks?${qs}` : "/tasks");
  },

  getTask(id: string): Promise<Task> {
    return apiRequest<Task>(`/tasks/${id}`);
  },

  getStats(): Promise<TaskStats> {
    return apiRequest<TaskStats>("/tasks/stats");
  },

  createTask(payload: TaskPayload): Promise<Task> {
    return apiRequest<Task>("/tasks", {
      method: "POST",
      body: payload,
    });
  },

  updateTask(id: string, payload: TaskPayload): Promise<Task> {
    return apiRequest<Task>(`/tasks/${id}`, {
      method: "PUT",
      body: payload,
    });
  },

  deleteTask(id: string): Promise<void> {
    return apiRequest<void>(`/tasks/${id}`, {
      method: "DELETE",
    });
  },
};
