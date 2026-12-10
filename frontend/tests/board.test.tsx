import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { KanbanBoard } from "@/features/tasks/components/kanban-board";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import { ApiError } from "@/lib/api-client";
import type { Task, TaskPageResponse } from "@/types/api";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const todoTask: Task = {
  id: "t-todo",
  title: "Draft schema",
  description: "Prepare V3 migration",
  status: "TODO",
  priority: "HIGH",
  dueDate: "2026-12-20",
  overdue: false,
  createdAt: "2026-12-10T10:00:00Z",
  updatedAt: "2026-12-10T10:00:00Z",
};

const inProgressTask: Task = {
  id: "t-prog",
  title: "Build board UI",
  description: "Add accessible cards",
  status: "IN_PROGRESS",
  priority: "MEDIUM",
  dueDate: "2026-12-21",
  overdue: false,
  createdAt: "2026-12-10T10:05:00Z",
  updatedAt: "2026-12-10T10:05:00Z",
};

function mockColumns({
  todo = [todoTask],
  inProgress = [inProgressTask],
  completed = [],
}: {
  todo?: Task[];
  inProgress?: Task[];
  completed?: Task[];
} = {}) {
  vi.spyOn(tasksApi, "getTasks").mockImplementation(async (params) => {
    const map: Record<string, Task[]> = {
      TODO: todo,
      IN_PROGRESS: inProgress,
      COMPLETED: completed,
    };
    const items = map[params?.status ?? "TODO"] ?? [];
    return {
      content: items,
      page: 0,
      size: 20,
      totalElements: items.length,
      totalPages: 1,
      first: true,
      last: true,
    } satisfies TaskPageResponse;
  });
}

describe("KanbanBoard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders tasks grouped into To Do, In Progress, and Completed columns with empty column state", async () => {
    mockColumns();
    renderWithQuery(<KanbanBoard />);

    expect(await screen.findByText("Draft schema")).toBeInTheDocument();
    expect(screen.getByText("Build board UI")).toBeInTheDocument();
    expect(screen.getByText(/no completed tasks/i)).toBeInTheDocument();
    expect(screen.getByTestId("kanban-column-TODO")).toHaveTextContent("Draft schema");
    expect(screen.getByTestId("kanban-column-IN_PROGRESS")).toHaveTextContent("Build board UI");
  });

  it("opens create task modal pre-selected to the column status when clicking column Add", async () => {
    const user = userEvent.setup();
    mockColumns();
    renderWithQuery(<KanbanBoard />);

    await screen.findByText("Draft schema");
    await user.click(screen.getByRole("button", { name: "Add task to In Progress" }));

    const statusSelect = (await screen.findByLabelText("Status", {
      exact: true,
    })) as HTMLSelectElement;
    expect(statusSelect.value).toBe("IN_PROGRESS");
  });

  it("optimistically moves task via non-drag select and rolls back if updateTask fails", async () => {
    const user = userEvent.setup();
    mockColumns();

    let rejectUpdate: ((reason?: unknown) => void) | undefined;
    vi.spyOn(tasksApi, "updateTask").mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectUpdate = reject;
        })
    );

    renderWithQuery(<KanbanBoard />);
    await screen.findByText("Draft schema");

    const moveSelect = screen.getByLabelText("Move Draft schema to status");
    await user.selectOptions(moveSelect, "COMPLETED");

    // Optimistic update puts task in Completed column immediately
    await waitFor(() => {
      expect(screen.getByTestId("kanban-column-COMPLETED")).toHaveTextContent(
        "Draft schema"
      );
    });

    // Trigger API failure -> rolls back cleanly to To Do column
    rejectUpdate?.(new ApiError(500, "Server Error", "Cannot update"));

    await waitFor(() => {
      expect(screen.getByTestId("kanban-column-TODO")).toHaveTextContent(
        "Draft schema"
      );
    });
  });

  it("renders accessible drag handles and ignores same-column status selection", async () => {
    const user = userEvent.setup();
    mockColumns();
    const updateSpy = vi.spyOn(tasksApi, "updateTask");

    renderWithQuery(<KanbanBoard />);
    await screen.findByText("Draft schema");

    const dragHandle = screen.getByRole("button", { name: "Drag task Draft schema" });
    expect(dragHandle).toHaveAttribute("aria-roledescription", "draggable");

    const moveSelect = screen.getByLabelText("Move Draft schema to status");
    await user.selectOptions(moveSelect, "TODO");
    expect(updateSpy).not.toHaveBeenCalled();

    // Edit button remains clickable without interfering with dragging
    await user.click(screen.getByRole("button", { name: "Edit Draft schema" }));
    expect(await screen.findByRole("heading", { name: "Edit task" })).toBeInTheDocument();
  });
});
