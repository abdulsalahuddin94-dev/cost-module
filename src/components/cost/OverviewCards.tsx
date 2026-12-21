import { useState, type CSSProperties, type ReactNode } from "react";
import { Money, RiyalSign } from "@/components/Riyal";
import { cn } from "@/lib/utils";
import { formatAmount, formatCompact } from "@/lib/cost-data";

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/** Textures tell the parts apart without color: solid and diagonal stripes. */
type Look = "solid" | "striped";
const lookOf = (look: Look, color: string): CSSProperties =>
  look === "solid"
    ? { background: color }
    : { backgroundImage: `repeating-linear-gradient(135deg, ${color} 0 1.5px, transparent 1.5px 6px)`, boxShadow: `inset 0 0 0 1.5px ${color}` };

/** A part of the bar, from `from` to `to` (amounts). Parts never overlap, so together they fill the bar. */
type Part = { key: string; label: string; from: number; to: number; look: Look };
/** A figure lights up its parts; `range` is what the bracket above the bar spans, `outline` draws a dashed box. */
type Figure = {
  key: string; label: string; value: number; percent?: boolean; sub: ReactNode;
  parts: string[]; range: [number, number]; bracket: ReactNode; outline?: [number, number];
  /** Fills the whole range in this color while the figure is hovered (Total budget). */
  fill?: string;
};

/** Budget overview: the budget split into what is planned in budget lines and what is still unallocated. */
export function BudgetOverviewCard({ year, total, planned, onOpen }: { year: number; total: number; planned: number; onOpen: () => void }) {
  const plannedIn = Math.min(planned, total);
  const unallocated = Math.max(0, total - planned);
  return (
    <OverviewCard
      title="Budget overview"
      action={{ label: "Open budget", onClick: onOpen }}
      scale={Math.max(total, planned)}
      parts={[
        { key: "planned", label: "Total planned", from: 0, to: plannedIn, look: "solid" },
        { key: "unallocated", label: "Unallocated budget", from: plannedIn, to: total, look: "striped" },
      ]}
      figures={[
        { key: "total", label: "Total budget", value: total, sub: `Financial year ${year}`, parts: ["planned", "unallocated"], range: [0, total], fill: "var(--chart-2)", bracket: <>Total budget <Money value={total} /></> },
        { key: "planned", label: "Total planned", value: planned, sub: `${pct(planned, total)}% of the budget`, parts: ["planned"], range: [0, plannedIn], bracket: <>Total planned <Money value={planned} /> · {pct(planned, total)}%</> },
        { key: "unallocated", label: "Unallocated budget", value: unallocated, sub: `${pct(unallocated, total)}% not planned yet`, parts: ["unallocated"], range: [plannedIn, total], bracket: <>Unallocated <Money value={unallocated} /> · {pct(unallocated, total)}%</> },
      ]}
    />
  );
}

/** Spending overview: the budget split into actual spending and what is still available; utilization is spent out of planned. */
export function SpendingOverviewCard({ total, planned, spent, onOpen }: {
  total: number; planned: number; spent: number; onOpen: () => void;
}) {
  const spentIn = Math.min(spent, total);
  const available = total - spent;
  const utilization = pct(spent, planned);
  return (
    <OverviewCard
      title="Spending overview"
      color="var(--rag-teal)"
      limit={{ value: planned, label: <>Planned <Money value={planned} /></> }}
      action={{ label: "Open cost management", onClick: onOpen }}
      scale={Math.max(total, spent, planned)}
      parts={[
        { key: "actual", label: "Actual spending", from: 0, to: spentIn, look: "solid" },
        { key: "available", label: "Available budget", from: spentIn, to: total, look: "striped" },
      ]}
      figures={[
        { key: "actual", label: "Actual spending", value: spent, sub: `${pct(spent, total)}% of the budget`, parts: ["actual"], range: [0, spentIn], bracket: <>Actual spending <Money value={spent} /> · {pct(spent, total)}%</> },
        { key: "available", label: "Available budget", value: available, sub: `${pct(available, total)}% of the budget left`, parts: ["available"], range: [spentIn, total], bracket: <>Available <Money value={available} /> · {pct(available, total)}%</> },
        {
          key: "utilization", label: "Budget utilization", value: utilization, percent: true, sub: <>of <Money value={planned} /> planned</>,
          parts: ["actual"], range: [0, planned], outline: [0, planned], bracket: <>{utilization}% of <Money value={planned} /> planned is spent</>,
        },
      ]}
    />
  );
}

