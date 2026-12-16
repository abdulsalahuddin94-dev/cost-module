import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { categoryPath, childrenOfCategory, type CostCategory } from "@/lib/cost-data";

/**
 * Hierarchical category dropdown (Parent → Child, PRD 3.9 / 5.3 / 6.4). Only the ids in
 * `allowed` can be picked; a main category with subcategories is a heading for them.
 */
export function CategorySelect({
  categories, allowed, value, onChange, disabled, invalid, placeholder = "Select category",
}: {
  categories: CostCategory[];
  allowed: string[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
}) {
  const ok = new Set(allowed);
  const mains = categories.filter((c) => !c.parentId).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Select value={value} displayValue={value ? categoryPath(categories, value) : undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-invalid={invalid || undefined}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {mains.map((m) => {
          const kids = childrenOfCategory(categories, m.id).filter((k) => ok.has(k.id)).sort((a, b) => a.name.localeCompare(b.name));
          if (kids.length) {
            return (
              <SelectGroup key={m.id}>
                <SelectLabel className="text-xs font-semibold text-muted-foreground">{m.name}</SelectLabel>
                {kids.map((k) => <SelectItem key={k.id} value={k.id} className="pl-4">{k.name}</SelectItem>)}
              </SelectGroup>
            );
          }
          return ok.has(m.id) ? <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem> : null;
        })}
      </SelectContent>
    </Select>
  );
}
