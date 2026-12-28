/*
 * Cost module data model and calculations (docs/PRD/cost-module-prd.md, PRD v2.0).
 * Derived values (category budgets, totals, actual, utilization, status, statistics)
 * are always computed from the records, never stored.
 */

export type CategoryType = "opex" | "capex";

export type CostCategory = {
  id: string;
  name: string;
  description: string;
  /** Two levels only (PRD 2.1): a main category or a subcategory of a main category. */
  parentId: string | null;
  /** Only meaningful on main categories; subcategories inherit it (BR-03, BR-04). */
  type: CategoryType;
  active: boolean;
};

export type TotalMode = "manual" | "auto";

export type Budget = {
  id: string;
  year: number;
  /** PRD 3.3.1: the total is entered by hand, or calculated from the category budgets. */
  totalMode: TotalMode;
  /** Manual total; ignored when `totalMode` is "auto". */
  total: number;
  /** Planned budgets entered by hand on leaf categories (PRD 3.4.1), keyed by category id. */
  allocations: Record<string, number>;
};

/** A planned expense under a category; its financial year is the year of its date (BR-12). */
export type BudgetLine = { id: string; name: string; categoryId: string; planned: number; date: string };

export type ActualSpend = { id: string; lineId: string; name: string; date: string; amount: number };

export type BusinessTrip = {
  id: string;
  employee: string;
  department: string;
  destination: string;
  start: string;
  end: string;
  classification: string;
  ticketNo: string;
  cost: number;
  lineId: string | null;
};

/** PRD 6: the classifications a trip can have. */
export const TRIP_CLASSIFICATIONS = ["Corrective", "Preventive", "Training", "Certification"];

export type SparePart = {
  id: string;
  item: string;
  location: string;
  system: string;
  date: string;
  equipment: string;
  reasoning: string;
  unitPrice: number;
  quantity: number;
  lineId: string | null;
};

/** An actual spend item received on a contract. */
export type ContractItem = { id: string; name: string; receivedDate: string; cost: number };

/** PRD 7A: a contract received from the CLM product. */
export type Contract = {
  id: string;
  name: string;
  type: string;
  start: string;
  end: string;
  budget: number;
  approvalDate: string;
  items: ContractItem[];
  lineId: string | null;
};

export type CostStatus = "planned" | "partially-utilized" | "utilized" | "overdue";

export type CostData = {
  categories: CostCategory[];
  budgets: Budget[];
  /** Budgets saved as draft: kept apart from `budgets` and `lines`, so they never count in any figure. */
  drafts: SavedDraft[];
  lines: BudgetLine[];
  spends: ActualSpend[];
  trips: BusinessTrip[];
  parts: SparePart[];
  contracts: Contract[];
};

export const TYPE_LABEL: Record<CategoryType, string> = { opex: "OpEx", capex: "CapEx" };
export const TYPE_NAME: Record<CategoryType, string> = { opex: "Operating expenditure", capex: "Capital expenditure" };
export const TYPE_TONE: Record<CategoryType, string> = {
  opex: "border-transparent bg-cost-operating-surface text-cost-operating",
  capex: "border-transparent bg-cost-capital-surface text-cost-capital",
};

export const STATUS_LABEL: Record<CostStatus, string> = {
  planned: "Planned",
  "partially-utilized": "Partially utilized",
  utilized: "Utilized",
  overdue: "Overdue",
};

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

/** Short form for insights and chart labels: M for million, k for thousand, e.g. 16.07M, 950k, 1.5k. */
export function formatCompact(n: number) {
  const trim = (v: number, digits: number) => String(Number(v.toFixed(digits)));
  if (Math.abs(n) >= 1e6) return `${trim(n / 1e6, 2)}M`;
  if (Math.abs(n) >= 1e3) return `${trim(n / 1e3, Math.abs(n) >= 1e5 ? 0 : 1)}k`;
  return formatAmount(n);
}

/** BR-13: budget line names accept English letters and numbers only (spaces allowed). */
export const isEnglishName = (s: string) => /^[A-Za-z0-9 ]+$/.test(s.trim());

/* ---------- Categories (two levels) ---------- */

export const childrenOfCategory = (cats: CostCategory[], id: string) => cats.filter((c) => c.parentId === id);
export const hasChildren = (cats: CostCategory[], id: string) => cats.some((c) => c.parentId === id);
/** Budget lines sit on leaf categories: subcategories, or main categories without subcategories. */
export const isLeaf = (cats: CostCategory[], id: string) => !hasChildren(cats, id);

