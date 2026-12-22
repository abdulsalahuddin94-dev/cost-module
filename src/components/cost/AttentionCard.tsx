import { Pill } from "@/components/Pill";
import { Money } from "@/components/Riyal";
import { ArrowRight } from "@/lib/icons";
import { cn } from "@/lib/utils";

export type AttentionIssue = {
  key: string;
  title: string;
  /** The rule that puts an item here. */
  hint: string;
  count: number;
  /** Sum shown on the row; omitted when an amount does not mean anything for the issue. */
  amount?: number;
  /** Page where the items are fixed; the whole row opens it. */
  link: { label: string; onClick: () => void };
};

const TONE = {
  red: { strip: "border-l-rag-red", pill: "border-rag-red/50 bg-rag-red/10 text-rag-red", count: "text-rag-red" },
  amber: { strip: "border-l-rag-amber", pill: "border-rag-amber/50 bg-rag-amber/10 text-rag-amber", count: "text-rag-amber" },
};

/**
 * Attention required, one card per kind (Financial, Integration). Each issue is a row with its count and amount;
 * the row opens the page where its items are fixed (the arrow shows it leads there).
 */
export function AttentionCard({ tag, title, tone, issues }: { tag: string; title: string; tone: keyof typeof TONE; issues: AttentionIssue[] }) {
  const t = TONE[tone];
  const count = issues.reduce((a, i) => a + i.count, 0);

  return (
    <section className={cn("glass-card min-w-0 border-l-[3px] p-5", t.strip)} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Pill label={tag} tone={t.pill} />
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
        </div>
        <span className="text-xs text-muted-foreground">{count === 0 ? "Nothing to review" : `${count} ${count === 1 ? "item" : "items"} to review`}</span>
      </div>

      <ul className="mt-3 divide-y divide-border">
        {issues.map((issue) => {
          const n = issue.count;
          return (
            <li key={issue.key}>
              <button
                type="button"
                disabled={n === 0}
                onClick={issue.link.onClick}
                aria-label={n ? `${issue.title}: ${n}. Open ${issue.link.label}` : undefined}
                title={n ? `Open ${issue.link.label}` : undefined}
                className="group flex w-full items-center gap-4 py-3 text-left disabled:cursor-default"
              >
                <span className={cn("w-8 text-2xl font-semibold num-mono", n ? t.count : "text-muted-foreground")}>{n}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm font-medium", n ? "text-foreground group-hover:text-accent" : "text-muted-foreground")}>{issue.title}</span>
                  <span className="block text-xs text-muted-foreground">{issue.hint}</span>
                </span>
                {issue.amount !== undefined && n > 0 && <Money value={issue.amount} className="text-sm num-mono text-foreground" signClassName="text-muted-foreground" />}
                <ArrowRight className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent", n === 0 && "invisible")} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
