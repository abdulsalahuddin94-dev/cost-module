import type { ReactNode } from "react";
import { RiyalSign } from "@/components/Riyal";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EmptyRegion } from "@/lib/empty-preview";
import { Info } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/cost-data";

export type FinancialStats = {
  budget: number | null;
  planned: number;
  spend: number;
  toBePaid: number;
  dueThisMonth: number;
};

type Indicator = { label: string; value: number | null; hint: string; rule: string; tint?: string };

/**
 * PRD §9 statistics bar: five indicators for the selected financial year.
 * Only budget lines and their spend are summed (never category totals), so nothing is counted twice
 * (BR-34). Values recalculate on every change because they are derived (BR-33).
 */
export function FinancialStatistics({ stats, year, isCurrentYear, monthLabel, aside }: {
  stats: FinancialStats;
  year: number;
  isCurrentYear: boolean;
  monthLabel: string;
  /** Extra tile at the end of the strip (the CapEx / OpEx split). */
  aside?: ReactNode;
}) {
  const indicators: Indicator[] = [
    {
      label: "Total budget",
      value: stats.budget,
      hint: stats.budget === null ? `No budget for ${year}` : `Financial year ${year}`,
      rule: "Total annual budget allocated for the selected financial year.",
    },
    {
      label: "Planned cost",
      value: stats.planned,
      hint: `Budget lines in ${year}`,
      rule: "Sum of all planned budget lines within the selected financial year.",
    },
    {
      label: "Spend",
      value: stats.spend,
      hint: "Manual, business trips and spare parts",
      rule: "Sum of all actual spend records against the year's budget lines, including linked business trips and spare parts.",
      tint: "text-accent",
    },
    {
      label: "To be paid",
      value: stats.toBePaid,
      hint: "Planned minus actual",
      rule: "Sum of the remaining amounts of all budget lines. Remaining amount = planned amount − actual spend.",
    },
    {
      label: "Due this month",
      value: isCurrentYear ? stats.dueThisMonth : null,
      hint: isCurrentYear ? `Remaining on lines due in ${monthLabel}` : "Current year only",
      rule: "Sum of the remaining amounts of budget lines whose planned date is in the current month.",
    },
  ];

  return (
    <EmptyRegion id="cost-statistics">
      <section aria-label="Financial statistics" className={cn("glass-card mb-5 grid items-stretch p-0 sm:grid-cols-2", aside ? "lg:grid-cols-[repeat(5,minmax(0,1fr))_auto]" : "lg:grid-cols-5")}>
        {indicators.map((c, i) => (
          <div key={c.label} className={cn("flex flex-col justify-center border-border px-5 py-4", (aside || i < indicators.length - 1) && "border-b lg:border-b-0 lg:border-r")}>
            <div className="flex items-center gap-1.5">
              <span className="label-eyebrow">{c.label}</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" aria-label={`How ${c.label.toLowerCase()} is calculated`} className="text-muted-foreground transition-colors hover:text-foreground">
                    <Info className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-60">{c.rule}</TooltipContent>
              </Tooltip>
            </div>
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

