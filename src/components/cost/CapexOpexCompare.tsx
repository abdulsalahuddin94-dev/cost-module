import { Pill } from "@/components/Pill";
import { Money } from "@/components/Riyal";
import { SegmentedControl } from "@/components/ds/SegmentedControl";
import { TYPE_LABEL, TYPE_TONE, formatAmount, type CategoryType } from "@/lib/cost-data";

export type TypeFigures = { t: CategoryType; p: number; a: number };
export type Period = "ytd" | "full";

const COLOR: Record<CategoryType, string> = { capex: "var(--chart-capex)", opex: "var(--chart-opex)" };
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/**
 * CapEx vs OpEx (proposal layout: one card per type). Each card shows the planned and the actual amount as labelled
 * bars on a scale shared by both cards, the utilization and what remains.
 */
export function CapexOpexCompare({ types, period, onPeriod, onOpen }: {
  types: TypeFigures[]; period: Period; onPeriod: (p: Period) => void; onOpen: () => void;
}) {
  const max = Math.max(1, ...types.flatMap((x) => [x.p, x.a]));

  return (
    <section aria-label="CapEx vs OpEx">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-medium text-foreground">CapEx vs OpEx</h2>
        <SegmentedControl
          ariaLabel="CapEx vs OpEx period"
          value={period}
          onChange={onPeriod}
          segments={[{ value: "ytd", label: "Year to date" }, { value: "full", label: "Full year" }]}
        />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {types.map(({ t, p, a }) => (
          <button
            key={t}
            type="button"
            onClick={onOpen}
            aria-label={`${TYPE_LABEL[t]}: planned ${formatAmount(p)}, actual ${formatAmount(a)}, ${pct(a, p)}% utilized. Open Cost management`}
            className="glass-card block w-full p-5 text-left transition-colors hover:border-accent"
          >
            <div className="flex items-center justify-between gap-3">
              <Pill label={TYPE_LABEL[t]} tone={TYPE_TONE[t]} shape="rounded" />
              <span className="text-2xl font-semibold num-mono text-foreground">
                {pct(a, p)}%<span className="ml-1.5 text-sm font-normal text-muted-foreground">utilized</span>
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {[
                { label: "Planned", value: p, fill: "var(--chart-plan)" },
                { label: "Actual", value: a, fill: COLOR[t] },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-[64px_1fr] items-center gap-3">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="h-5 rounded" style={{ width: `${(row.value / max) * 80}%`, minWidth: row.value ? 4 : 0, background: row.fill }} />
                    <Money value={row.value} className="text-sm font-semibold num-mono text-foreground" signClassName="text-muted-foreground" />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="text-muted-foreground">Remaining</span>
              <Money value={p - a} className="font-semibold num-mono text-foreground" signClassName="text-muted-foreground" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
