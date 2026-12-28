import { useState, type ReactNode } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageActions } from "@/components/ds/PageActionsSlot";
import { RiyalSign } from "@/components/Riyal";
import { Pill } from "@/components/Pill";
import { TableRowActions } from "@/components/TableRowActions";
import { EmptyRegion } from "@/lib/empty-preview";
import { formatDateWithYear } from "@/lib/date-format";
import { Plus } from "@/lib/icons";
import { toast } from "@/lib/toast";
import {
  allocatedTotal, draftFromStore, formatAmount, formatCompact, linesInYear, spendInYear, totalBudget, utilizationOf, type Budget, type SavedDraft,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";

type Metric = { label: string; value: number; money?: boolean };

/** Card of one budget, active or draft. The pill gives its place to the row actions on hover. */
function BudgetCard({ year, highlighted, pill, metrics, footer, onOpen, onEdit, onDelete }: {
  year: number | null;
  /** Current year: primary bar on the top edge. */
  highlighted?: boolean;
  pill?: { label: string; tone: string };
  metrics: Metric[];
  footer: ReactNode;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === "Enter" && onOpen()}
      className="glass-card group relative cursor-pointer overflow-hidden p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {/* Drawn inside so the card content stays aligned. */}
      {highlighted && <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-primary" />}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="label-eyebrow">Financial year</div>
          <div className={year ? "mt-1 text-2xl font-semibold text-foreground" : "mt-1 text-2xl font-semibold text-muted-foreground"}>{year ?? "Not selected"}</div>
        </div>
        <div className="relative" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          {pill && (
            <Pill
              label={pill.label}
              tone={pill.tone}
              className="absolute right-0 top-1/2 -translate-y-1/2 group-hover:hidden group-focus-within:hidden"
            />
          )}
          <TableRowActions onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-4">
        {metrics.map(({ label, value, money = true }) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-base font-semibold num-mono text-foreground" title={formatAmount(value)}>
              {money && <RiyalSign className="mr-1 text-muted-foreground" />}{Math.abs(value) >= 1e6 ? formatCompact(value) : formatAmount(value)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">{footer}</div>
    </div>
  );
}

/** Budget management sub-page (PRD 3.2, 3.7, 3.9): one card per annual budget, newest year first; budgets saved as draft have their own tab. */
export function BudgetsTab() {
  const { data, rows, update } = useCost();
  const navigate = useNavigate();
  const { view } = useSearch({ from: "/cost" });
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [deletingDraft, setDeletingDraft] = useState<SavedDraft | null>(null);
  const currentYear = new Date().getFullYear();
  const budgets = [...data.budgets].sort((a, b) => b.year - a.year);
  // Drafts without a year yet come first.
  const drafts = [...data.drafts].sort((a, b) => (b.year ?? Infinity) - (a.year ?? Infinity));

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

  function confirmDeleteDraft() {
    if (!deletingDraft) return;
    update((d) => ({ ...d, drafts: d.drafts.filter((x) => x.id !== deletingDraft.id) }));
    toast.done("Budget draft", "deleted");
    setDeletingDraft(null);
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

      <Tabs
        value={view ?? "active"}
        onValueChange={(v) => navigate({ to: "/cost", search: { tab: "budgets", view: v === "drafts" ? "drafts" : undefined }, replace: true })}
      >
        <TabsList>
          <TabsTrigger value="active">Active ({budgets.length})</TabsTrigger>
          <TabsTrigger value="drafts">Drafts ({drafts.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-5">
          <EmptyRegion id="cost-budgets" force={budgets.length === 0} onCta={addBudget}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {budgets.map((b) => {
                const draft = draftFromStore(data, b.year)!;
                const total = totalBudget(data.categories, draft);
                const spend = spendInYear(data, rows, b.year);
                const utilization = utilizationOf(total, spend);
                const current = b.year === currentYear;
                const params = { year: String(b.year) };
                return (
                  <BudgetCard
                    key={b.id}
                    year={b.year}
                    highlighted={current}
                    pill={current ? { label: "Current", tone: "border-primary/50 bg-primary/10 text-primary" } : undefined}
                    metrics={[
                      { label: "Budget", value: total },
                      { label: "Planned", value: allocatedTotal(data.categories, draft) },
                      { label: "Actual", value: spend },
                    ]}
                    footer={
                      <>
                        <div className="mb-1.5 flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Utilization</span>
                          <span className="num-mono text-foreground">{utilization}%</span>
                        </div>
                        <Progress value={Math.min(100, utilization)} className="bg-rag-green/20" indicatorClassName="bg-rag-green" aria-label={`Utilization ${utilization}%`} />
                      </>
                    }
                    onOpen={() => navigate({ to: "/cost/budgets/$year", params })}
                    onEdit={() => navigate({ to: "/cost/budgets/$year", params, search: { edit: true } })}
                    onDelete={() => setDeleting(b)}
                  />
                );
              })}
            </div>
          </EmptyRegion>
        </TabsContent>

        <TabsContent value="drafts" className="mt-5">
          <EmptyRegion id="cost-budget-drafts" force={drafts.length === 0}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {drafts.map((d) => {
                const open = () => navigate({ to: "/cost/budgets/new", search: { draft: d.id } });
                return (
                  <BudgetCard
                    key={d.id}
                    year={d.year}
                    pill={{ label: "Draft", tone: "border-rag-blue/60 bg-rag-blue/10 text-rag-blue" }}
                    metrics={[
                      { label: "Budget", value: totalBudget(data.categories, d) },
                      { label: "Planned", value: allocatedTotal(data.categories, d) },
                      { label: "Budget lines", value: d.lines.length, money: false },
                    ]}
                    footer={<p className="text-xs text-muted-foreground">Last saved {formatDateWithYear(d.savedAt)}</p>}
                    onOpen={open}
                    onEdit={open}
                    onDelete={() => setDeletingDraft(d)}
                  />
                );
              })}
            </div>
          </EmptyRegion>
        </TabsContent>
      </Tabs>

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
      <ConfirmDialog
        open={!!deletingDraft}
        onOpenChange={(o) => !o && setDeletingDraft(null)}
        tone="danger"
        title={deletingDraft?.year ? `Delete the ${deletingDraft.year} draft budget?` : "Delete this draft budget?"}
        description="Everything entered in this draft will be removed. This can't be undone."
        confirmLabel="Delete"
        onConfirm={confirmDeleteDraft}
      />
    </div>
  );
}
