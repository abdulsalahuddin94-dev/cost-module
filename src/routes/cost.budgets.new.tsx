import { createFileRoute } from "@tanstack/react-router";
import { BudgetPage } from "@/components/cost/BudgetPage";

/** PRD 3.3: Add budget opens a dedicated page. */
export const Route = createFileRoute("/cost/budgets/new")({
  head: () => ({ meta: [{ title: "Add budget · Cost Module" }] }),
  component: () => <BudgetPage mode="new" />,
});
