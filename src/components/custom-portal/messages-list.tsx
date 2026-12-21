import { useQueries, useQueryClient } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { useRouter } from "next/router";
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
  const queryClient = useQueryClient();
  const { svix, appId } = useSvix();
  const filters = useMessageFilters();
  const eventTypes = useEventTypes({ limit: 250 });
  const messages = useMessages({
    limit: filters.status !== undefined ? 50 : 20,
    after: filters.after,
    before: filters.before,
    eventTypes: filters.eventTypes,
  });
  const messageRows = messages.data ?? [];
  const destinationQueries = useQueries({
    queries: messageRows.map((message) => ({
      queryKey: ["message-destinations", appId, message.id],
      queryFn: async () => {
        const destinations = await svix.messageAttempt.listAttemptedDestinations(
          appId,
          message.id,
          { limit: 50 }
        );
        return aggregateDestinationStatus(destinations.data);
      },
      staleTime: Infinity,
    })),
  });
  const statusByMessage: Record<string, MessageStatus> = {};
  messageRows.forEach((message, index) => {
    const status = destinationQueries[index]?.data;
    if (status !== undefined) {
      statusByMessage[message.id] = status;
    }
  });
  const statusError = destinationQueries.find((query) => query.error)?.error;
  const statusLoading = destinationQueries.some((query) => query.isFetching);
  const visibleMessages =
    filters.status === undefined
      ? messageRows
      : statusError
        ? []
        : messageRows.filter((message) => statusByMessage[message.id] === filters.status);

  const waitingForStatus =
    Boolean(messages.data) && destinationQueries.some((query) => query.isPending);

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
              onClick={() => {
                messages.reload();
                void queryClient.invalidateQueries({
                  queryKey: ["message-destinations", appId],
                });
              }}
            />
            <MessageFilters
              eventTypeNames={(eventTypes.data ?? []).map((eventType) => eventType.name)}
              filters={filters}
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
