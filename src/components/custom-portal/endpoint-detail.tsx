import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  Link2,
  Pencil,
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
import { SvixPlayViewLink } from "./svix-play";
import {
  EmptyState,
  ErrorAlert,
  JsonBlock,
  PageHeader,
  PaginationBar,
  StatusBadge,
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
      <div className="space-y-4">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PortalBreadcrumbs
        items={[
          { href: portalPaths.endpoints, label: "Endpoints" },
          { label: endpoint.data.url },
        ]}
      />

      <PageHeader
        icon={Link2}
        title={endpoint.data.url}
        titleClassName="break-all"
        description={endpoint.data.description || undefined}
        action={
          <>
            <SvixPlayViewLink url={endpoint.data.url} />
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 />
              Delete endpoint
            </Button>
          </>
        }
      />

      <Tabs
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
          <TabsTrigger value="overview">
            <LayoutDashboard />
            Overview
          </TabsTrigger>
          <TabsTrigger value="testing">
            <FlaskConical />
            Testing
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="space-y-6">
          <AttemptStatsCard endpointId={endpointId} refreshKey={statsRefresh} />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="size-4 text-muted-foreground" />
                  Endpoint details
                </CardTitle>
                {editing ? null : (
                  <CardAction>
                    <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                      <Pencil />
                      Edit
                    </Button>
                  </CardAction>
                )}
              </CardHeader>
              <CardContent>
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
              </CardContent>
            </Card>
            <div className="space-y-6">
              <SigningSecretCard endpointId={endpointId} />
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="size-4 text-muted-foreground" />
                Message attempts
              </CardTitle>
              <CardDescription>
                Latest delivery status for messages sent to this endpoint.
              </CardDescription>
              <CardAction>
                <MessageFilters
                  eventTypeNames={(eventTypes.data ?? []).map((eventType) => eventType.name)}
                  showStatus
                />
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-4">
              {attempts.error ? <ErrorAlert error={attempts.error} /> : null}
              {attempts.loading && !attempts.data ? <TableSkeleton cols={4} /> : null}
              {attempts.data?.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title={filters.hasFilters ? "No matching messages" : "No messages yet"}
                  description={
                    filters.hasFilters
                      ? "No attempts match these filters."
                      : "Send an example from the Testing tab, or trigger an event from the dashboard."
                  }
                />
              ) : null}
              {attempts.data && attempts.data.length > 0 ? (
                <div className="overflow-hidden rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>Status</TableHead>
                      <TableHead>Event type</TableHead>
                      <TableHead>Message ID</TableHead>
                      <TableHead>Timestamp</TableHead>
                      <TableHead className="w-10" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attempts.data.map((message) => (
                      <TableRow
                        key={message.id}
                        className="cursor-pointer"
                        onClick={() =>
                          router.push(portalPaths.endpointMessage(endpointId, message.id))
                        }
                      >
                        <TableCell>
                          <StatusBadge status={message.status} />
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <Link
                            href={portalPaths.endpointMessage(endpointId, message.id)}
                            className="hover:underline"
                            onClick={(event) => event.stopPropagation()}
                          >
                            {message.eventType}
                          </Link>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {message.id}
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
              <PaginationBar page={attempts} />
            </CardContent>
          </Card>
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
      </Tabs>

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
              <Trash2 />
              Delete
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
  { key: "fail", label: "Failed", className: "bg-destructive" },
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
    <dl className="space-y-5 text-sm">
      <div className="space-y-1">
        <dt className="text-muted-foreground">Endpoint URL</dt>
        <dd className="break-all font-mono">{url}</dd>
      </div>
      <div className="space-y-1">
        <dt className="text-muted-foreground">Description</dt>
        <dd className="whitespace-pre-wrap">
          {description?.trim() ? description : <span className="text-muted-foreground">—</span>}
        </dd>
      </div>
      <div className="space-y-2">
        <dt className="text-muted-foreground">Event types</dt>
        <dd>
          {eventTypes?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {eventTypes.map((eventType) => (
                <Badge key={eventType} variant="secondary">
                  {eventType}
                </Badge>
              ))}
            </div>
          ) : (
            "All event types"
          )}
        </dd>
      </div>
    </dl>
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="size-4 text-muted-foreground" />
          Delivery stats
        </CardTitle>
        <CardDescription>Attempted deliveries in the last 7 days.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? <ErrorAlert error={error} /> : null}
        {loading ? <Skeleton className="h-16 w-full" /> : null}
        {!loading && !error && total === 0 ? (
          <p className="text-sm text-muted-foreground">No attempts in the last 7 days.</p>
        ) : null}
        {!loading && !error && total > 0 ? (
          <>
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
              {visible.map((item) => (
                <div
                  key={item.key}
                  className={item.className}
                  style={{ width: `${(item.value / total) * 100}%` }}
                  title={`${item.label}: ${item.value.toLocaleString()}`}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {items.map((item) => (
                <div key={item.key} className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${item.className}`} />
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-medium tabular-nums">
                    {item.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4 text-muted-foreground" />
          Signing secret
        </CardTitle>
        <CardDescription>
          Use this secret to verify webhook signatures on your server.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {secret.error ? <ErrorAlert error={secret.error} /> : null}
        {secret.loading && !secret.data ? <Skeleton className="h-9 w-full" /> : null}
        {secret.data ? (
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded-md border bg-muted/40 px-3 py-2 text-xs">
              {revealed ? secret.data.key : "whsec_••••••••••••••••"}
            </code>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={revealed ? "Hide signing secret" : "Show signing secret"}
              onClick={() => setRevealed((value) => !value)}
            >
              {revealed ? <EyeOff /> : <Eye />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Copy signing secret"
              onClick={copySecret}
            >
              <Copy />
            </Button>
          </div>
        ) : null}
        <Button type="button" variant="outline" size="sm" onClick={() => setRotateOpen(true)}>
          Rotate secret
        </Button>
      </CardContent>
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
    </Card>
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
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="size-4 text-muted-foreground" />
          Send example
        </CardTitle>
        <CardDescription>
          Send a sample payload for any event type to this endpoint. See the{" "}
          <Link href={portalPaths.eventTypes} className="underline underline-offset-4">
            event catalog
          </Link>{" "}
          for descriptions and schemas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {eventTypes.error ? <ErrorAlert error={eventTypes.error} /> : null}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="eventType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Event type</FormLabel>
                  <Select
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full max-w-md">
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
            {selectedEventTypeName ? (
              <div className="space-y-3">
                {selectedEventType?.description &&
                selectedEventType.description !== selectedEventType.name ? (
                  <p className="text-sm text-muted-foreground">
                    {selectedEventType.description}
                  </p>
                ) : null}
                {schemaError ? <ErrorAlert error={schemaError} /> : null}
                {schemaLoading ? <Skeleton className="h-32 w-full" /> : null}
                {examples.length > 1 ? (
                  <FormField
                    control={form.control}
                    name="exampleIndex"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Example</FormLabel>
                        <Select
                          value={String(field.value)}
                          onValueChange={(value) => field.onChange(Number(value))}
                        >
                          <FormControl>
                            <SelectTrigger className="w-full max-w-md">
                              <SelectValue />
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
                ) : null}
                {examples[exampleIndex] !== undefined ? (
                  <div>
                    <h3 className="mb-2 text-sm font-medium">Example payload</h3>
                    <JsonBlock value={examples[exampleIndex]} />
                  </div>
                ) : null}
                {!schemaLoading && selectedEventType && !schema ? (
                  <p className="text-sm text-muted-foreground">
                    There is no schema defined for this event type.
                  </p>
                ) : null}
                {!schemaLoading && schema ? (
                  <div>
                    <h3 className="mb-2 text-sm font-medium">Schema</h3>
                    <JsonBlock value={schema} />
                  </div>
                ) : null}
              </div>
            ) : null}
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
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
