import type { EmptyArt } from "@/components/ds/EmptyState";

/**
 * Catalog of every empty state in the app. The topbar toggle uses `path` to
 * decide which empty state(s) belong to the page the user is currently on, so
 * previewing one never needs a dedicated screen.
 */
export type EmptyStateEntry = {
  id: string;
  module: string;
  page: string;
  /** Route this empty state belongs to. */
  path: string;
  /** When true the pathname must equal `path`, otherwise a prefix match is enough. */
  exact?: boolean;
  art: EmptyArt;
  title: string;
  description?: string;
  ctaLabel?: string;
};

export const EMPTY_STATES: EmptyStateEntry[] = [
  { id: "cost-categories", module: "Cost", page: "Cost category", path: "/cost", art: "tag", title: "No cost categories yet", description: "Add categories to classify every cost line.", ctaLabel: "Add category" },
  { id: "cost-statistics", module: "Cost", page: "Cost management", path: "/cost", art: "coins", title: "No budget figures yet", description: "Add the annual budget to see budget, planned cost and spend here." },
  { id: "cost-lines", module: "Cost", page: "Cost management", path: "/cost", art: "briefcase", title: "No cost lines yet", description: "Plan this year's expenses as cost lines and track their actual spend.", ctaLabel: "Add a cost line" },
  { id: "cost-dashboard", module: "Cost", page: "Dashboard", path: "/cost", art: "charts", title: "Dashboard coming soon", description: "Cost KPIs and charts will show here once their requirements are agreed." },
];

/** Empty states that belong to the given pathname. */
export function emptyStatesForPath(pathname: string): EmptyStateEntry[] {
  const p = pathname.replace(/\/+$/, "") || "/";
  return EMPTY_STATES.filter((e) =>
    e.exact ? p === e.path.replace(/\/+$/, "") || (e.path === "/" && p === "/") : pathname.startsWith(e.path),
  );
}
