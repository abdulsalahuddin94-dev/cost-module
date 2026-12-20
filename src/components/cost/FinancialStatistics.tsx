import type { ReactNode } from "react";
import { RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { cn } from "@/lib/utils";
import { formatAmount, formatCompact } from "@/lib/cost-data";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export type FinancialStats = {
  budget: number | null;
  planned: number;
  lineCount: number;
  categoryCount: number;
  spend: number;
  utilization: number;
  toBePaid: number;
  overdue: number;
  dueThisMonth: number;
  dueThisMonthLines: number;
};

type Indicator = { label: string; value: number | null; hint: ReactNode; tint?: string };

/**
 * PRD §9 statistics bar: five indicators for the selected financial year.
 * Only budget lines and their spend are summed (never category totals), so nothing is counted twice
 * (BR-34). Values recalculate on every change because they are derived (BR-33).
 */
export function FinancialStatistics({ stats, year, isCurrentYear, aside }: {
  stats: FinancialStats;
  year: number;
  isCurrentYear: boolean;
  /** Extra tile at the end of the strip (the CapEx / OpEx split). */
  aside?: ReactNode;
}) {
  const indicators: Indicator[] = [
    {
      label: "Total budget",
      value: stats.budget,
      hint: stats.budget === null ? `No budget for ${year}` : `Financial year ${year}`,
    },
    {
      label: "Planned cost",
      value: stats.planned,
      hint: `${plural(stats.lineCount, "line")} · ${plural(stats.categoryCount, "category", "categories")}`,
    },
    {
      label: "Spend",
      value: stats.spend,
      hint: `Utilization ${stats.utilization}%`,
      tint: "text-accent",
    },
    {
      label: "To be paid",
      value: stats.toBePaid,
      hint: (
        <span className="inline-flex items-baseline gap-1">
          <RiyalSign />
          {formatCompact(stats.overdue)} overdue
        </span>
      ),
    },
    {
      label: "Due this month",
      value: isCurrentYear ? stats.dueThisMonth : null,
      hint: isCurrentYear ? `${plural(stats.dueThisMonthLines, "line")} due this month` : "Current year only",
    },
  ];

  return (
    <EmptyRegion id="cost-statistics">
      <section aria-label="Financial statistics" className={cn("glass-card mb-5 grid items-stretch p-0 sm:grid-cols-2", aside ? "lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]" : "lg:grid-cols-5")}>
        {indicators.map((c, i) => (
          <div key={c.label} className={cn("flex flex-col justify-center border-border px-5 py-4", (aside || i < indicators.length - 1) && "border-b lg:border-b-0 lg:border-r")}>
            <span className="label-eyebrow">{c.label}</span>
            <div className={cn("mt-1 flex items-baseline gap-1.5 text-2xl font-semibold num-mono", c.value === null ? "text-muted-foreground" : c.tint ?? "text-foreground")}>
              {c.value !== null && <RiyalSign className="text-muted-foreground" />}
              {c.value === null ? "—" : formatAmount(c.value)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{c.hint}</div>
          </div>
        ))}
        {aside}
      </section>
    </EmptyRegion>
  );
}

