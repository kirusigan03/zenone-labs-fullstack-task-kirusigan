"use client";

import { ArrowUpDown, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from "@/features/tasks/utils/task-formatters";
import type {
  SortDirection,
  TaskPriority,
  TaskSortField,
  TaskStatus,
} from "@/types/api";

interface TaskToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: TaskStatus | "";
  onStatusChange: (status: TaskStatus | "") => void;
  priority: TaskPriority | "";
  onPriorityChange: (priority: TaskPriority | "") => void;
  sortBy: TaskSortField;
  onSortByChange: (field: TaskSortField) => void;
  sortDir: SortDirection;
  onSortDirToggle: () => void;
  totalResults?: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

const SORT_OPTIONS: ReadonlyArray<{ value: TaskSortField; label: string }> = [
  { value: "createdAt", label: "Created date" },
  { value: "dueDate", label: "Due date" },
  { value: "priority", label: "Priority" },
  { value: "updatedAt", label: "Updated date" },
  { value: "title", label: "Title" },
];

export function TaskToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  sortBy,
  onSortByChange,
  sortDir,
  onSortDirToggle,
  totalResults,
  hasActiveFilters,
  onClearFilters,
}: TaskToolbarProps) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks by title or description..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-9"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => onStatusChange(e.target.value as TaskStatus | "")}
            className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 cursor-pointer"
          >
            <option value="">All statuses</option>
            {TASK_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value as TaskPriority | "")}
            className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 cursor-pointer"
          >
            <option value="">All priorities</option>
            {TASK_PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label} priority
              </option>
            ))}
          </select>

          <select
            aria-label="Sort tasks by"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value as TaskSortField)}
            className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort: {opt.label}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="md"
            onClick={onSortDirToggle}
            aria-label={`Sort direction: ${sortDir === "asc" ? "ascending" : "descending"}`}
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
            <span>{sortDir === "asc" ? "Asc" : "Desc"}</span>
          </Button>
        </div>
      </div>

      {(hasActiveFilters || totalResults !== undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>
            {totalResults !== undefined
              ? `${totalResults} ${totalResults === 1 ? "task" : "tasks"} found`
              : ""}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="font-medium text-[#4F46E5] hover:text-[#4338CA] hover:underline cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
