import { useState } from "react";
import { Pill } from "@/components/Pill";
import { Money } from "@/components/Riyal";
import { ArrowRight, ChevronDown } from "@/lib/icons";
import { cn } from "@/lib/utils";

const PREVIEW = 3;

export type AttentionItem = { id: string; name: string; meta: string; amount: number };
export type AttentionIssue = {
  key: string;
  title: string;
  /** The rule that puts an item here. */
  hint: string;
  items: AttentionItem[];
  /** Sum shown on the row; omitted when an amount does not mean anything for the issue. */
  amount?: number;
  link: { label: string; onClick: () => void };
};

const TONE = {
  red: { strip: "border-l-rag-red", pill: "border-rag-red/50 bg-rag-red/10 text-rag-red", count: "text-rag-red" },
  amber: { strip: "border-l-rag-amber", pill: "border-rag-amber/50 bg-rag-amber/10 text-rag-amber", count: "text-rag-amber" },
};

/**
 * Attention required, one card per kind (Financial, Integration). Each issue is a row with its count and amount;
 * opening a row lists the items behind the number and links to the page where they are fixed.
 */
export function AttentionCard({ tag, title, tone, issues }: { tag: string; title: string; tone: keyof typeof TONE; issues: AttentionIssue[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const t = TONE[tone];
  const count = issues.reduce((a, i) => a + i.items.length, 0);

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
          const n = issue.items.length;
          const isOpen = open === issue.key && n > 0;
          return (
            <li key={issue.key}>
              <button
                type="button"
                disabled={n === 0}
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : issue.key)}
                className="flex w-full items-center gap-4 py-3 text-left disabled:cursor-default"
              >
                <span className={cn("w-8 text-2xl font-semibold num-mono", n ? t.count : "text-muted-foreground")}>{n}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm font-medium", n ? "text-foreground" : "text-muted-foreground")}>{issue.title}</span>
                  <span className="block text-xs text-muted-foreground">{issue.hint}</span>
                </span>
                {issue.amount !== undefined && n > 0 && <Money value={issue.amount} className="text-sm num-mono text-foreground" signClassName="text-muted-foreground" />}
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-180", n === 0 && "invisible")} />
              </button>
              {isOpen && (
                <div className="mb-3 ml-12 rounded-md bg-table-header-bg">
                  {issue.items.slice(0, PREVIEW).map((it) => (
                    <div key={it.id} className="flex items-center gap-3 border-b border-border px-3 py-2 text-sm last:border-b-0">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-foreground" title={it.name}>{it.name}</span>
                        <span className="block text-xs text-muted-foreground">{it.meta}</span>
                      </span>
                      <Money value={it.amount} className="num-mono text-foreground" signClassName="text-muted-foreground" />
                    </div>
                  ))}
                  <button type="button" onClick={issue.link.onClick} className="flex w-full items-center gap-1.5 px-3 py-2 text-xs text-accent hover:underline">
                    {n > PREVIEW ? `View all ${n} in ${issue.link.label}` : `Open ${issue.link.label}`}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
