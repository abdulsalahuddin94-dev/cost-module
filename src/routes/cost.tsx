import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

/** One Cost page; its three sub-pages are in-page tabs (Syntro tab menu). */
function CostPage() {
  const { tab = "categories" } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  return (
    <CostProvider>
      <PageHeader title="Cost" />
      <Tabs value={tab} onValueChange={(v) => navigate({ search: { tab: v as Tab } })}>
        <TabsList className="mb-5">
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <TabsTrigger key={t} value={t}>{TABS[t]}</TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="categories"><CategoriesTab /></TabsContent>
        <TabsContent value="management"><ManagementTab /></TabsContent>
        {/* PRD 7: dashboard KPIs and charts are defined in a later requirements phase. */}
        <TabsContent value="dashboard"><EmptyRegion id="cost-dashboard" force>{null}</EmptyRegion></TabsContent>
      </Tabs>
    </CostProvider>
  );
}
