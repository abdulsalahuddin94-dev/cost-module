import { createFileRoute } from "@tanstack/react-router";
import { BudgetPage } from "@/components/cost/BudgetPage";

/** PRD 3.7–3.8: budget details; `?edit=true` opens the same page in edit mode. */
export const Route = createFileRoute("/cost/budgets/$year")({
  validateSearch: (search: Record<string, unknown>): { edit?: boolean } => ({
    edit: search.edit === true || search.edit === "true" ? true : undefined,
  }),
  head: ({ params }) => ({ meta: [{ title: `${params.year} budget · Cost Module` }] }),
  component: BudgetRoute,
});

function BudgetRoute() {
  const { year } = Route.useParams();
  const { edit } = Route.useSearch();
  return <BudgetPage key={`${year}-${edit ? "edit" : "view"}`} mode={edit ? "edit" : "view"} year={Number(year)} />;
}
