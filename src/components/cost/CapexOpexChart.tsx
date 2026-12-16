import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { Money, RiyalSign } from "@/components/Riyal";
import { EmptyRegion } from "@/lib/empty-preview";
import { TYPE_LABEL, TYPE_NAME, formatCompact, type CategoryType } from "@/lib/cost-data";

const ORDER: CategoryType[] = ["capex", "opex"];
const FILL: Record<CategoryType, string> = { capex: "var(--chart-capex)", opex: "var(--chart-opex)" };

/** PRD 9.2 "CapEx and OpEx": the year's actual spend split by category type, as a donut with direct labels. */
export function CapexOpexChart({ byType, year }: { byType: Record<CategoryType, number>; year: number }) {
  const total = byType.capex + byType.opex;
  const slices = ORDER.map((t) => ({ type: t, value: byType[t], share: total ? Math.round((byType[t] / total) * 1000) / 10 : 0 }));

  return (
    <section aria-labelledby="capex-opex" className="glass-card mb-5 p-5">
      <div className="mb-3">
        <h2 id="capex-opex" className="text-base font-medium text-foreground">CapEx / OpEx</h2>
        <p className="text-xs text-muted-foreground">Capital expenditures vs. operating expenses · actual spend in {year}</p>
      </div>
      {total === 0 ? (
        <EmptyRegion id="cost-capex-opex" force variant="card">{null}</EmptyRegion>
      ) : (
        <EmptyRegion id="cost-capex-opex" variant="card">
          <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
            <div className="relative h-36 w-36 shrink-0">
              <PieChart id="capex-opex" width={144} height={144}>
                  <Pie data={slices} dataKey="value" nameKey="type" innerRadius={50} outerRadius={70} startAngle={90} endAngle={-270} stroke="var(--card)" strokeWidth={2} isAnimationActive={false}>
                    {slices.map((s) => <Cell key={s.type} fill={FILL[s.type]} />)}
                  </Pie>
                  <Tooltip
                    cursor={false}
                    content={({ active, payload }) => {
                      const s = active ? (payload?.[0]?.payload as (typeof slices)[number] | undefined) : undefined;
                      if (!s) return null;
                      return (
                        <div className="rounded-md border border-[var(--chart-tooltip-border)] bg-[var(--chart-tooltip-bg)] px-3 py-2 text-xs shadow-md">
                          <div className="font-medium text-[var(--chart-tooltip-label)]">{TYPE_LABEL[s.type]} · {TYPE_NAME[s.type]}</div>
                          <div className="mt-0.5 text-[var(--chart-tooltip-item)]"><Money value={s.value} /> · {s.share}%</div>
                        </div>
                      );
                    }}
                  />
              </PieChart>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[0.65rem] text-muted-foreground">Total spend</span>
                <span className="flex items-baseline gap-1 text-base font-semibold num-mono text-foreground">
                  <RiyalSign className="text-muted-foreground" />{formatCompact(total)}
                </span>
              </div>
            </div>
            <ul className="flex flex-wrap gap-x-10 gap-y-3">
              {slices.map((s) => (
                <li key={s.type} className="flex items-start gap-2.5">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: FILL[s.type] }} aria-hidden />
                  <div>
                    <div className="text-sm font-medium text-foreground">{TYPE_LABEL[s.type]} <span className="font-normal text-muted-foreground">· {TYPE_NAME[s.type]}</span></div>
                    <div className="mt-0.5 flex items-baseline gap-2 num-mono">
                      <span className="flex items-baseline gap-1 text-lg font-semibold text-foreground"><RiyalSign className="text-muted-foreground" />{formatCompact(s.value)}</span>
                      <span className="text-sm text-muted-foreground">{s.share}%</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </EmptyRegion>
      )}
    </section>
  );
}
