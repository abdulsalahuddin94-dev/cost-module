import { Link, useRouterState } from "@tanstack/react-router";
import { NavFinancials } from "@/lib/icons";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { IconProps } from "@/lib/icons";
import { cn } from "@/lib/utils";
import neraLogo from "@/assets/nera-logo.png";
import teamsmartMark from "@/assets/teamsmart-mark.png";

/*
 * Syntro shell sidebar. Fully token-driven: colors come from `--sidebar-*` and
 * `--brand-*` in src/styles.css. Do NOT add hex/rgba literals here.
 * Each module is one item; its sub-pages are in-page tabs (`?tab=`).
 */

type NavItem = { title: string; url: string; icon: React.ComponentType<IconProps> };

const items: NavItem[] = [{ title: "Cost", url: "/cost", icon: NavFinancials }];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  return (
    <Sidebar collapsible="icon" className="ds02-sidebar border-r-0">
      <SidebarHeader className="relative h-24 shrink-0 items-center justify-center overflow-hidden p-1">
        {!collapsed && <span className="syntro-corner syntro-corner--top" aria-hidden />}
        <Link to="/" className="syntro-logo-glow flex items-center justify-center" aria-label="Home">
          <img
            src={collapsed ? teamsmartMark : neraLogo}
            alt="Nera"
            className={cn("object-contain", collapsed ? "h-10 w-10" : "h-10 w-auto")}
          />
        </Link>
      </SidebarHeader>
      {!collapsed && (
        <div className="mb-3 border-y border-brand-tagline-border py-2 text-center text-xs font-bold">
          <span className="syntro-tagline">Enabling innovation in aviation</span>
        </div>
      )}

      <SidebarContent className="relative px-4 pb-4 pt-0 group-data-[collapsible=icon]:px-2">
        <SidebarGroup className="p-0">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {items.map((item) => {
                const active = pathname.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title} className="h-11 rounded-[10px] px-2 font-medium">
                      <Link to={item.url} className="flex w-full items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                          <item.icon className="h-5 w-5" isActive={active} />
                        </span>
                        {!collapsed && <span className="flex-1 truncate">{item.title}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {!collapsed && <span className="syntro-corner syntro-corner--bottom" aria-hidden />}
    </Sidebar>
  );
}
