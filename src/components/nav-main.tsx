import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { SIMPLE_EXAMPLE_PATH, PORTAL_BASE } from "@/components/custom-portal/paths";
import { Webhook, Code } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function NavMain({
  items,
  currentPath,
}: {
  items: {
    title: string;
    url: string;
    icon?: typeof Webhook;
  }[];
  currentPath?: string;
}) {
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          {items.map((item) => {
            const isActive = currentPath === item.url;
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton tooltip={item.title} asChild isActive={isActive}>
                  <Link href={item.url}>
                    {item.icon && <item.icon />}
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
        <SidebarMenu>
          <HighlightedSidebarMenuButton
            href="/dashboard/webhooks"
            currentPath={currentPath}
            icon={<Webhook />}
            title="Webhooks"
          />
          <HighlightedSidebarMenuButton
            href={SIMPLE_EXAMPLE_PATH}
            currentPath={currentPath}
            icon={<Code />}
            title="Webhooks (custom)"
            matchPrefixes={[SIMPLE_EXAMPLE_PATH, PORTAL_BASE]}
          />
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function HighlightedSidebarMenuButton({
  href,
  currentPath,
  icon,
  title,
  matchPrefixes,
}: {
  href: string;
  currentPath?: string;
  icon: React.ReactNode;
  title: string;
  matchPrefixes?: string[];
}) {
  const isActive = matchPrefixes
    ? matchPrefixes.some(
        (path) => currentPath === path || currentPath?.startsWith(`${path}/`)
      )
    : currentPath === href;

  return (
    <SidebarMenuItem className="flex items-center gap-2">
      <SidebarMenuButton
        tooltip={title}
        className={cn(
          "active:bg-blue-600 border-1 border-blue-200 bg-blue-50 active:text-white hover:bg-blue-50 hover:text-blue-600",
          isActive &&
            "bg-blue-600 text-white hover:bg-blue-600 hover:text-white active:bg-blue-600 active:text-white"
        )}
        asChild
      >
        <Link href={href}>
          {icon}
          <span>{title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
