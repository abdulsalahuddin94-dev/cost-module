import { cn } from "@/lib/utils";

export type Segment<T extends string> = { value: T; label: string };

/** Nera "secondary tabs" (Design System - NERA › Shared components, node 151:3205). */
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
    <div role="group" aria-label={ariaLabel} className={cn("inline-flex shrink-0 items-center gap-2 rounded-md bg-segmented outline outline-1 outline-segmented-border", className)}>
      {segments.map((s) => {
        const active = s.value === value;
        return (
          <button
            key={s.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s.value)}
            className={cn(
              "flex items-center whitespace-nowrap rounded-md px-4 py-2 text-xs font-normal leading-3.5 transition-colors",
              active ? "bg-segmented-active text-segmented-active-fg" : "bg-segmented text-segmented-fg hover:text-foreground",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
