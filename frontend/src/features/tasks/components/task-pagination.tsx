"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TaskPaginationProps {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
  onPageChange: (nextPage: number) => void;
  onSizeChange: (nextSize: number) => void;
}

const PAGE_SIZES = [10, 20, 50] as const;

export function TaskPagination({
  page,
  size,
  totalElements,
  totalPages,
  isFirst,
  isLast,
  onPageChange,
  onSizeChange,
}: TaskPaginationProps) {
  if (totalElements === 0) {
    return null;
  }

  const displayTotalPages = Math.max(totalPages, 1);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#475569]">
      <div className="flex items-center gap-2">
        <label htmlFor="task-page-size" className="text-xs text-[#64748B]">
          Rows per page
        </label>
        <select
          id="task-page-size"
          value={size}
          onChange={(e) => onSizeChange(Number(e.target.value))}
          className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs font-medium text-[#0F172A] focus:border-[#4F46E5] focus:outline-none cursor-pointer"
        >
          {PAGE_SIZES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs text-[#64748B] tabular-nums">
          Page {page + 1} of {displayTotalPages}
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={isFirst || page <= 0}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={isLast || page + 1 >= displayTotalPages}
            aria-label="Next page"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
