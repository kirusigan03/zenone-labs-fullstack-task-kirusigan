import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function TaskFlowLogo({ className }: { className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-xs">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="text-lg font-semibold tracking-tight text-[#0F172A]">
        TaskFlow
      </span>
    </div>
  );
}