function OverviewCard({ title, color = "var(--chart-actual)", limit, action, scale, parts, figures }: {
  title: string;
  /** Bar color token. */
  color?: string;
  /** Fixed line on the bar, always shown (the planned amount on the spending card). */
  limit?: { value: number; label: ReactNode };
  action: { label: string; onClick: () => void };
  scale: number;
  parts: Part[];
  figures: Figure[];
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const f = figures.find((x) => x.key === focus);
  const max = scale || 1;
  const pos = (v: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  const span = ([a, b]: [number, number]) => ({ left: pos(a), width: `calc(${pos(b)} - ${pos(a)})` });
  /* Hovering a part of the bar shows the figure that is only that part. */
  const figureOf = (partKey: string) => figures.find((x) => x.parts.length === 1 && x.parts[0] === partKey && !x.outline)?.key ?? null;

  return (
    <section className="glass-card flex min-w-0 flex-col p-5" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <button type="button" onClick={action.onClick} className="text-xs text-accent hover:underline">{action.label}</button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {figures.map((x) => (
          <div
            key={x.key}
            tabIndex={0}
            onMouseEnter={() => setFocus(x.key)}
            onMouseLeave={() => setFocus(null)}
            onFocus={() => setFocus(x.key)}
            onBlur={() => setFocus(null)}
            className={cn("min-w-0 cursor-default rounded-md px-2 py-1.5 outline-none transition-colors", focus === x.key ? "bg-accent/10" : "hover:bg-accent/5")}
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground"><Swatch figure={x} parts={parts} color={color} />{x.label}</span>
            <span className="mt-1 flex items-baseline gap-1 text-xl font-semibold num-mono text-foreground" title={x.percent ? undefined : formatAmount(x.value)}>
              {!x.percent && <RiyalSign className="text-muted-foreground" />}
              {x.percent ? `${x.value}%` : formatCompact(x.value)}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{x.sub}</span>
          </div>
        ))}
      </div>

      {/* Bracket over the range of the hovered figure, with its amount. */}
      <div className="relative mt-4 h-7">
        {f && (
          <div className="absolute bottom-0 h-2.5 border-x-2 border-t-2 border-foreground/70 rounded-t-sm" style={span(f.range)}>
            <span className={cn("absolute bottom-3 flex items-baseline gap-1 whitespace-nowrap text-xs font-medium text-foreground", f.range[0] <= 0 ? "left-0" : f.range[1] >= max ? "right-0" : "left-1/2 -translate-x-1/2")}>{f.bracket}</span>
          </div>
        )}
      </div>

      <div className="relative mt-1 h-8" role="img" aria-label={parts.map((p) => `${p.label} ${formatAmount(p.to - p.from)}`).join(", ")}>
        {parts.filter((p) => p.to > p.from).map((p, i, shown) => (
          <span
            key={p.key}
            title={`${p.label}: ${formatAmount(p.to - p.from)}`}
            onMouseEnter={() => setFocus(figureOf(p.key))}
            onMouseLeave={() => setFocus(null)}
            className={cn(
              "absolute top-0 block h-full transition-opacity duration-150",
              i === 0 && "rounded-l-md",
              i === shown.length - 1 && "rounded-r-md",
              f && !f.parts.includes(p.key) ? "opacity-15" : "opacity-100",
            )}
            style={{ ...span([p.from, p.to]), ...lookOf(p.look, color) }}
          />
        ))}
        {f?.fill && <span className="pointer-events-none absolute top-0 h-full rounded-md" style={{ ...span(f.range), background: f.fill }} />}
        {limit && (
          <span className="pointer-events-none absolute -top-1.5 h-11 w-0.5 rounded bg-foreground" style={{ left: `calc(${pos(limit.value)} - 1px)` }} />
        )}
        {f?.outline && <span className="pointer-events-none absolute -inset-y-1 rounded-md border-2 border-dashed border-foreground" style={span(f.outline)} />}
      </div>
      <div className="relative mt-1.5 flex justify-between text-xs text-muted-foreground num-mono">
        <span>0</span>
        {limit && (
          <span className="absolute top-0 flex -translate-x-1/2 items-baseline gap-1 whitespace-nowrap font-medium text-foreground" style={{ left: pos(limit.value) }}>
            {limit.label}
          </span>
        )}
        <span className="flex items-baseline gap-1"><RiyalSign />{formatCompact(max)}</span>
      </div>
    </section>
  );
}

/** Legend swatch: the texture of the parts a figure covers (both halves for a figure that is the whole bar). */
function Swatch({ figure, parts, color }: { figure: Figure; parts: Part[]; color: string }) {
  if (figure.fill) return <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: figure.fill }} />;
  const looks = figure.parts.map((k) => parts.find((p) => p.key === k)!.look);
  if (figure.outline) return <span className="inline-flex h-3 w-3 shrink-0 items-center rounded-sm border border-dashed border-foreground p-px"><span className="h-full w-1/2 rounded-[1px]" style={lookOf("solid", color)} /></span>;
  return (
    <span className="inline-flex h-3 w-3 shrink-0 overflow-hidden rounded-sm">
      {looks.map((l, i) => <span key={i} className="h-full flex-1" style={lookOf(l, color)} />)}
    </span>
  );
}
