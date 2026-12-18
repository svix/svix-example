import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronRight, ScrollText } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import type { EventTypeOut, MessageOut } from "svix";
import { MessageStatus } from "svix";
import { useEventTypes, useMessages, useSvix } from "svix-react";
import { MessageFilters, useMessageFilters } from "./message-filters";
import { portalPaths } from "./paths";
import {
  EmptyState,
  ErrorAlert,
  PageHeader,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
  aggregateDestinationStatus,
  formatDateTime,
} from "./ui";

export function MessagesList() {
  const router = useRouter();
  const { svix, appId } = useSvix();
  const filters = useMessageFilters();
  const eventTypes = useEventTypes({ limit: 250 });
  const eventTypeFilter = useMemo(
    () =>
      filters.selectedEventTypes.length > 0
        ? (filters.selectedEventTypes.map((name) => ({ name })) as EventTypeOut[])
        : undefined,
    [filters.selectedEventTypes]
  );
  const messages = useMessages({
    limit: filters.status !== undefined ? 50 : 20,
    after: filters.after,
    before: filters.before,
    eventTypes: eventTypeFilter,
  });
  const [statusByMessage, setStatusByMessage] = useState<
    Record<string, MessageStatus>
  >({});
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<unknown>();

  useEffect(() => {
    if (!messages.data) {
      return;
    }

    let cancelled = false;
    setStatusLoading(true);
    setStatusError(undefined);

    Promise.all(
      messages.data.map(async (message) => {
        const destinations = await svix.messageAttempt.listAttemptedDestinations(
          appId,
          message.id,
          { limit: 50 }
        );
        return [message.id, aggregateDestinationStatus(destinations.data)] as const;
      })
    )
      .then((entries) => {
        if (!cancelled) {
          setStatusByMessage(Object.fromEntries(entries));
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setStatusError(error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStatusLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [appId, messages.data, svix]);

  const visibleMessages = useMemo(() => {
    const data = messages.data ?? [];
    if (filters.status === undefined) {
      return data;
    }
    if (statusError) {
      return [];
    }
    return data.filter((message) => statusByMessage[message.id] === filters.status);
  }, [filters.status, messages.data, statusByMessage, statusError]);

  const waitingForStatus = Boolean(messages.data) && statusLoading;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={ScrollText}
        title="Message logs"
        description="All webhook messages sent to this application."
        action={
          <MessageFilters
            eventTypeNames={(eventTypes.data ?? []).map((eventType) => eventType.name)}
            showStatus
          />
        }
      />

      {messages.error ? <ErrorAlert error={messages.error} /> : null}
      {statusError ? <ErrorAlert error={statusError} /> : null}
      {(messages.loading && !messages.data) || waitingForStatus ? (
        <TableSkeleton cols={4} />
      ) : null}
      {messages.data && !waitingForStatus && !statusError && visibleMessages.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No messages"
          description="No messages match these filters, or none have been sent yet."
        />
      ) : null}
      {visibleMessages.length > 0 && !waitingForStatus ? (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">Status</TableHead>
                <TableHead>Event type</TableHead>
                <TableHead>Message ID</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleMessages.map((message: MessageOut) => (
                <TableRow
                  key={message.id}
                  className="cursor-pointer"
                  onClick={() => router.push(portalPaths.message(message.id))}
                >
                  <TableCell className="pl-4">
                    {statusByMessage[message.id] !== undefined ? (
                      <StatusBadge status={statusByMessage[message.id]} />
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{message.eventType}</TableCell>
                  <TableCell>
                    <Link
                      href={portalPaths.message(message.id)}
                      className="font-mono text-xs text-muted-foreground underline-offset-2 hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {message.id}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDateTime(message.timestamp)}
                  </TableCell>
                  <TableCell>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
      <PaginationBar page={messages} />
    </div>
  );
}
