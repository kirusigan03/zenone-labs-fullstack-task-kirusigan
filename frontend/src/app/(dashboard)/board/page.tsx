"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KanbanBoard } from "@/features/tasks/components/kanban-board";
import { TaskFormDialog } from "@/features/tasks/components/task-form-dialog";

export default function BoardPage() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            Kanban Board
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Drag cards across columns or use status controls to update progress.
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New task</span>
        </Button>
      </div>

      <KanbanBoard />

      <TaskFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        task={null}
      />
    </div>
  );
}
