import { cn } from "@/lib/utils";

export type Segment<T extends string> = { value: T; label: string };

/** Nera segmented control (Design System - NERA, node 2566:18972). */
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
    <div role="group" aria-label={ariaLabel} className={cn("inline-flex h-9 shrink-0 items-center rounded-md border border-segmented-border bg-segmented p-px", className)}>
      {segments.map((s) => {
        const active = s.value === value;
        return (
          <button
            key={s.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s.value)}
            className={cn(
              "flex h-8 items-center whitespace-nowrap rounded-md px-4 text-xs font-medium leading-[18px] transition-colors",
              active ? "bg-segmented-active text-segmented-active-fg" : "text-segmented-fg hover:text-foreground",
            )}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
