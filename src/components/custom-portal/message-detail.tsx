import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Braces,
  Calendar,
  Clock,
  Hash,
  RotateCw,
  ScrollText,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { MessageAttemptOut, MessageOut } from "svix";
import {
  useAttemptFunctions,
  useEndpoint,
  useMessageAttempts,
  useMessageEndpoints,
  useSvix,
} from "svix-react";
import { PortalBreadcrumbs } from "./layout";
import { portalPaths } from "./paths";
import {
  EmptyState,
  ErrorAlert,
  JsonBlock,
  PageHeader,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
  aggregateDestinationStatus,
  formatDateTime,
  getErrorMessage,
} from "./ui";

export function MessageDetail({
  messageId,
  endpointId,
}: {
  messageId: string;
  endpointId?: string;
}) {
  const { svix, appId } = useSvix();
  const [message, setMessage] = useState<MessageOut>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>();
  const attempts = useMessageAttempts(messageId, {
    limit: 20,
    endpointId,
    withContent: true,
  });
  const endpoints = useMessageEndpoints(messageId, { limit: 20 });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    svix.message
      .get(appId, messageId, { withContent: true })
      .then((data) => {
        if (!cancelled) {
          setMessage(data);
          setError(undefined);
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
  }, [svix, appId, messageId]);

  const crumbs = endpointId
    ? null
    : [
        { href: portalPaths.messages, label: "Message logs" },
        { label: messageId },
      ];

  if (error) {
    return <ErrorAlert error={error} title="Could not load message" />;
  }

  if (loading || !message) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {endpointId ? (
        <EndpointMessageCrumbs endpointId={endpointId} messageId={messageId} />
      ) : (
        <PortalBreadcrumbs items={crumbs ?? []} />
      )}
      <PageHeader
        icon={ScrollText}
        title={message.eventType}
        description={message.id}
        action={
          endpoints.data ? (
            <StatusBadge status={aggregateDestinationStatus(endpoints.data)} />
          ) : null
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Braces className="size-4 text-muted-foreground" />
              Payload
            </CardTitle>
          </CardHeader>
          <CardContent>
            <JsonBlock value={message.payload} />
          </CardContent>
        </Card>
        <Card className="h-fit self-start">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-start gap-2">
              <Calendar className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Created</p>
                <p>{formatDateTime(message.timestamp)}</p>
              </div>
            </div>
            {message.eventId ? (
              <div className="flex items-start gap-2">
                <Hash className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-muted-foreground">Event ID</p>
                  <p className="font-mono text-xs">{message.eventId}</p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-4 text-muted-foreground" />
            Attempts
          </CardTitle>
          <CardDescription>Delivery attempts for this message.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {attempts.error ? <ErrorAlert error={attempts.error} /> : null}
          {attempts.loading && !attempts.data ? <TableSkeleton cols={5} /> : null}
          {attempts.data?.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No attempts"
              description="No delivery attempts have been recorded for this message yet."
            />
          ) : null}
          {attempts.data && attempts.data.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Status</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead>Response</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead />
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
            </Table>
          ) : null}
          <PaginationBar page={attempts} />
        </CardContent>
      </Card>
    </div>
  );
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

  return (
    <>
      <TableRow className="hover:bg-transparent">
        <TableCell>
          <StatusBadge status={attempt.status} />
        </TableCell>
        <TableCell className="max-w-xs truncate font-mono text-xs" title={attempt.url}>
          <Link
            href={portalPaths.endpoint(attempt.endpointId)}
            className="hover:underline"
          >
            {attempt.url}
          </Link>
        </TableCell>
        <TableCell className="tabular-nums">{attempt.responseStatusCode}</TableCell>
        <TableCell className="text-muted-foreground">
          {attempt.responseDurationMs != null ? `${attempt.responseDurationMs} ms` : "—"}
        </TableCell>
        <TableCell className="text-muted-foreground">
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
          <TableCell colSpan={6}>
            <pre className="max-h-32 overflow-auto rounded-md bg-muted/40 p-3 font-mono text-xs">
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
