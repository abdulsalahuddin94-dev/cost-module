import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { newId } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { RiyalSign } from "@/components/Riyal";
import { toast } from "@/lib/toast";

/** Add annual budget popup (PRD 3.2.2). One budget per financial year. */
export function BudgetDialog({
  open, onOpenChange, years, defaultYear, onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** Financial years that do not have a budget yet. */
  years: number[];
  defaultYear?: number;
  onSaved: (year: number) => void;
}) {
  const { update } = useCost();
  const [year, setYear] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<{ year?: string; amount?: string }>({});

  useEffect(() => {
    if (!open) return;
    setYear(defaultYear && years.includes(defaultYear) ? String(defaultYear) : "");
    setAmount("");
    setDescription("");
    setErrors({});
  }, [open, defaultYear, years]);

  function save() {
    const value = Number(amount);
    const next: typeof errors = {};
    if (!year) next.year = "Select the financial year";
    if (!amount) next.amount = "Enter the budget amount";
    else if (!(value > 0)) next.amount = "Enter an amount greater than 0";
    setErrors(next);
    if (Object.keys(next).length) return;
    update((d) => ({ ...d, budgets: [...d.budgets, { id: newId("bud"), year: Number(year), amount: value, description: description.trim() }] }));
    toast.done("Budget", "added");
    onSaved(Number(year));
    onOpenChange(false);
  }

  return (
    <FormDialog open={open} onOpenChange={onOpenChange} title="Add budget" submitLabel="Save" onSubmit={save}>
      <Field label="Financial year" error={errors.year}>
        <Select value={year} onValueChange={(v) => { setYear(v); setErrors((x) => ({ ...x, year: undefined })); }} searchable={false}>
          <SelectTrigger aria-invalid={!!errors.year || undefined}>
            <SelectValue placeholder="Select year" />
          </SelectTrigger>
          <SelectContent>
            {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label={<>Budget amount (<RiyalSign />)</>} htmlFor="bud-amount" error={errors.amount}>
        <Input
          id="bud-amount"
          type="number"
          min={0}
          inputMode="decimal"
          value={amount}
          onChange={(e) => { setAmount(e.target.value); setErrors((x) => ({ ...x, amount: undefined })); }}
          placeholder="Enter amount"
        />
      </Field>
      <Field label="Description" htmlFor="bud-desc" optional>
        <Textarea id="bud-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter description" />
      </Field>
    </FormDialog>
  );
}
