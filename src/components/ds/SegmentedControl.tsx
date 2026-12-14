import { cn } from "@/lib/utils";

export type Segment<T extends string> = { value: T; label: string };

/** Pill group for switching one view of the same data (PMO Financials "Charts / Table" style). */
export function SegmentedControl<T extends string>({
  segments, value, onChange, ariaLabel, className,
}: {
  segments: Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn("inline-flex h-9 shrink-0 items-center rounded-lg border border-border p-0.5", className)}>
      {segments.map((s) => {
        const active = s.value === value;
        return (
          <button
            key={s.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s.value)}
            className={cn(
              "flex h-8 items-center whitespace-nowrap rounded-md px-3 text-xs font-medium transition-colors",
              active ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
