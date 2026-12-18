import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/router";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { MessageStatus, type EventTypeOut } from "svix";
import { firstQueryValue } from "./paths";

const STATUS_OPTIONS = [
  { value: "all", label: "All", status: undefined },
  { value: "success", label: "Succeeded", status: MessageStatus.Success },
  { value: "fail", label: "Failed", status: MessageStatus.Fail },
  { value: "canceled", label: "Canceled", status: MessageStatus.Canceled },
] as const;

const RANGE_PRESETS = [
  { value: "any", label: "Any time" },
  { value: "24-hours", label: "Last 24 hours" },
  { value: "7-days", label: "Last 7 days" },
  { value: "30-days", label: "Last 30 days" },
] as const;

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

function presetDate(value: string): Date | undefined {
  const date = new Date();
  switch (value) {
    case "now":
      return date;
    case "5-hours-ago":
      date.setHours(date.getHours() - 5);
      return date;
    case "yesterday":
      date.setDate(date.getDate() - 1);
      return date;
    case "24-hours":
      date.setHours(date.getHours() - 24);
      return date;
    case "last-week":
    case "7-days":
      date.setDate(date.getDate() - 7);
      return date;
    case "last-month":
    case "30-days":
      date.setMonth(date.getMonth() - 1);
      return date;
    default:
      return undefined;
  }
}

