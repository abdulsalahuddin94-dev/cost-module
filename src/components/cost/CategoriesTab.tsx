import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageToolbar, EmptyRow } from "@/components/ds/PageToolbar";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TableRowActions } from "@/components/TableRowActions";
import { TablePagination, usePagination } from "@/components/TablePagination";
import { Pill } from "@/components/Pill";
import { EmptyRegion } from "@/lib/empty-preview";
import { Plus, ToggleActive } from "@/lib/icons";
import { TYPE_LABEL, TYPE_TONE, categoryType, childrenOfCategory, yearOf, type CostCategory } from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { CategoryDialog } from "./CategoryDialog";
import { TreeCell } from "./TreeCell";

/** Cost category sub-page (PRD 2): two-level lookup of cost categories. */
export function CategoriesTab() {
  const { data, update } = useCost();
  const cats = data.categories;
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [dialog, setDialog] = useState<{ open: boolean; editing?: CostCategory }>({ open: false });
  const [toggling, setToggling] = useState<CostCategory | null>(null);
  const [deleting, setDeleting] = useState<CostCategory | null>(null);
  const [blockedDelete, setBlockedDelete] = useState<{
    cat: CostCategory;
    reason: string;
    /** What blocks the delete, each with the financial year to open it in. */
    usedIn?: { year: number }[];
  } | null>(null);

  const filtering = Boolean(query.trim()) || typeFilter !== "all" || statusFilter !== "all";

  /* While filtering, show matches with their parents so the hierarchy stays readable. */
  const visibleIds = useMemo(() => {
    if (!filtering) return null;
    const q = query.trim().toLowerCase();
    const ids = new Set<string>();
    for (const c of cats) {
      const matches =
        (!q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) &&
        (typeFilter === "all" || categoryType(cats, c.id) === typeFilter) &&
        (statusFilter === "all" || (statusFilter === "active") === c.active);
      if (!matches) continue;
      let cur: CostCategory | undefined = c;
      while (cur) {
        ids.add(cur.id);
        cur = cur.parentId ? cats.find((x) => x.id === cur!.parentId) : undefined;
      }
    }
    return ids;
  }, [cats, filtering, query, typeFilter, statusFilter]);

  const childrenOf = (id: string | null) =>
    cats.filter((c) => c.parentId === id && (!visibleIds || visibleIds.has(c.id)));
  const roots = childrenOf(null);
  const pager = usePagination(roots);

  function confirmToggle() {
    if (!toggling) return;
    update((d) => ({ ...d, categories: d.categories.map((c) => (c.id === toggling.id ? { ...c, active: !c.active } : c)) }));
    toast.done("Cost category", toggling.active ? "deactivated" : "activated");
    setToggling(null);
  }

  function askDelete(c: CostCategory) {
    const children = childrenOfCategory(cats, c.id).length;
    const linked = [...new Set(data.lines.filter((l) => l.categoryId === c.id).map((l) => yearOf(l.date)))]
      .sort((a, b) => a - b)
      .map((year) => ({ year }));
    const budgeted = data.budgets
      .filter((b) => b.allocations[c.id] !== undefined)
      .map((b) => ({ year: b.year }))
      .sort((a, b) => a.year - b.year);
    const drafted = data.drafts.some((d) => d.allocations[c.id] !== undefined || d.lines.some((l) => l.categoryId === c.id));
    if (children) setBlockedDelete({ cat: c, reason: `It has ${children} subcategor${children === 1 ? "y" : "ies"}. Delete or move them first.` });
    else if (linked.length) setBlockedDelete({ cat: c, reason: `It is used by budget lines in the following financial year${linked.length === 1 ? "" : "s"}. You can deactivate it instead.`, usedIn: linked });
    else if (budgeted.length) setBlockedDelete({ cat: c, reason: `It has a planned budget in the following financial year${budgeted.length === 1 ? "" : "s"}. You can deactivate it instead.`, usedIn: budgeted });
    else if (drafted) setBlockedDelete({ cat: c, reason: "It is used in a draft budget. You can deactivate it instead." });
    else setDeleting(c);
  }

  function confirmDelete() {
    if (!deleting) return;
    update((d) => ({ ...d, categories: d.categories.filter((c) => c.id !== deleting.id) }));
    toast.done("Cost category", "deleted");
    setDeleting(null);
  }

  function renderRows(c: CostCategory, depth: number): React.ReactNode[] {
    const kids = childrenOf(c.id);
    const open = filtering || (expanded[c.id] ?? false);
    const type = categoryType(cats, c.id);
    const row = (
      <StyledTableRow key={c.id} className={cn("group", !c.active && "opacity-60")}>
        <StyledTableCell className="max-w-72">
          <TreeCell depth={depth} expandable={kids.length > 0} expanded={open} onToggle={() => setExpanded((e) => ({ ...e, [c.id]: !open }))}>
            <span className={depth === 0 ? "font-medium text-foreground" : "text-foreground"}>{c.name}</span>
          </TreeCell>
        </StyledTableCell>
        <StyledTableCell className="max-w-80">
          <span className="block truncate text-muted-foreground" title={c.description || undefined}>{c.description || "—"}</span>
        </StyledTableCell>
        <StyledTableCell>
          <Pill label={TYPE_LABEL[type]} tone={TYPE_TONE[type]} shape="rounded" />
        </StyledTableCell>
        <StyledTableCell>
          <TableRowActions
            isActive={c.active}
            onEdit={() => setDialog({ open: true, editing: c })}
            onToggleActive={() => setToggling(c)}
            onDelete={() => askDelete(c)}
          />
        </StyledTableCell>
      </StyledTableRow>
    );
    return [row, ...(open ? kids.flatMap((k) => renderRows(k, depth + 1)) : [])];
  }

  return (
    <div>
      <PageToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search by category name"
        resultCount={visibleIds ? visibleIds.size : cats.length}
        totalCount={cats.length}
        onReset={() => { setQuery(""); setTypeFilter("all"); setStatusFilter("all"); }}
        filterGroups={[
          { key: "type", label: "Type", value: typeFilter, onChange: setTypeFilter, options: [{ value: "all", label: "All types" }, { value: "opex", label: "OpEx" }, { value: "capex", label: "CapEx" }] },
          { key: "status", label: "Status", value: statusFilter, onChange: setStatusFilter, options: [{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }] },
        ]}
        cta={
          <Button onClick={() => setDialog({ open: true })}>
            <Plus className="h-4 w-4" />
            Add category
          </Button>
        }
      />

      <EmptyRegion id="cost-categories">
        <StyledTable>
          <StyledTableHeader>
            <StyledTableHeaderRow>
              <StyledTableHead>Category name</StyledTableHead>
              <StyledTableHead>Description</StyledTableHead>
              <StyledTableHead className="w-28">Type</StyledTableHead>
              <StyledTableHead className="w-32 text-center">Status</StyledTableHead>
            </StyledTableHeaderRow>
          </StyledTableHeader>
          <StyledTableBody>
            {roots.length === 0 ? <EmptyRow colSpan={4} /> : pager.pageItems.flatMap((c) => renderRows(c, 0))}
          </StyledTableBody>
        </StyledTable>
        <TablePagination {...pager} itemLabel="main categories" demoPages={0} className="mt-4" />
      </EmptyRegion>

      <CategoryDialog open={dialog.open} onOpenChange={(o) => setDialog((d) => ({ ...d, open: o }))} editing={dialog.editing} />

      <ConfirmDialog
        open={!!toggling}
        onOpenChange={(o) => !o && setToggling(null)}
        tone={toggling?.active ? "warning" : "success"}
        icon={ToggleActive}
        title={toggling?.active ? `Deactivate "${toggling?.name}"?` : `Activate "${toggling?.name}"?`}
        description={
          toggling?.active
            ? "It and its subcategories can no longer be used for budget allocation. Existing budget lines keep it."
            : "It can be used for budget allocation again."
        }
        confirmLabel={toggling?.active ? "Deactivate" : "Activate"}
        onConfirm={confirmToggle}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        tone="danger"
        title={`Delete "${deleting?.name}"?`}
        description="This category will be removed. This can't be undone."
        confirmLabel="Delete"
        onConfirm={confirmDelete}
      />

      <ConfirmDialog
        open={!!blockedDelete}
        onOpenChange={(o) => !o && setBlockedDelete(null)}
        tone="warning"
        title={`"${blockedDelete?.cat.name}" can't be deleted`}
        description={blockedDelete?.reason}
        confirmLabel="Got it"
        hideCancel
        onConfirm={() => setBlockedDelete(null)}
      >
        {blockedDelete?.usedIn?.length ? (
          <ul className="mx-auto flex max-h-48 w-fit list-disc flex-col gap-1.5 overflow-y-auto pl-5 text-sm text-muted-foreground">
            {blockedDelete.usedIn.map((u) => (
              <li key={u.year}>
                <Link
                  to="/cost/budgets/$year"
                  params={{ year: String(u.year) }}
                  onClick={() => setBlockedDelete(null)}
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  Financial year {u.year}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
