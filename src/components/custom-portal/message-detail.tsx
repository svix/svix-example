import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { Clock, RotateCw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { MessageAttemptOut } from "svix";
import {
  useAttemptFunctions,
  useEndpoint,
  useMessageAttempts,
  useMessageEndpoints,
  useSvix,
} from "svix-react";
import { PortalBreadcrumbs } from "./layout";
import { portalPaths } from "./paths";
import { EmptyState } from "./ui/empty-state";
import { ErrorAlert } from "./ui/error-alert";
import { JsonBlock } from "./ui/json-block";
import { PageHeader } from "./ui/page-header";
import { Panel } from "./ui/panel";
import { StatusBadge, aggregateDestinationStatus } from "./ui/status-badge";
import { DataTable, PaginationBar, RefreshButton, TableSkeleton } from "./ui/table";
import { formatDateTime, getErrorMessage } from "./ui/utils";

export function MessageDetail({
  messageId,
  endpointId,
}: {
  messageId: string;
  endpointId?: string;
}) {
  const { svix, appId } = useSvix();
  const messageQuery = useQuery({
    queryKey: ["message", appId, messageId],
    queryFn: () => svix.message.get(appId, messageId, { withContent: true }),
  });
  const message = messageQuery.data;
  const attempts = useMessageAttempts(messageId, {
    limit: 20,
    endpointId,
    withContent: true,
  });
  const endpoints = useMessageEndpoints(messageId, { limit: 20 });

  if (messageQuery.error) {
    return <ErrorAlert error={messageQuery.error} title="Could not load message" />;
  }

  if (messageQuery.isPending || !message) {
    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-8 w-72" />
        </div>
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        breadcrumbs={
          endpointId ? (
            <EndpointMessageCrumbs endpointId={endpointId} messageId={messageId} />
          ) : (
            <PortalBreadcrumbs
              items={[
                { href: portalPaths.messages, label: "Message logs" },
                { label: messageId },
              ]}
            />
          )
        }
        title={message.eventType}
        titleClassName="break-all text-xl"
        meta={
          <>
            {endpoints.data ? (
              <StatusBadge status={aggregateDestinationStatus(endpoints.data)} />
            ) : null}
            <span>{formatDateTime(message.timestamp)}</span>
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel title="Payload">
          <JsonBlock value={message.payload} />
        </Panel>
        <Panel title="Details">
          <dl className="space-y-4 text-sm">
            <SideDetail label="Message ID">
              <span className="font-mono text-xs break-all">{message.id}</span>
            </SideDetail>
            {message.eventId ? (
              <SideDetail label="Event ID">
                <span className="font-mono text-xs break-all">{message.eventId}</span>
              </SideDetail>
            ) : null}
            <SideDetail label="Event type">
              <span className="font-mono text-xs">{message.eventType}</span>
            </SideDetail>
            <SideDetail label="Created">{formatDateTime(message.timestamp)}</SideDetail>
          </dl>
        </Panel>
      </div>

      {attempts.error ? <ErrorAlert error={attempts.error} /> : null}
      <Panel
        flush
        title="Delivery attempts"
        action={
          <RefreshButton
            label="Refresh attempts"
            loading={attempts.loading || endpoints.loading}
            onClick={() => {
              attempts.reload();
              endpoints.reload();
            }}
          />
        }
      >
        {attempts.loading && !attempts.data ? <TableSkeleton cols={5} /> : null}
        {attempts.data?.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="No attempts yet"
            description="Delivery attempts for this message will appear here."
          />
        ) : null}
        {attempts.data && attempts.data.length > 0 ? (
          <DataTable>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Status</TableHead>
                <TableHead>Endpoint</TableHead>
                <TableHead className="w-24">Response</TableHead>
                <TableHead className="hidden w-24 md:table-cell">Duration</TableHead>
                <TableHead className="hidden lg:table-cell">Timestamp</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {attempts.data.map((attempt) => (
                <AttemptRow
                  key={attempt.id}
                  attempt={attempt}
                  onResent={attempts.reload}
                />
              ))}
            </TableBody>
          </DataTable>
        ) : null}
        <PaginationBar page={attempts} />
      </Panel>
    </div>
  );
}

function SideDetail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function responseTone(code: number) {
  if (code >= 200 && code < 300) {
    return "text-emerald-700";
  }
  if (code === 0 || code >= 400) {
    return "text-red-700";
  }
  return "text-foreground";
}

function AttemptRow({
  attempt,
  onResent,
}: {
  attempt: MessageAttemptOut;
  onResent: () => void;
}) {
  const { resendAttempt } = useAttemptFunctions(attempt);
  const [resending, setResending] = useState(false);

  async function onResend() {
    setResending(true);
    try {
      await resendAttempt();
      toast.success("Message resent");
      onResent();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  }

  const code = attempt.responseStatusCode;
  const codeTone = responseTone(code);

  return (
    <>
      <TableRow className={cn("hover:bg-transparent", attempt.response && "border-b-0")}>
        <TableCell>
          <StatusBadge status={attempt.status} />
        </TableCell>
        <TableCell className="max-w-[18rem] md:max-w-sm">
          <span className="block truncate font-mono text-xs" title={attempt.url}>
            {attempt.url}
          </span>
        </TableCell>
        <TableCell className={cn("text-sm font-medium tabular-nums", codeTone)}>
          {code === 0 ? "No response" : code}
        </TableCell>
        <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
          {attempt.responseDurationMs != null ? `${attempt.responseDurationMs} ms` : "—"}
        </TableCell>
        <TableCell className="hidden text-muted-foreground tabular-nums lg:table-cell">
          {formatDateTime(attempt.timestamp)}
        </TableCell>
        <TableCell className="text-right">
          <Button variant="outline" size="sm" disabled={resending} onClick={onResend}>
            <RotateCw />
            Resend
          </Button>
        </TableCell>
      </TableRow>
      {attempt.response ? (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={6} className="!pt-0">
            <pre className="max-h-32 overflow-auto rounded-md border bg-muted/30 px-3 py-2 font-mono text-xs whitespace-pre-wrap text-muted-foreground">
              {attempt.response}
            </pre>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}

function EndpointMessageCrumbs({
  endpointId,
  messageId,
}: {
  endpointId: string;
  messageId: string;
}) {
  const endpoint = useEndpoint(endpointId);

  return (
    <PortalBreadcrumbs
      items={[
        { href: portalPaths.endpoints, label: "Endpoints" },
        {
          href: portalPaths.endpoint(endpointId),
          label: endpoint.data?.url ?? "Endpoint",
        },
        { label: messageId },
      ]}
    />
  );
}
