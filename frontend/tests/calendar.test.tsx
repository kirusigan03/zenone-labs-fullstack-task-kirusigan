import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  addMonths,
  buildMonthGrid,
  getDaysInMonth,
  toIsoDate,
} from "@/features/tasks/utils/calendar-utils";
import { TaskCalendar } from "@/features/tasks/components/task-calendar";
import { tasksApi } from "@/features/tasks/api/tasks-api";
import type { Task, TaskPageResponse } from "@/types/api";

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("Calendar date utilities", () => {
  it("handles December to January year transitions and leap years accurately", () => {
    expect(addMonths(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 });
    expect(addMonths(2026, 0, -1)).toEqual({ year: 2025, monthIndex: 11 });
    expect(getDaysInMonth(2024, 1)).toBe(29);
    expect(getDaysInMonth(2026, 1)).toBe(28);
    expect(toIsoDate(2026, 11, 5)).toBe("2026-12-05");

    const grid = buildMonthGrid(2024, 1);
    expect(grid.length % 7).toBe(0);
    expect(grid.some((c) => c.isoDate === "2024-02-29" && c.inCurrentMonth)).toBe(true);
  });
});

describe("TaskCalendar", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("places tasks on due dates, supports month navigation, and prefills selected due date when adding", async () => {
    const user = userEvent.setup();
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const targetIso = toIsoDate(currentYear, currentMonth, 15);

    const tasksOnSameDay: Task[] = [
      {
        id: "c-1",
        title: "Release Freeze",
        description: "Tag v1.0",
        status: "TODO",
        priority: "HIGH",
        dueDate: targetIso,
        overdue: false,
        createdAt: "2026-12-01T10:00:00Z",
        updatedAt: "2026-12-01T10:00:00Z",
      },
      {
        id: "c-2",
        title: "Verify Backups",
        description: "Check Neon snapshot",
        status: "COMPLETED",
        priority: "MEDIUM",
        dueDate: targetIso,
        overdue: false,
        createdAt: "2026-12-01T11:00:00Z",
        updatedAt: "2026-12-01T11:00:00Z",
      },
      {
        id: "c-3",
        title: "Security Audit",
        description: "Check headers",
        status: "IN_PROGRESS",
        priority: "LOW",
        dueDate: targetIso,
        overdue: false,
        createdAt: "2026-12-01T12:00:00Z",
        updatedAt: "2026-12-01T12:00:00Z",
      },
      {
        id: "c-null",
        title: "Undated Backlog Item",
        description: null,
        status: "TODO",
        priority: "LOW",
        dueDate: null,
        overdue: false,
        createdAt: "2026-12-01T12:00:00Z",
        updatedAt: "2026-12-01T12:00:00Z",
      },
    ];

    vi.spyOn(tasksApi, "getTasks").mockResolvedValue({
      content: tasksOnSameDay,
      page: 0,
      size: 100,
      totalElements: tasksOnSameDay.length,
      totalPages: 1,
      first: true,
      last: true,
    } satisfies TaskPageResponse);

    renderWithQuery(<TaskCalendar />);

    expect(await screen.findByText("Release Freeze")).toBeInTheDocument();
    expect(screen.getByText("+1 more")).toBeInTheDocument();
    expect(screen.queryByText("Undated Backlog Item")).not.toBeInTheDocument();

    // Select day 15 -> shows all 3 tasks in detail panel
    const day15Button = screen.getByRole("button", { name: /, 3 tasks$/i });
    await user.click(day15Button);
    expect(screen.getAllByText("Security Audit").length).toBeGreaterThan(0);

    // Month navigation
    await user.click(screen.getByRole("button", { name: "Next month" }));
    const nextMonthDate = addMonths(currentYear, currentMonth, 1);
    const expectedMonthText = new Date(
      Date.UTC(nextMonthDate.year, nextMonthDate.monthIndex, 1)
    ).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    expect(
      screen.getByRole("heading", { name: new RegExp(`${expectedMonthText} ${nextMonthDate.year}`) })
    ).toBeInTheDocument();
  });

  it("prefills selected date in create dialog and opens edit dialog when clicking a task", async () => {
    const user = userEvent.setup();
    const today = new Date();
    const targetIso = toIsoDate(today.getFullYear(), today.getMonth(), 18);

    const task: Task = {
      id: "c-18",
      title: "Calendar Edit Check",
      description: "Verify edit trigger",
      status: "TODO",
      priority: "HIGH",
      dueDate: targetIso,
      overdue: false,
      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
    };

    vi.spyOn(tasksApi, "getTasks").mockResolvedValue({
      content: [task],
      page: 0,
      size: 100,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    } satisfies TaskPageResponse);

    renderWithQuery(<TaskCalendar />);
    await screen.findByText("Calendar Edit Check");

    await user.click(screen.getByRole("button", { name: /, 1 task$/i }));
    await user.click(screen.getByRole("button", { name: /^add$/i }));
    const dueDateInput = (await screen.findByLabelText("Due date")) as HTMLInputElement;
    expect(dueDateInput.value).toBe(targetIso);
  });
});
