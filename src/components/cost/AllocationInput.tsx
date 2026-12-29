import { useState } from "react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Calculator, ChevronDown, ManualEntry } from "@/lib/icons";
import { formatAmount } from "@/lib/cost-data";
import { AmountInput } from "./AmountInput";

/**
 * Planned budget of one category: typed in, or the sum of its budget lines (PRD 3.4).
 * The choice sits in a small menu inside the field, so it can repeat on every row.
 * `value` "" means nothing is entered, so the budget lines are summed.
 */
export function AllocationInput({ name, value, linesSum, hasLines, onChange, invalid }: {
  /** Category name, for screen readers. */
  name: string;
  value: string;
  linesSum: number;
  hasLines: boolean;
  onChange: (raw: string) => void;
  invalid?: boolean;
}) {
  const [autoPicked, setAutoPicked] = useState(false);
  // Clearing the amount keeps the field open for a new one until the user leaves it.
  const [typing, setTyping] = useState(false);
  const auto = value === "" && !typing && (hasLines || autoPicked);
  const ModeIcon = auto ? Calculator : ManualEntry;

  function pick(mode: string) {
    setAutoPicked(mode === "auto");
    if (mode === "auto") onChange("");
    else if (value === "" && linesSum > 0) onChange(String(linesSum));
  }

  return (
    <div className="relative">
      {auto ? (
        <div className="flex h-9 items-center justify-end rounded-md border border-border px-3 text-sm num-mono text-foreground">{formatAmount(linesSum)}</div>
      ) : (
        <div onBlur={() => setTyping(false)}>
          <AmountInput
            value={value}
            onChange={(v) => { setTyping(true); onChange(v); }}
            aria-invalid={invalid}
            className="pl-14 text-right num-mono"
          />
        </div>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`${name}: ${auto ? "calculated from budget lines" : "entered manually"}. Change`}
          title={auto ? "Calculated from budget lines" : "Entered manually"}
          className="absolute inset-y-1 left-1 flex cursor-pointer items-center gap-1 rounded-md px-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-accent-foreground"
        >
          <ModeIcon className="h-4 w-4" />
          <ChevronDown className="h-3 w-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={auto ? "auto" : "manual"} onValueChange={pick}>
            <DropdownMenuRadioItem value="manual">Enter manually</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="auto">Calculate from budget lines</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
