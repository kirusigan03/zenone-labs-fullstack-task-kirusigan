import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DashboardAnalytics } from "@/features/dashboard/components/dashboard-analytics";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import type { Task, TaskStats } from "@/types/api";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("DashboardAnalytics", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders empty states safely when total tasks is zero", async () => {
    const zeroStats: TaskStats = {
      total: 0,
      todo: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
      completionRate: 0,
      priorityCounts: { high: 0, medium: 0, low: 0 },
      upcomingDeadlines: [],
      overdueTasks: [],
    };
    vi.spyOn(tasksApi, "getStats").mockResolvedValue(zeroStats);

    renderWithQuery(<DashboardAnalytics onEditTask={vi.fn()} />);

    expect(await screen.findByText("0%")).toBeInTheDocument();
    expect(screen.getByText(/no tasks to chart yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no priority data yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no upcoming deadlines in the next 7 days/i)).toBeInTheDocument();
    expect(screen.getByText(/zero overdue tasks/i)).toBeInTheDocument();
  });

  it("renders analytics charts, priority counts, upcoming deadlines, and overdue tasks", async () => {
    const user = userEvent.setup();
    const upcomingTask: Task = {
      id: "u-1",
      title: "Finalize release notes",
      description: null,
      status: "IN_PROGRESS",
      priority: "HIGH",
      dueDate: "2026-12-12",
      overdue: false,
      createdAt: "2026-12-10T10:00:00Z",
      updatedAt: "2026-12-10T10:00:00Z",
    };
    const overdueTask: Task = {
      id: "o-1",
      title: "Renew staging TLS",
      description: null,
      status: "TODO",
      priority: "MEDIUM",
      dueDate: "2026-12-01",
      overdue: true,
      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
    };

    vi.spyOn(tasksApi, "getStats").mockResolvedValue({
      total: 4,
      todo: 1,
      inProgress: 1,
      completed: 2,
      overdue: 1,
      completionRate: 50,
      priorityCounts: { high: 1, medium: 2, low: 1 },
      upcomingDeadlines: [upcomingTask],
      overdueTasks: [overdueTask],
    });

    const onEdit = vi.fn();
    renderWithQuery(<DashboardAnalytics onEditTask={onEdit} />);

    expect(await screen.findByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByLabelText(/task status chart/i)).toBeInTheDocument();
    expect(screen.getByText("Finalize release notes")).toBeInTheDocument();
    expect(screen.getByText("Renew staging TLS")).toBeInTheDocument();

    const viewTasksLink = screen.getByRole("link", { name: /view tasks/i });
    expect(viewTasksLink).toHaveAttribute("href", "/tasks?sortBy=dueDate&sortDir=asc");

    await user.click(screen.getByText("Finalize release notes"));
    expect(onEdit).toHaveBeenCalledWith(upcomingTask);
  });
});
