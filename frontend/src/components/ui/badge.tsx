import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "neutral" | "amber" | "green" | "red" | "indigo";
}

const badgeClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  neutral: "bg-[#F1F5F9] text-[#334155] border-[#E2E8F0]",
  amber: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
  green: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
  red: "bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]",
  indigo: "bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE]",
};

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        badgeClasses[variant],
        className
      )}
      {...props}
    />
  );
}
