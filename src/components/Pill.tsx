import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Generic rounded tag/badge (DS02): border/bg/text tone classes in, badge out.
 * Shared across Risk severity, RAG-tinted type tags, and similar enum-driven labels.
 * `shape="rounded"` gives the 8px corner PMO uses for cost classification (CapEx / OpEx).
 */
export function Pill({
  label,
  tone,
  className,
  shape = "pill",
}: {
  label: string;
  tone: string;
  className?: string;
  shape?: "pill" | "rounded";
}) {
  return (
    <Badge
      variant="outline"
      className={cn(shape === "rounded" ? "rounded-md" : "rounded-full", tone, className)}
    >
      {label}
    </Badge>
  );
}

export default Pill;
