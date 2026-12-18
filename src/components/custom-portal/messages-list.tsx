import { ScrollText } from "lucide-react";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { MessageStatus } from "svix";
import { useEventTypes, useMessages, useSvix } from "svix-react";
import { MessageFilters, useMessageFilters } from "./message-filters";
import { portalPaths } from "./paths";
import { MessageTable } from "./message-table";
import {
  EmptyState,
  ErrorAlert,
  PageHeader,
  PaginationBar,
  Panel,
  RefreshButton,
  TableSkeleton,
  aggregateDestinationStatus,
} from "./ui";

export function MessagesList() {
  const router = useRouter();
  const { svix, appId } = useSvix();
  const filters = useMessageFilters();
  const eventTypes = useEventTypes({ limit: 250 });
  const messages = useMessages({
    limit: filters.status !== undefined ? 50 : 20,
    after: filters.after,
    before: filters.before,
    eventTypes: filters.eventTypes,
  });
  const [statusByMessage, setStatusByMessage] = useState<Record<string, MessageStatus>>(
    {}
  );
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<unknown>();
  const [loadedStatusKey, setLoadedStatusKey] = useState<string>();
  const messageKey = (messages.data ?? []).map((message) => message.id).join(",");

  useEffect(() => {
    let cancelled = false;
    const data = messages.data;

    if (data) {
      setStatusLoading(true);
      setStatusError(undefined);
      Promise.all(
        data.map(async (message) => {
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
            setLoadedStatusKey(messageKey);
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
    }

    return () => {
      cancelled = true;
    };
  }, [appId, messageKey, messages.data, svix]);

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

  const waitingForStatus =
    Boolean(messages.data) && statusLoading && loadedStatusKey !== messageKey;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Message logs"
        description="Every webhook message sent to this application."
      />

      {messages.error ? <ErrorAlert error={messages.error} /> : null}
      {statusError ? <ErrorAlert error={statusError} /> : null}

      <Panel
        flush
        title="Messages"
        action={
          <>
            <RefreshButton
              label="Refresh messages"
              loading={messages.loading || statusLoading}
              onClick={() => messages.reload()}
            />
            <MessageFilters
              eventTypeNames={(eventTypes.data ?? []).map((eventType) => eventType.name)}
              filters={filters}
              showStatus
            />
          </>
        }
      >
        {(messages.loading && !messages.data) || waitingForStatus ? (
          <TableSkeleton cols={4} />
        ) : null}
        {messages.data &&
        !waitingForStatus &&
        !statusError &&
        visibleMessages.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title={filters.hasFilters ? "No matching messages" : "No messages yet"}
            description={
              filters.hasFilters
                ? "Try a different status, event type, or date range."
                : "Messages appear here once your application sends them."
            }
          />
        ) : null}
        {visibleMessages.length > 0 && !waitingForStatus ? (
          <MessageTable
            rows={visibleMessages.map((message) => ({
              id: message.id,
              eventType: message.eventType,
              timestamp: message.timestamp,
              status: statusByMessage[message.id],
              href: portalPaths.message(message.id),
            }))}
            onOpen={(href) => router.push(href)}
          />
        ) : null}
        <PaginationBar page={messages} />
      </Panel>
    </div>
  );
}
