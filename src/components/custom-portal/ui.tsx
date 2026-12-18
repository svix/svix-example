import type { ComponentProps, ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { MessageStatus, type MessageEndpointOut } from "svix";
import type { SvixPaginatedData } from "svix-react";

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "medium",
});

export function formatDateTime(value: Date | string) {
  return dateTimeFormat.format(new Date(value));
}

function formatErrorDetail(detail: unknown): string | undefined {
  if (typeof detail === "string" && detail) {
    return detail;
  }
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }
        if (item && typeof item === "object" && "msg" in item) {
          const msg = (item as { msg?: unknown }).msg;
          return typeof msg === "string" ? msg : undefined;
        }
        return undefined;
      })
      .filter((part): part is string => Boolean(part));
    if (parts.length > 0) {
      return parts.join("; ");
    }
  }
  return undefined;
}

export const inlineLinkClass =
  "text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";

export function eventTypeDescription(name: string, description?: string | null) {
  if (!description || description === name) {
    return undefined;
  }
  return description;
}

export async function copyText(text: string, message = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch (error) {
    toast.error(getErrorMessage(error));
  }
}

export function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const maybeBody = (error as { body?: { detail?: unknown } }).body;
    const fromDetail = formatErrorDetail(maybeBody?.detail);
    if (fromDetail) {
      return fromDetail;
    }
    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
  }
  return "Something went wrong";
}

export function PageHeader({
  title,
  description,
  meta,
  action,
  breadcrumbs,
  titleClassName,
}: {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  breadcrumbs?: ReactNode;
  titleClassName?: string;
}) {
  return (
    <div className="space-y-3">
      {breadcrumbs}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className={cn("text-2xl font-semibold tracking-tight", titleClassName)}>
            {title}
          </h2>
          {description ? (
            <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
          ) : null}
          {meta ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {meta}
            </div>
          ) : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </div>
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  flush,
  className,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  flush?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-xs", className)}>
      {title ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{title}</h3>
            {description ? (
              <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 items-center gap-2">{action}</div>
          ) : null}
        </header>
      ) : null}
      <div
        className={cn(
          !flush && "p-5",
          flush && "overflow-hidden rounded-b-xl",
          flush && !title && "rounded-t-xl"
        )}
      >
        {children}
      </div>
    </section>
  );
}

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

export function DetailList({ children }: { children: ReactNode }) {
  return <dl className="divide-y text-sm">{children}</dl>;
}

export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

export function EventTypeChip({ name }: { name: string }) {
  return (
    <span className="inline-flex max-w-full items-center truncate rounded-md border bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] leading-4 text-foreground/80">
      {name}
    </span>
  );
}

export function RowChevron() {
  return (
    <ChevronRight className="inline size-4 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
  );
}

export function ErrorAlert({
  error,
  title = "Something went wrong",
}: {
  error: unknown;
  title?: string;
}) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{getErrorMessage(error)}</AlertDescription>
    </Alert>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = Inbox,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <Icon className="mb-3 size-5 text-muted-foreground" />
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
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

const mutedStatus = {
  className: "border-border bg-muted text-muted-foreground",
  dot: "bg-muted-foreground/60",
};

const STATUS_STYLES: Record<number, { label: string; className: string; dot: string }> = {
  [MessageStatus.Success]: {
    label: "Succeeded",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  [MessageStatus.Pending]: {
    label: "Pending",
    className: "border-amber-200 bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  [MessageStatus.Fail]: {
    label: "Failed",
    className: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
  [MessageStatus.Sending]: {
    label: "Sending",
    className: "border-sky-200 bg-sky-50 text-sky-700",
    dot: "bg-sky-500",
  },
  [MessageStatus.Canceled]: { label: "Canceled", ...mutedStatus },
};

export function StatusBadge({ status }: { status: MessageStatus | number }) {
  const style = STATUS_STYLES[status] ?? { label: "Unknown", ...mutedStatus };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        style.className
      )}
    >
      <span className={cn("size-1.5 rounded-full", style.dot)} />
      {style.label}
    </span>
  );
}

export function aggregateDestinationStatus(
  destinations: Pick<MessageEndpointOut, "status">[]
): MessageStatus {
  if (destinations.length === 0) {
    return MessageStatus.Pending;
  }
  if (destinations.some((item) => item.status === MessageStatus.Fail)) {
    return MessageStatus.Fail;
  }
  if (destinations.some((item) => item.status === MessageStatus.Pending)) {
    return MessageStatus.Pending;
  }
  if (destinations.some((item) => item.status === MessageStatus.Sending)) {
    return MessageStatus.Sending;
  }
  if (destinations.every((item) => item.status === MessageStatus.Canceled)) {
    return MessageStatus.Canceled;
  }
  return MessageStatus.Success;
}

export function JsonBlock({ value, className }: { value: unknown; className?: string }) {
  const text = JSON.stringify(value, null, 2);

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 size-7 text-muted-foreground hover:text-foreground"
        aria-label="Copy JSON"
        onClick={() => copyText(text)}
      >
        <Copy className="size-3.5" />
      </Button>
      <pre
        className={cn(
          "max-h-96 overflow-auto rounded-lg border bg-muted/30 p-4 pr-12 font-mono text-xs leading-relaxed text-foreground/90",
          className
        )}
      >
        {text}
      </pre>
    </div>
  );
}
