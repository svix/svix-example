import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { BookOpen, ChevronDown, Search, X } from "lucide-react";
import { useRouter } from "next/router";
import { useState } from "react";
import type { EventTypeOut } from "svix";
import { useEventTypes } from "svix-react";
import { firstQueryValue } from "./paths";
import { EmptyState } from "./ui/empty-state";
import { ErrorAlert } from "./ui/error-alert";
import { JsonBlock } from "./ui/json-block";
import { PageHeader } from "./ui/page-header";
import { Panel } from "./ui/panel";
import { TableSkeleton } from "./ui/table";
import { eventTypeDescription } from "./ui/utils";

export function EventCatalog() {
  const router = useRouter();
  const query = firstQueryValue(router.query.q) ?? "";
  const eventTypes = useEventTypes({
    limit: 250,
    withContent: true,
    includeArchived: true,
  });
  const [expanded, setExpanded] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();
  const data = eventTypes.data ?? [];
  const filtered = needle
    ? data.filter(
        (eventType) =>
          eventType.name.toLowerCase().includes(needle) ||
          eventType.description.toLowerCase().includes(needle)
      )
    : data;
  const visible = [...filtered].sort((a, b) => a.name.localeCompare(b.name));

  function setQuery(value: string) {
    const nextQuery = { ...router.query };
    if (value) {
      nextQuery.q = value;
    } else {
      delete nextQuery.q;
    }
    router.replace({ pathname: router.pathname, query: nextQuery }, undefined, {
      shallow: true,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Event catalog"
        description="Event types this application can send, with their descriptions and schemas."
        action={
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search event types"
              aria-label="Search event types"
              className="bg-background pr-8 pl-8"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground"
                onClick={() => setQuery("")}
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        }
      />

      {eventTypes.error ? <ErrorAlert error={eventTypes.error} /> : null}

      <Panel flush>
        {eventTypes.loading && !eventTypes.data ? (
          <TableSkeleton rows={6} cols={1} />
        ) : null}
        {eventTypes.data && visible.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={query ? "No matches" : "No event types"}
            description={
              query
                ? `No event types match “${query}”.`
                : "No event types are configured yet."
            }
            action={
              query ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuery("")}
                >
                  Clear search
                </Button>
              ) : undefined
            }
          />
        ) : null}

        {visible.length > 0 ? (
          <div className="divide-y">
            {visible.map((eventType) => (
              <EventTypeRow
                key={eventType.name}
                eventType={eventType}
                expanded={expanded === eventType.name}
                onToggle={() =>
                  setExpanded((current) =>
                    current === eventType.name ? null : eventType.name
                  )
                }
              />
            ))}
          </div>
        ) : null}
      </Panel>
    </div>
  );
}

function EventTypeRow({
  eventType,
  expanded,
  onToggle,
}: {
  eventType: EventTypeOut;
  expanded: boolean;
  onToggle: () => void;
}) {
  const schema = eventType.schemas?.["1"];
  const description = eventTypeDescription(eventType.name, eventType.description);
  const hasDetails = Boolean(schema || description);
  const summary = (
    <EventTypeSummary
      name={eventType.name}
      description={description}
      deprecated={eventType.deprecated}
      archived={eventType.archived}
      clamp={!expanded}
    />
  );

  return (
    <div>
      {hasDetails ? (
        <button
          type="button"
          aria-expanded={expanded}
          className="group flex w-full items-start gap-4 px-5 py-3.5 text-left transition-colors hover:bg-muted/40"
          onClick={onToggle}
        >
          {summary}
          <ChevronDown
            className={cn(
              "mt-0.5 size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:text-foreground",
              expanded && "rotate-180"
            )}
          />
        </button>
      ) : (
        <div className="flex items-start gap-4 px-5 py-3.5">{summary}</div>
      )}
      {expanded && hasDetails ? (
        <div className="px-5 pb-5">
          {schema ? (
            <JsonBlock value={schema} />
          ) : (
            <p className="text-sm text-muted-foreground">No schema defined.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function EventTypeSummary({
  name,
  description,
  deprecated,
  archived,
  clamp,
}: {
  name: string;
  description?: string;
  deprecated?: boolean;
  archived?: boolean;
  clamp?: boolean;
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[13px]">{name}</span>
        {deprecated ? (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
            Deprecated
          </span>
        ) : null}
        {archived ? (
          <span className="rounded-md border bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            Archived
          </span>
        ) : null}
      </div>
      {description ? (
        <p className={cn("mt-1 text-sm text-muted-foreground", clamp && "line-clamp-1")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
