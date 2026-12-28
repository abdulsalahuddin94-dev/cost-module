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
  { id: "cost-categories", module: "Cost", page: "Cost category", path: "/cost", art: "tag", title: "No cost categories yet", description: "Add main categories and their subcategories to classify every cost.", ctaLabel: "Add category" },
  { id: "cost-budgets", module: "Cost", page: "Budget management", path: "/cost", art: "coins", title: "No budgets yet", description: "Add the annual budget, allocate it to cost categories and plan its budget lines.", ctaLabel: "Add budget" },
  { id: "cost-budget-drafts", module: "Cost", page: "Budget management", path: "/cost", art: "coins", title: "No draft budgets", description: "Use Save as draft on a new budget to keep it here and finish it later." },
  { id: "cost-budget-categories", module: "Cost", page: "Budget", path: "/cost/budgets", art: "tag", title: "No active cost categories", description: "Add or activate cost categories in Cost category to allocate this budget." },
  { id: "cost-budget-missing", module: "Cost", page: "Budget", path: "/cost/budgets", art: "search", title: "This budget doesn't exist", description: "It may have been deleted. Open Budget management to see the saved budgets." },
  { id: "cost-no-budget", module: "Cost", page: "Cost management", path: "/cost", art: "coins", title: "No budget for this year", description: "Add the year's budget and its budget lines in Budget management to track their costs here.", ctaLabel: "Add budget" },
  { id: "cost-statistics", module: "Cost", page: "Cost management", path: "/cost", art: "coins", title: "No budget figures yet", description: "Add the annual budget to see budget, spend and remaining here." },
  { id: "cost-capex-opex", module: "Cost", page: "Cost management", path: "/cost", art: "charts", title: "No planned spend yet", description: "Shows once budget lines are planned." },
  { id: "cost-lines", module: "Cost", page: "Cost management", path: "/cost", art: "briefcase", title: "No budget lines yet", description: "Plan this year's budget lines in Budget management to track their actual spend.", ctaLabel: "Add budget line" },
  { id: "cost-trips", module: "Cost", page: "Business trips", path: "/cost", art: "map", title: "No business trips yet", description: "Business trips appear here when they are received from the travel records." },
  { id: "cost-parts", module: "Cost", page: "Spare parts", path: "/cost", art: "note", title: "No spare parts yet", description: "Spare parts appear here when they are received from the parts records." },
  { id: "cost-contracts", module: "Cost", page: "Contracts", path: "/cost", art: "handshake", title: "No contracts yet", description: "Contracts appear here when they are received from CLM." },
  { id: "cost-dashboard", module: "Cost", page: "Dashboard", path: "/cost", art: "charts", title: "No cost figures yet", description: "Budget, spending and charts fill in once the year's budget lines and spend are recorded." },
];

/** Empty states that belong to the given pathname. */
export function emptyStatesForPath(pathname: string): EmptyStateEntry[] {
  const p = pathname.replace(/\/+$/, "") || "/";
  return EMPTY_STATES.filter((e) =>
    e.exact ? p === e.path.replace(/\/+$/, "") || (e.path === "/" && p === "/") : pathname.startsWith(e.path),
  );
}
