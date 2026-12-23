import type { ReactNode } from "react";

export function DetailList({ children }: { children: ReactNode }) {
  return <dl className="divide-y text-sm">{children}</dl>;
}

export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

export function EventTypeChip({ name }: { name: string }) {
  return (
    <span className="inline-flex max-w-full items-center truncate rounded-md border bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] leading-4 text-foreground/80">
      {name}
    </span>
  );
}
