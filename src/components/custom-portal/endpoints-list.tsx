import { Button } from "@/components/ui/button";
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronRight, Plus, Webhook } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEndpoints } from "svix-react";
import { portalPaths } from "./paths";
import {
  DataTable,
  EmptyState,
  ErrorAlert,
  EventTypeChip,
  PageHeader,
  PaginationBar,
  Panel,
  TableSkeleton,
  formatDateTime,
} from "./ui";

export function EndpointsList() {
  const router = useRouter();
  const endpoints = useEndpoints({ limit: 20 });
  const addButton = (
    <Button asChild>
      <Link href={portalPaths.newEndpoint}>
        <Plus />
        Add endpoint
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Endpoints"
        description="URLs that receive webhook messages for this application."
        action={addButton}
      />

      {endpoints.error ? <ErrorAlert error={endpoints.error} /> : null}

      <Panel flush>
        {endpoints.loading && !endpoints.data ? <TableSkeleton cols={3} /> : null}

        {endpoints.data?.length === 0 ? (
          <EmptyState
            icon={Webhook}
            title="No endpoints yet"
            description="Add an endpoint to start receiving webhook messages."
            action={addButton}
          />
        ) : null}

        {endpoints.data && endpoints.data.length > 0 ? (
          <DataTable>
            <TableHeader>
              <TableRow>
                <TableHead>URL</TableHead>
                <TableHead className="hidden lg:table-cell">Description</TableHead>
                <TableHead>Events</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {endpoints.data.map((endpoint) => (
                <TableRow
                  key={endpoint.id}
                  className="group cursor-pointer"
                  onClick={() => router.push(portalPaths.endpoint(endpoint.id))}
                >
                  <TableCell className="max-w-[60vw] md:max-w-sm">
                    <Link
                      href={portalPaths.endpoint(endpoint.id)}
                      className="block truncate font-medium hover:underline"
                      title={endpoint.url}
                      onClick={(event) => event.stopPropagation()}
                    >
                      {endpoint.url}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden max-w-[14rem] truncate text-muted-foreground lg:table-cell">
                    {endpoint.description || "—"}
                  </TableCell>
                  <TableCell>
                    <EventTypeSummary eventTypes={endpoint.eventTypes} />
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {formatDateTime(endpoint.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <ChevronRight className="inline size-4 text-muted-foreground/60 transition-colors group-hover:text-foreground" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
        ) : null}

        <PaginationBar page={endpoints} />
      </Panel>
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
    <span className="flex items-center gap-1 whitespace-nowrap">
      {shown.map((name) => (
        <EventTypeChip key={name} name={name} />
      ))}
      {extra > 0 ? (
        <span className="pl-1 text-xs text-muted-foreground">+{extra}</span>
      ) : null}
    </span>
  );
}
