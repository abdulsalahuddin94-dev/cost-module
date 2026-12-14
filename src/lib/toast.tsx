import { toast } from "sonner";
import { Check } from "@/lib/icons";

/** DS02 success toast: card with a plain check mark, top right (Toaster is unstyled). */
export function notifySuccess(title: string, description?: string) {
  toast.custom(() => (
    <div className="flex w-full items-start gap-3 rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg">
      <Check className="mt-0.5 h-4 w-4 shrink-0 text-rag-green" />
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
    </div>
  ));
}
