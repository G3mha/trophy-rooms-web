"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  loading?: boolean;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export function Pagination({
  currentPage,
  totalPages,
  totalCount,
  pageSize,
  onPageChange,
  onPageSizeChange,
  loading = false,
}: PaginationProps) {
  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  // Generate page numbers to show
  const getPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      // Show all pages
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (currentPage > 3) {
        pages.push("ellipsis");
      }

      // Show pages around current
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("ellipsis");
      }

      // Always show last page
      pages.push(totalPages);
    }

    return pages;
  };

  const rangeFrom = (currentPage - 1) * pageSize + 1;
  const rangeTo = Math.min(currentPage * pageSize, totalCount);

  if (totalCount === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fg-3">
        <span className="tabular-nums">
          {rangeFrom}–{rangeTo} of {totalCount}
        </span>
        <span className="sr-only">
          Page {currentPage} of {totalPages}
        </span>
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <Select
              value={String(pageSize)}
              onValueChange={(v) => v && onPageSizeChange(Number(v))}
              disabled={loading}
            >
              <SelectTrigger
                aria-label="Rows per page"
                className="min-h-9 w-20 px-3 py-1.5 text-sm"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span>per page</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="First page"
          onClick={() => onPageChange(1)}
          disabled={!canGoPrevious || loading}
        >
          <ChevronsLeft size={16} />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous page"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!canGoPrevious || loading}
        >
          <ChevronLeft size={16} />
        </Button>

        <div className="flex items-center max-sm:hidden">
          {getPageNumbers().map((page, index) =>
            page === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="px-1 text-sm text-fg-3">
                ...
              </span>
            ) : (
              <button
                key={page}
                onClick={() => onPageChange(page)}
                disabled={loading}
                aria-current={page === currentPage ? "page" : undefined}
                className={cn(
                  "h-9 min-w-9 rounded-md px-1.5 text-sm tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:opacity-60",
                  page === currentPage ? "bg-white/[0.08] font-semibold text-fg" : "text-fg-2 hover:text-fg"
                )}
              >
                {page}
              </button>
            )
          )}
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next page"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!canGoNext || loading}
        >
          <ChevronRight size={16} />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Last page"
          onClick={() => onPageChange(totalPages)}
          disabled={!canGoNext || loading}
        >
          <ChevronsRight size={16} />
        </Button>
      </div>
    </nav>
  );
}
