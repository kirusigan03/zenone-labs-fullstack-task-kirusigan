"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDeleteTask } from "@/features/tasks/hooks/use-tasks";
import { ApiError } from "@/lib/api-client";
import type { Task } from "@/types/api";

interface DeleteTaskDialogProps {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export function DeleteTaskDialog({
  task,
  onOpenChange,
  onDeleted,
}: DeleteTaskDialogProps) {
  const deleteMutation = useDeleteTask();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!task) return;
    setErrorMessage(null);
    try {
      await deleteMutation.mutateAsync(task.id);
      toast.success("Task deleted.");
      onOpenChange(false);
      onDeleted?.();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.detail);
      } else {
        setErrorMessage("Unable to delete task. Please try again.");
      }
    }
  };

  return (
    <Dialog
      open={Boolean(task)}
      onOpenChange={(open) => {
        if (!open) {
          setErrorMessage(null);
        }
        onOpenChange(open);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-[#DC2626]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <DialogTitle>Delete task</DialogTitle>
          </div>
          <DialogDescription className="pt-1">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-[#0F172A]">
              &ldquo;{task?.title}&rdquo;
            </span>
            ? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#DC2626]"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleteMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => void handleConfirm()}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Deleting...</span>
              </>
            ) : (
              "Delete task"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
