import type { ReactNode } from "react";
import { ChevronRight } from "@/lib/icons";
import { cn } from "@/lib/utils";

/** First cell of a hierarchical table row: indent by depth + expand / collapse chevron. */
export function TreeCell({
  depth, expandable, expanded, onToggle, children,
}: { depth: number; expandable: boolean; expanded: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: depth * 24 }}>
      {expandable ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={expanded ? "Collapse" : "Expand"}
          aria-expanded={expanded}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
        >
          <ChevronRight className={cn("h-4 w-4 transition-transform", expanded && "rotate-90")} />
        </button>
      ) : (
        <span className="h-6 w-6 shrink-0" />
      )}
      <div className="min-w-0 truncate">{children}</div>
    </div>
  );
}
