import { Badge } from "@/components/ui/badge";
import {
  getStatusBadgeVariant,
  getStatusLabel,
} from "@/features/tasks/utils/task-formatters";
import type { TaskStatus } from "@/types/api";

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return (
    <Badge variant={getStatusBadgeVariant(status)}>
      {getStatusLabel(status)}
    </Badge>
  );
}
