import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  ScrollText,
  Send,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { EndpointAttemptStats, EventTypeOut } from "svix";
import {
  useAttemptedMessages,
  useEndpoint,
  useEndpointFunctions,
  useEndpointSecret,
  useEventTypes,
  useSvix,
} from "svix-react";
import { z } from "zod";
import { EndpointForm } from "./endpoint-form";
import { PortalBreadcrumbs } from "./layout";
import { MessageFilters, useMessageFilters } from "./message-filters";
import { firstQueryValue, portalPaths } from "./paths";
import { MessageTable } from "./message-table";
import { SvixPlayViewLink } from "./svix-play";
import {
  DetailItem,
  DetailList,
  EmptyState,
  ErrorAlert,
  EventTypeChip,
  JsonBlock,
  PageHeader,
  PaginationBar,
  Panel,
  TableSkeleton,
  formatDateTime,
  getErrorMessage,
} from "./ui";

const sendExampleSchema = z.object({
  eventType: z.string().min(1, "Select an event type"),
  exampleIndex: z.number().int().min(0),
});

const SVIX_PING_EVENT: EventTypeOut = {
  name: "svix.ping",
  description: "Ping event",
  deprecated: false,
  archived: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  schemas: {
    "1": {
      type: "object",
      properties: {
        success: {
          type: "boolean",
        },
      },
      examples: [
        {
          success: true,
        },
      ],
    },
  },
};

function getSchemaExamples(schema: unknown): unknown[] {
  if (!schema || typeof schema !== "object") {
    return [];
  }
  const value = schema as { example?: unknown; examples?: unknown };
  if (value.example !== undefined) {
    return [value.example];
  }
  if (Array.isArray(value.examples)) {
    return value.examples;
  }
  return [];
}

