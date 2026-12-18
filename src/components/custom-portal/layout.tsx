import { getClientUser, postWithAuth } from "@/auth";
import { SiteHeader } from "@/components/site-header";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { BookOpen, History, Webhook } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { SvixProvider } from "svix-react";
import { PORTAL_BASE, portalPaths } from "./paths";
import { ErrorAlert } from "./ui";

const NAV_ITEMS = [
  { href: portalPaths.endpoints, label: "Endpoints", icon: Webhook },
  { href: portalPaths.eventTypes, label: "Event catalog", icon: BookOpen },
  { href: portalPaths.messages, label: "Message logs", icon: History },
];

// SvixProvider recreates its client (and every hook refetches) when this object changes identity.
const SVIX_OPTIONS = { serverUrl: process.env.NEXT_PUBLIC_SVIX_SERVER_URL };

export function CustomPortalLayout({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string>();
  const [error, setError] = useState<unknown>();
  const username = getClientUser();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    async function loadToken() {
      try {
        const res = await postWithAuth(username, "/api/provider/app-portal", {});
        if (!cancelled) {
          setToken(res.token);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err);
        }
      }
    }

    loadToken();
    return () => {
      cancelled = true;
    };
  }, [username]);

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader title="Custom Webhooks Portal" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 pt-4 pb-12">
        <PortalNav currentPath={router.pathname} />
        {error ? <ErrorAlert error={error} title="Could not load the portal" /> : null}
        {!token && !error ? (
          <div className="space-y-6">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : null}
        {token ? (
          <SvixProvider appId={username} token={token} options={SVIX_OPTIONS}>
            {children}
          </SvixProvider>
        ) : null}
      </div>
    </div>
  );
}

function PortalNav({ currentPath }: { currentPath: string }) {
  return (
    <nav className="flex gap-6 overflow-x-auto border-b">
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === portalPaths.endpoints
            ? currentPath.startsWith(`${PORTAL_BASE}/endpoints`)
            : currentPath === item.href || currentPath.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 py-3 text-sm font-medium whitespace-nowrap transition-colors",
              active
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function PortalBreadcrumbs({
  items,
}: {
  items: { href?: string; label: string }[];
}) {
  if (items.length < 2) {
    return null;
  }

  return (
    <Breadcrumb>
      <BreadcrumbList className="text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem className="min-w-0">
                {item.href && !isLast ? (
                  <BreadcrumbLink asChild>
                    <Link
                      href={item.href}
                      className="max-w-[14rem] truncate"
                      title={item.label}
                    >
                      {item.label}
                    </Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage
                    className="max-w-[20rem] truncate text-foreground"
                    title={item.label}
                  >
                    {item.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
