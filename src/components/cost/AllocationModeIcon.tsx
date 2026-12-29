import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Calculator, ManualEntry } from "@/lib/icons";

/** Budget details: how a category got its planned budget, with the same icons as the menu in AllocationInput. */
export function AllocationModeIcon({ entered, hasLines }: { /** An amount was typed in. */ entered: boolean; hasLines: boolean }) {
  const auto = !entered && hasLines;
  const Icon = auto ? Calculator : ManualEntry;
  const label = auto ? "Calculated from budget lines" : entered ? "Entered manually" : "No amount entered yet";
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={label}
          tabIndex={0}
          className="mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 align-middle text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon className="h-4 w-4" />
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