export function EndpointDetail({ endpointId }: { endpointId: string }) {
  const router = useRouter();
  const tab = firstQueryValue(router.query.tab) === "testing" ? "testing" : "overview";
  const endpoint = useEndpoint(endpointId);
  const { deleteEndpoint } = useEndpointFunctions(endpointId);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [statsRefresh, setStatsRefresh] = useState(0);
  const filters = useMessageFilters();
  const eventTypes = useEventTypes({ limit: 250 });
  const eventTypeFilter = useMemo(
    () =>
      filters.selectedEventTypes.length > 0
        ? (filters.selectedEventTypes.map((name) => ({ name })) as EventTypeOut[])
        : undefined,
    [filters.selectedEventTypes]
  );
  const attempts = useAttemptedMessages(endpointId, {
    limit: 20,
    status: filters.status,
    after: filters.after,
    before: filters.before,
    eventTypes: eventTypeFilter,
  });

  async function onDelete() {
    setDeleting(true);
    try {
      await deleteEndpoint();
      toast.success("Endpoint deleted");
      await router.push(portalPaths.endpoints);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  if (endpoint.error) {
    return <ErrorAlert error={endpoint.error} title="Could not load endpoint" />;
  }

  if (endpoint.loading || !endpoint.data) {
    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-8 w-96 max-w-full" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        breadcrumbs={
          <PortalBreadcrumbs
            items={[
              { href: portalPaths.endpoints, label: "Endpoints" },
              { label: endpoint.data.url },
            ]}
          />
        }
        title={endpoint.data.url}
        titleClassName="break-all text-xl"
        meta={
          <>
            <span className="font-mono text-xs">{endpoint.data.id}</span>
            <span aria-hidden className="text-border">
              |
            </span>
            <span>Created {formatDateTime(endpoint.data.createdAt)}</span>
          </>
        }
        action={
          <>
            <SvixPlayViewLink url={endpoint.data.url} />
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/5 hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 />
              Delete
            </Button>
          </>
        }
      />

      <Tabs
        className="gap-4"
        value={tab}
        onValueChange={(value) => {
          router.replace(
            {
              pathname: router.pathname,
              query: { ...router.query, tab: value },
            },
            undefined,
            { shallow: true }
          );
        }}
      >
        <TabsList>
          <TabsTrigger value="overview" className="px-3">
            Overview
          </TabsTrigger>
          <TabsTrigger value="testing" className="px-3">
            Testing
          </TabsTrigger>
        </TabsList>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <TabsContent value="overview">
            <Panel
              title="Configuration"
              description={
                editing ? "Update where and which messages are delivered." : undefined
              }
              action={
                editing ? null : (
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    <Pencil />
                    Edit
                  </Button>
                )
              }
            >
              {editing ? (
                <EndpointForm
                  endpointId={endpointId}
                  defaultValues={{
                    url: endpoint.data.url,
                    description: endpoint.data.description,
                    eventTypes: endpoint.data.eventTypes ?? [],
                  }}
                  onCancel={() => setEditing(false)}
                  onSaved={() => {
                    setEditing(false);
                    endpoint.reload();
                  }}
                />
              ) : (
                <EndpointDetails
                  url={endpoint.data.url}
                  description={endpoint.data.description}
                  eventTypes={endpoint.data.eventTypes}
                />
              )}
            </Panel>
          </TabsContent>
          <TabsContent value="testing">
            <SendExampleCard
              endpointId={endpointId}
              subscribedEventTypes={endpoint.data.eventTypes}
              onSent={() => {
                attempts.reload();
                setStatsRefresh((value) => value + 1);
              }}
            />
          </TabsContent>
          <aside className="space-y-6">
            <AttemptStatsCard endpointId={endpointId} refreshKey={statsRefresh} />
            <SigningSecretCard endpointId={endpointId} />
          </aside>
        </div>
      </Tabs>

      {attempts.error ? <ErrorAlert error={attempts.error} /> : null}
      <Panel
        flush
        title="Message attempts"
        action={
          <MessageFilters
            eventTypeNames={(eventTypes.data ?? []).map((eventType) => eventType.name)}
            showStatus
          />
        }
      >
        {attempts.loading && !attempts.data ? <TableSkeleton cols={4} /> : null}
        {attempts.data?.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title={filters.hasFilters ? "No matching messages" : "No messages yet"}
            description={
              filters.hasFilters
                ? "Try a different status, event type, or date range."
                : "Send an example from the Testing tab to see it here."
            }
          />
        ) : null}
        {attempts.data && attempts.data.length > 0 ? (
          <MessageTable
            rows={attempts.data.map((message) => ({
              id: message.id,
              eventType: message.eventType,
              timestamp: message.timestamp,
              status: message.status,
              href: portalPaths.endpointMessage(endpointId, message.id),
            }))}
            onOpen={(href) => router.push(href)}
          />
        ) : null}
        <PaginationBar page={attempts} />
      </Panel>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this endpoint?</DialogTitle>
            <DialogDescription>
              This permanently deletes the endpoint and stops future deliveries to it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={onDelete}>
              Delete endpoint
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const ATTEMPT_STAT_ITEMS = [
  { key: "success", label: "Succeeded", className: "bg-emerald-500" },
  { key: "fail", label: "Failed", className: "bg-red-500" },
  { key: "canceled", label: "Canceled", className: "bg-muted-foreground/40" },
] as const;

function EndpointDetails({
  url,
  description,
  eventTypes,
}: {
  url: string;
  description?: string;
  eventTypes?: string[] | null;
}) {
  return (
    <DetailList>
      <DetailItem label="URL">
        <span className="font-mono text-xs break-all">{url}</span>
      </DetailItem>
      <DetailItem label="Description">
        {description?.trim() ? (
          <span className="whitespace-pre-wrap">{description}</span>
        ) : (
          <span className="text-muted-foreground">No description</span>
        )}
      </DetailItem>
      <DetailItem label="Event types">
        {eventTypes?.length ? (
          <div className="flex flex-wrap gap-1.5">
            {eventTypes.map((eventType) => (
              <EventTypeChip key={eventType} name={eventType} />
            ))}
          </div>
        ) : (
          "All event types"
        )}
      </DetailItem>
    </DetailList>
  );
}

function AttemptStatsCard({
  endpointId,
  refreshKey,
}: {
  endpointId: string;
  refreshKey: number;
}) {
  const { svix, appId } = useSvix();
  const [stats, setStats] = useState<EndpointAttemptStats>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    const since = new Date(Date.now() - ONE_WEEK_MS);

    svix.endpoint
      .getAttemptStats(appId, endpointId, { since })
      .then((result) => {
        if (!cancelled) {
          setStats(result);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [svix, appId, endpointId, refreshKey]);

  const items = ATTEMPT_STAT_ITEMS.map((item) => ({
    ...item,
    value: stats?.[item.key] ?? 0,
  }));
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const visible = items.filter((item) => item.value > 0);

  return (
    <Panel title="Delivery" description="Attempts in the last 7 days">
      {error ? <ErrorAlert error={error} /> : null}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-1.5 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : null}
      {!loading && !error ? (
        <div className="space-y-4">
          <div className="flex h-1.5 overflow-hidden rounded-full bg-muted">
            {visible.map((item) => (
              <div
                key={item.key}
                className={item.className}
                style={{ width: `${(item.value / total) * 100}%` }}
                title={`${item.label}: ${item.value.toLocaleString()}`}
              />
            ))}
          </div>
          <dl className="grid grid-cols-3 gap-2">
            {items.map((item) => (
              <div key={item.key}>
                <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={cn("size-1.5 rounded-full", item.className)} />
                  {item.label}
                </dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">
                  {item.value.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </Panel>
  );
}

function SigningSecretCard({ endpointId }: { endpointId: string }) {
  const secret = useEndpointSecret(endpointId);
  const [revealed, setRevealed] = useState(false);
  const [rotateOpen, setRotateOpen] = useState(false);
  const [rotating, setRotating] = useState(false);

  async function copySecret() {
    if (!secret.data?.key) {
      return;
    }
    try {
      await navigator.clipboard.writeText(secret.data.key);
      toast.success("Signing secret copied");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  async function rotateSecret() {
    setRotating(true);
    try {
      await secret.rotateSecret({});
      setRevealed(false);
      setRotateOpen(false);
      toast.success("Signing secret rotated");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setRotating(false);
    }
  }

  return (
    <Panel
      title="Signing secret"
      description="Verify webhook signatures with this secret."
    >
      {secret.error ? <ErrorAlert error={secret.error} /> : null}
      {secret.loading && !secret.data ? <Skeleton className="h-9 w-full" /> : null}
      {secret.data ? (
        <div className="space-y-3">
          <div className="flex h-9 items-center rounded-md border bg-muted/30 pl-3">
            <code className="min-w-0 flex-1 truncate font-mono text-xs">
              {revealed ? secret.data.key : "whsec_••••••••••••••••••••"}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-label={revealed ? "Hide signing secret" : "Show signing secret"}
              onClick={() => setRevealed((value) => !value)}
            >
              {revealed ? <EyeOff /> : <Eye />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-label="Copy signing secret"
              onClick={copySecret}
            >
              <Copy />
            </Button>
          </div>
          <button
            type="button"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            onClick={() => setRotateOpen(true)}
          >
            Rotate secret
          </button>
        </div>
      ) : null}
      <Dialog open={rotateOpen} onOpenChange={setRotateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rotate signing secret?</DialogTitle>
            <DialogDescription>
              The current secret stays valid for 24 hours so you can update your consumer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRotateOpen(false)}>
              Cancel
            </Button>
            <Button disabled={rotating} onClick={rotateSecret}>
              Rotate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function SendExampleCard({
  endpointId,
  subscribedEventTypes,
  onSent,
}: {
  endpointId: string;
  subscribedEventTypes?: string[] | null;
  onSent: () => void;
}) {
  const { svix, appId } = useSvix();
  const eventTypes = useEventTypes({ limit: 250, withContent: true });
  const form = useForm<z.infer<typeof sendExampleSchema>>({
    resolver: zodResolver(sendExampleSchema),
    defaultValues: { eventType: "", exampleIndex: 0 },
  });
  const selectedEventTypeName = form.watch("eventType");
  const exampleIndex = form.watch("exampleIndex");
  const [selectedEventType, setSelectedEventType] = useState<EventTypeOut>();
  const [schemaError, setSchemaError] = useState<unknown>();
  const [schemaLoading, setSchemaLoading] = useState(false);

  const allEventTypes = eventTypes.data ?? [];
  const subscribedNames = subscribedEventTypes?.length
    ? subscribedEventTypes
    : allEventTypes.map((eventType) => eventType.name);
  const subscribed = allEventTypes.filter((eventType) =>
    subscribedNames.includes(eventType.name)
  );
  const unsubscribed = allEventTypes.filter(
    (eventType) => !subscribedNames.includes(eventType.name)
  );
  const hasEvents = allEventTypes.length > 0;

  useEffect(() => {
    form.setValue("exampleIndex", 0);
    if (!selectedEventTypeName) {
      setSelectedEventType(undefined);
      setSchemaError(undefined);
      return;
    }

    if (selectedEventTypeName === "svix.ping") {
      setSelectedEventType(SVIX_PING_EVENT);
      setSchemaError(undefined);
      return;
    }

    let cancelled = false;
    setSchemaLoading(true);
    setSchemaError(undefined);
    svix.eventType
      .get(selectedEventTypeName)
      .then((eventType) => {
        if (!cancelled) {
          setSelectedEventType(eventType);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setSelectedEventType(undefined);
          setSchemaError(error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSchemaLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [form, selectedEventTypeName, svix]);

  const schema = selectedEventType?.schemas?.["1"];
  const examples = useMemo(() => getSchemaExamples(schema), [schema]);
  const hasExample = examples.length > 0;

  async function onSubmit(values: z.infer<typeof sendExampleSchema>) {
    try {
      await svix.endpoint.sendExample(appId, endpointId, {
        eventType: values.eventType,
        exampleIndex: values.exampleIndex,
      });
      toast.success("Example message sent");
      onSent();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <Panel
      title="Send an example"
      description={
        <>
          Deliver a sample payload to this endpoint. Browse payloads in the{" "}
          <Link
            href={portalPaths.eventTypes}
            className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            event catalog
          </Link>
          .
        </>
      }
    >
      {eventTypes.error ? <ErrorAlert error={eventTypes.error} /> : null}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <FormField
              control={form.control}
              name="eventType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Event type</FormLabel>
                  <Select value={field.value || undefined} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select an event type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {!hasEvents ? (
                        <SelectItem value="svix.ping">svix.ping</SelectItem>
                      ) : null}
                      {subscribed.length > 0 ? (
                        <SelectGroup>
                          <SelectLabel>Subscribed</SelectLabel>
                          {subscribed.map((eventType) => (
                            <SelectItem key={eventType.name} value={eventType.name}>
                              {eventType.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ) : null}
                      {unsubscribed.length > 0 ? (
                        <SelectGroup>
                          <SelectLabel>Other</SelectLabel>
                          {unsubscribed.map((eventType) => (
                            <SelectItem key={eventType.name} value={eventType.name}>
                              {eventType.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ) : null}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="exampleIndex"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Example</FormLabel>
                  <Select
                    value={examples.length > 0 ? String(field.value) : ""}
                    disabled={examples.length < 2}
                    onValueChange={(value) => field.onChange(Number(value))}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {examples.map((_, index) => (
                        <SelectItem key={index} value={String(index)}>
                          Example {index + 1}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          {selectedEventTypeName ? (
            <div className="space-y-4">
              {selectedEventType?.description &&
              selectedEventType.description !== selectedEventType.name ? (
                <p className="text-sm text-muted-foreground">
                  {selectedEventType.description}
                </p>
              ) : null}
              {schemaError ? <ErrorAlert error={schemaError} /> : null}
              {schemaLoading ? <Skeleton className="h-40 w-full rounded-lg" /> : null}
              {!schemaLoading && examples[exampleIndex] !== undefined ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Payload</p>
                  <JsonBlock value={examples[exampleIndex]} />
                </div>
              ) : null}
              {!schemaLoading && selectedEventType && !hasExample ? (
                <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  This event type has no example payloads.
                </p>
              ) : null}
              {!schemaLoading && schema ? (
                <details className="group rounded-lg border">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-medium [&::-webkit-details-marker]:hidden">
                    Schema
                    <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="border-t p-3">
                    <JsonBlock value={schema} className="border-0 bg-transparent p-1" />
                  </div>
                </details>
              ) : null}
              {!schemaLoading && selectedEventType && !schema ? (
                <p className="text-sm text-muted-foreground">
                  No schema is defined for this event type.
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="-mx-5 -mb-5 flex items-center justify-end gap-3 rounded-b-xl border-t bg-muted/30 px-5 py-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button
                    type="submit"
                    disabled={
                      form.formState.isSubmitting ||
                      !selectedEventTypeName ||
                      schemaLoading ||
                      !hasExample
                    }
                  >
                    <Send />
                    Send example
                  </Button>
                </span>
              </TooltipTrigger>
              {!hasExample && selectedEventTypeName ? (
                <TooltipContent>
                  This event type does not have any configured examples
                </TooltipContent>
              ) : null}
            </Tooltip>
          </div>
        </form>
      </Form>
    </Panel>
  );
}
