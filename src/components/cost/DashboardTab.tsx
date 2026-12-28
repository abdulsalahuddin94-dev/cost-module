import { useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Cell, Pie, PieChart, Tooltip as RTooltip } from "recharts";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormDialog } from "@/components/ui/form-dialog";
import { PageActions } from "@/components/ds/PageActionsSlot";
import { EmptyState } from "@/components/ds/EmptyState";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { Pill } from "@/components/Pill";
import { Money, RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { cn } from "@/lib/utils";
import {
  TYPE_LABEL, TYPE_TONE, actualOf, budgetFor, categoryPlanned, categoryType, draftFromStore, formatAmount, formatCompact,
  linesInYear, partCost, statusOf, todayIso, totalBudget, utilizationOf, yearOf, type CategoryType,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { formatDateWithYear } from "@/lib/date-format";
import type { CostTab } from "@/routes/cost";
import { AttentionCard } from "./AttentionCard";
import { CapexOpexCompare, type Period } from "./CapexOpexCompare";
import { BudgetOverviewCard, SpendingOverviewCard } from "./OverviewCards";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
/* Proposal palette: lavender, teal, amber, red. */
const SLICE = ["var(--chart-4)", "var(--rag-teal)", "var(--chart-1)", "var(--chart-5)"];
const OTHERS = "var(--chart-plan)";
const pct = (a: number, b: number) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);

type Slice = { name: string; value: number };

/**
 * Cost dashboard (proposal "MEM Cost dashboard", 2026-12-21; PRD 10 leaves it to be defined).
 * Every figure is derived from the same store as the other Cost pages, for the selected financial year.
 */
export function DashboardTab() {
  const { data, rows } = useCost();
  const navigate = useNavigate();
  const today = todayIso();
  const yearOptions = [...new Set(data.budgets.map((b) => b.year))].sort((a, b) => b - a);
  const [year, setYear] = useState(() => (yearOptions.includes(yearOf(today)) ? yearOf(today) : yearOptions[0] ?? yearOf(today)));
  const [period, setPeriod] = useState<Period>("ytd");
  const [othersOf, setOthersOf] = useState<{ title: string; slices: Slice[] } | null>(null);
  const goTab = (tab: CostTab) => navigate({ to: "/cost", search: { tab } });
  const openBudget = () => navigate({ to: "/cost/budgets/$year", params: { year: String(year) } });

  const budget = budgetFor(data.budgets, year);
  const draft = draftFromStore(data, year);
  const lines = linesInYear(data.lines, year);
  const lineIds = new Set(lines.map((l) => l.id));
  const spends = rows.filter((s) => lineIds.has(s.lineId));
  const lineOf = (id: string) => lines.find((l) => l.id === id)!;
  const total = draft ? totalBudget(data.categories, draft) : 0;
  const planned = sum(lines, (l) => l.planned);
  const actual = sum(spends, (s) => s.amount);

  /* Attention required */
  const info = lines.map((l) => ({ l, actual: actualOf(rows, l.id) }));
  const overdue = info.filter((x) => statusOf(x.l.planned, x.actual, x.l.date, today) === "overdue");
  const nearing = info.filter((x) => x.l.planned > 0 && x.actual >= 0.9 * x.l.planned && x.actual < x.l.planned);
  const trips = data.trips.filter((t) => yearOf(t.end) === year);
  const parts = data.parts.filter((p) => yearOf(p.date) === year);
  const contractItems = data.contracts.flatMap((c) => c.items.map((i) => ({ ...i, type: c.type }))).filter((i) => yearOf(i.receivedDate) === year);
  const unlinkedTrips = trips.filter((t) => !t.lineId);
  const unlinkedParts = parts.filter((p) => !p.lineId);

  /* CapEx vs OpEx: Year to date counts planned budget lines due by today and spend recorded by today. */
  const types = (["capex", "opex"] as CategoryType[]).map((t) => {
    const inPeriod = (date: string) => period === "full" || date <= today;
    const p = sum(lines.filter((l) => categoryType(data.categories, l.categoryId) === t && inPeriod(l.date)), (l) => l.planned);
    const a = sum(spends.filter((s) => categoryType(data.categories, lineOf(s.lineId).categoryId) === t && inPeriod(s.date)), (s) => s.amount);
    return { t, p, a };
  });

  /* Budget allocation by main category */
  const mains = data.categories.filter((c) => !c.parentId);
  const mainOf = (catId: string) => {
    const c = data.categories.find((x) => x.id === catId);
    return c?.parentId ?? catId;
  };
  const byCategory = mains
    .map((c) => {
      const allocated = draft ? categoryPlanned(data.categories, draft, c.id) : 0;
      const spent = sum(spends.filter((s) => mainOf(lineOf(s.lineId).categoryId) === c.id), (s) => s.amount);
      return { id: c.id, name: c.name, type: c.type, allocated, spent };
    })
    .filter((c) => c.allocated > 0 || c.spent > 0)
    .sort((a, b) => b.allocated - a.allocated);

  /* Monthly */
  const monthly = MONTHS.map((m, i) => {
    const key = `${year}-${String(i + 1).padStart(2, "0")}`;
    return {
      month: m,
      planned: sum(lines.filter((l) => l.date.startsWith(key)), (l) => l.planned),
      actual: sum(spends.filter((s) => s.date.startsWith(key)), (s) => s.amount),
      trips: sum(trips.filter((t) => t.end.startsWith(key)), (t) => t.cost),
      parts: sum(parts.filter((p) => p.date.startsWith(key)), partCost),
      contracts: sum(contractItems.filter((i) => i.receivedDate.startsWith(key)), (i) => i.cost),
    };
  });
  const monthlyTop = axisTop(Math.max(0, ...monthly.flatMap((x) => [x.planned, x.actual])));

  const groupBy = <T,>(xs: T[], key: (x: T) => string, value: (x: T) => number): Slice[] => {
    const m = new Map<string, number>();
    xs.forEach((x) => m.set(key(x), (m.get(key(x)) ?? 0) + value(x)));
    return [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  };
  const tripClasses = groupBy(trips, (t) => t.classification, (t) => t.cost);
  const destinations = groupBy(trips, (t) => t.destination, (t) => t.cost);
  const partReasons = groupBy(parts, (p) => p.reasoning, partCost);
  const contractTypes = groupBy(contractItems, (i) => i.type, (i) => i.cost);

  const toolbar = (
    <PageActions>
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Financial year</span>
      <div className="w-28">
        <Select value={String(year)} displayValue={String(year)} onValueChange={(v) => setYear(Number(v))} searchable={false}>
          <SelectTrigger aria-label="Financial year"><SelectValue /></SelectTrigger>
          <SelectContent>
            {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
    </PageActions>
  );

  if (!budget) {
    return (
      <div>
        {toolbar}
        <EmptyRegion id="cost-no-budget" force onCta={() => navigate({ to: "/cost/budgets/new" })}>{null}</EmptyRegion>
      </div>
    );
  }

  return (
    <div>
      {toolbar}
      <EmptyRegion id="cost-dashboard">
        <div className="space-y-5">
          <div className="grid gap-5 xl:grid-cols-2">
            <BudgetOverviewCard year={year} total={total} planned={planned} onOpen={openBudget} />
            <SpendingOverviewCard
              planned={planned}
              spent={actual}
              onOpen={() => goTab("management")}
            />
          </div>


          <h2 className="text-base font-medium text-foreground">Attention required</h2>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <AttentionCard
              tag="Financial"
              title="Budget lines"
              tone="red"
              issues={[
                {
                  key: "overdue", title: "Overdue budget lines", hint: "Incomplete payments after their planned dates.",
                  amount: sum(overdue, (x) => x.l.planned - x.actual),
                  items: overdue.map((x) => ({ id: x.l.id, name: x.l.name, meta: `Planned for ${formatDateWithYear(x.l.date)}`, amount: x.l.planned - x.actual })),
                  link: { label: "Cost management", onClick: () => goTab("management") },
                },
                {
                  key: "nearing", title: "Lines nearing their limit", hint: "Utilization of 90% or above.",
                  amount: sum(nearing, (x) => x.l.planned - x.actual),
                  items: nearing.map((x) => ({ id: x.l.id, name: x.l.name, meta: `${utilizationOf(x.l.planned, x.actual)}% utilized · amount left`, amount: x.l.planned - x.actual })),
                  link: { label: "Cost management", onClick: () => goTab("management") },
                },
              ]}
            />
            <AttentionCard
              tag="Integration"
              title="Unlinked records"
              tone="amber"
              issues={[
                {
                  key: "trips", title: "Unlinked business trips", hint: "Not linked to budget lines.",
                  amount: sum(unlinkedTrips, (t) => t.cost),
                  items: unlinkedTrips.map((t) => ({ id: t.id, name: `${t.employee} · ${t.destination}`, meta: `${t.ticketNo} · ${formatDateWithYear(t.end)}`, amount: t.cost })),
                  link: { label: "Business trips", onClick: () => goTab("trips") },
                },
                {
                  key: "parts", title: "Unlinked spare parts", hint: "Not linked to budget lines.",
                  amount: sum(unlinkedParts, partCost),
                  items: unlinkedParts.map((p) => ({ id: p.id, name: p.item, meta: `${p.quantity} × ${formatAmount(p.unitPrice)} · ${formatDateWithYear(p.date)}`, amount: partCost(p) })),
                  link: { label: "Spare parts", onClick: () => goTab("parts") },
                },
              ]}
            />
          </div>

          <CapexOpexCompare types={types} period={period} onPeriod={setPeriod} onOpen={() => goTab("management")} />

          <Panel title="Budget allocation by category">
            {byCategory.length === 0 ? (
              <ChartEmpty text={`No category budgets in ${year}.`} />
            ) : (
              <AllocationChart rows={byCategory} onOpen={openBudget} onOthers={(sl) => setOthersOf({ title: "Budget allocation by category", slices: sl })} />
            )}
          </Panel>

          <Panel
            title="Monthly spending performance"
            aside={<span className="flex items-center gap-4 text-sm text-muted-foreground"> <span className="flex items-center"><Dot fill="var(--chart-plan)" />Planned</span> <span className="flex items-center"><Dot fill="var(--chart-actual)" />Actual</span> </span>}
          >
            {planned + actual === 0 ? (
              <ChartEmpty text={`No budget lines or spend in ${year}.`} />
            ) : (
              <div className="flex gap-2">
                <YAxis top={monthlyTop} />
                <div className="flex min-w-0 flex-1 gap-1">
                {monthly.map((m) => {
                  const max = monthlyTop;
                  return (
                    <Tooltip key={m.month}>
                      <TooltipTrigger asChild>
                        <button type="button" onClick={() => goTab("management")} aria-label={`${m.month}, planned ${formatAmount(m.planned)}, actual ${formatAmount(m.actual)}`} className="flex min-w-0 flex-1 flex-col items-center justify-end text-xs text-muted-foreground">
                          <div className="flex h-[170px] w-full items-end justify-center gap-0.5 border-b border-[var(--chart-axis)]" style={GRID_BG}>
                            <i className="block w-[46%] max-w-[34px] rounded-t bg-[var(--chart-plan)]" style={{ height: `${(m.planned / max) * 100}%` }} />
                            <i className="block w-[46%] max-w-[34px] rounded-t bg-[var(--chart-actual)]" style={{ height: `${(m.actual / max) * 100}%` }} />
                          </div>
                          {m.month}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="whitespace-pre">{`${m.month} ${year}\nPlanned: ⃁ ${formatAmount(m.planned)}\nActual: ⃁ ${formatAmount(m.actual)}`}</TooltipContent>
                    </Tooltip>
                  );
                })}
                </div>
              </div>
            )}
          </Panel>

          <h2 className="text-base font-medium text-foreground">Business trips analysis</h2>
          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Business trips – Monthly spending">
              {trips.length ? <MonthlyCost values={monthly.map((m) => m.trips)} year={year} onClick={() => goTab("trips")} /> : <ChartEmpty text={`No business trips records for ${year}.`} />}
            </Panel>
            <Panel title="Business trips – Cost by classification">
              {trips.length ? <Rose slices={tripClasses} onSlice={() => goTab("trips")} onOthers={(s) => setOthersOf({ title: "Business trips – Cost by classification", slices: s })} /> : <ChartEmpty text={`No business trips records for ${year}.`} />}
            </Panel>
          </div>
          <Panel title="Business trips – Top cost destinations">
            {destinations.length ? <RankedBars slices={destinations} onClick={() => goTab("trips")} /> : <ChartEmpty text={`No business trips records for ${year}.`} />}
          </Panel>

          <h2 className="text-base font-medium text-foreground">Spare parts analysis</h2>
          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Spare parts – Monthly spending" headerClassName="py-2">
              {parts.length ? <MonthlyCost color="var(--rag-teal)" height={216} values={monthly.map((m) => m.parts)} year={year} onClick={() => goTab("parts")} /> : <ChartEmpty text={`No spare parts records for ${year}.`} />}
            </Panel>
            <Panel
              title="Spare parts – Cost by reasoning"
              headerClassName="py-2"
              aside={parts.length ? (
                <span className="flex items-baseline gap-1.5 text-sm text-muted-foreground">
                  Total <Money value={sum(partReasons, (r) => r.value)} className="text-xl font-semibold num-mono text-foreground" signClassName="text-muted-foreground" />
                </span>
              ) : undefined}
            >
              {parts.length ? <ShareBreakdown slices={partReasons} onSlice={() => goTab("parts")} onOthers={(s) => setOthersOf({ title: "Spare parts – Cost by reasoning", slices: s })} /> : <ChartEmpty text={`No spare parts records for ${year}.`} />}
            </Panel>
          </div>

          <h2 className="text-base font-medium text-foreground">Contracts analysis</h2>
          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Contracts – Monthly spending" headerClassName="py-2">
              {contractItems.length ? <MonthlyCost color="var(--chart-2)" height={216} values={monthly.map((m) => m.contracts)} year={year} onClick={() => goTab("contracts")} /> : <ChartEmpty text={`No contracts spend for ${year}.`} />}
            </Panel>
            <Panel
              title="Contracts – Cost by type"
              headerClassName="py-2"
              aside={contractItems.length ? (
                <span className="flex items-baseline gap-1.5 text-sm text-muted-foreground">
                  Total <Money value={sum(contractTypes, (t) => t.value)} className="text-xl font-semibold num-mono text-foreground" signClassName="text-muted-foreground" />
                </span>
              ) : undefined}
            >
              {contractItems.length ? <ShareBreakdown slices={contractTypes} onSlice={() => goTab("contracts")} onOthers={(s) => setOthersOf({ title: "Contracts – Cost by type", slices: s })} /> : <ChartEmpty text={`No contracts spend for ${year}.`} />}
            </Panel>
          </div>
        </div>
      </EmptyRegion>

      {/* DESIGN.md "Top 4 + Others": the Others slice opens every item ranked as horizontal bars. */}
      <FormDialog open={!!othersOf} onOpenChange={(o) => !o && setOthersOf(null)} title={othersOf?.title ?? ""} size="lg" hideFooter asForm={false}>
        {othersOf && <RankedBars slices={othersOf.slices} />}
      </FormDialog>
    </div>
  );
}

/* ---------- Building blocks (layout from the "MEM Cost dashboard" proposal) ---------- */

/** Horizontal guide lines behind the bar charts, every 34px from the base line. */
/** Axis top rounded up so the 5 gridlines of GRID_BG fall on round amounts. */
function axisTop(max: number) {
  if (max <= 0) return 5;
  const raw = max / 5;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw)!;
  return step * 5;
}

/** Y axis for the 170px bar area: 6 labels on the GRID_BG lines (every 34px). */
function YAxis({ top }: { top: number }) {
  return (
    <div className="relative h-[170px] min-w-9 text-right text-[11px] text-muted-foreground" aria-hidden>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${i * 34}px` }}>
          {formatCompact((top / 5) * i)}
        </span>
      ))}
    </div>
  );
}

const GRID_BG: CSSProperties = { background: "repeating-linear-gradient(to top, transparent 0 33px, var(--chart-grid) 33px 34px)" };

function Panel({ title, aside, headerClassName, children }: {
  title: string;
  /** Shown at the top right, e.g. a chart key. */
  aside?: ReactNode;
  headerClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className="glass-card flex min-w-0 flex-col p-[16px_18px]" aria-label={title}>
      <div className={cn("mb-3 flex flex-wrap items-center justify-between gap-3", headerClassName)}>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Dot({ fill }: { fill: string }) {
  return <span className="mr-2 inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: fill }} />;
}

/** Single-series monthly bars with a three-step Y axis (max, half, 0 in K) and a caption, as in the proposal. */
function MonthlyCost({ values, year, color = "var(--chart-4)", height = 170, onClick }: {
  values: number[]; year: number; color?: string;
  /** Bar area height in px; the 5 gridlines spread over it. */
  height?: number;
  onClick: () => void;
}) {
  const max = Math.max(0, ...values);
  return (
    <>
      <div className="flex gap-2">
        <div className="flex min-w-8 flex-col justify-between text-right text-[11px] text-muted-foreground" style={{ height }}>
          {[max, max / 2, 0].map((y, i) => <span key={i}>{max || !y ? `${Math.round(y / 1000)}K` : ""}</span>)}
        </div>
        <div className="flex min-w-0 flex-1 gap-1">
          {values.map((v, i) => (
            <Tooltip key={MONTHS[i]}>
              <TooltipTrigger asChild>
                <button type="button" onClick={onClick} aria-label={`${MONTHS[i]}, ${formatAmount(v)}`} className="flex min-w-0 flex-1 flex-col items-center justify-end text-xs text-muted-foreground">
                  <div className="flex w-full items-end justify-center border-b border-[var(--chart-axis)]" style={{ height, background: `repeating-linear-gradient(to top, transparent 0 ${height / 5 - 1}px, var(--chart-grid) ${height / 5 - 1}px ${height / 5}px)` }}>
                    <i className="block w-[70%] max-w-[30px] rounded-t" style={{ height: `${max ? (v / max) * 100 : 0}%`, background: color }} />
                  </div>
                  {MONTHS[i]}
                </button>
              </TooltipTrigger>
              <TooltipContent className="whitespace-pre">{`${MONTHS[i]} ${year}\n⃁ ${formatAmount(v)}`}</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </>
  );
}

/** Donut (top 4 + grey "Others · N", DESIGN.md) with its legend beside it; `total` puts the sum in the middle. */
/** Slices drawn by a donut: the 4 largest in the palette, the rest in one grey "Others · N" slice (DESIGN.md). */
function donutSlices(slices: Slice[]) {
  const top = slices.slice(0, 4).map((s, i) => ({ ...s, fill: SLICE[i], others: false }));
  const rest = slices.slice(4);
  return rest.length ? [...top, { name: `Others · ${rest.length}`, value: sum(rest, (s) => s.value), fill: OTHERS, others: true }] : top;
}

/** Slice a row belongs to and its color (rows past the 4 largest belong to the grey Others slice). */
const sliceOf = (slices: Slice[], i: number) => (i < 4 ? { key: slices[i].name, fill: SLICE[i] } : { key: `Others · ${slices.length - 4}`, fill: OTHERS });

function Donut({ slices, total: showTotal, legend = true, size = 160, active, onHover, onSlice, onOthers }: {
  slices: Slice[]; total?: boolean; legend?: boolean;
  /** Diameter in px. */
  size?: number;
  /** Slice to highlight (the others fade) and hover callback, to link the donut with a table. */
  active?: string | null; onHover?: (name: string | null) => void;
  onSlice: () => void; onOthers: (all: Slice[]) => void;
}) {
  const total = sum(slices, (s) => s.value);
  const shown = donutSlices(slices);
  const click = (others: boolean) => (others ? onOthers(slices) : onSlice());
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <PieChart width={size} height={size}>
          <Pie data={shown} dataKey="value" nameKey="name" innerRadius={size / 3} outerRadius={size / 2} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false}
            onClick={(d: { others?: boolean }) => click(!!d.others)}
            onMouseEnter={(d: { name?: string }) => onHover?.(d.name ?? null)} onMouseLeave={() => onHover?.(null)}>
            {shown.map((s) => <Cell key={s.name} fill={s.fill} className="cursor-pointer transition-opacity" opacity={active && active !== s.name ? 0.25 : 1} />)}
          </Pie>
          <RTooltip content={<SliceTip total={total} />} />
        </PieChart>
        {showTotal && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="flex items-baseline gap-1 text-sm font-semibold num-mono text-foreground"><RiyalSign />{formatAmount(total)}</span>
          </div>
        )}
      </div>
      {legend && <div>
        {shown.map((s) => (
          <button key={s.name} type="button" onClick={() => click(s.others)} className="flex items-center py-1 text-left text-sm text-foreground">
            <Dot fill={s.fill} />
            {s.name}: <Money value={s.value} className="ml-1" signClassName="text-muted-foreground" />
            <span className="ml-1 text-muted-foreground">{pct(s.value, total)}%</span>
          </button>
        ))}
      </div>}
    </div>
  );
}

/**
 * Nightingale (rose) chart: every slice has the same angle and its area grows with the amount (radius = sqrt), so
 * classes are compared by how far they reach. Same slices and colors as the donut (top 4 + grey Others), legend beside it.
 */
function Rose({ slices, onSlice, onOthers }: { slices: Slice[]; onSlice: () => void; onOthers: (all: Slice[]) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const total = sum(slices, (s) => s.value);
  const shown = donutSlices(slices);
  const max = Math.max(1, ...shown.map((s) => s.value));
  const size = 210, c = size / 2, inner = 42, outer = c - 2;
  const step = (2 * Math.PI) / shown.length;
  const pt = (r: number, a: number) => `${(c + r * Math.sin(a)).toFixed(2)} ${(c - r * Math.cos(a)).toFixed(2)}`;
  const path = (i: number, value: number) => {
    const r = inner + (outer - inner) * Math.sqrt(value / max);
    const a0 = i * step + 0.02, a1 = (i + 1) * step - 0.02, big = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${pt(inner, a0)} L ${pt(r, a0)} A ${r} ${r} 0 ${big} 1 ${pt(r, a1)} L ${pt(inner, a1)} A ${inner} ${inner} 0 ${big} 0 ${pt(inner, a0)} Z`;
  };
  const click = (others: boolean) => (others ? onOthers(slices) : onSlice());
  const focus = shown.find((s) => s.name === active);
  return (
    <div className="flex flex-wrap items-center justify-center gap-8">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Cost by classification">
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <circle key={f} cx={c} cy={c} r={inner + (outer - inner) * f} fill="none" stroke="var(--chart-grid)" />
          ))}
          {shown.map((s, i) => (
            <path
              key={s.name}
              d={path(i, s.value)}
              fill={s.fill}
              opacity={active && active !== s.name ? 0.25 : 1}
              className="cursor-pointer transition-opacity"
              onMouseEnter={() => setActive(s.name)}
              onMouseLeave={() => setActive(null)}
              onClick={() => click(s.others)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-muted-foreground">Total</span>
          <span className="flex items-baseline gap-0.5 text-xs font-semibold num-mono text-foreground"><RiyalSign />{formatAmount(total)}</span>
        </div>
        {focus && (
          <div className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-pre rounded-md border border-[var(--chart-tooltip-border)] bg-[var(--chart-tooltip-bg)] px-2.5 py-1.5 text-xs text-[var(--chart-tooltip-item)] shadow-md">
            {`${focus.name}\n⃁ ${formatAmount(focus.value)} (${pct(focus.value, total)}%)`}
          </div>
        )}
      </div>
      <div>
        {shown.map((s) => (
          <button
            key={s.name}
            type="button"
            onClick={() => click(s.others)}
            onMouseEnter={() => setActive(s.name)}
            onMouseLeave={() => setActive(null)}
            className={cn("flex items-center py-1 text-left text-sm text-foreground transition-opacity", active && active !== s.name && "opacity-40")}
          >
            <Dot fill={s.fill} />
            {s.name}: <Money value={s.value} className="ml-1" signClassName="text-muted-foreground" />
            <span className="ml-1 text-muted-foreground">{pct(s.value, total)}%</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Share of a total as one stacked bar plus a ranked list below it (color box, name, amount, share). Same slices and
 * colors as the donut (top 4 + grey Others); hovering a segment or a row highlights both.
 */
function ShareBreakdown({ slices, onSlice, onOthers }: { slices: Slice[]; onSlice: () => void; onOthers: (all: Slice[]) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const total = sum(slices, (s) => s.value);
  const shown = donutSlices(slices);
  const click = (others: boolean) => (others ? onOthers(slices) : onSlice());
  const fade = (name: string) => (active && active !== name ? "opacity-30" : "opacity-100");
  return (
    <div className="my-auto">
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-md" role="img" aria-label="Share of each reason">
        {shown.map((s) => (
          <span
            key={s.name}
            onMouseEnter={() => setActive(s.name)}
            onMouseLeave={() => setActive(null)}
            onClick={() => click(s.others)}
            className={cn("h-full cursor-pointer transition-opacity", fade(s.name))}
            style={{ width: `${(s.value / total) * 100}%`, background: s.fill }}
          />
        ))}
      </div>
      <div className="mt-2 divide-y divide-border">
        {shown.map((s) => (
          <button
            key={s.name}
            type="button"
            onClick={() => click(s.others)}
            onMouseEnter={() => setActive(s.name)}
            onMouseLeave={() => setActive(null)}
            className={cn("grid w-full grid-cols-[1fr_auto_44px] items-center gap-3 py-2.5 text-left text-sm transition-opacity", fade(s.name))}
          >
            <span className="flex min-w-0 items-center gap-2.5 text-foreground">
              <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: s.fill }} aria-hidden />
              <span className="truncate">{s.name}</span>
            </span>
            <Money value={s.value} className="num-mono font-semibold text-foreground" signClassName="text-muted-foreground" />
            <span className="text-right num-mono text-muted-foreground">{pct(s.value, total)}%</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type AllocationRow = { id: string; name: string; type: CategoryType; allocated: number; spent: number };

/** Budget allocation: donut beside a table that is its legend (color box per category); hovering either highlights the other. */
function AllocationChart({ rows, onOpen, onOthers }: { rows: AllocationRow[]; onOpen: () => void; onOthers: (all: Slice[]) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const slices = rows.map((r) => ({ name: r.name, value: r.allocated }));
  const total = sum(slices, (x) => x.value);
  return (
    <div className="grid items-center gap-6 lg:grid-cols-[minmax(240px,1fr)_minmax(0,3fr)] lg:gap-8">
      <div className="justify-self-center">
        <Donut total legend={false} size={194} slices={slices} active={active} onHover={setActive} onSlice={onOpen} onOthers={onOthers} />
      </div>
      {/* Fixed height: more categories scroll inside the table, the header stays. */}
      <StyledTable wrapperClassName="relative max-h-[300px] w-full overflow-auto pr-1">
        <StyledTableHeader className="sticky top-0 z-10 bg-card">
          <StyledTableHeaderRow>
            <StyledTableHead>Category</StyledTableHead>
            <StyledTableHead>Type</StyledTableHead>
            <StyledTableHead className="text-right">Planned (<RiyalSign />)</StyledTableHead>
            <StyledTableHead className="text-right">Share</StyledTableHead>
            <StyledTableHead className="text-right">Actual (<RiyalSign />)</StyledTableHead>
            <StyledTableHead className="text-right">Remaining (<RiyalSign />)</StyledTableHead>
          </StyledTableHeaderRow>
        </StyledTableHeader>
        <StyledTableBody>
          {rows.map((r, i) => {
            const slice = sliceOf(slices, i);
            return (
              <StyledTableRow
                key={r.id}
                onMouseEnter={() => setActive(slice.key)}
                onMouseLeave={() => setActive(null)}
                className={cn("transition-opacity [&>td]:bg-background hover:[&>td]:bg-table-row-hover", active && active !== slice.key && "opacity-40")}
              >
                <StyledTableCell>
                  <button type="button" onClick={onOpen} className="flex items-center gap-2.5 text-left text-foreground hover:underline">
                    <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: slice.fill }} aria-hidden />
                    {r.name}
                  </button>
                </StyledTableCell>
                <StyledTableCell><Pill label={TYPE_LABEL[r.type]} tone={TYPE_TONE[r.type]} shape="rounded" /></StyledTableCell>
                <StyledTableCell className="num-mono text-right">{formatAmount(r.allocated)}</StyledTableCell>
                <StyledTableCell className="num-mono text-right text-muted-foreground">{pct(r.allocated, total)}%</StyledTableCell>
                <StyledTableCell className="num-mono text-right">{formatAmount(r.spent)}</StyledTableCell>
                <StyledTableCell className="num-mono text-right">{formatAmount(r.allocated - r.spent)}</StyledTableCell>
              </StyledTableRow>
            );
          })}
        </StyledTableBody>
      </StyledTable>
    </div>
  );
}

function SliceTip({ active, payload, total }: { active?: boolean; payload?: { name: string; value: number }[]; total: number }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="whitespace-pre rounded-md border border-[var(--chart-tooltip-border)] bg-[var(--chart-tooltip-bg)] px-2.5 py-1.5 text-xs text-[var(--chart-tooltip-item)] shadow-md">
      {`${p.name}\n⃁ ${formatAmount(p.value)} (${pct(p.value, total)}%)`}
    </div>
  );
}

/** Ranked horizontal bars: the highest row is bold, tagged "Highest" and drawn in the accent color. */
/**
 * Ranked list as fading purple bars (same look as the Nera CRMS "Most alerted sectors" card): each bar holds the name on its
 * solid start and the amount at its faded end; its length follows the amount, with room kept for the name.
 */
function RankedBars({ slices, onClick }: { slices: Slice[]; onClick?: () => void }) {
  const max = slices[0]?.value || 1;
  const NAME = 200;
  return (
    <div className="max-h-[300px] space-y-3 overflow-y-auto">
      {slices.map((s, i) => (
        <button
          key={s.name}
          type="button"
          onClick={onClick}
          disabled={!onClick}
          title={`${s.name}\n⃁ ${formatAmount(s.value)}`}
          className="flex h-9 w-full items-center justify-between gap-3 rounded-md pl-3 pr-3 text-left text-sm transition-opacity hover:opacity-80 disabled:cursor-default disabled:hover:opacity-100"
          style={{
            width: `calc(${NAME}px + (100% - ${NAME}px) * ${s.value / max})`,
            background: "linear-gradient(to right, var(--chart-rank) 0%, var(--chart-rank) 40%, color-mix(in oklab, var(--chart-rank) 35%, transparent) 100%)",
          }}
        >
          <span className="flex min-w-0 items-center gap-4">
            <span className="truncate font-semibold text-foreground">{s.name}</span>
            {i === 0 && <Pill label="Highest" tone="border-transparent bg-rag-red/15 text-rag-red" shape="rounded" className="h-5 px-1.5 text-[11px]" />}
          </span>
          <Money value={s.value} className="shrink-0 num-mono text-foreground" signClassName="text-muted-foreground" />
        </button>
      ))}
    </div>
  );
}

function ChartEmpty({ text }: { text: string }) {
  return <EmptyState art="charts" title="Nothing to show yet" description={text} variant="card" />;
}
