import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { PageActions } from "@/components/ds/PageActionsSlot";
import { RiyalSign } from "@/components/Riyal";
import { Pill } from "@/components/Pill";
import { TableRowActions } from "@/components/TableRowActions";
import { EmptyRegion } from "@/lib/empty-preview";
import { Plus } from "@/lib/icons";
import { toast } from "@/lib/toast";
import {
  allocatedTotal, draftFromStore, formatAmount, formatCompact, linesInYear, spendInYear, totalBudget, utilizationOf, type Budget,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";

/** Budget management sub-page (PRD 3.2, 3.7, 3.9): one card per annual budget, newest year first. */
export function BudgetsTab() {
  const { data, rows, update } = useCost();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const currentYear = new Date().getFullYear();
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
      contracts: d.contracts.map((c) => (c.lineId && ids.has(c.lineId) ? { ...c, lineId: null } : c)),
    }));
    toast.done("Budget", "deleted");
    setDeleting(null);
  }

  const deletingLines = deleting ? linesInYear(data.lines, deleting.year).length : 0;

  return (
    <div>
      <PageActions>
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
              const current = b.year === currentYear;
              const open = () => navigate({ to: "/cost/budgets/$year", params: { year: String(b.year) } });
              return (
                <div
                  key={b.id}
                  role="link"
                  tabIndex={0}
                  onClick={open}
                  onKeyDown={(e) => e.key === "Enter" && open()}
                  className="glass-card group relative cursor-pointer overflow-hidden p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {/* Current year: primary bar on the top edge, drawn inside so the card content stays aligned. */}
                  {current && <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-primary" />}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="label-eyebrow">Financial year</div>
                      <div className="mt-1 text-2xl font-semibold text-foreground">{b.year}</div>
                    </div>
                    <div className="relative" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      {current && (
                        <Pill
                          label="Current"
                          tone="border-primary/50 bg-primary/10 text-primary"
                          className="absolute right-0 top-1/2 -translate-y-1/2 group-hover:hidden group-focus-within:hidden"
                        />
                      )}
                      <TableRowActions
                        onEdit={() => navigate({ to: "/cost/budgets/$year", params: { year: String(b.year) }, search: { edit: true } })}
                        onDelete={() => setDeleting(b)}
                      />
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-4">
                    {[
                      { label: "Budget", value: total },
                      { label: "Planned", value: planned },
                      { label: "Actual", value: spend },
                    ].map((m) => (
                      <div key={m.label}>
                        <dt className="text-xs text-muted-foreground">{m.label}</dt>
                        <dd className="mt-1 text-base font-semibold num-mono text-foreground" title={formatAmount(m.value)}>
                          <RiyalSign className="mr-1 text-muted-foreground" />{Math.abs(m.value) >= 1e6 ? formatCompact(m.value) : formatAmount(m.value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Utilization</span>
                      <span className="num-mono text-foreground">{utilization}%</span>
                    </div>
                    <Progress value={Math.min(100, utilization)} className="bg-rag-green/20" indicatorClassName="bg-rag-green" aria-label={`Utilization ${utilization}%`} />
                  </div>
                </div>
              );
            })}
          </div>
        </EmptyRegion>
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        tone="danger"
        title={`Delete the ${deleting?.year} budget?`}
        description={
          deletingLines
            ? `Its ${deletingLines} budget line${deletingLines === 1 ? "" : "s"} and their actual spend are deleted too, and linked business trips, spare parts and contracts are unlinked. This can't be undone.`
            : "This budget will be removed. This can't be undone."
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
