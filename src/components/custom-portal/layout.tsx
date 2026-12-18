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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
      <div className="flex flex-1 flex-col gap-6 p-6">
        {error ? <ErrorAlert error={error} title="Could not load the portal" /> : null}
        {!token && !error ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : null}
        {token ? (
          <SvixProvider
            appId={username}
            token={token}
            options={{ serverUrl: process.env.NEXT_PUBLIC_SVIX_SERVER_URL }}
          >
            <PortalNav currentPath={router.pathname} />
            {children}
          </SvixProvider>
        ) : null}
      </div>
    </div>
  );
}

function PortalNav({ currentPath }: { currentPath: string }) {
  return (
    <nav className="inline-flex w-fit flex-wrap gap-1 rounded-lg bg-muted p-1">
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === portalPaths.endpoints
            ? currentPath.startsWith(`${PORTAL_BASE}/endpoints`)
            : currentPath === item.href || currentPath.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Button
            key={item.href}
            variant="ghost"
            size="sm"
            className={
              active
                ? "bg-background text-foreground shadow-sm hover:bg-background"
                : "text-muted-foreground hover:text-foreground"
            }
            asChild
          >
            <Link href={item.href}>
              <Icon />
              {item.label}
            </Link>
          </Button>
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
      <BreadcrumbList className="text-xs">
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
                    className="max-w-[18rem] truncate font-medium text-foreground"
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
