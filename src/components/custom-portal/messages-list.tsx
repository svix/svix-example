import { ScrollText } from "lucide-react";
import { useRouter } from "next/router";
import { useEventTypes, useMessages } from "svix-react";
import { MessageFilters, useMessageFilters } from "./message-filters";
import { portalPaths } from "./paths";
import { MessageTable } from "./message-table";
import { EmptyState } from "./ui/empty-state";
import { ErrorAlert } from "./ui/error-alert";
import { PageHeader } from "./ui/page-header";
import { Panel } from "./ui/panel";
import { PaginationBar, RefreshButton, TableSkeleton } from "./ui/table";

export function MessagesList() {
  const router = useRouter();
  const filters = useMessageFilters();
  const eventTypes = useEventTypes({ limit: 250 });
  const messages = useMessages({
    limit: 20,
    after: filters.after,
    before: filters.before,
    eventTypes: filters.eventTypes,
  });
  const hasFilters = Boolean(
    filters.selectedEventTypes.length || filters.afterParam || filters.beforeParam
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Message logs"
        description="Every webhook message sent to this application."
      />

      {messages.error ? <ErrorAlert error={messages.error} /> : null}

      <Panel
        flush
        title="Messages"
        action={
          <>
            <RefreshButton
              label="Refresh messages"
              loading={messages.loading}
              onClick={() => messages.reload()}
            />
            <MessageFilters
              eventTypeNames={(eventTypes.data ?? []).map((eventType) => eventType.name)}
              filters={filters}
              statusFilter={false}
            />
          </>
        }
      >
        {messages.loading && !messages.data ? <TableSkeleton cols={3} /> : null}
        {messages.data?.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title={hasFilters ? "No matching messages" : "No messages yet"}
            description={
              hasFilters
                ? "Try a different event type or date range."
                : "Messages appear here once your application sends them."
            }
          />
        ) : null}
        {messages.data && messages.data.length > 0 ? (
          <MessageTable
            rows={messages.data.map((message) => ({
              id: message.id,
              eventType: message.eventType,
              timestamp: message.timestamp,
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