export function categoryType(cats: CostCategory[], id: string): CategoryType {
  const c = cats.find((x) => x.id === id);
  const parent = c?.parentId ? cats.find((x) => x.id === c.parentId) : undefined;
  return (parent ?? c)?.type ?? "opex";
}

/** "Spare parts › HVAC parts" */
export function categoryPath(cats: CostCategory[], id: string): string {
  const c = cats.find((x) => x.id === id);
  if (!c) return "—";
  const parent = c.parentId ? cats.find((x) => x.id === c.parentId) : undefined;
  return parent ? `${parent.name} › ${c.name}` : c.name;
}

/** A category can be used only when it and its parent are active (BR-05). */
export function isCategoryUsable(cats: CostCategory[], id: string): boolean {
  const c = cats.find((x) => x.id === id);
  if (!c?.active) return false;
  const parent = c.parentId ? cats.find((x) => x.id === c.parentId) : undefined;
  return !parent || parent.active;
}

/* ---------- Budgets ---------- */

/** Everything the budget calculations need for one financial year (a saved budget or a draft). */
export type BudgetDraft = {
  year: number | null;
  totalMode: TotalMode;
  total: number;
  allocations: Record<string, number>;
  lines: BudgetLine[];
};

/** An unfinished budget: any field can still be empty. `savedAt` is an ISO date. */
export type SavedDraft = BudgetDraft & { id: string; savedAt: string };

export const budgetFor = (budgets: Budget[], year: number) => budgets.find((b) => b.year === year);
export const linesInYear = (lines: BudgetLine[], year: number) => lines.filter((l) => yearOf(l.date) === year);

export function draftFromStore(data: CostData, year: number): BudgetDraft | null {
  const b = budgetFor(data.budgets, year);
  if (!b) return null;
  return { year, totalMode: b.totalMode, total: b.total, allocations: b.allocations, lines: linesInYear(data.lines, year) };
}

/** Removes a year's budget with its lines and their spend; linked trips, spare parts and contracts are unlinked. */
export function withoutBudget(d: CostData, year: number): CostData {
  const ids = new Set(linesInYear(d.lines, year).map((l) => l.id));
  const unlink = <T extends { lineId: string | null }>(x: T): T => (x.lineId && ids.has(x.lineId) ? { ...x, lineId: null } : x);
  return {
    ...d,
    budgets: d.budgets.filter((b) => b.year !== year),
    lines: d.lines.filter((l) => !ids.has(l.id)),
    spends: d.spends.filter((s) => !ids.has(s.lineId)),
    trips: d.trips.map(unlink),
    parts: d.parts.map(unlink),
    contracts: d.contracts.map(unlink),
  };
}

export const linesTotal = (lines: BudgetLine[], categoryId: string, excludeId?: string) =>
  lines.filter((l) => l.categoryId === categoryId && l.id !== excludeId).reduce((a, l) => a + l.planned, 0);

/**
 * Planned budget of a category (PRD 3.4): a main category with subcategories = sum of its
 * subcategories (3.4.3); a leaf = its manual allocation, or the sum of its budget lines (3.4.2).
 */
export function categoryPlanned(cats: CostCategory[], d: BudgetDraft, id: string): number {
  const kids = childrenOfCategory(cats, id);
  if (kids.length) return kids.reduce((a, k) => a + categoryPlanned(cats, d, k.id), 0);
  return d.allocations[id] ?? linesTotal(d.lines, id);
}

/** PRD 3.5.2 / 8.1: buffer = category planned budget − its budget lines, shown when positive. */
export function bufferOf(cats: CostCategory[], d: BudgetDraft, id: string): number {
  if (!isLeaf(cats, id) || d.allocations[id] === undefined) return 0;
  return Math.max(0, d.allocations[id] - linesTotal(d.lines, id));
}

/** Sum of every category's planned budget (main categories only, so nothing is counted twice). */
export function allocatedTotal(cats: CostCategory[], d: BudgetDraft): number {
  return cats.filter((c) => !c.parentId).reduce((a, c) => a + categoryPlanned(cats, d, c.id), 0);
}

/** PRD 3.3.1: manual total, or the sum of the category budgets. */
export function totalBudget(cats: CostCategory[], d: BudgetDraft): number {
  return d.totalMode === "manual" ? d.total : allocatedTotal(cats, d);
}

