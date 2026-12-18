import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Inbox,
  Loader,
  Send,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { MessageStatus } from "svix";
import type { MessageEndpointOut } from "svix";
import type { SvixPaginatedData } from "svix-react";

export function formatDateTime(value: Date | string) {
  return new Date(value).toLocaleString();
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
  icon: Icon,
  action,
  titleClassName,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  titleClassName?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <Icon className="size-4" />
          </div>
        ) : null}
        <div className="min-w-0">
          <h2 className={cn("text-xl font-semibold tracking-tight", titleClassName)}>
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function ErrorAlert({ error, title = "Something went wrong" }: { error: unknown; title?: string }) {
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
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex gap-3">
          {Array.from({ length: cols }).map((__, col) => (
            <Skeleton key={col} className="h-8 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function PaginationBar<T>({ page }: { page: SvixPaginatedData<T> }) {
  if (!page.hasPrevPage && !page.hasNextPage) {
    return null;
  }

  return (
    <div className="flex items-center justify-end gap-2">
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

const STATUS_STYLES: Record<
  number,
  { label: string; icon: LucideIcon; className: string }
> = {
  [MessageStatus.Success]: {
    label: "Succeeded",
    icon: Check,
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  [MessageStatus.Pending]: {
    label: "Pending",
    icon: Clock,
    className: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  [MessageStatus.Fail]: {
    label: "Failed",
    icon: X,
    className: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
  },
  [MessageStatus.Sending]: {
    label: "Sending",
    icon: Send,
    className: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  },
  [MessageStatus.Canceled]: {
    label: "Canceled",
    icon: Ban,
    className: "border-border bg-muted text-muted-foreground",
  },
};

export function StatusBadge({ status }: { status: MessageStatus | number }) {
  const style = STATUS_STYLES[status] ?? {
    label: "Unknown",
    icon: Loader,
    className: "border-border bg-muted text-muted-foreground",
  };
  const Icon = style.icon;

  return (
    <Badge variant="outline" className={style.className}>
      <Icon />
      {style.label}
    </Badge>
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

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <div className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="absolute top-2 right-2 size-7 bg-background"
        aria-label="Copy JSON"
        onClick={copy}
      >
        <Copy className="size-3.5" />
      </Button>
      <pre
        className={cn(
          "max-h-96 overflow-auto rounded-lg border bg-muted/40 p-4 pr-12 font-mono text-xs leading-relaxed text-foreground/90",
          className
        )}
      >
        {text}
      </pre>
    </div>
  );
}
