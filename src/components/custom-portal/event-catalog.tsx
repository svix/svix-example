import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, Braces, ChevronRight, Search, X } from "lucide-react";
import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import { useEventTypes } from "svix-react";
import { firstQueryValue } from "./paths";
import { EmptyState, ErrorAlert, JsonBlock, PageHeader, TableSkeleton } from "./ui";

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

  return (
    <div className="space-y-4">
      <PageHeader
        icon={BookOpen}
        title="Event catalog"
        description="Event types this application can send, including descriptions and schemas."
      />
      <div className="flex max-w-md items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter event types"
            className="pl-8"
          />
        </div>
        {query ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setQuery("")}>
            <X />
            Clear
          </Button>
        ) : null}
      </div>

      {eventTypes.error ? <ErrorAlert error={eventTypes.error} /> : null}
      {eventTypes.loading && !eventTypes.data ? <TableSkeleton rows={6} cols={1} /> : null}
      {eventTypes.data && filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={query ? "No matches" : "No event types"}
          description={
            query
              ? `Nothing matches “${query}”.`
              : "No event types are configured yet."
          }
          action={
            query ? (
              <Button type="button" variant="outline" size="sm" onClick={() => setQuery("")}>
                <X />
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {ordered.length > 0 ? (
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          {ordered.map((eventType, index) => {
            const schema = eventType.schemas?.["1"];
            const description =
              eventType.description && eventType.description !== eventType.name
                ? eventType.description
                : "";
            const hasDetails = Boolean(schema || description);
            const isOpen = expanded === eventType.name;
            const previousGroup = index > 0 ? ordered[index - 1].groupName : undefined;
            const showGroup = Boolean(eventType.groupName) && eventType.groupName !== previousGroup;
            return (
              <div key={eventType.name} className="border-b last:border-b-0">
                {showGroup ? (
                  <p className="bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground">
                    {eventType.groupName}
                  </p>
                ) : null}
                {hasDetails ? (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-muted/50"
                    onClick={() => setExpanded(isOpen ? null : eventType.name)}
                  >
                    <ChevronRight
                      className={`mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? "rotate-90" : ""
                      }`}
                    />
                    <EventTypeSummary
                      name={eventType.name}
                      description={description}
                      deprecated={eventType.deprecated}
                      archived={eventType.archived}
                      hasSchema={Boolean(schema)}
                      clamp={!isOpen}
                    />
                  </button>
                ) : (
                  <div className="flex items-start gap-3 px-4 py-3">
                    <span className="mt-0.5 size-4 shrink-0" />
                    <EventTypeSummary
                      name={eventType.name}
                      deprecated={eventType.deprecated}
                      archived={eventType.archived}
                    />
                  </div>
                )}
                {isOpen && hasDetails ? (
                  <div className="space-y-3 px-4 pb-4 pl-11">
                    {schema ? (
                      <JsonBlock value={schema} />
                    ) : (
                      <p className="text-sm text-muted-foreground">No schema available</p>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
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
  hasSchema,
  clamp,
}: {
  name: string;
  description?: string;
  deprecated?: boolean;
  archived?: boolean;
  hasSchema?: boolean;
  clamp?: boolean;
}) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm font-medium">{name}</span>
        {deprecated ? <Badge variant="outline">Deprecated</Badge> : null}
        {archived ? <Badge variant="outline">Archived</Badge> : null}
        {hasSchema ? (
          <Badge variant="secondary">
            <Braces />
            Schema
          </Badge>
        ) : null}
      </div>
      {description ? (
        <p className={`mt-0.5 text-sm text-muted-foreground ${clamp ? "line-clamp-2" : ""}`}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
