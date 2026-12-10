"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import { TaskStatusBadge } from "@/features/tasks/components/task-status-badge";
import { useTasks } from "@/features/tasks/hooks/use-tasks";
import {
  WEEKDAY_LABELS,
  addMonths,
  buildMonthGrid,
  formatMonthYear,
  getTodayLocalIso,
} from "@/features/tasks/utils/calendar-utils";
import { formatDueDate } from "@/features/tasks/utils/task-formatters";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { Task, TaskPriority } from "@/types/api";

function getPriorityDotClass(priority: TaskPriority): string {
  switch (priority) {
    case "HIGH":
      return "bg-[#DC2626]";
    case "MEDIUM":
      return "bg-[#D97706]";
    case "LOW":
      return "bg-[#64748B]";
  }
}

export function TaskCalendar() {
  const initialToday = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      monthIndex: now.getMonth(),
      iso: getTodayLocalIso(),
    };
  }, []);

  const [viewYear, setViewYear] = useState(initialToday.year);
  const [viewMonth, setViewMonth] = useState(initialToday.monthIndex);
  const [selectedDate, setSelectedDate] = useState(initialToday.iso);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const cells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const dueFrom = cells[0].isoDate;
  const dueTo = cells[cells.length - 1].isoDate;

  const calendarQuery = useTasks({
    dueFrom,
    dueTo,
    page: 0,
    size: 100,
    sortBy: "dueDate",
    sortDir: "asc",
  });

  const tasksByDate = useMemo(() => {
    const grouped = new Map<string, Task[]>();
    const items = calendarQuery.data?.content ?? [];
    for (const task of items) {
      if (!task.dueDate) continue;
      const list = grouped.get(task.dueDate);
      if (list) {
        list.push(task);
      } else {
        grouped.set(task.dueDate, [task]);
      }
    }
    return grouped;
  }, [calendarQuery.data?.content]);

  const selectedDayTasks = tasksByDate.get(selectedDate) ?? [];

  const handleNavigateMonth = (delta: number) => {
    const next = addMonths(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.monthIndex);
  };

  const handleGoToday = () => {
    const todayIso = getTodayLocalIso();
    const [yyyy, mm] = todayIso.split("-").map(Number);
    setViewYear(yyyy);
    setViewMonth(mm - 1);
    setSelectedDate(todayIso);
  };

  const handleCreateForSelectedDate = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const errorMessage =
    calendarQuery.error instanceof ApiError
      ? calendarQuery.error.detail
      : "Unable to load scheduled tasks.";

  return (
    <div className="space-y-5">
      {/* Month Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-[#0F172A] min-w-[9.5rem]">
            {formatMonthYear(viewYear, viewMonth)}
          </h2>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={() => handleNavigateMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => handleNavigateMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleGoToday}>
            Today
          </Button>
          <Button size="sm" onClick={handleCreateForSelectedDate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New task</span>
          </Button>
        </div>
      </div>

      {calendarQuery.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]"
        >
          <span>{errorMessage}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void calendarQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        {/* Monthly 7-column Grid */}
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
          <div className="grid grid-cols-7 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            {WEEKDAY_LABELS.map((day) => (
              <div
                key={day}
                className="px-1.5 py-2.5 text-center text-xs font-semibold uppercase tracking-wide text-[#64748B]"
              >
                {day}
              </div>
            ))}
          </div>

          {calendarQuery.isPending ? (
            <div
              aria-label="Loading calendar"
              className="grid grid-cols-7 divide-x divide-y divide-[#E2E8F0]"
            >
              {Array.from({ length: 35 }).map((_, idx) => (
                <div key={idx} className="h-20 p-2 md:h-28 space-y-2">
                  <Skeleton className="h-4 w-6" />
                  <Skeleton className="hidden md:block h-4 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div
              role="grid"
              aria-label={formatMonthYear(viewYear, viewMonth)}
              className="grid grid-cols-7"
            >
              {cells.map((cell) => {
                const dayTasks = tasksByDate.get(cell.isoDate) ?? [];
                const isToday = cell.isoDate === initialToday.iso;
                const isSelected = cell.isoDate === selectedDate;
                const visibleTasks = dayTasks.slice(0, 2);
                const overflowCount = Math.max(0, dayTasks.length - visibleTasks.length);

                return (
                  <div
                    key={cell.isoDate}
                    role="gridcell"
                    aria-selected={isSelected}
                    className={cn(
                      "min-h-[4.25rem] md:min-h-[7.25rem] border-b border-r border-[#E2E8F0] p-1 md:p-2 transition-colors",
                      !cell.inCurrentMonth && "bg-[#F8FAFC]/70",
                      isSelected && "bg-[#EEF2FF]/60 ring-2 ring-inset ring-[#4F46E5]"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDate(cell.isoDate)}
                      aria-label={`${formatDueDate(cell.isoDate)}, ${dayTasks.length} ${dayTasks.length === 1 ? "task" : "tasks"}`}
                      className="flex h-full w-full flex-col items-stretch text-left cursor-pointer focus-visible:outline-none"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                            isToday
                              ? "bg-[#4F46E5] font-semibold text-white"
                              : cell.inCurrentMonth
                                ? "text-[#0F172A]"
                                : "text-[#94A3B8]"
                          )}
                        >
                          {cell.dayOfMonth}
                        </span>

                        {dayTasks.length > 0 && (
                          <span className="md:hidden inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#EEF2FF] px-1 text-[10px] font-semibold text-[#4F46E5] tabular-nums">
                            {dayTasks.length}
                          </span>
                        )}
                      </div>

                      {/* Desktop Task Previews */}
                      <div className="mt-1.5 hidden md:flex md:flex-col md:gap-1 min-w-0">
                        {visibleTasks.map((task) => {
                          const completed = task.status === "COMPLETED";
                          return (
                            <div
                              key={task.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(cell.isoDate);
                                handleEditTask(task);
                              }}
                              className={cn(
                                "flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[11px] font-medium truncate border",
                                completed
                                  ? "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] line-through opacity-80"
                                  : task.overdue
                                    ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                                    : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#C7D2FE]"
                              )}
                              title={`${task.title} (${task.priority})`}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "h-1.5 w-1.5 shrink-0 rounded-full",
                                  getPriorityDotClass(task.priority)
                                )}
                              />
                              <span className="truncate">{task.title}</span>
                            </div>
                          );
                        })}
                        {overflowCount > 0 && (
                          <span className="px-1 text-[11px] font-medium text-[#4F46E5]">
                            +{overflowCount} more
                          </span>
                        )}
                      </div>

                      {/* Mobile Priority Dots */}
                      {dayTasks.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-0.5 md:hidden">
                          {dayTasks.slice(0, 3).map((t) => (
                            <span
                              key={t.id}
                              aria-hidden="true"
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                getPriorityDotClass(t.priority)
                              )}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Date Detail Panel */}
        <aside
          aria-label="Selected date tasks"
          className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-4"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
                Selected Date
              </p>
              <h3 className="mt-0.5 text-base font-semibold text-[#0F172A]">
                {formatDueDate(selectedDate)}
              </h3>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleCreateForSelectedDate}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </Button>
          </div>

          {selectedDayTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-8 text-center">
              <CalendarIcon
                className="h-6 w-6 text-[#94A3B8]"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-medium text-[#0F172A]">
                No tasks scheduled
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Create a task due on {formatDueDate(selectedDate)}.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={handleCreateForSelectedDate}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add task for date</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {selectedDayTasks.map((task) => {
                const completed = task.status === "COMPLETED";
                const isOverdue = task.overdue && !completed;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => handleEditTask(task)}
                    className={cn(
                      "w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-left transition-colors hover:border-[#4F46E5]/50 hover:bg-[#F8FAFC] cursor-pointer space-y-2",
                      completed && "opacity-75 bg-[#F8FAFC]",
                      isOverdue && "border-[#FECACA] bg-[#FEF2F2]/30"
                    )}
                  >
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "break-words text-sm font-semibold text-[#0F172A]",
                          completed && "line-through text-[#64748B]"
                        )}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 line-clamp-2 break-words text-xs text-[#64748B]">
                          {task.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <TaskStatusBadge status={task.status} />
                      <TaskPriorityBadge priority={task.priority} />
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626]">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Overdue</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editingTask}
        defaultDueDate={selectedDate}
      />
    </div>
  );
}
