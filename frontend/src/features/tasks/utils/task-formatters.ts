import type { TaskPriority, TaskStatus } from "@/types/api";

export const TASK_STATUS_OPTIONS: ReadonlyArray<{
  value: TaskStatus;
  label: string;
}> = [
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
];

export const TASK_PRIORITY_OPTIONS: ReadonlyArray<{
  value: TaskPriority;
  label: string;
}> = [
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

export function getStatusLabel(status: TaskStatus): string {
  switch (status) {
    case "TODO":
      return "To Do";
    case "IN_PROGRESS":
      return "In Progress";
    case "COMPLETED":
      return "Completed";
  }
}

export function getStatusBadgeVariant(
  status: TaskStatus
): "neutral" | "amber" | "green" {
  switch (status) {
    case "TODO":
      return "neutral";
    case "IN_PROGRESS":
      return "amber";
    case "COMPLETED":
      return "green";
  }
}

export function getPriorityLabel(priority: TaskPriority): string {
  switch (priority) {
    case "HIGH":
      return "High";
    case "MEDIUM":
      return "Medium";
    case "LOW":
      return "Low";
  }
}

export function getPriorityBadgeVariant(
  priority: TaskPriority
): "red" | "amber" | "neutral" {
  switch (priority) {
    case "HIGH":
      return "red";
    case "MEDIUM":
      return "amber";
    case "LOW":
      return "neutral";
  }
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an ISO date-only string ("YYYY-MM-DD") without timezone shifting.
 */
export function formatDueDate(dateStr: string | null): string {
  if (!dateStr) {
    return "No due date";
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    return dateStr;
  }
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthLabel = MONTH_NAMES[monthIndex];
  if (!monthLabel) {
    return dateStr;
  }
  return `${monthLabel} ${day}, ${year}`;
}
