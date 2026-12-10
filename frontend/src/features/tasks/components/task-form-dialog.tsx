"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateTask,
  useUpdateTask,
} from "@/features/tasks/hooks/use-tasks";
import {
  taskFormSchema,
  type TaskFormValues,
} from "@/features/tasks/schemas/task-schemas";
import {
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
} from "@/features/tasks/utils/task-formatters";
import { ApiError } from "@/lib/api-client";
import type { Task, TaskStatus } from "@/types/api";

interface TaskFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  defaultStatus?: TaskStatus;
  defaultDueDate?: string | null;
}

function TaskFormBody({
  task,
  defaultStatus = "TODO",
  defaultDueDate = "",
  onClose,
}: {
  task: Task | null;
  defaultStatus?: TaskStatus;
  defaultDueDate?: string | null;
  onClose: () => void;
}) {
  const isEditing = Boolean(task);
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? defaultStatus,
      priority: task?.priority ?? "MEDIUM",
      dueDate: task?.dueDate ?? defaultDueDate ?? "",
    },
  });

  const onSubmit = async (values: TaskFormValues) => {
    setServerError(null);
    const payload = {
      title: values.title.trim(),
      description:
        values.description && values.description.trim().length > 0
          ? values.description.trim()
          : null,
      status: values.status,
      priority: values.priority,
      dueDate: values.dueDate && values.dueDate.length > 0 ? values.dueDate : null,
    };

    try {
      if (isEditing && task) {
        await updateMutation.mutateAsync({ id: task.id, payload });
        toast.success("Task updated.");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Task created.");
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          for (const [field, message] of Object.entries(error.fieldErrors)) {
            if (
              field === "title" ||
              field === "description" ||
              field === "status" ||
              field === "priority" ||
              field === "dueDate"
            ) {
              setError(field, { message });
            }
          }
        }
        setServerError(error.detail);
      } else {
        setServerError(
          isEditing
            ? "Unable to update task. Please try again."
            : "Unable to create task. Please try again."
        );
      }
    }
  };

  return (
    <>
      {serverError && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-sm text-[#DC2626]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="task-title">Title</Label>
          <Input
            id="task-title"
            placeholder="e.g., Finalize deployment checklist"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "task-title-error" : undefined}
            {...register("title")}
          />
          {errors.title && (
            <p id="task-title-error" className="text-xs text-[#DC2626]">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-description">Description</Label>
          <Textarea
            id="task-description"
            placeholder="Optional notes, requirements, or acceptance criteria"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "task-description-error" : undefined
            }
            {...register("description")}
          />
          {errors.description && (
            <p id="task-description-error" className="text-xs text-[#DC2626]">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="task-status">Status</Label>
            <select
              id="task-status"
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
              {...register("status")}
            >
              {TASK_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-priority">Priority</Label>
            <select
              id="task-priority"
              className="flex h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
              {...register("priority")}
            >
              {TASK_PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-due-date">Due date</Label>
            <Input
              id="task-due-date"
              type="date"
              aria-invalid={Boolean(errors.dueDate)}
              aria-describedby={
                errors.dueDate ? "task-due-date-error" : undefined
              }
              {...register("dueDate")}
            />
            {errors.dueDate && (
              <p id="task-due-date-error" className="text-xs text-[#DC2626]">
                {errors.dueDate.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{isEditing ? "Saving..." : "Creating..."}</span>
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Create task"
            )}
          </Button>
        </div>
      </form>
    </>
  );
}

export function TaskFormDialog({
  open,
  onOpenChange,
  task = null,
  defaultStatus = "TODO",
  defaultDueDate = "",
}: TaskFormDialogProps) {
  const isEditing = Boolean(task);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit task" : "Create new task"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the task details, status, priority, or due date."
              : "Add a task to track your work and deadlines."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <TaskFormBody
            key={`${task?.id ?? "new"}-${defaultStatus}-${defaultDueDate ?? ""}`}
            task={task}
            defaultStatus={defaultStatus}
            defaultDueDate={defaultDueDate}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
