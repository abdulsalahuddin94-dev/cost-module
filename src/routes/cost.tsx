import { Outlet, createFileRoute } from "@tanstack/react-router";
import { CostProvider } from "@/lib/cost-store";

export const COST_TABS = {
  dashboard: "Dashboard",
  categories: "Cost category",
  budgets: "Budget management",
  management: "Cost management",
  trips: "Business trips",
  parts: "Spare parts",
  contracts: "Contracts",
} as const;
export type CostTab = keyof typeof COST_TABS;

/** Cost module (PRD 1.3): its seven sub-pages are sidebar sub-items under "Cost" (`?tab=`); budgets open their own pages. */
export const Route = createFileRoute("/cost")({
  validateSearch: (search: Record<string, unknown>): { tab?: CostTab; view?: "drafts" } => ({
    tab: typeof search.tab === "string" && search.tab in COST_TABS ? (search.tab as CostTab) : undefined,
    // Drafts tab of Budget management.
    view: search.view === "drafts" ? "drafts" : undefined,
  }),
  component: CostLayout,
});

function CostLayout() {
  return (
    <CostProvider>
      <Outlet />
    </CostProvider>
  );
}
