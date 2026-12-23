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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, History, Info, Webhook } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Fragment, type ReactNode } from "react";
import { SvixProvider } from "svix-react";
import { portalPaths, SIMPLE_EXAMPLE_PATH } from "./paths";
import { ErrorAlert } from "./ui/error-alert";

const NAV_ITEMS = [
  { href: portalPaths.endpoints, label: "Endpoints", icon: Webhook },
  { href: portalPaths.eventTypes, label: "Event catalog", icon: BookOpen },
  { href: portalPaths.messages, label: "Message logs", icon: History },
];

// SvixProvider recreates its client (and every hook refetches) when this object changes identity.
export const SVIX_OPTIONS = { serverUrl: process.env.NEXT_PUBLIC_SVIX_SERVER_URL };

export function CustomPortalLayout({ children }: { children: ReactNode }) {
  const username = getClientUser();
  const router = useRouter();
  const tokenQuery = useQuery({
    queryKey: ["app-portal-token", username],
    queryFn: async () => {
      const res = await postWithAuth(username, "/api/provider/app-portal", {});
      return res.token as string;
    },
  });
  const token = tokenQuery.data;
  const error = tokenQuery.error;

  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader title="Custom Webhooks Portal" />
      <div className="flex w-full flex-1 flex-col gap-6 px-4 pt-4 pb-12 lg:px-6">
        <ExampleIntro mode="full" />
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

export function ExampleIntro({ mode }: { mode: "simple" | "full" }) {
  return (
    <div className="space-y-4">
      <Alert variant="info">
        <Info className="h-4 w-4" />
        <AlertTitle>About this example</AlertTitle>
        <AlertDescription>
          This page shows an example custom webhooks portal created with the{" "}
          <a
            href="https://www.npmjs.com/package/svix-react"
            className="font-medium underline underline-offset-4"
          >
            Svix React.js library
          </a>
          .<br />
          This gives you the ability to build custom workflows and designs not possible
          with the commonly used{" "}
          <a
            href="https://docs.svix.com/app-portal"
            className="font-medium underline underline-offset-4"
          >
            embeddable application portal
          </a>
          .
        </AlertDescription>
      </Alert>
      <div className="inline-flex h-12 items-center rounded-lg bg-muted p-1 text-muted-foreground">
        <ModeTab href={portalPaths.endpoints} active={mode === "full"}>
          Full-featured
        </ModeTab>
        <ModeTab href={SIMPLE_EXAMPLE_PATH} active={mode === "simple"}>
          Simple
        </ModeTab>
      </div>
    </div>
  );
}

function ModeTab({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-full items-center rounded-md px-6 text-base font-medium",
        active ? "bg-background text-foreground shadow-sm" : "hover:text-foreground"
      )}
    >
      {children}
    </Link>
  );
}

function PortalNav({ currentPath }: { currentPath: string }) {
  return (
    <nav className="flex gap-6 overflow-x-auto border-b">
      {NAV_ITEMS.map((item) => {
        const active =
          currentPath === item.href || currentPath.startsWith(`${item.href}/`);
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
