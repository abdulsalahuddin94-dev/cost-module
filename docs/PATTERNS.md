# Patterns and behaviors (carried over from Nera PMO)

These are the behaviors PMO users already know. Cost follows them so both products feel like one system. Add a line here whenever a new pattern is agreed.

## Pages and navigation
- Sidebar has two levels only: a page and its sub-pages (sub-pages open the same route with `?tab=`). Anything deeper is in-page tabs (`ScrollableTabs`).
- Breadcrumbs appear only from the third level (Module > Record > Page). Module roots show the plain page title; record pages show a back link or breadcrumb (`PageHeader` / `PageShell`).
- Page header: title (and optional subtitle) on the left, page actions on the right (`PageActionsSlot`).
- A list page = `PageToolbar` (search, Filter drawer, primary CTA "Add ...") + table + pagination.

## Lists and tables
- Row actions are round icon buttons: Edit (pencil) and Delete (red trash); extra actions follow the same shape (`TableRowActions`). Status uses `StatusPill` / badges, never colored text alone.
- Cost classifications follow PMO: CapEx uses `cost-capital` (indigo in Light, lavender in Dark) and OpEx uses `cost-operating` (blue), with colored text on a soft borderless fill. The donut keeps the same mapping through `--chart-capex` (theme accent) and `--chart-opex` (blue).
- CapEx / OpEx badges are `Pill shape="rounded"` (8px corners, never a pill), and sit immediately to the right of the full category name, vertically centered beside the whole text block — never below it or pushed to the far edge of the cell. Cost management category names wrap when needed rather than truncate (Salma, 2026-12-16).
- Page buttons: one Primary (filled) for the main action; any other button beside it is `variant="outline"` (lavender border and text, like PMO "My actions"). `secondary` (gray) is only for Cancel (Salma, 2026-12-28), not for other page or toolbar buttons.
- Pagination under every table that can grow (`TablePagination`).
- Filters open in a side drawer with groups (multi-select with search for long lists), Apply / Reset in the drawer footer; active filters show as removable chips.
- Tables keep readable widths; long text truncates with a tooltip, never wraps the row height out of shape.

## Popups and drawers
- Modal (centered) for short focused tasks and confirmations; side drawer for details, long forms and anything the user reads next to the page (rule in `DESIGN.md` > Overlays).
- Confirmation popups: icon, title as a question ("Delete this item?"), one-line body that says what happens, Cancel + action button named after the action ("Delete", "Save", "Complete stage"). Destructive = Danger tone.
- Saving a draft that removes items asks once with the count ("2 items have been deleted. Save to confirm..."); Cancel keeps the draft.
- Unsaved changes: every way out of the page (Cancel, sidebar, breadcrumb, browser back) asks "Leave without saving?" (Leave without saving / Continue editing; the X also stays on the page). Refresh and tab close use the browser's own prompt (Salma, 2026-12-23). Where the page can save a draft (Add budget), "Save as draft" replaces "Continue editing"; popups keep two buttons at most (Salma, 2026-12-28).
- Success feedback is a toast (top right) with a plain check mark.

## Forms
- Labels above fields, optional fields marked "(Optional)", required errors under the field. Dropdowns with more than 6 options get search. Radio groups only for 2 to 6 options.
- Inline composers (add a row in place) sit above the list; editing loads the item into the composer and the add button becomes a check that applies the edit.
- Buttons that need saved data first are disabled until the change is saved (e.g. a completion action is disabled while there are unsaved changes or an open edit).

## Empty states
- Every list, table, chart and section has its own empty state from `src/lib/empty-states.ts`, shown with `EmptyState` / `EmptyRegion` inside the data area (page title, tabs and toolbar stay). Editable areas say what to add ("No cost items yet" + CTA); read-only areas say there is nothing to review (no CTA).
- The topbar wand previews the current page's empty states.

## Data and state
- Derived values (health, totals, progress) are calculated from the records, never stored separately, so every view agrees.
- Demo data upgrades use a one-time version marker and stable record ids; never reset stored data the user may have edited.
- Dates follow the Date Display Standard (`DESIGN.md`, `src/lib/date-format.ts`).
- In data tables, date cells use the same text size and color as the other cells in the row (no `text-xs` / `text-muted-foreground`); only `whitespace-nowrap` (Salma, 2026-12-16).

## Technical notes
- Tailwind v4 arbitrary custom properties are written `w-[var(--x)]` or `w-(--x)`; the old `w-[--x]` form compiles to nothing.
- The app is LTR, English only.
