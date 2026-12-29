import { useEffect, useMemo, useRef, useState } from "react";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { Money, RiyalSign } from "@/components/Riyal";
import {
  StyledTable, StyledTableBody, StyledTableCell, StyledTableHead, StyledTableHeader, StyledTableHeaderRow, StyledTableRow,
} from "@/components/StyledTable";
import { TableRowActions } from "@/components/TableRowActions";
import { EmptyRegion } from "@/lib/empty-preview";
import { DeleteAction, EditAction, FileText, Send } from "@/lib/icons";
import { formatDateWithYear } from "@/lib/date-format";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import {
  TYPE_LABEL, TYPE_TONE, actualOf, allocatedTotal, bufferOf, budgetFor, categoryPlanned, categoryType, childrenOfCategory,
  draftFromStore, formatAmount, isCategoryUsable, isLeaf, linesInYear, linesTotal, newId, todayIso, totalBudget, yearOf,
  yearRemainingFor, type BudgetDraft, type BudgetLine, type CostCategory, type CostData,
} from "@/lib/cost-data";
import { useCost } from "@/lib/cost-store";
import { AllocationInput } from "./AllocationInput";
import { AllocationModeIcon } from "./AllocationModeIcon";
import { AmountInput } from "./AmountInput";
import { BudgetLineDialog } from "./BudgetLineDialog";
import { RowIconAction } from "./RowIconAction";
import { TreeCell } from "./TreeCell";

export type BudgetPageMode = "new" | "edit" | "view";

/** Writes a budget draft into the store: the budget, and that year's budget lines (PRD 3.6). */
function commitDraft(d: CostData, draft: BudgetDraft, budgetId: string): CostData {
  const year = draft.year!;
  const kept = new Set(draft.lines.map((l) => l.id));
  const removed = new Set(linesInYear(d.lines, year).filter((l) => !kept.has(l.id)).map((l) => l.id));
  const budget = { id: budgetId, year, totalMode: draft.totalMode, total: draft.totalMode === "manual" ? draft.total : 0, allocations: draft.allocations };
  return {
    ...d,
    budgets: [...d.budgets.filter((b) => b.year !== year), budget],
    lines: [...d.lines.filter((l) => yearOf(l.date) !== year), ...draft.lines],
    spends: d.spends.filter((s) => !removed.has(s.lineId)),
    trips: d.trips.map((t) => (t.lineId && removed.has(t.lineId) ? { ...t, lineId: null } : t)),
    parts: d.parts.map((p) => (p.lineId && removed.has(p.lineId) ? { ...p, lineId: null } : p)),
    contracts: d.contracts.map((c) => (c.lineId && removed.has(c.lineId) ? { ...c, lineId: null } : c)),
  };
}

type BudgetPageProps = { mode: BudgetPageMode; year?: number; /** Saved draft to show (view) or continue (new). */ draftId?: string; /** Marks the fields that stop the draft from being published. */ check?: boolean };

/** Add budget, Edit budget and Budget details pages (PRD 3.3 – 3.8). */
export function BudgetPage(props: BudgetPageProps) {
  const { loaded } = useCost();
  // The form copies the saved budget or draft once, so it waits until the saved data is read.
  if (!loaded && (props.mode === "edit" || props.draftId)) return null;
  return <BudgetForm {...props} />;
}

