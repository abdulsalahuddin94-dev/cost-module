import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { EmptyRegion } from "@/lib/empty-preview";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Dashboard · Cost Module" }] }),
  component: Dashboard,
});

function Dashboard() {
  return (
    <div>
      <PageHeader title="Dashboard" />
      {/* No Cost data model yet: the dashboard shows its empty state until the PRD defines the KPIs. */}
      <EmptyRegion id="dashboard-overview" force>
        {null}
      </EmptyRegion>
    </div>
  );
}
