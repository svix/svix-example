import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronRight, Link2, Plus, Webhook } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEndpoints } from "svix-react";
import { portalPaths } from "./paths";
import {
  EmptyState,
  ErrorAlert,
  PageHeader,
  PaginationBar,
  TableSkeleton,
  formatDateTime,
} from "./ui";

export function EndpointsList() {
  const router = useRouter();
  const endpoints = useEndpoints({ limit: 20 });

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Webhook}
        title="Endpoints"
        description="HTTP endpoints that receive webhook messages for this application."
        action={
          <Button asChild>
            <Link href={portalPaths.newEndpoint}>
              <Plus />
              Add endpoint
            </Link>
          </Button>
        }
      />

      {endpoints.error ? <ErrorAlert error={endpoints.error} /> : null}
      {endpoints.loading && !endpoints.data ? <TableSkeleton cols={3} /> : null}

      {endpoints.data?.length === 0 ? (
        <EmptyState
          icon={Webhook}
          title="No endpoints yet"
          description="Create an endpoint to start receiving webhook messages."
          action={
            <Button asChild>
              <Link href={portalPaths.newEndpoint}>
                <Plus />
                Add endpoint
              </Link>
            </Button>
          }
        />
      ) : null}

      {endpoints.data && endpoints.data.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="pl-4">URL</TableHead>
                <TableHead className="hidden md:table-cell">Description</TableHead>
                <TableHead>Events</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {endpoints.data.map((endpoint) => (
                <TableRow
                  key={endpoint.id}
                  className="cursor-pointer"
                  onClick={() => router.push(portalPaths.endpoint(endpoint.id))}
                >
                  <TableCell className="max-w-[70vw] pl-4 md:max-w-md">
                    <Link
                      href={portalPaths.endpoint(endpoint.id)}
                      className="flex items-center gap-2 font-medium hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{endpoint.url}</span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden max-w-xs truncate text-muted-foreground md:table-cell">
                    {endpoint.description || "—"}
                  </TableCell>
                  <TableCell>
                    <EventTypeSummary eventTypes={endpoint.eventTypes} />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {formatDateTime(endpoint.createdAt)}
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

      <PaginationBar page={endpoints} />
    </div>
  );
}

function EventTypeSummary({ eventTypes }: { eventTypes?: string[] | null }) {
  if (!eventTypes?.length) {
    return <span className="text-muted-foreground">All events</span>;
  }

  const shown = eventTypes.slice(0, 2);
  const extra = eventTypes.length - shown.length;

  return (
    <span className="flex flex-wrap gap-1">
      {shown.map((name) => (
        <Badge key={name} variant="secondary">
          {name}
        </Badge>
      ))}
      {extra > 0 ? <Badge variant="outline">+{extra}</Badge> : null}
    </span>
  );
}
