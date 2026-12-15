/*
 * Cost module data model and calculations (docs/PRD/cost-module-prd.md).
 * Derived values (actual, utilization, status, statistics) are always computed
 * from the records, never stored.
 */

export type CategoryType = "staff" | "operation";

export type CostCategory = {
  id: string;
  name: string;
  description: string;
  parentId: string | null;
  /** Only stored on root categories; children inherit it (PRD 2.3, BR-04). */
  type: CategoryType;
  active: boolean;
  /** One of the four predefined categories (PRD 2.2): cannot be deleted. */
  system: boolean;
};

export type Budget = { id: string; year: number; amount: number };

export type LinkType = "date" | "ticket";

export type CostLine = {
  id: string;
  name: string;
  categoryId: string;
  parentId: string | null;
  planned: number;
  linkType: LinkType;
  ticketId: string | null;
  /** Planned cost date, ISO yyyy-MM-dd. */
  date: string;
};

export type ActualSpend = { id: string; costLineId: string; name: string; date: string; amount: number };

export type CostStatus = "planned" | "partially-paid" | "paid" | "overdue";

export type CostData = {
  categories: CostCategory[];
  budgets: Budget[];
  lines: CostLine[];
  spends: ActualSpend[];
};

export const TYPE_LABEL: Record<CategoryType, string> = { staff: "Staff", operation: "Operation" };

export const STATUS_LABEL: Record<CostStatus, string> = {
  planned: "Planned",
  "partially-paid": "Partially paid",
  paid: "Paid",
  overdue: "Overdue",
};

/** Maintenance tickets offered by "Linked to: Ticket" (stand-in for MEM tickets). */
/** Maintenance tickets; a ticket-linked cost line takes its date from the ticket. */
export const TICKETS = [
  { id: "TK-1042", date: "2026-12-18", title: "Chiller quarterly inspection" },
  { id: "TK-1057", date: "2027-01-12", title: "Generator load test" },
  { id: "TK-1063", date: "2025-11-20", title: "Fire pump overhaul" },
  { id: "TK-1071", date: "2026-11-25", title: "Elevator rope replacement" },
  { id: "TK-1088", date: "2027-02-05", title: "AHU filter change, block B" },
  { id: "TK-1095", date: "2026-09-30", title: "Cooling tower descaling" },
  { id: "TK-1102", date: "2026-10-15", title: "UPS battery replacement" },
];

export const ticketDate = (id: string | null) => TICKETS.find((x) => x.id === id)?.date ?? "";

export function ticketLabel(id: string | null) {
  const t = TICKETS.find((x) => x.id === id);
  return t ? `${t.id} · ${t.title}` : "—";
}

export function newId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Today as ISO yyyy-MM-dd (local time). */
export function todayIso() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const yearOf = (iso: string) => Number(iso.slice(0, 4));

