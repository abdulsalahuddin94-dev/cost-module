import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Calculator, ManualEntry } from "@/lib/icons";

export type AllocationMode = "manual" | "auto";

/** Tooltip of the two ways to plan a category budget, the same on Edit budget and Budget details. */
export function AllocationModeTip({ mode, side }: { mode: AllocationMode; side?: "top" | "left" }) {
  return (
    <TooltipContent side={side} className="max-w-60">
      <p className="font-semibold">{mode === "auto" ? "Calculate from budget lines" : "Enter manually"}</p>
      <p className="mt-0.5">
        {mode === "auto"
          ? "The amount is the sum of this category's budget lines. It updates when they change."
          : "The amount is typed in. Budget lines are planned within it, and what is left shows as buffer."}
      </p>
    </TooltipContent>
  );
}

/** Budget details: how a category's planned budget is set, with the same icons as the menu in AllocationInput. */
export function AllocationModeIcon({ mode }: { mode: AllocationMode }) {
  const Icon = mode === "auto" ? Calculator : ManualEntry;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={mode === "auto" ? "Calculated from budget lines" : "Entered manually"}
          tabIndex={0}
          className="mr-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 align-middle text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon className="h-4 w-4" />
        </span>
      </TooltipTrigger>
      <AllocationModeTip mode={mode} />
    </Tooltip>
  );
}
