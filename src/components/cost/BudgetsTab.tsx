import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { PageActions } from "@/components/ds/PageActionsSlot";
import { Money } from "@/components/Riyal";
import { TableRowActions } from "@/components/TableRowActions";
import { EmptyRegion } from "@/lib/empty-preview";
import { Plus } from "@/lib/icons";
import { toast } from "@/lib/toast";
import {
  allocatedTotal, draftFromStore, linesInYear, spendInYear, totalBudget, utilizationOf, type Budget, type BudgetLine,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { BudgetLineDialog } from "./BudgetLineDialog";

/** Budget management sub-page (PRD 3.2, 3.7, 3.9): one card per annual budget, newest year first. */
export function BudgetsTab() {
  const { data, rows, update } = useCost();
  const navigate = useNavigate();
  const [lineOpen, setLineOpen] = useState(false);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const budgets = [...data.budgets].sort((a, b) => b.year - a.year);

  const addBudget = () => navigate({ to: "/cost/budgets/new" });

  function confirmDelete() {
    if (!deleting) return;
    const ids = new Set(linesInYear(data.lines, deleting.year).map((l) => l.id));
    update((d) => ({
      ...d,
      budgets: d.budgets.filter((b) => b.id !== deleting.id),
      lines: d.lines.filter((l) => !ids.has(l.id)),
      spends: d.spends.filter((s) => !ids.has(s.lineId)),
      trips: d.trips.map((t) => (t.lineId && ids.has(t.lineId) ? { ...t, lineId: null } : t)),
      parts: d.parts.map((p) => (p.lineId && ids.has(p.lineId) ? { ...p, lineId: null } : p)),
    }));
    toast.done("Budget", "deleted");
    setDeleting(null);
  }

  const saveLine = (line: BudgetLine) => {
    update((d) => ({ ...d, lines: [...d.lines, line] }));
    toast.done("Budget line", "added");
  };

  const deletingLines = deleting ? linesInYear(data.lines, deleting.year).length : 0;

  return (
    <div>
      <PageActions>
        <Button variant="outline" onClick={() => setLineOpen(true)} disabled={budgets.length === 0}>
          <Plus className="h-5 w-5" />
          Add budget line
        </Button>
        <Button onClick={addBudget}>
          <Plus className="h-4 w-4" />
          Add budget
        </Button>
      </PageActions>

      {budgets.length === 0 ? (
        <EmptyRegion id="cost-budgets" force>{null}</EmptyRegion>
      ) : (
        <EmptyRegion id="cost-budgets">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {budgets.map((b) => {
              const draft = draftFromStore(data, b.year)!;
              const total = totalBudget(data.categories, draft);
              const planned = allocatedTotal(data.categories, draft);
              const spend = spendInYear(data, rows, b.year);
              const utilization = utilizationOf(total, spend);
              const open = () => navigate({ to: "/cost/budgets/$year", params: { year: String(b.year) } });
              return (
                <div
                  key={b.id}
                  role="link"
                  tabIndex={0}
                  onClick={open}
                  onKeyDown={(e) => e.key === "Enter" && open()}
                  className="glass-card group cursor-pointer p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="label-eyebrow">Financial year</div>
                      <div className="mt-1 text-2xl font-semibold text-foreground">{b.year}</div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <TableRowActions
                        onEdit={() => navigate({ to: "/cost/budgets/$year", params: { year: String(b.year) }, search: { edit: true } })}
                        onDelete={() => setDeleting(b)}
                      />
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <dt className="text-xs text-muted-foreground">Budget</dt>
                      <dd className="mt-1 text-base font-semibold num-mono text-foreground"><Money value={total} signClassName="text-muted-foreground" /></dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Planned</dt>
                      <dd className="mt-1 text-base font-semibold num-mono text-foreground"><Money value={planned} signClassName="text-muted-foreground" /></dd>
                    </div>
                  </dl>
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Utilization</span>
                      <span className="num-mono text-foreground">{utilization}%</span>
                    </div>
                    <Progress value={Math.min(100, utilization)} aria-label={`Utilization ${utilization}%`} />
                  </div>
                </div>
              );
            })}
          </div>
        </EmptyRegion>
      )}

      <BudgetLineDialog
        open={lineOpen}
        onOpenChange={setLineOpen}
        years={budgets.map((b) => b.year)}
        onSave={saveLine}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        tone="danger"
        title={`Delete the ${deleting?.year} budget?`}
        description={
          deletingLines
            ? `Its ${deletingLines} budget line${deletingLines === 1 ? "" : "s"} and their actual spend are deleted too, and linked business trips and spare parts are unlinked. This can't be undone.`
            : "This budget will be removed. This can't be undone."
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
