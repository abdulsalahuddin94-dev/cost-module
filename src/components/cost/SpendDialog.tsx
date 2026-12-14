import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { actualOf, budgetFor, formatAmount, newId, spendInYear, yearOf, type ActualSpend, type CostLine } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { Money, RiyalSign } from "@/components/Riyal";
import { toast } from "@/lib/toast";

type Errors = Partial<Record<"name" | "date" | "amount", React.ReactNode>>;

/** Add / Edit actual spend popup (PRD 4.2). Total actual can't pass the planned amount or the budget (BR-08). */
export function SpendDialog({
  line, editing, onClose,
}: { line: CostLine | null; editing?: ActualSpend; onClose: () => void }) {
  const { data, update } = useCost();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!line) return;
    setName(editing?.name ?? "");
    setDate(editing?.date ?? "");
    setAmount(editing ? String(editing.amount) : "");
    setErrors({});
  }, [line, editing]);

  const clear = (k: keyof Errors) => setErrors((x) => ({ ...x, [k]: undefined }));

  function save() {
    if (!line) return;
    const value = Number(amount);
    const next: Errors = {};
    if (!name.trim()) next.name = "Enter the name";
    if (!date) next.date = "Select the date";
    if (!amount) next.amount = "Enter the amount";
    else if (!(value > 0)) next.amount = "Enter an amount greater than 0";
    if (!next.amount) {
      const remaining = line.planned - (actualOf(data.spends, line.id) - (editing?.amount ?? 0));
      const year = yearOf(line.date);
      const budget = budgetFor(data.budgets, year)?.amount ?? 0;
      const budgetLeft = budget - spendInYear(data, year, editing?.id);
      if (value > remaining) next.amount = <>Exceeds the planned amount. Remaining: <Money value={Math.max(0, remaining)} /></>;
      else if (value > budgetLeft) next.amount = <>Exceeds the {year} budget. Available: <Money value={Math.max(0, budgetLeft)} /></>;
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    const record: ActualSpend = { id: editing?.id ?? newId("sp"), costLineId: line.id, name: name.trim(), date, amount: value };
    update((d) => ({ ...d, spends: editing ? d.spends.map((s) => (s.id === editing.id ? record : s)) : [...d.spends, record] }));
    toast.done("Actual spend", editing ? "updated" : "added");
    onClose();
  }

  return (
    <FormDialog
      open={!!line}
      onOpenChange={(o) => !o && onClose()}
      title={editing ? "Edit actual spend" : "Add actual spend"}
      submitLabel={editing ? "Save" : "Add"}
      onSubmit={save}
    >
      {line && (
        <p className="-mt-2 text-sm text-muted-foreground">
          Cost line: <span className="text-foreground">{line.name}</span> · Planned <Money value={line.planned} />
        </p>
      )}
      <Field label="Name" htmlFor="sp-name" error={errors.name}>
        <Input id="sp-name" value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} placeholder="Enter name or description" />
      </Field>
      <Field label="Date" htmlFor="sp-date" error={errors.date}>
        <DatePicker id="sp-date" value={date} onChange={(v) => { setDate(v); clear("date"); }} placeholder="Select date" />
      </Field>
      <Field label={<>Amount (<RiyalSign />)</>} htmlFor="sp-amount" error={errors.amount}>
        <Input
          id="sp-amount"
          type="number"
          min={0}
          inputMode="decimal"
          value={amount}
          onChange={(e) => { setAmount(e.target.value); clear("amount"); }}
          placeholder="Enter amount"
        />
      </Field>
    </FormDialog>
  );
}
