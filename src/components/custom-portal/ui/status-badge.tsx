import { cn } from "@/lib/utils";
import { MessageStatus, type MessageEndpointOut } from "svix";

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
