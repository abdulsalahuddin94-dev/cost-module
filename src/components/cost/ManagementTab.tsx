import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageToolbar, EmptyRow } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TableRowActions } from "@/components/TableRowActions";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { CollapseAllToggle } from "@/components/CollapseAllToggle";
import { Pill } from "@/components/Pill";
import { EmptyRegion } from "@/lib/empty-preview";
import { ChevronDown, ChevronUp, Plus } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { formatDateWithYear } from "@/lib/date-format";
import {
  STATUS_LABEL, TYPE_LABEL, actualOf, budgetFor, categoryPath, categoryType, descendantIds, formatAmount, statistics, statusOf,
  ticketLabel, todayIso, utilizationOf, yearOf, type ActualSpend, type CostLine, type CostStatus,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { toast } from "@/lib/toast";
import { BudgetDialog } from "./BudgetDialog";
import { CostLineDialog } from "./CostLineDialog";
import { SpendDialog } from "./SpendDialog";

const STATUS_TONE: Record<CostStatus, string> = {
  planned: "border-rag-blue/50 bg-rag-blue/10 text-rag-blue",
  "partially-paid": "border-rag-amber/50 bg-rag-amber/10 text-rag-amber",
  paid: "border-rag-green/50 bg-rag-green/10 text-rag-green",
  overdue: "border-rag-red/50 bg-rag-red/10 text-rag-red",
};

const COLS = 9;
const SPEND_GRID = "grid-cols-[minmax(220px,1fr)_180px_150px_108px]";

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
    toast.done("Cost line", "deleted");
    setDeletingLine(null);
  }

  function confirmDeleteSpend() {
    if (!deletingSpend) return;
    update((d) => ({ ...d, spends: d.spends.filter((s) => s.id !== deletingSpend.id) }));
    toast.done("Actual spend", "deleted");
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

  const toggleLine = (id: string, open: boolean) => setExpanded((e) => ({ ...e, [id]: !open }));

  function renderLine(l: CostLine, depth: number): React.ReactNode[] {
    const kids = childrenOf(l.id);
    const spends = data.spends.filter((s) => s.costLineId === l.id).sort((a, b) => a.date.localeCompare(b.date));
    const expandable = kids.length + spends.length > 0;
    const open = expanded[l.id] ?? (filtering && kids.length > 0);
    const { actual, utilization, status } = lineInfo(l);
    const category = data.categories.find((c) => c.id === l.categoryId);
    const type = categoryType(data.categories, l.categoryId);
    const rows: React.ReactNode[] = [
      <StyledTableRow
        key={l.id}
        className={cn("group", expandable && "cursor-pointer")}
        data-state={open ? "selected" : undefined}
        onClick={expandable ? () => toggleLine(l.id, open) : undefined}
      >
        <StyledTableCell onClick={(e) => e.stopPropagation()}>
          {expandable && (
            <Button
              type="button" variant="ghost" size="icon"
              aria-label={open ? "Collapse" : "Expand"}
              aria-expanded={open}
              onClick={() => toggleLine(l.id, open)}
              className="h-7 w-7 rounded-md text-muted-foreground hover:bg-transparent hover:text-muted-foreground"
            >
              {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          )}
        </StyledTableCell>
        <StyledTableCell className="max-w-48">
          <span className="block truncate text-foreground" style={{ paddingLeft: depth * 24 }} title={l.name}>{l.name}</span>
        </StyledTableCell>
        <StyledTableCell className="max-w-40">
          <span className="flex min-w-0 items-center gap-1.5" title={categoryPath(data.categories, l.categoryId)}>
            <span className="truncate font-medium text-foreground">{category?.name ?? "—"}</span>
            <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-xs leading-none", type === "staff" ? "bg-rag-blue/15 text-rag-blue" : "bg-rag-teal/15 text-rag-teal")}>
              {TYPE_LABEL[type]}
            </span>
          </span>
        </StyledTableCell>
        <StyledTableCell className="num-mono text-right">{formatAmount(l.planned)}</StyledTableCell>
        <StyledTableCell className="num-mono text-right">{actual > 0 ? formatAmount(actual) : "—"}</StyledTableCell>
        <StyledTableCell className={cn("num-mono text-right", utilization > 100 ? "text-rag-red" : utilization > 85 ? "text-rag-amber" : "text-rag-green")}>
          {utilization}%
        </StyledTableCell>
        <StyledTableCell className="text-xs">
          {l.linkType === "ticket" ? (
            <span className="inline-flex items-center whitespace-nowrap rounded bg-accent/15 px-1.5 py-0.5 text-xs text-accent" title={ticketLabel(l.ticketId)}>{l.ticketId}</span>
          ) : (
            <span className="inline-flex items-center whitespace-nowrap rounded bg-secondary/40 px-1.5 py-0.5 text-xs text-muted-foreground">Fixed date</span>
          )}
        </StyledTableCell>
        <StyledTableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateWithYear(l.date)}</StyledTableCell>
        <StyledTableCell onClick={(e) => e.stopPropagation()}>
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
                <Plus size={16} />
              </Button>
            }
          />
        </StyledTableCell>
      </StyledTableRow>,
    ];
    if (!open) return rows;
    if (spends.length > 0) {
      rows.push(
        <StyledTableRow key={`${l.id}-spends`} className="border-0 bg-transparent hover:bg-transparent [&>td]:!bg-transparent hover:[&>td]:!bg-transparent">
          <StyledTableCell colSpan={COLS} className="px-4 pb-3 pt-1">
            <div className="ml-4 border-l border-border pl-3" style={{ marginLeft: 16 + depth * 24 }}>
              <div className="overflow-hidden rounded-lg bg-table-header-bg">
                <div className={cn("grid items-center border-b border-border px-5 py-3 text-xs font-medium text-foreground", SPEND_GRID)}>
                  <span>Actual spend</span>
                  <span>Date</span>
                  <span className="text-right">Amount (SAR)</span>
                  <span className="sr-only">Actions</span>
                </div>
                {spends.map((s) => (
                  <div key={s.id} className={cn("group grid items-center px-5 py-3 text-xs text-muted-foreground transition-colors hover:bg-table-row-hover", SPEND_GRID)}>
                    <span className="truncate text-foreground" title={s.name}>{s.name}</span>
                    <span>{formatDateWithYear(s.date)}</span>
                    <span className="num-mono text-right text-foreground">{formatAmount(s.amount)}</span>
                    <span className="flex justify-end">
                      <TableRowActions onEdit={() => setSpendDialog({ line: l, editing: s })} onDelete={() => setDeletingSpend(s)} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </StyledTableCell>
        </StyledTableRow>,
      );
    }
    return [...rows, ...kids.flatMap((k) => renderLine(k, depth + 1))];
  }

  /** Every line on this page that can open (has sub lines or spends). */
  const expandableIds = (() => {
    const out: string[] = [];
    const walk = (l: CostLine) => {
      const kids = childrenOf(l.id);
      if (kids.length + data.spends.filter((s) => s.costLineId === l.id).length > 0) out.push(l.id);
      kids.forEach(walk);
    };
    pager.pageItems.forEach(walk);
    return out;
  })();
  const anyExpanded = expandableIds.some((id) => expanded[id] ?? (filtering && childrenOf(id).length > 0));

  const categoryOptions = data.categories
    .map((c) => ({ value: c.id, label: categoryPath(data.categories, c.id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const monthLabel = new Date(`${today}T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" });

  const yearInfo = yearLines.map((l) => ({ l, ...lineInfo(l) }));
  const overdueAmount = yearInfo.filter((x) => x.status === "overdue").reduce((a, x) => a + Math.max(0, x.l.planned - x.actual), 0);
  const dueLines = yearInfo.filter((x) => x.l.date.slice(0, 7) === today.slice(0, 7) && x.l.planned > x.actual).length;
  const pctOf = (a: number, b: number | null) => (b ? Math.round((a / b) * 100) : 0);
  const kpis: { label: string; value: string; hint: string; tint?: string }[] = [
    { label: "Total budget", value: stats.budget === null ? "—" : formatAmount(stats.budget), hint: stats.budget === null ? `No budget for ${year}` : `SAR · financial year ${year}` },
    { label: "Planned cost", value: formatAmount(stats.planned), hint: `${yearLines.length} ${yearLines.length === 1 ? "line" : "lines"} · ${pctOf(stats.planned, stats.budget)}% of budget` },
    { label: "Spend", value: formatAmount(stats.spend), hint: `Utilization ${pctOf(stats.spend, stats.planned)}%`, tint: "text-accent" },
    { label: "To be paid", value: formatAmount(stats.toBePaid), hint: `SAR ${formatAmount(overdueAmount)} overdue`, tint: overdueAmount > 0 ? "text-rag-amber" : undefined },
    year === currentYear
      ? { label: "Due this month", value: formatAmount(stats.dueThisMonth), hint: `${dueLines} ${dueLines === 1 ? "line" : "lines"} due in ${monthLabel}` }
      : { label: "Due this month", value: "—", hint: "Current year only" },
  ];

  return (
    <div>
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

      <EmptyRegion id="cost-statistics">
        <div className="glass-card mb-5 grid items-stretch p-0 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((c, i) => (
            <div key={c.label} className={cn("flex flex-col justify-center border-border px-5 py-4", i < kpis.length - 1 && "border-b lg:border-b-0 lg:border-r")}>
              <div className="label-eyebrow">{c.label}</div>
              <div className={cn("mt-1 text-2xl font-semibold num-mono", c.tint ?? "text-foreground")}>{c.value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{c.hint}</div>
            </div>
          ))}
        </div>
      </EmptyRegion>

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
                <StyledTableHead className="w-8">
                  <CollapseAllToggle
                    anyExpanded={anyExpanded}
                    disabled={expandableIds.length === 0}
                    onCollapseAll={() => setExpanded(Object.fromEntries(expandableIds.map((id) => [id, false])))}
                    onExpandAll={() => setExpanded(Object.fromEntries(expandableIds.map((id) => [id, true])))}
                  />
                </StyledTableHead>
                <StyledTableHead>Name</StyledTableHead>
                <StyledTableHead>Category</StyledTableHead>
                <StyledTableHead className="text-right">Planned (SAR)</StyledTableHead>
                <StyledTableHead className="text-right">Actual (SAR)</StyledTableHead>
                <StyledTableHead className="text-right">Utilization</StyledTableHead>
                <StyledTableHead>Linked to</StyledTableHead>
                <StyledTableHead>Date</StyledTableHead>
                <StyledTableHead className="text-center">Status</StyledTableHead>
              </StyledTableHeaderRow>
            </StyledTableHeader>
            <StyledTableBody>
              {roots.length === 0 ? <EmptyRow colSpan={COLS} /> : pager.pageItems.flatMap((l) => renderLine(l, 0))}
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
