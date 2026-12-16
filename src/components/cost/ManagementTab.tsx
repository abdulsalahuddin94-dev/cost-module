import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PageToolbar, EmptyRow } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TableRowActions } from "@/components/TableRowActions";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { CollapseAllToggle } from "@/components/CollapseAllToggle";
import { Pill } from "@/components/Pill";
import { RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { ChevronDown, ChevronUp, Lock, Plus } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { formatDateWithYear } from "@/lib/date-format";
import {
  SOURCE_LABEL, STATUS_LABEL, TYPE_LABEL, TYPE_TONE, actualOf, budgetFor, categoryPath, categoryType, draftFromStore,
  formatAmount, linesInYear, spendsOf, statistics, statusOf, todayIso, utilizationOf, yearOf,
  type ActualSpend, type BudgetLine, type CategoryType, type CostStatus, type SpendRow,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { toast } from "@/lib/toast";
import { BudgetLineDialog } from "./BudgetLineDialog";
import { CapexOpexChart } from "./CapexOpexChart";
import { FinancialStatistics } from "./FinancialStatistics";
import { RowIconAction } from "./RowIconAction";
import { SpendDialog } from "./SpendDialog";

const STATUS_TONE: Record<CostStatus, string> = {
  planned: "border-rag-blue/50 bg-rag-blue/10 text-rag-blue",
  "partially-utilized": "border-rag-amber/50 bg-rag-amber/10 text-rag-amber",
  utilized: "border-rag-green/50 bg-rag-green/10 text-rag-green",
  overdue: "border-rag-red/50 bg-rag-red/10 text-rag-red",
};

const COLS = 8;
const SPEND_GRID = "grid-cols-[minmax(220px,1fr)_120px_180px_150px_108px]";

/** Cost management sub-page (PRD 4, 5, 9): budget lines of a financial year, their actual spend and statistics. */
export function ManagementTab() {
  const { data, rows, update } = useCost();
  const navigate = useNavigate();
  const today = todayIso();
  const currentYear = yearOf(today);
  const [year, setYear] = useState(currentYear);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [lineDialog, setLineDialog] = useState<BudgetLine | null>(null);
  const [spendDialog, setSpendDialog] = useState<{ open: boolean; line?: BudgetLine; editing?: ActualSpend }>({ open: false });
  const [deletingLine, setDeletingLine] = useState<BudgetLine | null>(null);
  const [deletingSpend, setDeletingSpend] = useState<ActualSpend | null>(null);

  // BR-17: the filter lists only years with a budget; the current year is the default (BR-16).
  const yearOptions = [...new Set(data.budgets.map((b) => b.year))].sort((a, b) => b - a);
  const budget = budgetFor(data.budgets, year);
  const stats = statistics(data, year, today);
  const yearLines = linesInYear(data.lines, year);

  const lineInfo = (l: BudgetLine) => {
    const actual = actualOf(rows, l.id);
    return { actual, utilization: utilizationOf(l.planned, actual), status: statusOf(l.planned, actual, l.date, today) };
  };

  /* Budget lines grouped under their categories (PRD 4.3), filtered. */
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = yearLines.filter((l) =>
      (!q || l.name.toLowerCase().includes(q)) &&
      (categoryFilter.length === 0 || categoryFilter.includes(l.categoryId)) &&
      (typeFilter === "all" || categoryType(data.categories, l.categoryId) === typeFilter) &&
      (statusFilter.length === 0 || statusFilter.includes(statusOf(l.planned, actualOf(rows, l.id), l.date, today))));
    const byCategory = new Map<string, BudgetLine[]>();
    for (const l of visible) byCategory.set(l.categoryId, [...(byCategory.get(l.categoryId) ?? []), l]);
    return [...byCategory.entries()]
      .map(([categoryId, lines]) => ({ categoryId, path: categoryPath(data.categories, categoryId), lines: lines.sort((a, b) => a.date.localeCompare(b.date)) }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [yearLines, data.categories, rows, query, categoryFilter, typeFilter, statusFilter, today]);
  const pager = usePagination(groups);

  function confirmDeleteLine() {
    if (!deletingLine) return;
    const id = deletingLine.id;
    update((d) => ({
      ...d,
      lines: d.lines.filter((l) => l.id !== id),
      spends: d.spends.filter((s) => s.lineId !== id),
      trips: d.trips.map((t) => (t.lineId === id ? { ...t, lineId: null } : t)),
      parts: d.parts.map((p) => (p.lineId === id ? { ...p, lineId: null } : p)),
    }));
    toast.done("Budget line", "deleted");
    setDeletingLine(null);
  }

  function confirmDeleteSpend() {
    if (!deletingSpend) return;
    update((d) => ({ ...d, spends: d.spends.filter((s) => s.id !== deletingSpend.id) }));
    toast.done("Actual spend", "deleted");
    setDeletingSpend(null);
  }

  const toggleLine = (id: string, open: boolean) => setExpanded((e) => ({ ...e, [id]: !open }));
  const manualSpend = (s: SpendRow) => data.spends.find((x) => x.id === s.id);

  function renderLine(l: BudgetLine): React.ReactNode[] {
    const spends = spendsOf(rows, l.id);
    const expandable = spends.length > 0;
    const open = expanded[l.id] ?? false;
    const { actual, utilization, status } = lineInfo(l);
    const category = data.categories.find((c) => c.id === l.categoryId);
    const type = categoryType(data.categories, l.categoryId);
    const out: React.ReactNode[] = [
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
        <StyledTableCell className="max-w-56">
          <span className="block truncate text-foreground" title={l.name}>{l.name}</span>
        </StyledTableCell>
        <StyledTableCell className="max-w-48">
          <span className="flex min-w-0 items-center gap-1.5" title={categoryPath(data.categories, l.categoryId)}>
            <span className="line-clamp-2 min-w-0 font-medium leading-tight text-foreground">{category?.name ?? "—"}</span>
            <Pill label={TYPE_LABEL[type]} tone={TYPE_TONE[type]} className="shrink-0" />
          </span>
        </StyledTableCell>
        <StyledTableCell className="num-mono text-right">{formatAmount(l.planned)}</StyledTableCell>
        <StyledTableCell className="num-mono text-right">{actual > 0 ? formatAmount(actual) : "—"}</StyledTableCell>
        <StyledTableCell className="num-mono text-right text-foreground">{utilization}%</StyledTableCell>
        <StyledTableCell className="whitespace-nowrap text-xs text-muted-foreground">{formatDateWithYear(l.date)}</StyledTableCell>
        <StyledTableCell onClick={(e) => e.stopPropagation()}>
          <TableRowActions
            statusNode={<Pill label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} />}
            onEdit={() => setLineDialog(l)}
            onDelete={() => setDeletingLine(l)}
            extraActions={
              <RowIconAction label="Add actual spend" disabled={status === "utilized"} onClick={() => setSpendDialog({ open: true, line: l })} />
            }
          />
        </StyledTableCell>
      </StyledTableRow>,
    ];
    if (!open || spends.length === 0) return out;
    out.push(
      <StyledTableRow key={`${l.id}-spends`} className="border-0 bg-transparent hover:bg-transparent [&>td]:!bg-transparent hover:[&>td]:!bg-transparent">
        <StyledTableCell colSpan={COLS} className="px-4 pb-3 pt-1">
          <div className="ml-4 border-l border-border pl-3">
            <div className="overflow-hidden rounded-lg bg-table-header-bg">
              <div className={cn("grid items-center border-b border-border px-5 py-3 text-xs font-medium text-foreground", SPEND_GRID)}>
                <span>Name of actual spend</span>
                <span>Source</span>
                <span>Date</span>
                <span className="text-right">Amount (<RiyalSign />)</span>
                <span className="sr-only">Actions</span>
              </div>
              {spends.map((s) => {
                const manual = manualSpend(s);
                return (
                  <div key={s.id} className={cn("group grid items-center px-5 py-3 text-xs text-muted-foreground transition-colors hover:bg-table-row-hover", SPEND_GRID)}>
                    <span className="truncate text-foreground" title={s.name}>{s.name}</span>
                    <span>{SOURCE_LABEL[s.source]}</span>
                    <span>{formatDateWithYear(s.date)}</span>
                    <span className="num-mono text-right text-foreground">{formatAmount(s.amount)}</span>
                    <span className="flex justify-end">
                      {manual ? (
                        <TableRowActions onEdit={() => setSpendDialog({ open: true, line: l, editing: manual })} onDelete={() => setDeletingSpend(manual)} />
                      ) : (
                        // BR-22: records from business trips / spare parts are managed in their own section.
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex h-9 w-9 items-center justify-center text-muted-foreground" aria-label={`Managed in ${s.source === "trip" ? "Business trips" : "Spare parts"}`}>
                              <Lock className="h-4 w-4" />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>Managed in {s.source === "trip" ? "Business trips" : "Spare parts"}</TooltipContent>
                        </Tooltip>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </StyledTableCell>
      </StyledTableRow>,
    );
    return out;
  }

  function renderGroup(g: (typeof groups)[number]): React.ReactNode[] {
    const planned = g.lines.reduce((a, l) => a + l.planned, 0);
    return [
      <StyledTableRow key={`group-${g.categoryId}`} className="hover:bg-table-row-bg">
        <StyledTableCell colSpan={COLS} className="py-2">
          <span className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-foreground">{g.path}</span>
            <span className="text-muted-foreground">· {g.lines.length} budget line{g.lines.length === 1 ? "" : "s"} · Planned <RiyalSign /> {formatAmount(planned)}</span>
          </span>
        </StyledTableCell>
      </StyledTableRow>,
      ...g.lines.flatMap(renderLine),
    ];
  }

  const expandableIds = pager.pageItems.flatMap((g) => g.lines).filter((l) => spendsOf(rows, l.id).length > 0).map((l) => l.id);
  const anyExpanded = expandableIds.some((id) => expanded[id]);

  const categoryOptions = [...new Set(yearLines.map((l) => l.categoryId))]
    .map((id) => ({ value: id, label: categoryPath(data.categories, id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const monthLabel = new Date(`${today}T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" });
  const editingDraft = lineDialog ? draftFromStore(data, yearOf(lineDialog.date)) : null;

  return (
    <div>
      <PageToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search by budget line name"
        filterGroups={[
          { key: "category", label: "Category", mode: "multi", value: categoryFilter, onChange: setCategoryFilter, options: categoryOptions, searchable: true },
          { key: "type", label: "Type", value: typeFilter, onChange: setTypeFilter, options: [{ value: "all", label: "All types" }, ...(Object.keys(TYPE_LABEL) as CategoryType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))] },
          { key: "costStatus", label: "Status", mode: "multi", value: statusFilter, onChange: setStatusFilter, options: (Object.keys(STATUS_LABEL) as CostStatus[]).map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
        ]}
        cta={
          <Button onClick={() => setSpendDialog({ open: true })} disabled={yearLines.length === 0}>
            <Plus className="h-4 w-4" />
            Add actual spend
          </Button>
        }
        trailing={
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Financial year</span>
            <div className="w-28">
              <Select value={String(year)} displayValue={String(year)} onValueChange={(v) => { setYear(Number(v)); setExpanded({}); }} searchable={false}>
                <SelectTrigger aria-label="Financial year"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        }
      />

      {!budget ? (
        <EmptyRegion id="cost-no-budget" force onCta={() => navigate({ to: "/cost/budgets/new" })}>{null}</EmptyRegion>
      ) : (
        <>
          <FinancialStatistics stats={stats} year={year} isCurrentYear={year === currentYear} monthLabel={monthLabel} />
          <CapexOpexChart byType={stats.byType} year={year} />

          {yearLines.length === 0 ? (
            <EmptyRegion id="cost-lines" force onCta={() => navigate({ to: "/cost/budgets/$year", params: { year: String(year) } })}>{null}</EmptyRegion>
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
                    <StyledTableHead>Category / type</StyledTableHead>
                    <StyledTableHead className="text-right">Planned (<RiyalSign />)</StyledTableHead>
                    <StyledTableHead className="text-right">Actual (<RiyalSign />)</StyledTableHead>
                    <StyledTableHead className="text-right">Utilization</StyledTableHead>
                    <StyledTableHead>Date</StyledTableHead>
                    <StyledTableHead className="text-center">Status</StyledTableHead>
                  </StyledTableHeaderRow>
                </StyledTableHeader>
                <StyledTableBody>
                  {groups.length === 0 ? <EmptyRow colSpan={COLS} /> : pager.pageItems.flatMap(renderGroup)}
                </StyledTableBody>
              </StyledTable>
              <TablePagination {...pager} itemLabel="categories" demoPages={0} className="mt-4" />
            </EmptyRegion>
          )}
        </>
      )}

      {editingDraft && (
        <BudgetLineDialog
          open={!!lineDialog}
          onOpenChange={(o) => !o && setLineDialog(null)}
          draft={editingDraft}
          editing={lineDialog ?? undefined}
          onSave={(line) => {
            update((d) => ({ ...d, lines: d.lines.map((l) => (l.id === line.id ? line : l)) }));
            toast.done("Budget line", "updated");
          }}
        />
      )}
      <SpendDialog
        open={spendDialog.open}
        line={spendDialog.line}
        year={year}
        editing={spendDialog.editing}
        onClose={() => setSpendDialog({ open: false })}
      />

      <ConfirmDialog
        open={!!deletingLine}
        onOpenChange={(o) => !o && setDeletingLine(null)}
        tone="danger"
        title={`Delete "${deletingLine?.name}"?`}
        description={
          deletingLine && spendsOf(rows, deletingLine.id).length > 0
            ? "Its manual actual spend records are deleted too, and linked business trips and spare parts are unlinked. This can't be undone."
            : "This budget line will be removed. This can't be undone."
        }
        confirmLabel="Delete"
        onConfirm={confirmDeleteLine}
      />
      <ConfirmDialog
        open={!!deletingSpend}
        onOpenChange={(o) => !o && setDeletingSpend(null)}
        tone="danger"
        title={`Delete "${deletingSpend?.name}"?`}
        description="The actual amount, utilization and status of its budget line are recalculated. This can't be undone."
        confirmLabel="Delete"
        onConfirm={confirmDeleteSpend}
      />
    </div>
  );
}
