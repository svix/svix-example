import { toast } from "sonner";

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

export async function copyText(text: string, message = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch (error) {
    toast.error(getErrorMessage(error));
  }
}