/**
 * How much more a leaf category may plan before the year budget is passed (BR-09).
 * Infinity when the total is calculated from the categories.
 */
export function yearRemainingFor(cats: CostCategory[], d: BudgetDraft, categoryId: string): number {
  if (d.totalMode === "auto") return Infinity;
  return d.total - (allocatedTotal(cats, d) - categoryPlanned(cats, d, categoryId));
}

/* ---------- Actual spend (manual + linked business trips, spare parts and contracts) ---------- */

export type SpendSource = "manual" | "trip" | "part" | "contract";
export type SpendRow = { id: string; lineId: string; name: string; date: string; amount: number; source: SpendSource };

export const SOURCE_LABEL: Record<SpendSource, string> = { manual: "Manual", trip: "Business trip", part: "Spare part", contract: "Contract" };
/** Section where a system-generated record is managed (BR-22). */
export const SOURCE_SECTION: Record<Exclude<SpendSource, "manual">, string> = { trip: "Business trips", part: "Spare parts", contract: "Contracts" };

export const partCost = (p: SparePart) => p.unitPrice * p.quantity;

export const contractSpend = (c: Contract) => c.items.reduce((a, i) => a + i.cost, 0);

/** What a contract needs on its budget line: its full budget, or its spend when that already passed the budget. */
export const contractCommitment = (c: Contract) => Math.max(c.budget, contractSpend(c));

/**
 * Reserved on a budget line (PRD 7A): the part of its linked contracts' budgets not received yet. Each payment
 * milestone moves its cost from reserved to actual, and no other spend can use what is reserved.
 */
export const reservedOf = (data: CostData, lineId: string) =>
  data.contracts.filter((c) => c.lineId === lineId).reduce((a, c) => a + contractCommitment(c) - contractSpend(c), 0);

const reservedInYear = (data: CostData, year: number) =>
  linesInYear(data.lines, year).reduce((a, l) => a + reservedOf(data, l.id), 0);

/** PRD 6.6 / 7.6 / 7A: a linked trip or spare part, and each item of a linked contract, shows as a system-generated actual spend record. */
export function allSpends(data: CostData): SpendRow[] {
  return [
    ...data.spends.map((s) => ({ ...s, source: "manual" as const })),
    ...data.trips.filter((t) => t.lineId).map((t) => ({
      id: t.id, lineId: t.lineId!, name: `${t.employee} ${t.ticketNo}`, date: t.end, amount: t.cost, source: "trip" as const,
    })),
    ...data.parts.filter((p) => p.lineId).map((p) => ({
      id: p.id, lineId: p.lineId!, name: p.item, date: p.date, amount: partCost(p), source: "part" as const,
    })),
    ...data.contracts.filter((c) => c.lineId).flatMap((c) => c.items.map((i) => ({
      id: i.id, lineId: c.lineId!, name: i.name, date: i.receivedDate, amount: i.cost, source: "contract" as const,
    }))),
  ];
}

export const spendsOf = (rows: SpendRow[], lineId: string) =>
  rows.filter((s) => s.lineId === lineId).sort((a, b) => a.date.localeCompare(b.date));

export const actualOf = (rows: SpendRow[], lineId: string, excludeId?: string) =>
  rows.filter((s) => s.lineId === lineId && s.id !== excludeId).reduce((a, s) => a + s.amount, 0);

export function utilizationOf(planned: number, actual: number) {
  return planned > 0 ? Math.round((actual / planned) * 1000) / 10 : 0;
}

/**
 * PRD 4.4 / 8.3, priority Utilized → Overdue → Partially utilized → Planned.
 * Overdue only when nothing was spent (BR-25, BR-26).
 */
export function statusOf(planned: number, actual: number, date: string, today = todayIso()): CostStatus {
  if (planned > 0 && actual >= planned) return "utilized";
  if (actual === 0 && date < today) return "overdue";
  if (actual > 0) return "partially-utilized";
  return "planned";
}

/** Actual spend recorded in a year: spend under that year's budget lines. */
export function spendInYear(data: CostData, rows: SpendRow[], year: number, excludeId?: string) {
  const ids = new Set(linesInYear(data.lines, year).map((l) => l.id));
  return rows.filter((s) => ids.has(s.lineId) && s.id !== excludeId).reduce((a, s) => a + s.amount, 0);
}

/**
 * Checks a new actual spend amount against its line's planned amount (BR-19) and the
 * year budget (BR-20), both less what is reserved for contracts. Returns which limit is passed,
 * what is left and how much is reserved, or null when it fits.
 */
