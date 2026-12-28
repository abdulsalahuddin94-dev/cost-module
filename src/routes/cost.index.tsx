import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { BudgetsTab } from "@/components/cost/BudgetsTab";
import { BusinessTripsTab } from "@/components/cost/BusinessTripsTab";
import { CategoriesTab } from "@/components/cost/CategoriesTab";
import { ContractsTab } from "@/components/cost/ContractsTab";
import { DashboardTab } from "@/components/cost/DashboardTab";
import { ManagementTab } from "@/components/cost/ManagementTab";
import { SparePartsTab } from "@/components/cost/SparePartsTab";
import { COST_TABS } from "./cost";

export const Route = createFileRoute("/cost/")({
  head: () => ({ meta: [{ title: "Cost · Cost Module" }] }),
  component: CostPage,
});

function CostPage() {
  const { tab = "dashboard" } = Route.useSearch();
  return (
    <>
      <PageHeader title={COST_TABS[tab]} />
      {tab === "categories" && <CategoriesTab />}
      {tab === "budgets" && <BudgetsTab />}
      {tab === "management" && <ManagementTab />}
      {tab === "trips" && <BusinessTripsTab />}
      {tab === "parts" && <SparePartsTab />}
      {tab === "contracts" && <ContractsTab />}
      {tab === "dashboard" && <DashboardTab />}
    </>
  );
}
