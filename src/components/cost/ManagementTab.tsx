import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageToolbar, EmptyRow } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TableRowActions } from "@/components/TableRowActions";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { KpiCard } from "@/components/KpiCard";
import { Pill } from "@/components/Pill";
import { EmptyRegion } from "@/lib/empty-preview";
import { DollarSign, Plus, Wallet } from "@/lib/icons";
import { formatDateWithYear } from "@/lib/date-format";
import {
  STATUS_LABEL, actualOf, budgetFor, categoryPath, descendantIds, formatAmount, statistics, statusOf,
  ticketLabel, todayIso, utilizationOf, yearOf, type ActualSpend, type CostLine, type CostStatus,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { notifySuccess } from "@/lib/toast";
import { BudgetDialog } from "./BudgetDialog";
import { CostLineDialog } from "./CostLineDialog";
import { SpendDialog } from "./SpendDialog";
import { TreeCell } from "./TreeCell";

const STATUS_TONE: Record<CostStatus, string> = {
  planned: "border-rag-blue/50 bg-rag-blue/10 text-rag-blue",
  "partially-paid": "border-rag-amber/50 bg-rag-amber/10 text-rag-amber",
  paid: "border-rag-green/50 bg-rag-green/10 text-rag-green",
  overdue: "border-rag-red/50 bg-rag-red/10 text-rag-red",
};

const iconButton = "h-9 w-9 shrink-0 rounded-full border border-border/60 !bg-[var(--btn-secondary-bg)] text-accent-secondary hover:!bg-[var(--btn-secondary-bg-hover)]";

/** Cost management sub-page (PRD 3–6): annual budget, statistics, cost lines and actual spend. */
export function ManagementTab() {
  const { data, update } = useCost();
  const today = todayIso();
  const currentYear = yearOf(today);
  const [year, setYear] = useState(currentYear);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [lineDialog, setLineDialog] = useState<{ open: boolean; editing?: CostLine }>({ open: false });
  const [spendDialog, setSpendDialog] = useState<{ line: CostLine | null; editing?: ActualSpend }>({ line: null });
  const [deletingLine, setDeletingLine] = useState<CostLine | null>(null);
  const [deletingSpend, setDeletingSpend] = useState<ActualSpend | null>(null);

  const yearOptions = useMemo(() => {
    const ys = new Set<number>([currentYear, currentYear + 1]);
    data.budgets.forEach((b) => ys.add(b.year));
    data.lines.forEach((l) => ys.add(yearOf(l.date)));
    return [...ys].sort((a, b) => b - a);
  }, [data, currentYear]);
  const budgetFreeYears = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2].filter((y) => !budgetFor(data.budgets, y));

  const stats = statistics(data, year, today);
  const budget = budgetFor(data.budgets, year);
  const pct = (a: number, b: number | null, of: string) => (b ? `SAR · ${Math.round((a / b) * 100)}% of ${of}` : "SAR");

  const lineInfo = (l: CostLine) => {
    const actual = actualOf(data.spends, l.id);
    return { actual, utilization: utilizationOf(l.planned, actual), status: statusOf(l.planned, actual, l.date, today) };
  };

  const yearLines = data.lines.filter((l) => yearOf(l.date) === year);
  const filtering = Boolean(query.trim()) || categoryFilter.length > 0 || statusFilter.length > 0;

  /* Matches plus their parent lines, so the hierarchy stays readable while filtering. */
  const visibleIds = useMemo(() => {
    const ids = new Set<string>();
    const q = query.trim().toLowerCase();
    for (const l of yearLines) {
      const matches =
        (!q || l.name.toLowerCase().includes(q)) &&
        (categoryFilter.length === 0 || categoryFilter.includes(l.categoryId)) &&
        (statusFilter.length === 0 || statusFilter.includes(statusOf(l.planned, actualOf(data.spends, l.id), l.date, today)));
      if (!matches) continue;
      let cur: CostLine | undefined = l;
      while (cur) {
        ids.add(cur.id);
        cur = cur.parentId ? data.lines.find((x) => x.id === cur!.parentId) : undefined;
      }
    }
    return ids;
  }, [yearLines, data, query, categoryFilter, statusFilter, today]);

  const childrenOf = (id: string | null) =>
    data.lines
      .filter((l) => l.parentId === id && visibleIds.has(l.id))
      .sort((a, b) => a.date.localeCompare(b.date));
  // A line whose parent is outside the visible set (e.g. another year) shows as a main line.
  const roots = data.lines
    .filter((l) => visibleIds.has(l.id) && (!l.parentId || !visibleIds.has(l.parentId)))
    .sort((a, b) => a.date.localeCompare(b.date));
  const pager = usePagination(roots);

  function confirmDeleteLine() {
    if (!deletingLine) return;
    const ids = new Set([deletingLine.id, ...descendantIds(data.lines, deletingLine.id)]);
    update((d) => ({ ...d, lines: d.lines.filter((l) => !ids.has(l.id)), spends: d.spends.filter((s) => !ids.has(s.costLineId)) }));
    notifySuccess("Cost line deleted", `"${deletingLine.name}" is removed.`);
    setDeletingLine(null);
  }

  function confirmDeleteSpend() {
    if (!deletingSpend) return;
    update((d) => ({ ...d, spends: d.spends.filter((s) => s.id !== deletingSpend.id) }));
    notifySuccess("Actual spend deleted", `"${deletingSpend.name}" is removed.`);
    setDeletingSpend(null);
  }

  const deleteSummary = (() => {
    if (!deletingLine) return "";
    const ids = [deletingLine.id, ...descendantIds(data.lines, deletingLine.id)];
    const subLines = ids.length - 1;
    const spends = data.spends.filter((s) => ids.includes(s.costLineId)).length;
    const parts = [
      subLines ? `${subLines} sub cost line${subLines === 1 ? "" : "s"}` : "",
      spends ? `${spends} actual spend record${spends === 1 ? "" : "s"}` : "",
    ].filter(Boolean);
    return parts.length ? `Its ${parts.join(" and ")} will be deleted too. This can't be undone.` : "This cost line will be removed. This can't be undone.";
  })();

  function renderLine(l: CostLine, depth: number): React.ReactNode[] {
    const kids = childrenOf(l.id);
    const spends = data.spends.filter((s) => s.costLineId === l.id).sort((a, b) => a.date.localeCompare(b.date));
    const open = expanded[l.id] ?? (filtering && kids.length > 0);
    const { actual, utilization, status } = lineInfo(l);
    const rows: React.ReactNode[] = [
      <StyledTableRow key={l.id} className="group">
        <StyledTableCell className="max-w-60">
          <TreeCell depth={depth} expandable={kids.length + spends.length > 0} expanded={open} onToggle={() => setExpanded((e) => ({ ...e, [l.id]: !open }))}>
            <span className={depth === 0 ? "font-medium text-foreground" : "text-foreground"} title={l.name}>{l.name}</span>
          </TreeCell>
        </StyledTableCell>
        <StyledTableCell className="max-w-36">
          <span className="block truncate text-muted-foreground" title={categoryPath(data.categories, l.categoryId)}>
            {data.categories.find((c) => c.id === l.categoryId)?.name ?? "—"}
          </span>
        </StyledTableCell>
        <StyledTableCell className="num-mono text-right">{formatAmount(l.planned)}</StyledTableCell>
        <StyledTableCell className="num-mono text-right">{formatAmount(actual)}</StyledTableCell>
        <StyledTableCell>
          <div className="flex w-24 items-center gap-2">
            <Progress value={Math.min(100, utilization)} className="h-1.5 flex-1" />
            <span className="num-mono w-10 text-right text-xs text-muted-foreground">{utilization}%</span>
          </div>
        </StyledTableCell>
        <StyledTableCell className="max-w-28">
          <span className="block truncate text-muted-foreground" title={l.linkType === "ticket" ? ticketLabel(l.ticketId) : undefined}>
            {l.linkType === "ticket" ? l.ticketId : "Fixed date"}
          </span>
        </StyledTableCell>
        <StyledTableCell className="whitespace-nowrap">{formatDateWithYear(l.date)}</StyledTableCell>
        <StyledTableCell>
          <TableRowActions
            statusNode={<Pill label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />}
            onEdit={() => setLineDialog({ open: true, editing: l })}
            onDelete={() => setDeletingLine(l)}
            extraActions={
              <Button
                type="button"
                size="icon"
                variant="secondary"
                data-ds-size="auto"
                aria-label="Add actual spend"
                title="Add actual spend"
                disabled={status === "paid"}
                onClick={() => setSpendDialog({ line: l })}
                className={iconButton}
              >
                <DollarSign size={16} />
              </Button>
            }
          />
        </StyledTableCell>
      </StyledTableRow>,
    ];
    if (!open) return rows;
    for (const s of spends) {
      rows.push(
        <StyledTableRow key={s.id} className="group bg-transparent">
          <StyledTableCell className="max-w-60">
            <TreeCell depth={depth + 1} expandable={false} expanded={false} onToggle={() => {}}>
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground" title={s.name}>
                <Wallet className="h-4 w-4 shrink-0" />
                <span className="truncate">{s.name}</span>
              </span>
            </TreeCell>
          </StyledTableCell>
          <StyledTableCell className="text-xs text-muted-foreground">Actual spend</StyledTableCell>
          <StyledTableCell />
          <StyledTableCell className="num-mono text-right">{formatAmount(s.amount)}</StyledTableCell>
          <StyledTableCell />
          <StyledTableCell />
          <StyledTableCell className="whitespace-nowrap">{formatDateWithYear(s.date)}</StyledTableCell>
          <StyledTableCell>
            <TableRowActions statusNode={<span />} onEdit={() => setSpendDialog({ line: l, editing: s })} onDelete={() => setDeletingSpend(s)} />
          </StyledTableCell>
        </StyledTableRow>,
      );
    }
    return [...rows, ...kids.flatMap((k) => renderLine(k, depth + 1))];
  }

  const categoryOptions = data.categories
    .map((c) => ({ value: c.id, label: categoryPath(data.categories, c.id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const monthLabel = new Date(`${today}T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <div>
      <EmptyRegion id="cost-statistics">
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <KpiCard
            label="Total budget"
            value={stats.budget === null ? "—" : formatAmount(stats.budget)}
            sub={stats.budget === null ? `No budget for ${year}` : `SAR · financial year ${year}`}
          />
          <KpiCard label="Planned cost" value={formatAmount(stats.planned)} sub={pct(stats.planned, stats.budget, "budget")} />
          <KpiCard label="Spend" value={formatAmount(stats.spend)} accent="green" sub={pct(stats.spend, stats.planned, "planned")} />
          <KpiCard label="To be paid" value={formatAmount(stats.toBePaid)} accent="amber" sub="SAR · planned minus spend" />
          <KpiCard
            label="Due this month"
            value={year === currentYear ? formatAmount(stats.dueThisMonth) : "—"}
            accent={year === currentYear && stats.dueThisMonth > 0 ? "red" : undefined}
            sub={year === currentYear ? `SAR · ${monthLabel}` : "Current year only"}
          />
        </div>
      </EmptyRegion>

      <PageToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search by cost line name"
        filterGroups={[
          { key: "category", label: "Category", mode: "multi", value: categoryFilter, onChange: setCategoryFilter, options: categoryOptions, searchable: true },
          { key: "costStatus", label: "Status", mode: "multi", value: statusFilter, onChange: setStatusFilter, options: (Object.keys(STATUS_LABEL) as CostStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
        ]}
        cta={
          <>
            <Button variant="secondary" onClick={() => setBudgetOpen(true)} disabled={budgetFreeYears.length === 0}>
              <Plus className="h-4 w-4" />
              Add budget
            </Button>
            <Button onClick={() => setLineDialog({ open: true })}>
              <Plus className="h-4 w-4" />
              Add a cost line
            </Button>
          </>
        }
        trailing={
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Financial year</span>
            <div className="w-28">
              <Select value={String(year)} onValueChange={(v) => { setYear(Number(v)); setExpanded({}); }} searchable={false}>
                <SelectTrigger aria-label="Financial year"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        }
      />

      {!budget && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rag-amber/40 bg-rag-amber/10 px-4 py-3 text-sm text-foreground">
          <span>There is no budget for {year}. Add one before planning cost lines for this year.</span>
          {budgetFreeYears.includes(year) && (
            <Button variant="secondary" size="sm" onClick={() => setBudgetOpen(true)}>Add {year} budget</Button>
          )}
        </div>
      )}

      {yearLines.length === 0 ? (
        <EmptyRegion id="cost-lines" force>{null}</EmptyRegion>
      ) : (
        <EmptyRegion id="cost-lines">
          <StyledTable>
            <StyledTableHeader>
              <StyledTableHeaderRow>
                <StyledTableHead>Name</StyledTableHead>
                <StyledTableHead>Category</StyledTableHead>
                <StyledTableHead className="text-right">Planned (SAR)</StyledTableHead>
                <StyledTableHead className="text-right">Actual (SAR)</StyledTableHead>
                <StyledTableHead>Utilization</StyledTableHead>
                <StyledTableHead>Linked to</StyledTableHead>
                <StyledTableHead>Date</StyledTableHead>
                <StyledTableHead className="text-center">Status</StyledTableHead>
              </StyledTableHeaderRow>
            </StyledTableHeader>
            <StyledTableBody>
              {roots.length === 0 ? <EmptyRow colSpan={8} /> : pager.pageItems.flatMap((l) => renderLine(l, 0))}
            </StyledTableBody>
          </StyledTable>
          <TablePagination {...pager} itemLabel="main cost lines" demoPages={0} className="mt-4" />
        </EmptyRegion>
      )}

      <BudgetDialog open={budgetOpen} onOpenChange={setBudgetOpen} years={budgetFreeYears} defaultYear={year} onSaved={setYear} />
      <CostLineDialog open={lineDialog.open} onOpenChange={(o) => setLineDialog((d) => ({ ...d, open: o }))} editing={lineDialog.editing} />
      <SpendDialog line={spendDialog.line} editing={spendDialog.editing} onClose={() => setSpendDialog({ line: null })} />

      <ConfirmDialog
        open={!!deletingLine}
        onOpenChange={(o) => !o && setDeletingLine(null)}
        tone="danger"
        title={`Delete "${deletingLine?.name}"?`}
        description={deleteSummary}
        confirmLabel="Delete"
        onConfirm={confirmDeleteLine}
      />
      <ConfirmDialog
        open={!!deletingSpend}
        onOpenChange={(o) => !o && setDeletingSpend(null)}
        tone="danger"
        title={`Delete "${deletingSpend?.name}"?`}
        description="The actual amount, utilization and status of its cost line are recalculated. This can't be undone."
        confirmLabel="Delete"
        onConfirm={confirmDeleteSpend}
      />
    </div>
  );
}