export function formatAmount(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/* ---------- Categories ---------- */

export function rootOf(categories: CostCategory[], id: string): CostCategory | undefined {
  let c = categories.find((x) => x.id === id);
  while (c?.parentId) c = categories.find((x) => x.id === c!.parentId);
  return c;
}

/** Type a category shows: its own when root, otherwise inherited from its root. */
export function categoryType(categories: CostCategory[], id: string): CategoryType {
  return rootOf(categories, id)?.type ?? "operation";
}

export function descendantIds<T extends { id: string; parentId: string | null }>(items: T[], id: string): string[] {
  const out: string[] = [];
  const walk = (pid: string) => {
    for (const c of items) if (c.parentId === pid) { out.push(c.id); walk(c.id); }
  };
  walk(id);
  return out;
}

/** Full path for dropdowns, e.g. "Spare Parts › HVAC parts". */
export function categoryPath(categories: CostCategory[], id: string): string {
  const names: string[] = [];
  let c = categories.find((x) => x.id === id);
  while (c) {
    names.unshift(c.name);
    c = c.parentId ? categories.find((x) => x.id === c!.parentId) : undefined;
  }
  return names.join(" › ");
}

/** A category can be picked only when it and all its parents are active. */
export function isCategoryUsable(categories: CostCategory[], id: string): boolean {
  let c = categories.find((x) => x.id === id);
  while (c) {
    if (!c.active) return false;
    c = c.parentId ? categories.find((x) => x.id === c!.parentId) : undefined;
  }
  return true;
}

/* ---------- Cost lines ---------- */

export function actualOf(spends: ActualSpend[], lineId: string) {
  return spends.filter((s) => s.costLineId === lineId).reduce((a, s) => a + s.amount, 0);
}

export function utilizationOf(planned: number, actual: number) {
  return planned > 0 ? Math.round((actual / planned) * 1000) / 10 : 0;
}

/** PRD 5.2 priority: Paid → Overdue → Partially paid → Planned (BR-14: overdue overrides partially paid). */
export function statusOf(planned: number, actual: number, date: string, today = todayIso()): CostStatus {
  if (actual >= planned && planned > 0) return "paid";
  if (date < today) return "overdue";
  if (actual > 0) return "partially-paid";
  return "planned";
}

/* ---------- Budget and statistics ---------- */

export function budgetFor(budgets: Budget[], year: number) {
  return budgets.find((b) => b.year === year);
}

/**
 * Cost lines are independent expenses: a child line's amount is not part of
 * its parent's amount, so every line is counted once (BR-18, assumption A3).
 */
export function plannedInYear(lines: CostLine[], year: number, excludeId?: string) {
  return lines.filter((l) => yearOf(l.date) === year && l.id !== excludeId).reduce((a, l) => a + l.planned, 0);
}

export function spendInYear(data: CostData, year: number, excludeSpendId?: string) {
  const lineYear = new Map(data.lines.map((l) => [l.id, yearOf(l.date)]));
  return data.spends
    .filter((s) => lineYear.get(s.costLineId) === year && s.id !== excludeSpendId)
    .reduce((a, s) => a + s.amount, 0);
}

export function statistics(data: CostData, year: number, today = todayIso()) {
  const lines = data.lines.filter((l) => yearOf(l.date) === year);
  const month = today.slice(0, 7);
  let toBePaid = 0;
  let dueThisMonth = 0;
  for (const l of lines) {
    const remaining = Math.max(0, l.planned - actualOf(data.spends, l.id));
    toBePaid += remaining;
    if (l.date.slice(0, 7) === month) dueThisMonth += remaining;
  }
  return {
    budget: budgetFor(data.budgets, year)?.amount ?? null,
    planned: lines.reduce((a, l) => a + l.planned, 0),
    spend: spendInYear(data, year),
    toBePaid,
    dueThisMonth,
  };
}

/* ---------- Demo data ---------- */

export const SEED_VERSION = 1;

export function seedData(): CostData {
  const categories: CostCategory[] = [
    { id: "cat-staff", name: "Staff", description: "Technicians, engineers and supervisors on maintenance work.", parentId: null, type: "staff", active: true, system: true },
    { id: "cat-parts", name: "Spare Parts", description: "Parts and materials used on maintenance jobs.", parentId: null, type: "operation", active: true, system: true },
    { id: "cat-trips", name: "Business Trips", description: "Travel, accommodation and allowances for site visits.", parentId: null, type: "operation", active: true, system: true },
    { id: "cat-assets", name: "Asset Master Data", description: "Costs tied to registered assets.", parentId: null, type: "operation", active: true, system: true },
    { id: "cat-overtime", name: "Overtime", description: "Overtime hours for maintenance staff.", parentId: "cat-staff", type: "staff", active: true, system: false },
    { id: "cat-contractors", name: "Contract technicians", description: "Outsourced technicians.", parentId: "cat-staff", type: "staff", active: true, system: false },
    { id: "cat-hvac", name: "HVAC parts", description: "Chiller, AHU and cooling tower parts.", parentId: "cat-parts", type: "operation", active: true, system: false },
    { id: "cat-filters", name: "Filters", description: "", parentId: "cat-hvac", type: "operation", active: true, system: false },
    { id: "cat-electrical", name: "Electrical parts", description: "Breakers, cables and UPS batteries.", parentId: "cat-parts", type: "operation", active: true, system: false },
    { id: "cat-flights", name: "Flights", description: "", parentId: "cat-trips", type: "operation", active: true, system: false },
    { id: "cat-hotels", name: "Accommodation", description: "", parentId: "cat-trips", type: "operation", active: false, system: false },
    { id: "cat-tools", name: "Tools and equipment", description: "Hand tools and test equipment.", parentId: null, type: "operation", active: true, system: false },
  ];
  const budgets: Budget[] = [
    { id: "bud-2025", year: 2025, amount: 1_200_000 },
    { id: "bud-2026", year: 2026, amount: 1_500_000 },
  ];
  const L = (id: string, name: string, categoryId: string, planned: number, date: string, parentId: string | null = null, ticketId: string | null = null): CostLine =>
    ({ id, name, categoryId, planned, date, parentId, linkType: ticketId ? "ticket" : "date", ticketId });
  const lines: CostLine[] = [
    L("cl-staff", "Maintenance staff, Q4", "cat-staff", 240_000, "2026-12-31"),
    L("cl-ot", "Overtime, December shutdown", "cat-overtime", 36_000, "2026-12-20", "cl-staff"),
    L("cl-contract", "Contract technicians, Q4", "cat-contractors", 90_000, "2026-11-30", "cl-staff"),
    L("cl-chiller", "Chiller compressor overhaul", "cat-hvac", 120_000, "2026-12-18", null, "TK-1042"),
    L("cl-chiller-filters", "Chiller filter set", "cat-filters", 8_500, "2026-12-18", "cl-chiller", "TK-1042"),
    L("cl-ups", "UPS battery replacement", "cat-electrical", 64_000, "2026-10-15", null, "TK-1102"),
    L("cl-gen", "Generator load test", "cat-assets", 22_000, "2027-01-12", null, "TK-1057"),
    L("cl-trip-riyadh", "Site visit, Riyadh plant", "cat-trips", 18_000, "2026-12-28"),
    L("cl-trip-flights", "Flights, Riyadh visit", "cat-flights", 6_400, "2026-12-26", "cl-trip-riyadh"),
    L("cl-tools", "Thermal imaging camera", "cat-tools", 42_000, "2026-09-01"),
    L("cl-ahu", "AHU filter change, block B", "cat-filters", 14_500, "2027-02-05", null, "TK-1088"),
    L("cl-old-pump", "Fire pump overhaul", "cat-parts", 55_000, "2025-11-20", null, "TK-1063"),
  ];
  const S = (id: string, costLineId: string, name: string, date: string, amount: number): ActualSpend => ({ id, costLineId, name, date, amount });
  const spends: ActualSpend[] = [
    S("sp-1", "cl-staff", "October payroll share", "2026-10-31", 80_000),
    S("sp-2", "cl-staff", "November payroll share", "2026-11-30", 80_000),
    S("sp-3", "cl-contract", "Invoice INV-3381", "2026-11-05", 45_000),
    S("sp-4", "cl-chiller", "Compressor parts, advance payment", "2026-12-02", 50_000),
    S("sp-5", "cl-chiller-filters", "Filter set", "2026-12-08", 8_500),
    S("sp-6", "cl-ups", "Batteries, first delivery", "2026-10-12", 32_000),
    S("sp-7", "cl-tools", "Camera purchase", "2026-08-28", 42_000),
    S("sp-8", "cl-trip-flights", "Return tickets", "2026-12-01", 6_400),
    S("sp-9", "cl-old-pump", "Pump overhaul, part 1", "2025-11-18", 30_000),
  ];
  return { categories, budgets, lines, spends };
}
