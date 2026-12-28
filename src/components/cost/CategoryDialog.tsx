import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  TYPE_LABEL, TYPE_NAME, categoryType, hasChildren, newId,
  type CategoryType, type CostCategory,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { toast } from "@/lib/toast";

const NO_PARENT = "none";

/** Add / Edit category popup (PRD 2.3). Two levels only: a main category or a subcategory of one. */
export function CategoryDialog({
  open, onOpenChange, editing,
}: { open: boolean; onOpenChange: (o: boolean) => void; editing?: CostCategory }) {
  const { data, update } = useCost();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState(NO_PARENT);
  const [type, setType] = useState<CategoryType | "">("");
  const [errors, setErrors] = useState<{ name?: string; type?: string }>({});

  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setDescription(editing?.description ?? "");
    setParentId(editing?.parentId ?? NO_PARENT);
    setType(editing && !editing.parentId ? editing.type : "");
    setErrors({});
  }, [open, editing]);

  // A category with subcategories stays a main category (PRD 2.5: max Parent → Child).
  const lockedAsMain = !!editing && hasChildren(data.categories, editing.id);
  // A main category that already holds budget lines or a budget can't take subcategories:
  // its amounts would no longer add up from its children (PRD 3.4.3).
  const usedDirectly = (id: string) =>
    data.lines.some((l) => l.categoryId === id) || [...data.budgets, ...data.drafts].some((b) => b.allocations[id] !== undefined) ||
    data.drafts.some((d) => d.lines.some((l) => l.categoryId === id));
  const parentOptions = data.categories
    .filter((c) => !c.parentId && c.id !== editing?.id && (hasChildren(data.categories, c.id) || !usedDirectly(c.id) || c.id === editing?.parentId))
    .map((c) => ({ id: c.id, label: c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const hasParent = parentId !== NO_PARENT;
  const inheritedType = hasParent ? categoryType(data.categories, parentId) : null;

  function save() {
    const next: typeof errors = {};
    const trimmed = name.trim();
    if (!trimmed) next.name = "Enter the category name";
    else if (
      data.categories.some(
        (c) => c.id !== editing?.id && (c.parentId ?? NO_PARENT) === parentId && c.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) next.name = "A category with this name already exists here";
    if (!hasParent && !type) next.type = "Select the type";
    setErrors(next);
    if (Object.keys(next).length) return;

    const record: CostCategory = {
      id: editing?.id ?? newId("cat"),
      name: trimmed,
      description: description.trim(),
      parentId: hasParent ? parentId : null,
      type: inheritedType ?? (type as CategoryType),
      active: editing?.active ?? true,
    };
    update((d) => ({
      ...d,
      categories: editing ? d.categories.map((c) => (c.id === editing.id ? record : c)) : [...d.categories, record],
    }));
    toast.done("Cost category", editing ? "updated" : "created");
    onOpenChange(false);
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit category" : "Add category"}
      submitLabel={editing ? "Save" : "Add"}
      onSubmit={save}
    >
      <Field label="Category name" htmlFor="cat-name" error={errors.name}>
        <Input
          id="cat-name"
          value={name}
          onChange={(e) => { setName(e.target.value); setErrors((x) => ({ ...x, name: undefined })); }}
          placeholder="Enter category name"
        />
      </Field>
      <Field label="Description" htmlFor="cat-desc" optional>
        <Textarea id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter description" />
      </Field>
      <Field
        label="Linked parent"
        optional
        hint={lockedAsMain ? "It has subcategories, so it stays a main category." : "Leave empty to create a main category."}
      >
        <Select
          value={parentId}
          displayValue={hasParent ? data.categories.find((c) => c.id === parentId)?.name : "No parent (main category)"}
          onValueChange={(v) => { setParentId(v); setErrors((x) => ({ ...x, type: undefined })); }}
          disabled={lockedAsMain}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select parent category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_PARENT}>No parent (main category)</SelectItem>
            {parentOptions.map((o) => (
              <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field
        label="Type"
        error={errors.type}
        hint={hasParent ? "Inherited from the parent category." : undefined}
      >
        <RadioGroup
          value={inheritedType ?? type}
          onValueChange={(v) => { setType(v as CategoryType); setErrors((x) => ({ ...x, type: undefined })); }}
          disabled={hasParent}
          className="flex flex-wrap gap-x-6 gap-y-2 pt-1"
        >
          {(Object.keys(TYPE_LABEL) as CategoryType[]).map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm text-foreground">
              <RadioGroupItem value={t} />
              {TYPE_LABEL[t]} – {TYPE_NAME[t]}
            </label>
          ))}
        </RadioGroup>
      </Field>
    </FormDialog>
  );
}
