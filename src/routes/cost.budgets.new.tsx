import { createFileRoute } from "@tanstack/react-router";
import { BudgetPage } from "@/components/cost/BudgetPage";

/** PRD 3.3: Add budget opens a dedicated page; `?draft=<id>` shows a saved draft, `&edit=true` continues it, `&check=true` marks what stops it from being published. */
export const Route = createFileRoute("/cost/budgets/new")({
  validateSearch: (search: Record<string, unknown>): { draft?: string; edit?: boolean; check?: boolean } => ({
    draft: typeof search.draft === "string" ? search.draft : undefined,
    edit: search.edit === true || search.edit === "true" ? true : undefined,
    check: search.check === true || search.check === "true" ? true : undefined,
  }),
  head: ({ match }) => ({ meta: [{ title: `${match.search.draft ? "Draft budget" : "Add budget"} · Cost Module` }] }),
  component: NewBudgetRoute,
});

function NewBudgetRoute() {
  const { draft, edit, check } = Route.useSearch();
  const viewing = !!draft && !edit;
  return <BudgetPage key={`${draft ?? "new"}-${viewing ? "view" : "edit"}`} mode={viewing ? "view" : "new"} draftId={draft} check={check} />;
}
