import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Money, RiyalSign } from "@/components/Riyal";
import {
  actualOf, draftFromStore, isCategoryUsable, isEnglishName, isLeaf, linesTotal, newId, reservedOf, yearRemainingFor,
  type BudgetDraft, type BudgetLine,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { AmountInput } from "./AmountInput";
import { CategorySelect } from "./CategorySelect";

type Errors = Partial<Record<"year" | "name" | "category" | "planned" | "date", React.ReactNode>>;

/**
 * Add / Edit budget line popup (PRD 3.5.1, 3.9). Works on a budget draft (the Add / Edit
 * budget page) or, with `years`, on a saved budget picked in the popup (Budget management CTA).
 */
export function BudgetLineDialog({
  open, onOpenChange, draft, years, fixedCategoryId, editing, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** The budget the line goes into. Leave out and pass `years` to pick a saved budget in the popup. */
  draft?: BudgetDraft;
  years?: number[];
  /** Set when opened from a category's plus icon: the category is preselected and locked. */
  fixedCategoryId?: string;
  editing?: BudgetLine;
  onSave: (line: BudgetLine) => void;
}) {
  const { data, rows } = useCost();
  const cats = data.categories;
  const [pickedYear, setPickedYear] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [planned, setPlanned] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setPickedYear(years?.length === 1 ? String(years[0]) : "");
    setName(editing?.name ?? "");
    setCategoryId(fixedCategoryId ?? editing?.categoryId ?? "");
    setPlanned(editing ? String(editing.planned) : "");
    setDate(editing?.date ?? "");
    setErrors({});
  }, [open, editing, fixedCategoryId, years]);

  const clear = (k: keyof Errors) => setErrors((x) => ({ ...x, [k]: undefined }));
  const budget = draft ?? (pickedYear ? draftFromStore(data, Number(pickedYear)) : null);
  const year = budget?.year ?? null;

  // Buffer the line can still use: the category's planned budget less its other lines,
  // or, when the category has no planned budget, what is left of the year budget (BR-09).
  const others = budget ? { ...budget, lines: budget.lines.filter((l) => l.id !== editing?.id) } : null;
  const allocation = others && categoryId ? others.allocations[categoryId] : undefined;
  const available = !others || !categoryId
    ? null
    : allocation !== undefined
      ? Math.max(0, allocation - linesTotal(others.lines, categoryId))
      : Math.max(0, yearRemainingFor(cats, others, categoryId) - linesTotal(others.lines, categoryId));
  const availableHint = available === null || available === Infinity
    ? undefined
    : allocation !== undefined
      ? <>Buffer available in this category: <Money value={available} /></>
      : <>Available in the {year} budget: <Money value={available} /></>;

  const allowed = cats
    .filter((c) => isLeaf(cats, c.id) && (isCategoryUsable(cats, c.id) || c.id === editing?.categoryId))
    .map((c) => c.id);

  function save() {
    const value = Number(planned);
    const next: Errors = {};
    if (years && !year) next.year = "Select the financial year";
    if (!name.trim()) next.name = "Enter the budget line name";
    else if (!isEnglishName(name)) next.name = "Use English letters and numbers only";
    if (!categoryId) next.category = "Select the cost category";
    if (!planned) next.planned = "Enter the planned amount";
    else if (!(value > 0)) next.planned = "Enter an amount greater than 0";
    if (!date) next.date = "Select the date";

    if (available !== null && !next.planned) {
      const actual = editing ? actualOf(rows, editing.id) : 0;
      const reserved = editing ? reservedOf(data, editing.id) : 0;
      if (value > available) {
        next.planned = allocation !== undefined
          ? <>Amount cannot exceed the category planned budget. Remaining <Money value={available} /></>
          : <>Amount cannot exceed the year budget. Remaining <Money value={available} /></>;
      }
      if (!next.planned && value < actual + reserved) {
        next.planned = reserved > 0
          ? <>Can&apos;t be less than its actual spend and the budget reserved for contracts (<Money value={actual + reserved} />)</>
          : <>Can&apos;t be less than its actual spend (<Money value={actual} />)</>;
      }
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    onSave({ id: editing?.id ?? newId("bl"), name: name.trim(), categoryId, planned: value, date });
    onOpenChange(false);
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit budget line" : "Add budget line"}
      submitLabel="Save"
      onSubmit={save}
    >
      {years && (
        <Field label="Financial year" error={errors.year}>
          <Select
            value={pickedYear}
            onValueChange={(v) => { setPickedYear(v); setDate(""); clear("year"); clear("planned"); }}
            searchable={false}
          >
            <SelectTrigger aria-invalid={!!errors.year || undefined}>
              <SelectValue placeholder="Select year" />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field label="Name" htmlFor="bl-name" error={errors.name}>
        <Input id="bl-name" value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} placeholder="Enter budget line name" />
      </Field>
      <Field label="Cost category" error={errors.category} hint={fixedCategoryId ? "Added under the selected category." : undefined}>
        <CategorySelect
          categories={cats}
          allowed={allowed}
          value={categoryId}
          onChange={(v) => { setCategoryId(v); clear("category"); clear("planned"); }}
          disabled={!!fixedCategoryId}
          invalid={!!errors.category}
        />
      </Field>
      <Field label={<>Planned amount (<RiyalSign />)</>} htmlFor="bl-planned" error={errors.planned} note={availableHint}>
        <AmountInput
          id="bl-planned"
          value={planned}
          onChange={(v) => { setPlanned(v); clear("planned"); }}
          onInvalidChar={() => setErrors((x) => ({ ...x, planned: "Use English numerals only" }))}
        />
      </Field>
      <Field label="Date" htmlFor="bl-date" error={errors.date} hint={year ? `Within the ${year} financial year.` : undefined}>
        <DatePicker
          id="bl-date"
          value={date}
          onChange={(v) => { setDate(v); clear("date"); }}
          min={year ? `${year}-01-01` : undefined}
          max={year ? `${year}-12-31` : undefined}
          disabled={!year}
          placeholder="Select date"
        />
      </Field>
    </FormDialog>
  );
}
