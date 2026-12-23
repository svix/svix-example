import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { ComponentProps } from "react";
import type { SvixPaginatedData } from "svix-react";

export function DataTable({ className, ...props }: ComponentProps<typeof Table>) {
  return (
    <Table
      className={cn(
        "[&_td]:px-4 [&_td]:py-3 [&_th]:h-9 [&_th]:px-4 [&_th]:text-xs [&_th]:font-medium [&_th]:text-muted-foreground [&_thead_tr]:bg-muted/40 [&_thead_tr]:hover:bg-muted/40",
        className
      )}
      {...props}
    />
  );
}

export function RowChevron() {
  return (
    <ChevronRight className="inline size-4 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-4 p-4">
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex gap-4">
          {Array.from({ length: cols }).map((__, col) => (
            <Skeleton key={col} className="h-5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function RefreshButton({
  onClick,
  loading,
  label,
}: {
  onClick: () => void;
  loading?: boolean;
  label: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-8 text-muted-foreground hover:text-foreground"
      aria-label={label}
      disabled={loading}
      onClick={onClick}
    >
      <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
    </Button>
  );
}

export function PaginationBar<T>({ page }: { page: SvixPaginatedData<T> }) {
  if (!page.hasPrevPage && !page.hasNextPage) {
    return null;
  }

  return (
    <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
      <Button
        variant="outline"
        size="sm"
        disabled={!page.hasPrevPage || page.loading}
        onClick={page.prevPage}
      >
        <ChevronLeft />
        Previous
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!page.hasNextPage || page.loading}
        onClick={page.nextPage}
      >
        Next
        <ChevronRight />
      </Button>
    </div>
  );
}
