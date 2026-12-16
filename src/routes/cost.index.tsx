import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { BudgetsTab } from "@/components/cost/BudgetsTab";
import { BusinessTripsTab } from "@/components/cost/BusinessTripsTab";
import { CategoriesTab } from "@/components/cost/CategoriesTab";
import { ManagementTab } from "@/components/cost/ManagementTab";
import { SparePartsTab } from "@/components/cost/SparePartsTab";
import { EmptyRegion } from "@/lib/empty-preview";
import { COST_TABS } from "./cost";

export const Route = createFileRoute("/cost/")({
  head: () => ({ meta: [{ title: "Cost · Cost Module" }] }),
  component: CostPage,
});

function CostPage() {
  const { tab = "categories" } = Route.useSearch();
  return (
    <>
      <PageHeader title={COST_TABS[tab]} />
      {tab === "categories" && <CategoriesTab />}
      {tab === "budgets" && <BudgetsTab />}
      {tab === "management" && <ManagementTab />}
      {tab === "trips" && <BusinessTripsTab />}
      {tab === "parts" && <SparePartsTab />}
      {/* PRD 10: dashboard requirements are defined separately. */}
      {tab === "dashboard" && <EmptyRegion id="cost-dashboard" force>{null}</EmptyRegion>}
    </>
  );
}