export function spendLimitError(
  data: CostData, rows: SpendRow[], line: BudgetLine, amount: number, excludeId?: string,
): { kind: "planned" | "budget"; remaining: number; reserved: number } | null {
  const reserved = reservedOf(data, line.id);
  const remaining = line.planned - actualOf(rows, line.id, excludeId) - reserved;
  if (amount > remaining) return { kind: "planned", remaining: Math.max(0, remaining), reserved };
  const year = yearOf(line.date);
  const draft = draftFromStore(data, year);
  const budget = draft ? totalBudget(data.categories, draft) : 0;
  const yearReserved = reservedInYear(data, year);
  const left = budget - spendInYear(data, rows, year, excludeId) - yearReserved;
  if (amount > left) return { kind: "budget", remaining: Math.max(0, left), reserved: yearReserved };
  return null;
}

/** What can still be spent on a budget line: its unspent and unreserved planned amount, capped by what is left of the year budget. */
export function spendAvailable(data: CostData, rows: SpendRow[], line: BudgetLine, excludeId?: string): number {
  const lineLeft = line.planned - actualOf(rows, line.id, excludeId) - reservedOf(data, line.id);
  const year = yearOf(line.date);
  const draft = draftFromStore(data, year);
  const budget = draft ? totalBudget(data.categories, draft) : 0;
  const yearLeft = budget - spendInYear(data, rows, year, excludeId) - reservedInYear(data, year);
  return Math.max(0, Math.min(lineLeft, yearLeft));
}

/* ---------- Statistics (PRD 9) ---------- */

export function statistics(data: CostData, year: number, today = todayIso()) {
  const rows = allSpends(data);
  const lines = linesInYear(data.lines, year);
  const draft = draftFromStore(data, year);
  const month = today.slice(0, 7);
  let totalRemaining = 0;
  let dueThisMonth = 0;
  let dueThisMonthLines = 0;
  let overdue = 0;
  const byType: Record<CategoryType, number> = { opex: 0, capex: 0 };
  for (const l of lines) {
    const actual = actualOf(rows, l.id);
    const remaining = Math.max(0, l.planned - actual);
    totalRemaining += remaining;
    if (l.date.slice(0, 7) === month) {
      dueThisMonth += remaining;
      if (remaining > 0) dueThisMonthLines += 1;
    }
    if (statusOf(l.planned, actual, l.date, today) === "overdue") overdue += remaining;
    byType[categoryType(data.categories, l.categoryId)] += l.planned;
  }
  const planned = lines.reduce((a, l) => a + l.planned, 0);
  const spend = spendInYear(data, rows, year);
  return {
    budget: draft ? totalBudget(data.categories, draft) : null,
    planned,
    lineCount: lines.length,
    categoryCount: new Set(lines.map((l) => l.categoryId)).size,
    spend,
    utilization: utilizationOf(planned, spend),
    remaining: totalRemaining,
    overdue,
    dueThisMonth,
    dueThisMonthLines,
    byType,
  };
}

/* ---------- Demo data ---------- */

export const SEED_VERSION = 7;

/** Demo only: every refresh brings the example draft back when its year was moved to Active or deleted. */
export function withExampleDraft(data: CostData): CostData {
  const example = seedData().drafts[0];
  if (data.drafts.some((d) => d.year === example.year)) return data;
  const freed = withoutBudget(data, example.year!);
  return { ...freed, drafts: [...freed.drafts, example] };
}

