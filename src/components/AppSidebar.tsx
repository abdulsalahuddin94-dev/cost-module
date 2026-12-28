import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { NavFinancials, ChevronDown } from "@/lib/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { IconProps } from "@/lib/icons";
import { cn } from "@/lib/utils";
import syntroLogo from "@/assets/syntro-logo.png";
import syntroMark from "@/assets/syntro-mark.png";

/*
 * Syntro shell sidebar. Fully token-driven: colors come from `--sidebar-*` and
 * `--brand-*` in src/styles.css. Do NOT add hex/rgba literals here.
 * Two levels: a module item and its sub-pages (`?tab=`), like the Syntro menu.
 */

/** `paths`: deeper pages that belong to this sub-item (e.g. a budget's own page). */
type NavChild = { title: string; tab: string; paths?: string[] };
type NavItem = { title: string; url: string; icon: React.ComponentType<IconProps>; defaultTab?: string; children?: NavChild[] };

const items: NavItem[] = [
  {
    title: "Cost",
    url: "/cost",
    icon: NavFinancials,
    defaultTab: "dashboard",
    children: [
      { title: "Dashboard", tab: "dashboard" },
      { title: "Cost category", tab: "categories" },
      { title: "Budget management", tab: "budgets", paths: ["/cost/budgets"] },
      { title: "Cost management", tab: "management" },
      { title: "Business trips", tab: "trips" },
      { title: "Spare parts", tab: "parts" },
      { title: "Contracts", tab: "contracts" },
    ],
  },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const search = useRouterState({ select: (r) => r.location.search as { tab?: string } });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  return (
    <Sidebar collapsible="icon" className="ds02-sidebar border-r-0">
      <SidebarHeader className="relative h-24 shrink-0 items-center justify-center overflow-hidden p-1">
        {!collapsed && <span className="syntro-corner syntro-corner--top" aria-hidden />}
        <Link to="/" className="syntro-logo-glow flex items-center justify-center" aria-label="Home">
          <img
            src={collapsed ? syntroMark : syntroLogo}
            alt="Nera Syntro"
            className={cn("object-contain", collapsed ? "h-10 w-10" : "syntro-logo h-[76px] w-[186px]")}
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
                const icon = (
                  <span className="syntro-nav-icon flex h-6 w-6 shrink-0 items-center justify-center">
                    <item.icon className="h-5 w-5" isActive={active} />
                  </span>
                );
                if (!item.children) {
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.title} className="h-11 rounded-[10px] px-2 font-medium">
                        <Link to={item.url} className="flex w-full items-center gap-2.5">
                          {icon}
                          {!collapsed && <span className="flex-1 truncate">{item.title}</span>}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }
                const open = openGroups[item.url] ?? active;
                const activeTab = item.children.find((t) => t.paths?.some((p) => pathname.startsWith(p)))?.tab ?? search?.tab ?? item.defaultTab;
                const subLinks = item.children.map((t) => {
                  const on = active && activeTab === t.tab;
                  return (
                    <Link
                      key={t.tab}
                      to={item.url}
                      search={{ tab: t.tab } as never}
                      aria-current={on ? "page" : undefined}
                      className={cn(
                        "syntro-subnav flex items-center gap-2.5 rounded-[10px] py-1.5 pl-7 pr-4 transition-colors",
                        on ? "syntro-subnav-active" : "text-sidebar-foreground hover:text-sidebar-accent-foreground",
                      )}
                    >
                      <span className="h-1 w-1 shrink-0 rounded-full bg-current" aria-hidden />
                      <span className="truncate">{t.title}</span>
                    </Link>
                  );
                });
                if (collapsed) {
                  return (
                    <SidebarMenuItem key={item.url}>
                      <Popover>
                        <PopoverTrigger asChild>
                          <SidebarMenuButton isActive={active} tooltip={item.title} className="h-11 rounded-[10px] px-2 font-medium">
                            {icon}
                          </SidebarMenuButton>
                        </PopoverTrigger>
                        <PopoverContent side="right" align="start" sideOffset={8} className="ds02-sidebar w-56 rounded-xl border-sidebar-border bg-sidebar p-2 text-sidebar-foreground shadow-lg">
                          <div className="flex flex-col gap-1">{subLinks}</div>
                        </PopoverContent>
                      </Popover>
                    </SidebarMenuItem>
                  );
                }
                return (
                  <SidebarMenuItem key={item.url}>
                    {/* PPMS: an open group is colored (aria-expanded) but never filled; only sub-items get the fill. */}
                    <SidebarMenuButton
                      aria-expanded={open}
                      onClick={() => setOpenGroups((g) => ({ ...g, [item.url]: !open }))}
                      className="h-11 rounded-[10px] px-2 font-medium"
                    >
                      {icon}
                      <span className="flex-1 truncate text-left">{item.title}</span>
                      <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
                    </SidebarMenuButton>
                    {open && <div className="mt-1 flex flex-col gap-1">{subLinks}</div>}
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
