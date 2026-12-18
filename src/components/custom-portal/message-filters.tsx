import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Search, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/router";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageStatus } from "svix";
import { firstQueryValue } from "./paths";

const STATUS_OPTIONS = [
  { value: "all", label: "All", status: undefined },
  { value: "success", label: "Succeeded", status: MessageStatus.Success },
  { value: "fail", label: "Failed", status: MessageStatus.Fail },
  { value: "canceled", label: "Canceled", status: MessageStatus.Canceled },
] as const;

const AFTER_CHOICES = [
  { value: "earliest", label: "Earliest" },
  { value: "last-month", label: "Last Month" },
  { value: "last-week", label: "Last Week" },
  { value: "yesterday", label: "Yesterday" },
  { value: "5-hours-ago", label: "5 hours ago" },
  { value: "custom", label: "Custom" },
] as const;

const BEFORE_CHOICES = [
  { value: "now", label: "Now" },
  { value: "5-hours-ago", label: "5 hours ago" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last-week", label: "Last Week" },
  { value: "last-month", label: "Last Month" },
  { value: "custom", label: "Custom" },
] as const;

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

function presetDate(value: string): Date | undefined {
  const date = new Date();
  if (value === "now") {
    return date;
  }
  if (value === "5-hours-ago") {
    date.setHours(date.getHours() - 5);
    return date;
  }
  if (value === "yesterday") {
    date.setDate(date.getDate() - 1);
    return date;
  }
  if (value === "last-week") {
    date.setDate(date.getDate() - 7);
    return date;
  }
  if (value === "last-month") {
    date.setMonth(date.getMonth() - 1);
    return date;
  }
  return undefined;
}

export function parseDateQuery(
  value: string | undefined,
  endOfDay = false
): Date | undefined {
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

export function parseStatusQuery(value: string | undefined): MessageStatus | undefined {
  return STATUS_OPTIONS.find((item) => item.value === value)?.status;
}

function choiceFromParam(
  value: string | undefined,
  fallback: string,
  choices: readonly { value: string }[]
) {
  if (!value) {
    return fallback;
  }
  if (value.startsWith("custom-") || /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return "custom";
  }
  return choices.some((choice) => choice.value === value) ? value : "custom";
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

function customParts(value: string | undefined) {
  if (!value) {
    return { day: "", time: "" };
  }
  const date = value.startsWith("custom-")
    ? new Date(value.slice("custom-".length))
    : parseDateQuery(value);
  if (!date || Number.isNaN(date.getTime())) {
    return { day: "", time: "" };
  }
  return { day: localDay(date), time: localTime(date) };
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
  const afterActive = Boolean(afterParam && afterParam !== "earliest");
  const beforeActive = Boolean(beforeParam && beforeParam !== "now");

  function setFilter(key: string, value: string | undefined) {
    const query = { ...router.query };
    if (!value || value === "all") {
      delete query[key];
    } else {
      query[key] = value;
    }
    router.replace({ pathname: router.pathname, query }, undefined, {
      shallow: true,
    });
  }

  function clearFilters() {
    const query = { ...router.query };
    delete query.eventTypes;
    delete query.after;
    delete query.before;
    delete query.status;
    router.replace({ pathname: router.pathname, query }, undefined, {
      shallow: true,
    });
  }

  return {
    selectedEventTypes,
    afterParam,
    beforeParam,
    statusParam,
    after,
    before,
    status,
    filterCount:
      selectedEventTypes.length + (afterActive ? 1 : 0) + (beforeActive ? 1 : 0),
    hasFilters: Boolean(
      selectedEventTypes.length || afterActive || beforeActive || statusParam
    ),
    setFilter,
    clearFilters,
  };
}

export function MessageFilters({
  eventTypeNames,
  showStatus = false,
}: {
  eventTypeNames: string[];
  showStatus?: boolean;
}) {
  const filters = useMessageFilters();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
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
        {open ? (
          <FilterPanel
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
            onDateChange={filters.setFilter}
          />
        ) : null}
      </div>
    </div>
  );
}

function FilterPanel({
  eventTypeNames,
  selectedEventTypes,
  afterParam,
  beforeParam,
  after,
  before,
  onEventTypesChange,
  onDateChange,
}: {
  eventTypeNames: string[];
  selectedEventTypes: string[];
  afterParam?: string;
  beforeParam?: string;
  after?: Date;
  before?: Date;
  onEventTypesChange: (names: string[]) => void;
  onDateChange: (key: string, value: string | undefined) => void;
}) {
  const upperBound = before ?? new Date();
  const wideRange = !after || upperBound.getTime() - after.getTime() > NINETY_DAYS_MS;

  return (
    <div className="absolute top-full right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg">
      <Tabs defaultValue="eventType">
        <TabsList className="w-full">
          <FilterTab value="eventType">Event types</FilterTab>
          <FilterTab value="after">After</FilterTab>
          <FilterTab value="before">Before</FilterTab>
        </TabsList>
        <TabsContent value="eventType" className="mt-3">
          <EventTypeFilter
            names={eventTypeNames}
            selected={selectedEventTypes}
            onChange={onEventTypesChange}
          />
        </TabsContent>
        <TabsContent value="after" className="mt-3">
          <DateChoices
            choices={AFTER_CHOICES}
            value={afterParam}
            fallback="earliest"
            onChange={(value) =>
              onDateChange("after", value === "earliest" ? undefined : value)
            }
            helper={
              wideRange ? "Results will only be shown within a 90 day window." : undefined
            }
          />
        </TabsContent>
        <TabsContent value="before" className="mt-3">
          <DateChoices
            choices={BEFORE_CHOICES}
            value={beforeParam}
            fallback="now"
            onChange={(value) =>
              onDateChange("before", value === "now" ? undefined : value)
            }
            helper={
              wideRange ? "Results will only be shown within a 90 day window." : undefined
            }
          />
        </TabsContent>
      </Tabs>
    </div>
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
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search events…"
          className="h-8 pl-8 text-sm"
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

function DateChoices({
  choices,
  value,
  fallback,
  onChange,
  helper,
}: {
  choices: readonly { value: string; label: string }[];
  value?: string;
  fallback: string;
  onChange: (value: string) => void;
  helper?: string;
}) {
  const [selection, setSelection] = useState(() =>
    choiceFromParam(value, fallback, choices)
  );

  useEffect(() => {
    setSelection(choiceFromParam(value, fallback, choices));
  }, [value, fallback, choices]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {choices.map((choice) => {
          const active = selection === choice.value;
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
              onClick={() => {
                setSelection(choice.value);
                if (choice.value !== "custom") {
                  onChange(choice.value);
                }
              }}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      {selection === "custom" ? (
        <CustomDateFields value={value} onApply={(next) => onChange(`custom-${next}`)} />
      ) : null}
      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
    </div>
  );
}

function CustomDateFields({
  value,
  onApply,
}: {
  value?: string;
  onApply: (iso: string) => void;
}) {
  const initial = useMemo(() => customParts(value), [value]);
  const [day, setDay] = useState(initial.day);
  const [time, setTime] = useState(initial.time);

  useEffect(() => {
    setDay(initial.day);
    setTime(initial.time);
  }, [initial.day, initial.time]);

  function apply() {
    if (!day) {
      return;
    }
    const date = new Date(`${day}T${time || "00:00"}`);
    if (Number.isNaN(date.getTime())) {
      return;
    }
    onApply(date.toISOString());
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1.4fr_1fr] gap-2">
        <Input
          type="date"
          className="h-8"
          value={day}
          onChange={(event) => setDay(event.target.value)}
        />
        <Input
          type="time"
          className="h-8"
          value={time}
          placeholder="00:00"
          onChange={(event) => setTime(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              apply();
            }
          }}
        />
      </div>
      <Button type="button" variant="outline" size="sm" onClick={apply}>
        Apply
      </Button>
    </div>
  );
}
