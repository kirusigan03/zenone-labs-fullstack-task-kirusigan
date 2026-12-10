"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  Calendar,
  GripVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskPriorityBadge } from "@/features/tasks/components/task-priority-badge";
import {
  TASK_STATUS_OPTIONS,
  formatDueDate,
} from "@/features/tasks/utils/task-formatters";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/api";

interface KanbanCardProps {
  task: Task;
  isOverlay?: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMoveStatus: (task: Task, nextStatus: TaskStatus) => void;
}

export function KanbanCard({
  task,
  isOverlay = false,
  onEdit,
  onDelete,
  onMoveStatus,
}: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: { task },
      disabled: isOverlay,
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;
  const isOverdue = task.overdue && task.status !== "COMPLETED";

  return (
    <article
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      data-testid={`kanban-card-${task.id}`}
      className={cn(
        "rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs transition-shadow space-y-3",
        isOverdue && "border-[#FECACA] bg-[#FEF2F2]/30",
        isDragging && "opacity-40",
        isOverlay && "shadow-lg ring-2 ring-[#4F46E5]"
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label={`Drag task ${task.title}`}
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569] cursor-grab active:cursor-grabbing touch-none"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 space-y-1">
          <h3
            title={task.title}
            className={cn(
              "break-words text-sm font-semibold leading-5 text-[#0F172A]",
              task.status === "COMPLETED" && "line-through text-[#64748B]"
            )}
          >
            {task.title}
          </h3>
          {task.description && (
            <p
              title={task.description}
              className="line-clamp-2 break-words text-xs leading-4 text-[#64748B]"
            >
              {task.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <TaskPriorityBadge priority={task.priority} />

        <div className="flex items-center gap-2 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1",
              isOverdue ? "font-medium text-[#DC2626]" : "text-[#475569]"
            )}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{formatDueDate(task.dueDate)}</span>
          </span>
          {isOverdue && (
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#DC2626]">
              <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Overdue</span>
            </span>
          )}
        </div>
      </div>

      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <select
          aria-label={`Move ${task.title} to status`}
          value={task.status}
          onChange={(e) => onMoveStatus(task, e.target.value as TaskStatus)}
          className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none cursor-pointer"
        >
          {TASK_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Edit</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-[#DC2626] hover:bg-[#FEE2E2]/60 hover:text-[#B91C1C]"
            onClick={() => onDelete(task)}
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Delete</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