export function seedData(): CostData {
  const C = (id: string, name: string, type: CategoryType, parentId: string | null = null, description = "", active = true): CostCategory =>
    ({ id, name, description, parentId, type, active });
  const categories: CostCategory[] = [
    C("cat-staff", "Maintenance staff", "opex", null, "Technicians, engineers and supervisors on maintenance work."),
    C("cat-overtime", "Overtime", "opex", "cat-staff", "Overtime hours for maintenance staff."),
    C("cat-contractors", "Contract technicians", "opex", "cat-staff", "Outsourced technicians."),
    C("cat-parts", "Spare parts", "opex", null, "Parts and materials used on maintenance jobs."),
    C("cat-hvac", "HVAC parts", "opex", "cat-parts", "Chiller, AHU and cooling tower parts."),
    C("cat-electrical", "Electrical parts", "opex", "cat-parts", "Breakers, cables and UPS batteries."),
    C("cat-trips", "Business trips", "opex", null, "Travel, accommodation and allowances for site visits."),
    C("cat-flights", "Flights", "opex", "cat-trips"),
    C("cat-hotels", "Accommodation", "opex", "cat-trips", "", false),
    C("cat-equipment", "Equipment", "capex", null, "Long-life tools and machines."),
    C("cat-tools", "Test equipment", "capex", "cat-equipment", "Thermal cameras, meters and analyzers."),
    C("cat-vehicles", "Service vehicles", "capex", "cat-equipment"),
    C("cat-upgrades", "Facility upgrades", "capex", null, "Upgrades that extend the life of an asset."),
  ];
  const budgets: Budget[] = [
    { id: "bud-2025", year: 2025, totalMode: "manual", total: 1_200_000, allocations: { "cat-hvac": 150_000 } },
    {
      id: "bud-2026", year: 2026, totalMode: "manual", total: 1_500_000,
      allocations: { "cat-overtime": 60_000, "cat-contractors": 180_000, "cat-hvac": 200_000, "cat-electrical": 90_000, "cat-tools": 120_000, "cat-upgrades": 400_000 },
    },
    { id: "bud-2027", year: 2027, totalMode: "auto", total: 0, allocations: { "cat-hvac": 160_000 } },
  ];
  const L = (id: string, name: string, categoryId: string, planned: number, date: string): BudgetLine => ({ id, name, categoryId, planned, date });
  const lines: BudgetLine[] = [
    L("bl-ot", "Overtime December shutdown", "cat-overtime", 36_000, "2026-12-20"),
    L("bl-contract-q3", "Contract technicians Q3", "cat-contractors", 90_000, "2026-09-30"),
    L("bl-contract-q4", "Contract technicians Q4", "cat-contractors", 90_000, "2026-12-31"),
    L("bl-chiller", "Chiller compressor overhaul", "cat-hvac", 120_000, "2026-12-18"),
    L("bl-ahu", "AHU filter change block B", "cat-hvac", 14_500, "2026-11-10"),
    L("bl-ups", "UPS battery replacement", "cat-electrical", 64_000, "2026-10-15"),
    L("bl-breakers", "Breaker panel spares", "cat-electrical", 18_000, "2026-08-20"),
    L("bl-riyadh", "Site visit Riyadh plant", "cat-flights", 24_000, "2026-12-28"),
    L("bl-camera", "Thermal imaging camera", "cat-tools", 42_000, "2026-09-01"),
    L("bl-analyzer", "Power quality analyzer", "cat-tools", 55_000, "2026-12-22"),
    L("bl-roof", "Roof insulation block A", "cat-upgrades", 260_000, "2026-11-30"),
    L("bl-old-pump", "Fire pump overhaul", "cat-hvac", 55_000, "2025-11-20"),
    L("bl-2027-chiller", "Chiller annual service", "cat-hvac", 80_000, "2027-04-10"),
  ];
  // Example of an unfinished budget: some categories and lines are planned, the rest is still open.
  const drafts: SavedDraft[] = [
    {
      id: "draft-2028", year: 2028, totalMode: "manual", total: 1_700_000, savedAt: "2026-12-22",
      allocations: { "cat-contractors": 200_000, "cat-hvac": 220_000, "cat-tools": 90_000 },
      lines: [
        L("bl-2028-contract-q1", "Contract technicians Q1", "cat-contractors", 95_000, "2028-03-31"),
        L("bl-2028-tower", "Cooling tower overhaul", "cat-hvac", 130_000, "2028-04-20"),
        L("bl-2028-meters", "Vibration meters", "cat-tools", 48_000, "2028-02-15"),
      ],
    },
  ];
  const S = (id: string, lineId: string, name: string, date: string, amount: number): ActualSpend => ({ id, lineId, name, date, amount });
  const spends: ActualSpend[] = [
    S("sp-1", "bl-contract-q3", "Invoice INV 3381", "2026-09-28", 90_000),
    S("sp-2", "bl-contract-q4", "Invoice INV 3420", "2026-11-05", 45_000),
    S("sp-3", "bl-chiller", "Compressor parts advance payment", "2026-12-02", 50_000),
    S("sp-4", "bl-ups", "Batteries first delivery", "2026-10-12", 32_000),
    S("sp-5", "bl-camera", "Camera purchase", "2026-08-28", 42_000),
    S("sp-7", "bl-old-pump", "Pump overhaul part 1", "2025-11-18", 30_000),
  ];
  const T = (id: string, employee: string, department: string, destination: string, start: string, end: string, classification: string, ticketNo: string, cost: number, lineId: string | null = null): BusinessTrip =>
    ({ id, employee, department, destination, start, end, classification, ticketNo, cost, lineId });
  const trips: BusinessTrip[] = [
    T("bt-1", "Omar Al-Harbi", "Mechanical", "Riyadh", "2026-12-01", "2026-12-04", "Corrective", "TK-1042", 6_400, "bl-riyadh"),
    T("bt-2", "Sara Al-Qahtani", "Electrical", "Jeddah", "2026-11-16", "2026-11-18", "Preventive", "TK-1071", 4_850),
    T("bt-3", "Khalid Al-Mutairi", "HVAC", "Dammam", "2026-10-05", "2026-10-09", "Training", "TK-1095", 6_100),
    T("bt-4", "Noura Al-Shehri", "Quality", "Abha", "2026-12-07", "2026-12-08", "Certification", "TK-1102", 4_300),
    T("bt-5", "Fahad Al-Dossary", "Mechanical", "Tabuk", "2026-09-21", "2026-09-24", "Corrective", "TK-1063", 11_900),
    T("bt-6", "Reem Al-Ghamdi", "Electrical", "Riyadh", "2026-12-12", "2026-12-14", "Preventive", "TK-1088", 2_750),
  ];
  const P = (id: string, item: string, location: string, system: string, date: string, equipment: string, reasoning: string, unitPrice: number, quantity: number, lineId: string | null = null): SparePart =>
    ({ id, item, location, system, date, equipment, reasoning, unitPrice, quantity, lineId });
  const parts: SparePart[] = [
    P("pt-1", "Chiller filter set", "Building A", "HVAC", "2026-12-08", "Chiller CH-02", "Quarterly replacement", 2_125, 4, "bl-chiller"),
    P("pt-2", "AHU belt", "Building B", "HVAC", "2026-11-12", "AHU-07", "Worn belt found on inspection", 380, 6),
    P("pt-3", "UPS battery 12V", "Data room", "Electrical", "2026-10-14", "UPS-01", "End of battery life", 950, 16),
    P("pt-4", "Breaker 63A", "Main switch room", "Electrical", "2026-08-18", "MDB-02", "Tripped breaker replaced", 640, 5, "bl-breakers"),
    P("pt-5", "Cooling tower fan motor", "Roof", "HVAC", "2026-12-03", "CT-01", "Motor burnt out", 7_800, 1),
    P("pt-6", "Fire pump seal kit", "Pump room", "Fire fighting", "2026-11-25", "FP-01", "Leak at pump seal", 1_150, 2),
  ];
  const K = (id: string, name: string, type: string, start: string, end: string, budget: number, approvalDate: string, items: [string, string, number][], lineId: string | null = null): Contract =>
    ({ id, name, type, start, end, budget, approvalDate, lineId, items: items.map(([item, receivedDate, cost], n) => ({ id: `${id}-${n + 1}`, name: item, receivedDate, cost })) });
  const contracts: Contract[] = [
    K("ct-1", "Roof insulation works", "Construction", "2026-10-01", "2026-12-31", 260_000, "2026-09-15",
      [["Site preparation", "2026-10-06", 40_000], ["Insulation materials", "2026-10-20", 80_000]], "bl-roof"),
    K("ct-2", "Chiller maintenance services", "Maintenance", "2026-01-01", "2026-12-31", 48_000, "2025-12-10",
      [["Quarterly service Q1", "2026-03-31", 12_000], ["Quarterly service Q2", "2026-06-30", 12_000], ["Quarterly service Q3", "2026-09-30", 12_000]]),
    K("ct-3", "Technician outsourcing", "Service", "2026-07-01", "2026-12-31", 45_000, "2026-06-18",
      [["Technicians October", "2026-10-31", 15_000], ["Technicians November", "2026-11-30", 15_000]]),
    K("ct-4", "Electrical spares supply", "Supply", "2026-06-01", "2027-05-31", 40_000, "2026-05-20",
      [["Contactors and relays", "2026-08-12", 9_400], ["Cable lugs and glands", "2026-11-04", 6_250]]),
    K("ct-5", "Fire system inspection", "Service", "2026-12-01", "2027-11-30", 30_000, "2026-11-22", []),
  ];
  return { categories, budgets, drafts, lines, spends, trips, parts, contracts };
}
