import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  getPriorityBadgeVariant,
  getPriorityLabel,
} from "@/features/tasks/utils/task-formatters";
import type { TaskPriority } from "@/types/api";

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const Icon =
    priority === "HIGH" ? ArrowUp : priority === "LOW" ? ArrowDown : Minus;

  return (
    <Badge variant={getPriorityBadgeVariant(priority)}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{getPriorityLabel(priority)}</span>
    </Badge>
  );
}
