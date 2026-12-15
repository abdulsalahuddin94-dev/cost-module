import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  TICKETS, actualOf, budgetFor, categoryPath, descendantIds, formatAmount, isCategoryUsable, newId,
  plannedInYear, ticketDate, ticketLabel, yearOf, type CostLine, type LinkType,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { Money, RiyalSign } from "@/components/Riyal";
import { toast } from "@/lib/toast";

const NO_PARENT = "none";
type Errors = Partial<Record<"name" | "category" | "planned" | "date" | "ticket", React.ReactNode>>;

/** Add / Edit cost line popup (PRD 3.3.2). Validates against the annual budget (BR-07). */
export function CostLineDialog({
  open, onOpenChange, editing, parentId: presetParent,
}: { open: boolean; onOpenChange: (o: boolean) => void; editing?: CostLine; parentId?: string }) {
  const { data, update } = useCost();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [parentId, setParentId] = useState(NO_PARENT);
  const [planned, setPlanned] = useState("");
  const [linkType, setLinkType] = useState<LinkType>("date");
  const [ticketId, setTicketId] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setCategoryId(editing?.categoryId ?? "");
    setParentId(editing?.parentId ?? presetParent ?? NO_PARENT);
    setPlanned(editing ? String(editing.planned) : "");
    setLinkType(editing?.linkType ?? "date");
    setTicketId(editing?.ticketId ?? "");
    setDate(editing?.date ?? "");
    setErrors({});
  }, [open, editing, presetParent]);

  const clear = (k: keyof Errors) => setErrors((x) => ({ ...x, [k]: undefined }));

  const categoryOptions = data.categories
    .filter((c) => isCategoryUsable(data.categories, c.id) || c.id === editing?.categoryId)
    .map((c) => ({ id: c.id, label: categoryPath(data.categories, c.id) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const blocked = new Set(editing ? [editing.id, ...descendantIds(data.lines, editing.id)] : []);
  const parentOptions = data.lines.filter((l) => !blocked.has(l.id));

  function save() {
    const value = Number(planned);
    const lineDate = linkType === "ticket" ? ticketDate(ticketId) : date;
    const next: Errors = {};
    if (!name.trim()) next.name = "Enter the cost line name";
    if (!categoryId) next.category = "Select the cost category";
    if (!planned) next.planned = "Enter the planned amount";
    else if (!(value > 0)) next.planned = "Enter an amount greater than 0";
    if (linkType === "date" && !date) next.date = "Select the planned date";
    if (linkType === "ticket" && !ticketId) next.ticket = "Select the ticket";

    if (!next.planned && lineDate) {
      const year = yearOf(lineDate);
      const budget = budgetFor(data.budgets, year);
      const actual = editing ? actualOf(data.spends, editing.id) : 0;
      if (!budget) next.planned = `There is no budget for ${year}. Add the ${year} budget first.`;
      else {
        const available = budget.amount - plannedInYear(data.lines, year, editing?.id);
        if (value > available) next.planned = <>Exceeds the {year} budget. Available: <Money value={Math.max(0, available)} /></>;
        else if (value < actual) next.planned = <>Can&apos;t be less than the actual spend (<Money value={actual} />)</>;
      }
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    const record: CostLine = {
      id: editing?.id ?? newId("cl"),
      name: name.trim(),
      categoryId,
      parentId: parentId === NO_PARENT ? null : parentId,
      planned: value,
      linkType,
      ticketId: linkType === "ticket" ? ticketId : null,
      date: lineDate,
    };
    update((d) => ({ ...d, lines: editing ? d.lines.map((l) => (l.id === editing.id ? record : l)) : [...d.lines, record] }));
    toast.done("Cost line", editing ? "updated" : "created");
    onOpenChange(false);
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit cost line" : "Add a cost line"}
      submitLabel="Save"
      onSubmit={save}
    >
      <Field label="Name" htmlFor="cl-name" error={errors.name}>
        <Input id="cl-name" value={name} onChange={(e) => { setName(e.target.value); clear("name"); }} placeholder="Enter cost line name" />
      </Field>
      <Field label="Cost category" error={errors.category}>
        <Select
          value={categoryId}
          displayValue={categoryId ? categoryPath(data.categories, categoryId) : undefined}
          onValueChange={(v) => { setCategoryId(v); clear("category"); }}
        >
          <SelectTrigger aria-invalid={!!errors.category || undefined}>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {categoryOptions.map((o) => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Parent cost line" optional hint="Leave empty to create a main cost line.">
        <Select
          value={parentId}
          displayValue={parentId === NO_PARENT ? "No parent (main cost line)" : data.lines.find((l) => l.id === parentId)?.name}
          onValueChange={setParentId}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select parent cost line" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_PARENT}>No parent (main cost line)</SelectItem>
            {parentOptions.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Field label={<>Planned amount (<RiyalSign />)</>} htmlFor="cl-planned" error={errors.planned}>
        <Input
          id="cl-planned"
          type="number"
          min={0}
          inputMode="decimal"
          value={planned}
          onChange={(e) => { setPlanned(e.target.value); clear("planned"); }}
          placeholder="Enter amount"
        />
      </Field>
      <Field label="Linked to">
        <RadioGroup value={linkType} onValueChange={(v) => { setLinkType(v as LinkType); clear("ticket"); clear("date"); clear("planned"); }} className="flex gap-6 pt-1">
          <label className="flex items-center gap-2 text-sm text-foreground"><RadioGroupItem value="date" />Fixed date</label>
          <label className="flex items-center gap-2 text-sm text-foreground"><RadioGroupItem value="ticket" />Ticket</label>
        </RadioGroup>
      </Field>
      {linkType === "ticket" && (
        <Field label="Ticket" error={errors.ticket}>
          <Select
            value={ticketId}
            displayValue={ticketId ? ticketLabel(ticketId) : undefined}
            onValueChange={(v) => { setTicketId(v); clear("ticket"); clear("planned"); }}
          >
            <SelectTrigger aria-invalid={!!errors.ticket || undefined}>
              <SelectValue placeholder="Select maintenance ticket" />
            </SelectTrigger>
            <SelectContent>
              {TICKETS.map((t) => <SelectItem key={t.id} value={t.id}>{`${t.id} · ${t.title}`}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
      )}
      {linkType === "date" && (
        <Field label="Date" htmlFor="cl-date" error={errors.date}>
          <DatePicker id="cl-date" value={date} onChange={(v) => { setDate(v); clear("date"); clear("planned"); }} placeholder="Select date" />
        </Field>
      )}
    </FormDialog>
  );
}
