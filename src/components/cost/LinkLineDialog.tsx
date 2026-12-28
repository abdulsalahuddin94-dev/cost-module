import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Money } from "@/components/Riyal";
import { linesInYear, spendLimitError } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { CategorySelect } from "./CategorySelect";

type Errors = Partial<Record<"category" | "line", React.ReactNode>>;

/**
 * "Link to a budget line" popup for business trips, spare parts and contracts (PRD 6.4, 7.4, 7A).
 * Lists the budget lines of the record's cost year; the cost becomes actual spend on the line,
 * so it has to fit the line's planned amount and the year budget (BR-19, BR-20).
 */
export function LinkLineDialog({
  open, recordId, recordLabel, amount, amountLabel = "Cost", year, currentLineId, onSave, onClose,
}: {
  open: boolean;
  /** Id of the trip, spare part or contract; its own spend record is left out of the limit check when re-linking. */
  recordId: string;
  recordLabel: string;
  amount: number;
  /** What `amount` is: "Cost", or "Contract budget" for contracts, which reserve their full budget. */
  amountLabel?: string;
  year: number;
  currentLineId: string | null;
  onSave: (lineId: string) => void;
  onClose: () => void;
}) {
  const { data, rows } = useCost();
  const [categoryId, setCategoryId] = useState("");
  const [lineId, setLineId] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    const current = data.lines.find((l) => l.id === currentLineId);
    setCategoryId(current?.categoryId ?? "");
    setLineId(current?.id ?? "");
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentLineId]);

  const yearLines = linesInYear(data.lines, year);
  const categoryLines = yearLines.filter((l) => l.categoryId === categoryId).sort((a, b) => a.name.localeCompare(b.name));
  const line = yearLines.find((l) => l.id === lineId);

  function save() {
    const next: Errors = {};
    if (!categoryId) next.category = "Select the category";
    if (!lineId) next.line = "Select the budget line";
    if (line) {
      const limit = spendLimitError(data, rows, line, amount, recordId);
      const held = limit && limit.reserved > 0 ? <> (<Money value={limit.reserved} /> reserved for contracts)</> : null;
      if (limit?.kind === "planned") next.line = <>The {amountLabel.toLowerCase()} exceeds this line&apos;s planned amount. Remaining <Money value={limit.remaining} />{held}</>;
      if (limit?.kind === "budget") next.line = <>The {amountLabel.toLowerCase()} exceeds the {year} budget. Remaining <Money value={limit.remaining} />{held}</>;
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave(lineId);
  }

  return (
    <FormDialog open={open} onOpenChange={(o) => !o && onClose()} title="Link to a budget line" submitLabel="Save" onSubmit={save}>
      <p className="-mt-2 text-sm text-muted-foreground">
        <span className="text-foreground">{recordLabel}</span> · {amountLabel} <Money value={amount} /> · {year}
      </p>
      {yearLines.length === 0 && (
        <p className="rounded-lg border border-rag-amber/40 bg-rag-amber/10 px-3 py-2 text-sm text-foreground">
          There are no budget lines in {year}. Add them in Budget management first.
        </p>
      )}
      <Field label="Category" error={errors.category}>
        <CategorySelect
          categories={data.categories}
          allowed={[...new Set(yearLines.map((l) => l.categoryId))]}
          value={categoryId}
          onChange={(v) => { setCategoryId(v); setLineId(""); setErrors({}); }}
          invalid={!!errors.category}
        />
      </Field>
      <Field label="Budget line" error={errors.line} hint={categoryId ? undefined : "Select the category first."}>
        <Select value={lineId} displayValue={line?.name} onValueChange={(v) => { setLineId(v); setErrors((x) => ({ ...x, line: undefined })); }} disabled={!categoryId}>
          <SelectTrigger aria-invalid={!!errors.line || undefined}>
            <SelectValue placeholder="Select budget line" />
          </SelectTrigger>
          <SelectContent>
            {categoryLines.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
    </FormDialog>
  );
}
