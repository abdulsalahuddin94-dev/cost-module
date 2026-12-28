import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { linesInYear, newId, reservedOf, spendAvailable, spendLimitError, yearOf, type ActualSpend, type BudgetLine } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { Money, RiyalSign } from "@/components/Riyal";
import { toast } from "@/lib/toast";
import { AmountInput } from "./AmountInput";
import { CategorySelect } from "./CategorySelect";

type Errors = Partial<Record<"name" | "category" | "line" | "date" | "amount", React.ReactNode>>;

/**
 * Add / Edit actual spend popup. From a budget line's plus icon the line is fixed (PRD 5.2);
 * from the page CTA the user picks a category, then one of its budget lines (PRD 5.3).
 * The total actual can't pass the line's planned amount or the year budget (BR-19, BR-20).
 */
export function SpendDialog({
  open, line, year, editing, onClose,
}: { open: boolean; line?: BudgetLine | null; year: number; editing?: ActualSpend; onClose: () => void }) {
  const { data, rows, update } = useCost();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [lineId, setLineId] = useState("");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setCategoryId(line?.categoryId ?? "");
    setLineId(line?.id ?? "");
    setDate(editing?.date ?? "");
    setAmount(editing ? String(editing.amount) : "");
    setErrors({});
  }, [open, line, editing]);

  const clear = (k: keyof Errors) => setErrors((x) => ({ ...x, [k]: undefined }));
  const yearLines = linesInYear(data.lines, year);
  const target = line ?? yearLines.find((l) => l.id === lineId);
  const lineYear = target ? yearOf(target.date) : year;
  const categoryLines = yearLines.filter((l) => l.categoryId === categoryId).sort((a, b) => a.name.localeCompare(b.name));

  const reserved = target ? reservedOf(data, target.id) : 0;
  const available = target ? spendAvailable(data, rows, target, editing?.id) : null;

  function save() {
    const value = Number(amount);
    const next: Errors = {};
    if (!name.trim()) next.name = "Enter the name";
    if (!line && !categoryId) next.category = "Select the category";
    if (!line && !lineId) next.line = "Select the budget line";
    if (!date) next.date = "Select the date";
    if (!amount) next.amount = "Enter the amount";
    else if (!(value > 0)) next.amount = "Enter an amount greater than 0";
    if (target && !next.amount) {
      const limit = spendLimitError(data, rows, target, value, editing?.id);
      const held = limit && limit.reserved > 0 ? <> (<Money value={limit.reserved} /> reserved for contracts)</> : null;
      if (limit?.kind === "planned") next.amount = <>Exceeds the planned amount. Remaining <Money value={limit.remaining} />{held}</>;
      if (limit?.kind === "budget") next.amount = <>Exceeds the {lineYear} budget. Remaining <Money value={limit.remaining} />{held}</>;
    }
    setErrors(next);
    if (Object.keys(next).length || !target) return;

    const record: ActualSpend = { id: editing?.id ?? newId("sp"), lineId: target.id, name: name.trim(), date, amount: value };
    update((d) => ({ ...d, spends: editing ? d.spends.map((s) => (s.id === editing.id ? record : s)) : [...d.spends, record] }));
    toast.done("Actual spend", editing ? "updated" : "added");
    onClose();
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={editing ? "Edit actual spend" : "Add actual spend"}
      submitLabel={editing ? "Save" : "Add"}
      onSubmit={save}
    >
      <Field label="Name" htmlFor="sp-name" error={errors.name}>
        <Input id="sp-name" value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} placeholder="Enter name" />
      </Field>
      {line ? (
        <Field label="Budget line" htmlFor="sp-line">
          <Input id="sp-line" value={line.name} disabled readOnly />
        </Field>
      ) : (
        <>
          <Field label="Category" error={errors.category}>
            <CategorySelect
              categories={data.categories}
              allowed={[...new Set(yearLines.map((l) => l.categoryId))]}
              value={categoryId}
              onChange={(v) => { setCategoryId(v); setLineId(""); clear("category"); }}
              invalid={!!errors.category}
            />
          </Field>
          <Field label="Budget line" error={errors.line} hint={categoryId ? undefined : "Select the category first."}>
            <Select
              value={lineId}
              displayValue={target?.name}
              onValueChange={(v) => { setLineId(v); clear("line"); clear("amount"); }}
              disabled={!categoryId}
            >
              <SelectTrigger aria-invalid={!!errors.line || undefined}>
                <SelectValue placeholder="Select budget line" />
              </SelectTrigger>
              <SelectContent>
                {categoryLines.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </>
      )}
      <Field label="Date" htmlFor="sp-date" error={errors.date}>
        <DatePicker
          id="sp-date"
          value={date}
          onChange={(v) => { setDate(v); clear("date"); }}
          min={`${lineYear}-01-01`}
          max={`${lineYear}-12-31`}
          placeholder="Select date"
        />
      </Field>
      <Field label={<>Amount (<RiyalSign />)</>} htmlFor="sp-amount" error={errors.amount}
        note={available !== null ? <>Buffer available on this budget line: <Money value={available} />{reserved > 0 && <> (<Money value={reserved} /> reserved for contracts)</>}</> : undefined}>
        <AmountInput
          id="sp-amount"
          value={amount}
          onChange={(v) => { setAmount(v); clear("amount"); }}
          onInvalidChar={() => setErrors((x) => ({ ...x, amount: "Use English numerals only" }))}
        />
      </Field>
    </FormDialog>
  );
}
