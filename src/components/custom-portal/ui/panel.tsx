import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function Panel({
  title,
  description,
  action,
  flush,
  className,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  flush?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-xs", className)}>
      {title ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">{title}</h3>
            {description ? (
              <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 items-center gap-2">{action}</div>
          ) : null}
        </header>
      ) : null}
      <div
        className={cn(
          !flush && "p-5",
          flush && "overflow-hidden rounded-b-xl",
          flush && !title && "rounded-t-xl"
        )}
      >
        {children}
      </div>
    </section>
  );
}
