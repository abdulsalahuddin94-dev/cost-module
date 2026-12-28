import { createFileRoute } from "@tanstack/react-router";
import { BudgetPage } from "@/components/cost/BudgetPage";

/** PRD 3.3: Add budget opens a dedicated page; `?draft=<id>` continues a saved draft on it. */
export const Route = createFileRoute("/cost/budgets/new")({
  validateSearch: (search: Record<string, unknown>): { draft?: string } => ({
    draft: typeof search.draft === "string" ? search.draft : undefined,
  }),
  head: () => ({ meta: [{ title: "Add budget · Cost Module" }] }),
  component: NewBudgetRoute,
});

function NewBudgetRoute() {
  const { draft } = Route.useSearch();
  return <BudgetPage key={draft ?? "new"} mode="new" draftId={draft} />;
}
