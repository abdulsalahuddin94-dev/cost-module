import { useEffect, useState } from "react";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  TYPE_LABEL, categoryPath, categoryType, descendantIds, newId,
  type CategoryType, type CostCategory,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { notifySuccess } from "@/lib/toast";

const NO_PARENT = "none";

/** Add / Edit category popup (PRD 2.3). */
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

  // System categories stay root categories (PRD 2.2); a category cannot move under itself.
  const blocked = new Set(editing ? [editing.id, ...descendantIds(data.categories, editing.id)] : []);
  const parentOptions = data.categories
    .filter((c) => !blocked.has(c.id))
    .map((c) => ({ id: c.id, label: categoryPath(data.categories, c.id) }))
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
      system: editing?.system ?? false,
    };
    update((d) => ({
      ...d,
      categories: editing ? d.categories.map((c) => (c.id === editing.id ? record : c)) : [...d.categories, record],
    }));
    notifySuccess(editing ? "Category updated" : "Category added", `"${record.name}" is saved.`);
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
        hint={editing?.system ? "Default categories stay main categories." : "Leave empty to create a main category."}
      >
        <Select
          value={parentId}
          displayValue={hasParent ? categoryPath(data.categories, parentId) : "No parent (main category)"}
          onValueChange={(v) => { setParentId(v); setErrors((x) => ({ ...x, type: undefined })); }}
          disabled={editing?.system}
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
          className="flex gap-6 pt-1"
        >
          {(Object.keys(TYPE_LABEL) as CategoryType[]).map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm text-foreground">
              <RadioGroupItem value={t} />
              {TYPE_LABEL[t]}
            </label>
          ))}
        </RadioGroup>
      </Field>
    </FormDialog>
  );
}
