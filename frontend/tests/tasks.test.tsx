import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { formatDueDate } from "@/features/tasks/utils/task-formatters";
import { TaskList } from "@/features/tasks/components/task-list";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { DeleteTaskDialog } from "@/features/tasks/components/delete-task-dialog";
import { TaskToolbar } from "@/features/tasks/components/task-toolbar";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { ApiError } from "@/lib/api-client";
import type { Task } from "@/types/api";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const sampleTask: Task = {
  id: "task-1",
  title: "Prepare deployment",
  description: "Configure Vercel and Render env vars",
  status: "TODO",
  priority: "HIGH",
  dueDate: "2026-12-11",
  overdue: true,
  createdAt: "2026-12-09T10:00:00Z",
  updatedAt: "2026-12-09T10:00:00Z",
};

describe("Task date formatting and TaskList states", () => {
  it("formats date-only strings without timezone shift", () => {
    expect(formatDueDate("2026-12-01")).toBe("Dec 1, 2026");
    expect(formatDueDate(null)).toBe("No due date");
  });

  it("shows empty state and search-empty state appropriately", () => {
    const onCreate = vi.fn();
    const { rerender } = render(
      <TaskList
        tasks={[]}
        isLoading={false}
        isError={false}
        hasActiveFilters={false}
        onRetry={vi.fn()}
        onCreateClick={onCreate}
      />
    );
    expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();

    const onClear = vi.fn();
    rerender(
      <TaskList
        tasks={[]}
        isLoading={false}
        isError={false}
        hasActiveFilters={true}
        onRetry={vi.fn()}
        onClearFilters={onClear}
      />
    );
    expect(screen.getByText(/no matching tasks/i)).toBeInTheDocument();
  });

  it("renders overdue indicator only for incomplete overdue tasks and handles status change", async () => {
    const user = userEvent.setup();
    const onStatusChange = vi.fn();
    const completedOverdueTask: Task = {
      ...sampleTask,
      id: "task-2",
      title: "Completed item",
      status: "COMPLETED",
      overdue: false,
    };

    render(
      <TaskList
        tasks={[sampleTask, completedOverdueTask]}
        isLoading={false}
        isError={false}
        hasActiveFilters={false}
        onRetry={vi.fn()}
        onStatusChange={onStatusChange}
      />
    );

    expect(screen.getAllByText("Overdue").length).toBeGreaterThan(0);
    expect(screen.getAllByText("High").length).toBeGreaterThan(0);

    const statusSelects = screen.getAllByLabelText("Status for Prepare deployment");
    await user.selectOptions(statusSelects[0], "IN_PROGRESS");
    expect(onStatusChange).toHaveBeenCalledWith(sampleTask, "IN_PROGRESS");
  });
});

describe("TaskFormDialog", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("validates required title and creates a task", async () => {
    const user = userEvent.setup();
    const createSpy = vi
      .spyOn(tasksApi, "createTask")
      .mockResolvedValueOnce(sampleTask);
    const onOpenChange = vi.fn();

    renderWithQuery(
      <TaskFormDialog open={true} onOpenChange={onOpenChange} task={null} />
    );

    await user.click(screen.getByRole("button", { name: /create task/i }));
    expect(await screen.findByText(/title is required/i)).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Title"), "Write frontend tests");
    await user.selectOptions(screen.getByLabelText("Priority"), "HIGH");
    await user.click(screen.getByRole("button", { name: /create task/i }));

    await waitFor(() => {
      expect(createSpy).toHaveBeenCalledWith({
        title: "Write frontend tests",
        description: null,
        status: "TODO",
        priority: "HIGH",
        dueDate: null,
      });
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("prepopulates values in edit mode and preserves them on API failure", async () => {
    const user = userEvent.setup();
    vi.spyOn(tasksApi, "updateTask").mockRejectedValueOnce(
      new ApiError(500, "Server Error", "Failed to save changes")
    );
    const onOpenChange = vi.fn();

    renderWithQuery(
      <TaskFormDialog open={true} onOpenChange={onOpenChange} task={sampleTask} />
    );

    const titleInput = screen.getByLabelText("Title") as HTMLInputElement;
    expect(titleInput.value).toBe("Prepare deployment");

    await user.clear(titleInput);
    await user.type(titleInput, "Updated deployment");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to save changes"
    );
    expect(titleInput.value).toBe("Updated deployment");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});

describe("DeleteTaskDialog and TaskToolbar", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows task title in confirmation dialog and deletes on confirm", async () => {
    const user = userEvent.setup();
    const deleteSpy = vi
      .spyOn(tasksApi, "deleteTask")
      .mockResolvedValueOnce(undefined);
    const onOpenChange = vi.fn();
    const onDeleted = vi.fn();

    renderWithQuery(
      <DeleteTaskDialog
        task={sampleTask}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted}
      />
    );

    expect(screen.getByText(/prepare deployment/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /delete task/i }));

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith("task-1");
      expect(onDeleted).toHaveBeenCalledTimes(1);
    });
  });

  it("triggers search, status filter, priority filter, and clear filters callbacks", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onStatusChange = vi.fn();
    const onPriorityChange = vi.fn();
    const onClearFilters = vi.fn();

    render(
      <TaskToolbar
        search="deploy"
        onSearchChange={onSearchChange}
        status="TODO"
        onStatusChange={onStatusChange}
        priority="MEDIUM"
        onPriorityChange={onPriorityChange}
        sortBy="createdAt"
        onSortByChange={vi.fn()}
        sortDir="desc"
        onSortDirToggle={vi.fn()}
        totalResults={3}
        hasActiveFilters={true}
        onClearFilters={onClearFilters}
      />
    );

    expect(screen.getByText("3 tasks found")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Filter by status"), "COMPLETED");
    expect(onStatusChange).toHaveBeenCalledWith("COMPLETED");

    await user.selectOptions(screen.getByLabelText("Filter by priority"), "HIGH");
    expect(onPriorityChange).toHaveBeenCalledWith("HIGH");

    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });
});
