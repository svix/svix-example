import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { BookOpen, ChevronDown, Search, X } from "lucide-react";
import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import { useEventTypes } from "svix-react";
import { firstQueryValue } from "./paths";
import {
  EmptyState,
  ErrorAlert,
  JsonBlock,
  PageHeader,
  Panel,
  TableSkeleton,
} from "./ui";

export function EventCatalog() {
  const router = useRouter();
  const query = firstQueryValue(router.query.q) ?? "";
  const eventTypes = useEventTypes({
    limit: 250,
    withContent: true,
    includeArchived: true,
  });
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const data = eventTypes.data ?? [];
    if (!needle) {
      return data;
    }
    return data.filter(
      (eventType) =>
        eventType.name.toLowerCase().includes(needle) ||
        eventType.description.toLowerCase().includes(needle)
    );
  }, [eventTypes.data, query]);

  const ordered = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const groupA = a.groupName ?? "\uffff";
      const groupB = b.groupName ?? "\uffff";
      if (groupA !== groupB) {
        return groupA.localeCompare(groupB);
      }
      return a.name.localeCompare(b.name);
    });
  }, [filtered]);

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

  const hasGroups = ordered.some((eventType) => eventType.groupName);
  const groupLabelOf = (groupName?: string | null) =>
    groupName || (hasGroups ? "Other" : "");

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
        {eventTypes.data && filtered.length === 0 ? (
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

        {ordered.length > 0 ? (
          <div className="divide-y">
            {ordered.map((eventType, index) => {
              const schema = eventType.schemas?.["1"];
              const description =
                eventType.description && eventType.description !== eventType.name
                  ? eventType.description
                  : "";
              const hasDetails = Boolean(schema || description);
              const isOpen = expanded === eventType.name;
              const groupLabel = groupLabelOf(eventType.groupName);
              const showGroup =
                Boolean(groupLabel) &&
                (index === 0 ||
                  groupLabelOf(ordered[index - 1].groupName) !== groupLabel);
              const summary = (
                <EventTypeSummary
                  name={eventType.name}
                  description={description}
                  deprecated={eventType.deprecated}
                  archived={eventType.archived}
                  clamp={!isOpen}
                />
              );
              return (
                <div key={eventType.name}>
                  {showGroup ? (
                    <p className="border-b bg-muted/40 px-5 py-2 text-xs font-medium text-muted-foreground">
                      {groupLabel}
                    </p>
                  ) : null}
                  {hasDetails ? (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      className="group flex w-full items-start gap-4 px-5 py-3.5 text-left transition-colors hover:bg-muted/40"
                      onClick={() => setExpanded(isOpen ? null : eventType.name)}
                    >
                      {summary}
                      <ChevronDown
                        className={cn(
                          "mt-0.5 size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:text-foreground",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                  ) : (
                    <div className="flex items-start gap-4 px-5 py-3.5">{summary}</div>
                  )}
                  {isOpen && hasDetails ? (
                    <div className="px-5 pb-5">
                      {schema ? (
                        <JsonBlock value={schema} />
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No schema defined.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </Panel>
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
