import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Link from "next/link";
import type { MessageStatus } from "svix";
import { StatusBadge } from "./ui/status-badge";
import { DataTable, RowChevron } from "./ui/table";
import { formatDateTime } from "./ui/utils";

export type MessageTableRow = {
  id: string;
  eventType: string;
  timestamp: Date;
  status?: MessageStatus;
  href: string;
};

export function MessageTable({
  rows,
  onOpen,
}: {
  rows: MessageTableRow[];
  onOpen: (href: string) => void;
}) {
  const showStatus = rows.some((row) => row.status !== undefined);

  return (
    <DataTable>
      <TableHeader>
        <TableRow>
          {showStatus ? <TableHead className="w-32">Status</TableHead> : null}
          <TableHead>Event type</TableHead>
          <TableHead className="hidden md:table-cell">Message ID</TableHead>
          <TableHead className="text-right">Timestamp</TableHead>
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.id}
            className="group cursor-pointer"
            onClick={() => onOpen(row.href)}
          >
            {showStatus ? (
              <TableCell>
                {row.status !== undefined ? (
                  <StatusBadge status={row.status} />
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            ) : null}
            <TableCell>
              <Link
                href={row.href}
                className="font-mono text-[13px] hover:underline"
                onClick={(event) => event.stopPropagation()}
              >
                {row.eventType}
              </Link>
            </TableCell>
            <TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">
              {row.id}
            </TableCell>
            <TableCell className="text-right text-muted-foreground tabular-nums">
              {formatDateTime(row.timestamp)}
            </TableCell>
            <TableCell className="text-right">
              <RowChevron />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}