function BudgetForm({ mode, year: routeYear, draftId, check }: BudgetPageProps) {
  const { data, rows, update } = useCost();
  const navigate = useNavigate();
  const cats = data.categories;
  const saved = routeYear ? budgetFor(data.budgets, routeYear) : undefined;
  const editable = mode !== "view";
  const currentYear = yearOf(todayIso());

  const initial = useMemo<BudgetDraft>(
    () => {
      const d = data.drafts.find((x) => x.id === draftId);
      if (d) return { year: d.year, totalMode: d.totalMode, total: d.total, allocations: d.allocations, lines: d.lines };
      return (routeYear && draftFromStore(data, routeYear)) || { year: null, totalMode: "manual", total: 0, allocations: {}, lines: [] };
    },
    // The draft starts from the saved budget once; later store changes don't reset what is being edited.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [routeYear, mode, draftId],
  );
  const [draftState, setDraft] = useState<BudgetDraft>(initial);
  // Details page: lines are added straight on the saved budget (PRD 3.8); editing and deleting them is on the Edit budget page.
  const savedNow = routeYear ? draftFromStore(data, routeYear) : data.drafts.find((x) => x.id === draftId);
  const draft: BudgetDraft = mode === "view" ? (savedNow ?? initial) : draftState;
  const [totalText, setTotalText] = useState(initial.totalMode === "manual" && initial.total ? String(initial.total) : "");
  const [allocText, setAllocText] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(initial.allocations).map(([k, v]) => [k, String(v)])),
  );
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [yearError, setYearError] = useState<string>();
  const [totalError, setTotalError] = useState<React.ReactNode>();
  const [lineDialog, setLineDialog] = useState<{ open: boolean; categoryId?: string; editing?: BudgetLine }>({ open: false });
  const [deletingLine, setDeletingLine] = useState<BudgetLine | null>(null);
  const [draftDialog, setDraftDialog] = useState<"publish" | "delete" | null>(null);

  // Checked once: saving the budget removes its draft while this page is still open.
  const [draftMissing] = useState(() => !!draftId && !data.drafts.some((d) => d.id === draftId));

  const freeYears = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2, currentYear + 3].filter((y) => !budgetFor(data.budgets, y));
  // One budget per year, draft or active: a year that already has another draft can't be picked.
  const hasOtherDraft = (y: number) => data.drafts.some((d) => d.year === y && d.id !== draftId);
  const total = totalBudget(cats, draft);
  const allocated = allocatedTotal(cats, draft);

  /* Active categories, plus inactive ones this budget already uses. */
  const used = (id: string) => draft.allocations[id] !== undefined || draft.lines.some((l) => l.categoryId === id);
  const shown = (c: CostCategory) => isCategoryUsable(cats, c.id) || used(c.id) || childrenOfCategory(cats, c.id).some((k) => used(k.id));
  const mains = cats.filter((c) => !c.parentId && shown(c)).sort((a, b) => a.name.localeCompare(b.name));

  function allocationError(id: string): React.ReactNode {
    const value = draft.allocations[id];
    if (value === undefined) return null;
    const remaining = yearRemainingFor(cats, draft, id);
    if (value > remaining) return <>Amount cannot exceed the year budget. Remaining <Money value={Math.max(0, remaining)} /></>;
    const lines = linesTotal(draft.lines, id);
    if (value < lines) return <>Can&apos;t be less than its budget lines (<Money value={lines} />)</>;
    return null;
  }

  function setAllocation(id: string, raw: string) {
    setAllocText((a) => ({ ...a, [id]: raw }));
    setDraft((d) => {
      const allocations = { ...d.allocations };
      if (raw === "") delete allocations[id];
      else allocations[id] = Number(raw);
      return { ...d, allocations };
    });
  }

  function openLineDialog(categoryId: string) {
    if (!draft.year) {
      setYearError("Choose the budget Financial Year first");
      toast.warning("Choose the budget Financial Year first");
      return;
    }
    setLineDialog({ open: true, categoryId });
  }

  const confirmHint = draftId ? "Save as draft or publish to confirm." : "Save the budget to confirm.";

  function saveLine(line: BudgetLine) {
    const isEdit = draft.lines.some((l) => l.id === line.id);
    if (mode === "view") {
      update((d) => ({ ...d, lines: [...d.lines, line] }));
    } else {
      setDraft((d) => ({ ...d, lines: isEdit ? d.lines.map((l) => (l.id === line.id ? line : l)) : [...d.lines, line] }));
    }
    setExpanded((e) => ({ ...e, [line.categoryId]: true }));
    if (mode === "view") toast.done("Budget line", "added");
    else toast.info(`Budget line ${isEdit ? "updated" : "added"}. ${confirmHint}`);
  }

  function confirmDeleteLine() {
    if (!deletingLine) return;
    const id = deletingLine.id;
    setDraft((d) => ({ ...d, lines: d.lines.filter((l) => l.id !== id) }));
    setDeletingLine(null);
    toast.info(`Budget line deleted. ${confirmHint}`);
  }

  /** Marks the fields that need fixing; true when the budget can be saved. */
  function validate(): boolean {
    let ok = true;
    if (!draft.year) { setYearError("Select the financial year"); ok = false; }
    if (draft.totalMode === "manual") {
      if (!(draft.total > 0)) { setTotalError("Enter the total budget"); ok = false; }
      else if (draft.total < allocated) {
        setTotalError(<>Categories already plan <Money value={allocated} />. The total can&apos;t be less.</>);
        ok = false;
      }
    }
    const badCategory = cats.find((c) => isLeaf(cats, c.id) && allocationError(c.id));
    if (badCategory) {
      setExpanded((e) => ({ ...e, [badCategory.parentId ?? badCategory.id]: true }));
      ok = false;
    }
    return ok;
  }

  /** Saves the budget as active; a draft it came from is removed. False when a field needs fixing. */
  function commit(): boolean {
    if (!validate()) { toast.error("Check the highlighted fields"); return false; }
    update((d) => ({ ...commitDraft(d, draft, saved?.id ?? newId("bud")), drafts: d.drafts.filter((x) => x.id !== draftId) }));
    toast.done("Budget", draftId ? "published" : mode === "new" ? "created" : "saved");
    leaving.current = true;
    return true;
  }

  /** Publishing can't be undone, so it asks first. A draft that isn't ready opens in edit with its fields marked. */
  function askPublish() {
    if (validate()) { setDraftDialog("publish"); return; }
    toast.error("Check the highlighted fields");
    if (!editable) navigate({ to: "/cost/budgets/new", search: { draft: draftId, edit: true, check: true } });
  }

  function deleteDraft() {
    setDraftDialog(null);
    update((d) => ({ ...d, drafts: d.drafts.filter((x) => x.id !== draftId) }));
    toast.done("Budget draft", "deleted");
    leave("drafts");
  }

  useEffect(() => {
    if (check && editable) validate();
    // Only when the page opens; after that Publish budget checks again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Keeps the budget as it is, without validation; it counts nowhere until it is published. */
  function saveDraft() {
    const record = { ...draft, id: draftId ?? newId("draft"), savedAt: todayIso() };
    update((d) => ({ ...d, drafts: [...d.drafts.filter((x) => x.id !== record.id), record] }));
    toast.done("Budget draft", "saved");
    leaving.current = true;
  }

  /** From the leave popup: back to Budget management opens its Drafts tab, any other way out goes on where it was heading. */
  function leaveAsDraft() {
    const next = blocker.status === "blocked" ? blocker.next : undefined;
    saveDraft();
    if (next?.pathname === "/cost" && (next.search as { tab?: string }).tab === "budgets") {
      blocker.reset?.();
      leave("drafts");
    } else blocker.proceed?.();
  }

  const dirty = editable && JSON.stringify(draftState) !== JSON.stringify(initial);
  const leave = (view?: "drafts") => navigate({ to: "/cost", search: { tab: "budgets", view } });
  const openDraft = (edit?: true) => navigate({ to: "/cost/budgets/new", search: { draft: draftId, edit } });
  // Every way out (Cancel, sidebar, breadcrumb, browser back) asks first; refresh and tab close use the browser's own prompt.
  const leaving = useRef(false);
  const blocker = useBlocker({
    shouldBlockFn: () => dirty && !leaving.current,
    enableBeforeUnload: () => dirty && !leaving.current,
    withResolver: true,
  });

  if ((routeYear && !saved) || draftMissing) {
    return (
      <>
        <PageHeader title="Budget not found" current="Budget not found" />
        <EmptyRegion id="cost-budget-missing" force>{null}</EmptyRegion>
      </>
    );
  }

  const draftTitle = draft.year ? `${draft.year} draft budget` : "draft budget";
  const title = draftId ? (editable ? `Edit ${draftTitle}` : draft.year ? draftTitle : "Draft budget") : mode === "new" ? "Add budget" : mode === "edit" ? `Edit ${routeYear} budget` : `${routeYear} budget`;
  const isOpen = (id: string) => expanded[id] ?? true;

  /** Vertical tree guides of ancestors that still have siblings below (x positions in px). */
  const railLines = (rails: number[]) =>
    rails.map((x) => <span key={x} aria-hidden className="absolute -bottom-1.5 -top-1.5 w-px bg-muted-foreground/60" style={{ left: x }} />);
  /** Tree guide x for the children of a row at this depth (cell padding 12 + indent + half the 24px chevron). */
  const guideXFor = (depth: number) => depth * 24 + 24;

  function lineRows(categoryId: string, depth: number, rails: number[]) {
    const lines = draft.lines.filter((l) => l.categoryId === categoryId).sort((a, b) => a.date.localeCompare(b.date));
    // Tree guide from the category's chevron (cell padding 12 + depth indent + half the 24px chevron).
    const guideX = guideXFor(depth);
    return lines.map((l, i) => {
      const last = i === lines.length - 1;
      return (
        <StyledTableRow key={l.id} className="group [&>td]:!bg-table-row-nested hover:[&>td]:!bg-table-row-hover">
          <StyledTableCell className="relative">
            {railLines(rails)}
            <span aria-hidden className={cn("absolute -top-1.5 w-px bg-muted-foreground/60", last ? "bottom-1/2" : "-bottom-1.5")} style={{ left: guideX }} />
            <span aria-hidden className={cn("absolute top-1/2 h-px bg-muted-foreground/60", editable ? "w-5" : "w-11")} style={{ left: guideX }} />
            <div className="flex min-w-0 items-center gap-2" style={{ paddingLeft: depth * 24 + (editable ? 32 : 64) }}>
              {editable && (
                <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                  <FileText className="h-3.5 w-3.5" />
                </span>
              )}
              <span className="truncate text-foreground" title={l.name}>{l.name}</span>
            </div>
          </StyledTableCell>
          <StyledTableCell />
          <StyledTableCell className="whitespace-nowrap text-foreground">{formatDateWithYear(l.date)}</StyledTableCell>
          <StyledTableCell className="num-mono text-right text-foreground">{formatAmount(l.planned)}</StyledTableCell>
          <StyledTableCell>
            {editable ? (
              <TableRowActions
                onEdit={() => setLineDialog({ open: true, editing: l })}
                onDelete={() => setDeletingLine(l)}
              />
            ) : (
              <div className="h-9" />
            )}
          </StyledTableCell>
        </StyledTableRow>
      );
    });
  }

  /**
   * One category row and, when open, its subcategories or budget lines.
   * rails: ancestor guides that pass through; last: last child of its parent (its guide stops at the middle).
   */
  function categoryRows(c: CostCategory, depth: number, rails: number[] = [], last = true): React.ReactNode[] {
    const leaf = isLeaf(cats, c.id);
    const kids = leaf ? [] : childrenOfCategory(cats, c.id).filter(shown).sort((a, b) => a.name.localeCompare(b.name));
    const lineCount = draft.lines.filter((l) => l.categoryId === c.id).length;
    const expandable = kids.length > 0 || lineCount > 0;
    const open = isOpen(c.id);
    const type = categoryType(cats, c.id);
    const planned = categoryPlanned(cats, draft, c.id);
    const buffer = bufferOf(cats, draft, c.id);
    const error = leaf ? allocationError(c.id) : null;
    const auto = leaf && draft.allocations[c.id] === undefined;
    const usable = isCategoryUsable(cats, c.id);
    const row = (
      <StyledTableRow key={c.id} className={cn("group", depth === 0 && "[&>td]:h-14", !usable && "opacity-60")}>
        <StyledTableCell className="relative max-w-80">
          {depth > 0 && (
            <>
              {railLines(rails)}
              <span aria-hidden className={cn("absolute -top-1.5 w-px bg-muted-foreground/60", last ? "bottom-1/2" : "-bottom-1.5")} style={{ left: guideXFor(depth - 1) }} />
              {/* Elbow to the chevron, or on to the name when there is no chevron. */}
              <span aria-hidden className="absolute top-1/2 h-px bg-muted-foreground/60" style={{ left: guideXFor(depth - 1), width: expandable ? 12 : 40 }} />
            </>
          )}
          <TreeCell depth={depth} expandable={expandable} expanded={open} onToggle={() => setExpanded((e) => ({ ...e, [c.id]: !open }))}>
            {leaf && depth > 0 && !editable && <AllocationModeIcon mode={auto && lineCount > 0 ? "auto" : "manual"} />}
            <span className={depth === 0 ? "text-[15px] font-semibold text-foreground" : "text-sm font-normal text-foreground"}>{c.name}</span>
            {buffer > 0 && (
              <span className="ml-2 inline-flex whitespace-nowrap rounded bg-rag-green/15 px-1.5 py-0.5 text-xs text-rag-green">
                Buffer ({formatAmount(buffer)})
              </span>
            )}
          </TreeCell>
        </StyledTableCell>
        <StyledTableCell>{depth === 0 && <Pill label={TYPE_LABEL[type]} tone={TYPE_TONE[type]} shape="rounded" />}</StyledTableCell>
        <StyledTableCell />
        <StyledTableCell className="w-56">
          {leaf && editable ? (
            <div className="space-y-1">
              <AllocationInput
                name={c.name}
                value={allocText[c.id] ?? ""}
                linesSum={linesTotal(draft.lines, c.id)}
                hasLines={lineCount > 0}
                onChange={(v) => setAllocation(c.id, v)}
                invalid={!!error}
              />
              {error ? (
                <p className="text-xs text-[var(--field-error-fg)]">{error}</p>
              ) : auto && planned > 0 ? (
                <p className="text-right text-xs text-muted-foreground">Sum of budget lines</p>
              ) : null}
            </div>
          ) : (
            <div className="text-right">
              <span className="num-mono text-foreground">{formatAmount(planned)}</span>
              {!leaf && <p className="text-xs text-muted-foreground">Sum of subcategories</p>}
              {/* Main categories have no icon, so a calculated one says it here. */}
              {leaf && depth === 0 && auto && planned > 0 && <p className="text-xs text-muted-foreground">Sum of budget lines</p>}
            </div>
          )}
        </StyledTableCell>
        <StyledTableCell>
          <div className="flex h-9 items-center justify-end">
            {leaf && usable && (editable || !draftId) && <RowIconAction label="Add budget line" onClick={() => openLineDialog(c.id)} />}
          </div>
        </StyledTableCell>
      </StyledTableRow>
    );
    if (!open) return [row];
    // Children inherit this row's pass-through guide when more siblings follow it.
    const childRails = depth > 0 && !last ? [...rails, guideXFor(depth - 1)] : rails;
    return [
      row,
      ...(leaf
        ? lineRows(c.id, depth, childRails)
        : kids.flatMap((k, i) => categoryRows(k, depth + 1, childRails, i === kids.length - 1))),
    ];
  }

  return (
    <div>
      <PageHeader
        title={title}
        current={title}
        actions={
          mode === "view" && draftId ? (
            <>
              <Button variant="dangerOutline" onClick={() => setDraftDialog("delete")}>
                <DeleteAction className="h-5 w-5" />
                Delete
              </Button>
              <Button variant="secondary" onClick={() => openDraft(true)}>
                <EditAction className="h-5 w-5" />
                Edit
              </Button>
              <Button onClick={askPublish}>
                <Send className="h-5 w-5" />
                Publish budget
              </Button>
            </>
          ) : mode === "view" ? (
            <Button onClick={() => navigate({ to: "/cost/budgets/$year", params: { year: String(routeYear) }, search: { edit: true } })}>
              <EditAction className="h-5 w-5" />
              Edit budget
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => (draftId ? openDraft() : leave())}>Cancel</Button>
              {mode === "new" && (
                <Button variant="outline" disabled={!dirty} onClick={() => { saveDraft(); if (draftId) openDraft(); else leave("drafts"); }}>Save as draft</Button>
              )}
              {draftId ? (
                <Button onClick={askPublish}>
                  <Send className="h-5 w-5" />
                  Publish budget
                </Button>
              ) : (
                <Button onClick={() => { if (commit()) leave(); }}>Save budget</Button>
              )}
            </>
          )
        }
      />

      <section className="glass-card mb-5 p-5" aria-labelledby="budget-info">
        <h2 id="budget-info" className="mb-4 text-base font-medium text-foreground">Budget information</h2>
        <div className="grid gap-5 md:grid-cols-[200px_1fr_260px]">
          <Field label="Financial year" error={yearError}>
            <Select
              value={draft.year ? String(draft.year) : ""}
              displayValue={draft.year ? String(draft.year) : undefined}
              onValueChange={(v) => { setDraft((d) => ({ ...d, year: Number(v), lines: [] })); setYearError(undefined); }}
              disabled={mode !== "new"}
              searchable={false}
            >
              <SelectTrigger aria-invalid={!!yearError || undefined}>
                <SelectValue placeholder={editable ? "Select year" : "Not selected"} />
              </SelectTrigger>
              <SelectContent>
                {freeYears.map((y) => (
                  <SelectItem key={y} value={String(y)} disabled={hasOtherDraft(y)}>{hasOtherDraft(y) ? `${y} (has a draft)` : y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Total budget">
            <RadioGroup
              value={draft.totalMode}
              onValueChange={(v) => { setDraft((d) => ({ ...d, totalMode: v as BudgetDraft["totalMode"] })); setTotalError(undefined); }}
              disabled={!editable}
              className="flex flex-wrap gap-x-6 gap-y-2 pt-2"
            >
              <label className="flex items-center gap-2 text-sm text-foreground"><RadioGroupItem value="manual" />Enter manually</label>
              <label className="flex items-center gap-2 text-sm text-foreground"><RadioGroupItem value="auto" />Calculate from category budgets</label>
            </RadioGroup>
          </Field>
          <Field label={<>Total budget (<RiyalSign />)</>} htmlFor="budget-total" error={totalError}>
            {draft.totalMode === "manual" && editable ? (
              <AmountInput
                id="budget-total"
                value={totalText}
                onChange={(v) => { setTotalText(v); setDraft((d) => ({ ...d, total: Number(v) || 0 })); setTotalError(undefined); }}
                onInvalidChar={() => setTotalError("Use English numerals only")}
                className="num-mono"
              />
            ) : (
              <div className="flex h-9 items-center text-lg font-semibold num-mono text-foreground">{formatAmount(total)}</div>
            )}
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
          <span>Allocated to categories: <Money value={allocated} className="text-foreground" /></span>
          {draft.totalMode === "manual" && (
            <span>Remaining: <Money value={Math.max(0, total - allocated)} className="text-foreground" /></span>
          )}
          <span>Budget lines: <Money value={draft.lines.reduce((a, l) => a + l.planned, 0)} className="text-foreground" /></span>
        </div>
      </section>

      <section aria-labelledby="budget-categories">
        <h2 id="budget-categories" className="mb-3 text-base font-medium text-foreground">Cost category budget allocation</h2>
        {mains.length === 0 ? (
          <EmptyRegion id="cost-budget-categories" force>{null}</EmptyRegion>
        ) : (
          <EmptyRegion id="cost-budget-categories">
            <StyledTable>
              <StyledTableHeader>
                <StyledTableHeaderRow>
                  <StyledTableHead>Category name</StyledTableHead>
                  <StyledTableHead className="w-28">Type</StyledTableHead>
                  <StyledTableHead className="w-36">Date</StyledTableHead>
                  <StyledTableHead className="w-56 text-right">Planned budget (<RiyalSign />)</StyledTableHead>
                  <StyledTableHead className="w-36"><span className="sr-only">Actions</span></StyledTableHead>
                </StyledTableHeaderRow>
              </StyledTableHeader>
              <StyledTableBody>{mains.flatMap((c) => categoryRows(c, 0))}</StyledTableBody>
            </StyledTable>
          </EmptyRegion>
        )}
      </section>

      <BudgetLineDialog
        open={lineDialog.open}
        onOpenChange={(o) => setLineDialog((d) => ({ ...d, open: o }))}
        draft={draft}
        fixedCategoryId={lineDialog.categoryId}
        editing={lineDialog.editing}
        onSave={saveLine}
      />
      <ConfirmDialog
        open={!!deletingLine}
        onOpenChange={(o) => !o && setDeletingLine(null)}
        tone="danger"
        title={`Delete "${deletingLine?.name}"?`}
        description={
          deletingLine && (actualOf(rows, deletingLine.id) > 0 || data.contracts.some((c) => c.lineId === deletingLine.id))
            ? "Its actual spend records are deleted and linked business trips, spare parts and contracts are unlinked. Category amounts are recalculated. Save the budget to confirm."
            : `Category amounts are recalculated. ${confirmHint}`
        }
        confirmLabel="Delete"
        onConfirm={confirmDeleteLine}
      />
      <ConfirmDialog
        open={draftDialog === "publish"}
        onOpenChange={(o) => !o && setDraftDialog(null)}
        tone="info"
        icon={Send}
        title={`Publish the ${draft.year} budget?`}
        description="It moves to Active and counts in Cost management and the Dashboard. A published budget can't go back to draft."
        confirmLabel="Publish"
        onConfirm={() => { setDraftDialog(null); if (commit()) leave(); }}
      />
      <ConfirmDialog
        open={draftDialog === "delete"}
        onOpenChange={(o) => !o && setDraftDialog(null)}
        tone="danger"
        title={draft.year ? `Delete the ${draft.year} draft budget?` : "Delete this draft budget?"}
        description="Everything entered in this draft will be removed. This can't be undone."
        confirmLabel="Delete"
        onConfirm={deleteDraft}
      />
      <ConfirmDialog
        open={blocker.status === "blocked"}
        onOpenChange={(o) => !o && blocker.reset?.()}
        tone="warning"
        title="Leave without saving?"
        description={
          mode === "new"
            ? "Save this budget as a draft to finish it later. If you leave without saving, your changes will be lost."
            : "This budget has unsaved changes. If you leave without saving, they will be lost."
        }
        cancelLabel="Leave without saving"
        onCancel={() => { leaving.current = true; blocker.proceed?.(); }}
        confirmLabel={mode === "new" ? "Save as draft" : "Continue editing"}
        onConfirm={mode === "new" ? leaveAsDraft : () => blocker.reset?.()}
      />
    </div>
  );
}
