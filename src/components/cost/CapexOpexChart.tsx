import { Cell, Pie, PieChart } from "recharts";
import { RiyalSign } from "@/components/Riyal";
import { EMPTY_STATES } from "@/lib/empty-states";
import { TYPE_LABEL, formatCompact, type CategoryType } from "@/lib/cost-data";

const ORDER: CategoryType[] = ["capex", "opex"];
const FILL: Record<CategoryType, string> = { capex: "var(--chart-capex)", opex: "var(--chart-opex)" };
const EMPTY = EMPTY_STATES.find((e) => e.id === "cost-capex-opex")!;

/**
 * PRD 9.2 "CapEx and OpEx": the year's planned spend (budget lines) split by category type, as the last tile of the
 * statistics strip (small ring + legend). With no budget lines it shows a gray ring and the
 * `cost-capex-opex` empty-state text, since the illustrated empty state does not fit a tile.
 */
export function CapexOpexChart({ byType }: { byType: Record<CategoryType, number> }) {
  const total = byType.capex + byType.opex;
  const slices = ORDER.map((t) => ({ type: t, value: byType[t], share: total ? Math.round((byType[t] / total) * 100) : 0 }));

  return (
    <div className="flex flex-col justify-center px-5 py-4">
      <span className="label-eyebrow">CapEx / OpEx</span>
      <div className="mt-2 flex items-center gap-4">
        <PieChart width={64} height={64} aria-hidden>
          <Pie
            data={total ? slices : [{ type: "none", value: 1 }]}
            dataKey="value"
            innerRadius={21}
            outerRadius={32}
            startAngle={90}
            endAngle={-270}
            stroke="var(--card)"
            strokeWidth={total ? 2 : 0}
            isAnimationActive={false}
          >
            {total ? slices.map((s) => <Cell key={s.type} fill={FILL[s.type]} />) : <Cell fill="var(--border)" />}
          </Pie>
        </PieChart>
        {total ? (
          <ul className="space-y-1.5 text-xs">
            {slices.map((s) => (
              <li key={s.type} className="flex items-center gap-2 whitespace-nowrap">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: FILL[s.type] }} aria-hidden />
                <span className="flex items-baseline gap-1 num-mono text-foreground">
                  <RiyalSign className="text-muted-foreground" />{formatCompact(s.value)}
                </span>
                <span className="text-muted-foreground">{TYPE_LABEL[s.type]} · {s.share}%</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-xs">
            <div className="font-medium text-foreground">{EMPTY.title}</div>
            <div className="mt-0.5 text-muted-foreground">{EMPTY.description}</div>
          </div>
        )}
      </div>
    </div>
  );
}