function parseDateQuery(value: string | undefined, endOfDay = false): Date | undefined {
  if (!value || value === "earliest") {
    return undefined;
  }

  if (value.startsWith("custom-")) {
    const date = new Date(value.slice("custom-".length));
    return Number.isNaN(date.getTime()) ? undefined : date;
  }

  const preset = presetDate(value);
  if (preset) {
    return preset;
  }

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    return new Date(
      Number(dateOnly[1]),
      Number(dateOnly[2]) - 1,
      Number(dateOnly[3]),
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0
    );
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function parseStatusQuery(value: string | undefined): MessageStatus | undefined {
  return STATUS_OPTIONS.find((item) => item.value === value)?.status;
}

function rangePreset(afterParam?: string, beforeParam?: string) {
  const afterActive = Boolean(afterParam && afterParam !== "earliest");
  const beforeActive = Boolean(beforeParam && beforeParam !== "now");
  if (!afterActive && !beforeActive) {
    return "any";
  }
  if (
    !beforeActive &&
    (afterParam === "24-hours" || afterParam === "7-days" || afterParam === "30-days")
  ) {
    return afterParam;
  }
  return "custom";
}

function localDay(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function localTime(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
}

function dateParts(date: Date | undefined) {
  if (!date || Number.isNaN(date.getTime())) {
    return { day: "", time: "" };
  }
  return { day: localDay(date), time: localTime(date) };
}

function customValue(day: string, time: string) {
  if (!day) {
    return undefined;
  }
  const date = new Date(`${day}T${time || "00:00"}`);
  return Number.isNaN(date.getTime()) ? undefined : `custom-${date.toISOString()}`;
}

export function useMessageFilters() {
  const router = useRouter();
  const eventTypesParam = firstQueryValue(router.query.eventTypes);
  const selectedEventTypes = useMemo(
    () => (eventTypesParam ? eventTypesParam.split(",").filter(Boolean) : []),
    [eventTypesParam]
  );
  const afterParam = firstQueryValue(router.query.after);
  const beforeParam = firstQueryValue(router.query.before);
  const statusParam = firstQueryValue(router.query.status);
  const after = useMemo(() => parseDateQuery(afterParam), [afterParam]);
  const before = useMemo(() => parseDateQuery(beforeParam, true), [beforeParam]);
  const status = useMemo(() => parseStatusQuery(statusParam), [statusParam]);
  const eventTypes = useMemo((): EventTypeOut[] | undefined => {
    if (selectedEventTypes.length === 0) {
      return undefined;
    }
    // The list APIs only read the event type name.
    return selectedEventTypes.map((name) => ({ name } as EventTypeOut));
  }, [selectedEventTypes]);
  const afterActive = Boolean(afterParam && afterParam !== "earliest");
  const beforeActive = Boolean(beforeParam && beforeParam !== "now");

  function setFilters(updates: Record<string, string | undefined>) {
    const query = { ...router.query };
    for (const [key, value] of Object.entries(updates)) {
      if (!value || value === "all") {
        delete query[key];
      } else {
        query[key] = value;
      }
    }
    router.replace({ pathname: router.pathname, query }, undefined, {
      shallow: true,
    });
  }

  function setFilter(key: string, value: string | undefined) {
    setFilters({ [key]: value });
  }

  return {
    selectedEventTypes,
    eventTypes,
    afterParam,
    beforeParam,
    statusParam,
    after,
    before,
    status,
    filterCount: selectedEventTypes.length + (afterActive || beforeActive ? 1 : 0),
    hasFilters: Boolean(
      selectedEventTypes.length || afterActive || beforeActive || statusParam
    ),
    setFilter,
    setFilters,
  };
}

export function MessageFilters({
  eventTypeNames,
  filters,
  showStatus = false,
}: {
  eventTypeNames: string[];
  filters: ReturnType<typeof useMessageFilters>;
  showStatus?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {showStatus ? (
        <div
          role="group"
          aria-label="Status"
          className="inline-flex h-8 items-center rounded-lg bg-muted p-[3px]"
        >
          {STATUS_OPTIONS.map((option) => {
            const active = (filters.statusParam ?? "all") === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                className={cn(
                  "h-full rounded-md px-2.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
                onClick={() => filters.setFilter("status", option.value)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      ) : null}
      <div ref={rootRef} className="relative">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <SlidersHorizontal />
          Filters
          {filters.filterCount > 0 ? (
            <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[11px] leading-none text-primary-foreground tabular-nums">
              {filters.filterCount}
            </span>
          ) : null}
        </Button>
        {open && rootRef.current ? (
          <FilterPanel
            anchor={rootRef.current}
            panelRef={panelRef}
            eventTypeNames={eventTypeNames}
            selectedEventTypes={filters.selectedEventTypes}
            afterParam={filters.afterParam}
            beforeParam={filters.beforeParam}
            after={filters.after}
            before={filters.before}
            onEventTypesChange={(names) =>
              filters.setFilter(
                "eventTypes",
                names.length > 0 ? names.join(",") : undefined
              )
            }
            onRangeChange={filters.setFilters}
          />
        ) : null}
      </div>
    </div>
  );
}

function FilterPanel({
  anchor,
  panelRef,
  eventTypeNames,
  selectedEventTypes,
  afterParam,
  beforeParam,
  after,
  before,
  onEventTypesChange,
  onRangeChange,
}: {
  anchor: HTMLElement;
  panelRef: RefObject<HTMLDivElement>;
  eventTypeNames: string[];
  selectedEventTypes: string[];
  afterParam?: string;
  beforeParam?: string;
  after?: Date;
  before?: Date;
  onEventTypesChange: (names: string[]) => void;
  onRangeChange: (range: { after?: string; before?: string }) => void;
}) {
  const [box, setBox] = useState<{ top: number; left: number; maxHeight: number }>();
  const upperBound = before ?? new Date();
  const wideRange = !after || upperBound.getTime() - after.getTime() > NINETY_DAYS_MS;
  const rangeNote = wideRange
    ? "Results will only be shown within a 90 day window."
    : undefined;

  useLayoutEffect(() => {
    function place() {
      const rect = anchor.getBoundingClientRect();
      const gap = 8;
      const width = Math.min(352, window.innerWidth - gap * 2);
      const left = Math.min(
        Math.max(gap, rect.right - width),
        window.innerWidth - width - gap
      );
      let top = rect.bottom + gap;
      let maxHeight = window.innerHeight - top - gap;
      if (maxHeight < 220) {
        maxHeight = Math.min(420, window.innerHeight - gap * 2);
        top = Math.max(gap, window.innerHeight - gap - maxHeight);
      }
      setBox((current) =>
        current &&
        current.top === top &&
        current.left === left &&
        current.maxHeight === maxHeight
          ? current
          : { top, left, maxHeight }
      );
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor]);

  if (!box) {
    return null;
  }

  return createPortal(
    <div
      ref={panelRef}
      style={{ top: box.top, left: box.left, maxHeight: box.maxHeight }}
      className="fixed z-50 flex w-[22rem] max-w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
    >
      <Tabs defaultValue="eventType">
        <TabsList className="w-full">
          <FilterTab value="eventType">Event types</FilterTab>
          <FilterTab value="range">Dates</FilterTab>
        </TabsList>
        <TabsContent value="eventType" className="mt-3">
          <EventTypeFilter
            names={eventTypeNames}
            selected={selectedEventTypes}
            onChange={onEventTypesChange}
          />
        </TabsContent>
        <TabsContent value="range" className="mt-3">
          <DateRangeFilter
            afterParam={afterParam}
            beforeParam={beforeParam}
            after={after}
            before={before}
            onChange={onRangeChange}
            helper={rangeNote}
          />
        </TabsContent>
      </Tabs>
    </div>,
    document.body
  );
}

function FilterTab({ value, children }: { value: string; children: string }) {
  return (
    <TabsTrigger value={value} className="text-xs">
      {children}
    </TabsTrigger>
  );
}

function EventTypeFilter({
  names,
  selected,
  onChange,
}: {
  names: string[];
  selected: string[];
  onChange: (names: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? names.filter((name) => name.toLowerCase().includes(needle)) : names;
  }, [names, query]);

  function toggle(name: string) {
    onChange(
      selected.includes(name)
        ? selected.filter((item) => item !== name)
        : [...selected, name]
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search events…"
          className="h-8 pl-8 text-sm focus-visible:border-foreground focus-visible:ring-0"
        />
      </div>
      <div className="relative max-h-64 overflow-y-auto rounded-lg border p-1">
        {names.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            No events available.
          </p>
        ) : visible.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            No matches.
          </p>
        ) : (
          visible.map((name) => (
            <label
              key={name}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
            >
              <Checkbox
                checked={selected.includes(name)}
                onCheckedChange={() => toggle(name)}
              />
              <span className="min-w-0 truncate font-mono text-xs">{name}</span>
            </label>
          ))
        )}
      </div>
      <p className="px-0.5 text-xs">
        {selected.length === 0 ? (
          <span className="text-muted-foreground">
            Showing all events. Select from the list to filter.
          </span>
        ) : (
          <>
            <span className="font-medium">
              {selected.length} event{selected.length === 1 ? "" : "s"} selected
            </span>
            <button
              type="button"
              className="ml-2 text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              onClick={() => onChange([])}
            >
              Clear
            </button>
          </>
        )}
      </p>
    </div>
  );
}

function DateRangeFilter({
  afterParam,
  beforeParam,
  after,
  before,
  onChange,
  helper,
}: {
  afterParam?: string;
  beforeParam?: string;
  after?: Date;
  before?: Date;
  onChange: (range: { after?: string; before?: string }) => void;
  helper?: string;
}) {
  const preset = rangePreset(afterParam, beforeParam);
  const [from, setFrom] = useState(() => dateParts(after));
  const [to, setTo] = useState(() => dateParts(before));
  const rangeActive = preset !== "any";

  useEffect(() => {
    setFrom(dateParts(after));
    setTo(dateParts(before));
  }, [after, before]);

  function applyCustom() {
    const nextAfter = customValue(from.day, from.time);
    const nextBefore = customValue(to.day, to.time);
    if (from.day && !nextAfter) {
      return;
    }
    if (to.day && !nextBefore) {
      return;
    }
    if (nextAfter && nextBefore) {
      const start = new Date(nextAfter.slice("custom-".length));
      const end = new Date(nextBefore.slice("custom-".length));
      if (start.getTime() > end.getTime()) {
        return;
      }
    }
    onChange({ after: nextAfter, before: nextBefore });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {RANGE_PRESETS.map((choice) => {
          const active = preset === choice.value;
          return (
            <button
              key={choice.value}
              type="button"
              aria-pressed={active}
              className={cn(
                "h-7 rounded-md border px-2.5 text-xs font-medium transition-colors",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background text-foreground hover:bg-muted"
              )}
              onClick={() =>
                onChange(
                  choice.value === "any"
                    ? { after: undefined, before: undefined }
                    : { after: choice.value, before: undefined }
                )
              }
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      <div className="space-y-2">
        <DateRangeFields label="From" value={from} onChange={setFrom} onSubmit={applyCustom} />
        <DateRangeFields label="To" value={to} onChange={setTo} onSubmit={applyCustom} />
      </div>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={applyCustom}>
          Apply
        </Button>
        {rangeActive ? (
          <button
            type="button"
            className="text-xs text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
            onClick={() => onChange({ after: undefined, before: undefined })}
          >
            Clear
          </button>
        ) : null}
      </div>
      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
    </div>
  );
}

function DateRangeFields({
  label,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  value: { day: string; time: string };
  onChange: (value: { day: string; time: string }) => void;
  onSubmit: () => void;
}) {
  return (
    <label className="grid grid-cols-[2.5rem_1.4fr_1fr] items-center gap-2 text-xs text-muted-foreground">
      {label}
      <Input
        type="date"
        className="h-8 text-foreground"
        value={value.day}
        onChange={(event) => onChange({ ...value, day: event.target.value })}
      />
      <Input
        type="time"
        className="h-8 text-foreground"
        value={value.time}
        onChange={(event) => onChange({ ...value, time: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onSubmit();
          }
        }}
      />
    </label>
  );
}
