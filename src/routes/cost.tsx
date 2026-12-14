import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { CategoriesTab } from "@/components/cost/CategoriesTab";
import { ManagementTab } from "@/components/cost/ManagementTab";
import { EmptyRegion } from "@/lib/empty-preview";
import { CostProvider } from "@/lib/cost-store";

const TABS = { categories: "Cost category", management: "Cost management", dashboard: "Dashboard" } as const;
type Tab = keyof typeof TABS;

export const Route = createFileRoute("/cost")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => ({
    tab: typeof search.tab === "string" && search.tab in TABS ? (search.tab as Tab) : undefined,
  }),
  head: () => ({ meta: [{ title: "Cost · Cost Module" }] }),
  component: CostPage,
});

/** Cost module: its three sub-pages are sidebar sub-items under "Cost" (`?tab=`). */
function CostPage() {
  const { tab = "categories" } = Route.useSearch();
  return (
    <CostProvider>
      <PageHeader title={TABS[tab]} />
      {tab === "categories" && <CategoriesTab />}
      {tab === "management" && <ManagementTab />}
      {/* PRD 7: dashboard KPIs and charts are defined in a later requirements phase. */}
      {tab === "dashboard" && <EmptyRegion id="cost-dashboard" force>{null}</EmptyRegion>}
    </CostProvider>
  );
}
