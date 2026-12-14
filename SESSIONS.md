# Sessions log

Newest first. Every session that changes code adds an entry: date, what changed, how it was verified, who (Abdul / Salma / tool).

## 2026-12-14 — Cost screens restyled like PMO Costs / Cost Milestone / Cost Categories (Claude, for Salma)
- References: PMO MVP repo (project Costs tab `CostBreakdownTable`, Financials Cost Milestone strip, Organization Cost Categories) and the PM's staging pages (Project details › Costs, Cost Milestone, Cost Categories).
- Cost management: statistics are now one joined strip (label, big number, hint: lines and % of budget, utilization, SAR overdue, lines due this month) under the toolbar. Table has a first expand column with Collapse all / Expand all in the header, Category shows the name plus a Staff / Operation tag, Utilization is a colored % (green / amber over 85% / red over 100%), Linked to is a small chip (ticket chips in accent), Date in small muted text. Actual spends open as a nested "Actual spend / Date / Amount" panel under the line, like PMO.
- Cost category: added a "Cost lines" count column, inactive rows are dimmed, the toolbar shows the result count and reset.
- Toasts: ported PMO `src/lib/toast.tsx` (`toast.done("Cost line", "created")` → "Cost line created successfully !"). Added `CollapseAllToggle` from PMO (icons through `lib/icons`).
- Verified: `npm run build` passes; checked both tabs in Light and Dark at 1440 wide (no horizontal scroll), Expand all / Collapse all.

## 2026-12-14 — Add actual spend icon (Claude, for Salma)
- The "Add actual spend" row action in Cost management now uses the plus icon instead of the dollar icon.
- Verified: `npm run build` passes.

## 2026-12-14 — Cost category and Cost management screens from the PRD (Claude, for Salma)
- Added the PRD as `docs/PRD/cost-module-prd.md` (from the Google Doc) and `docs/PRD/questions.md` (PRD pending decisions + questions found while building, each with what the prototype does now).
- New `Cost` sidebar item with sub-pages Cost category, Cost management and Dashboard (`/cost?tab=`). Home redirects to Cost category.
- Cost category: hierarchical table (expand / collapse, search, Type and Status filters, pagination), Add / Edit category popup with inherited read-only Type, activate / deactivate and delete confirmations. Default categories can't be deleted, and categories with subcategories or cost lines can't be deleted.
- Cost management: financial year picker, statistics bar (Total budget, Planned cost, Spend, To be paid, Due this month), Add budget popup, cost line table with child lines and actual spend rows, Add / Edit cost line and actual spend popups with budget and planned-amount validation, calculated utilization and status (Paid → Overdue → Partially paid → Planned).
- Data: `src/lib/cost-data.ts` (model, calculations, demo data) + `src/lib/cost-store.tsx` (localStorage with a seed version marker). Added `src/lib/toast.tsx` (DS02 success toast).
- Tables use the PMO pattern: status pill at rest, row actions on hover in the same column.
- Verified: `npm run build` and `tsc` pass. Checked in the browser in Dark and Light, with popup validation and the empty-state wand on both tabs.

## 2026-12-08 — Figma working rules (Claude, for Abdul)
- Added `docs/FIGMA.md`: the Figma rules the team follows (same as PMO), linked from `CLAUDE.md`.

## 2026-12-08 — Nera foundations from PMO (Claude, for Abdul)
- Ported the PMO DS02 base: `src/styles.css` tokens (Light / Dark), all DS02 `ui` components, `ds` components (PageShell, PageToolbar, EmptyState, ScrollableTabs, PageActionsSlot), PageHeader, TableRowActions, StyledTable, TablePagination, ConfirmDeleteDialog, KpiCard, Pill, `lib/icons`, date format, empty-state preview, logos and empty-state art, `DESIGN.md` and `DS02/DESIGN.md`.
- App shell like PMO: sidebar (Dashboard only until the PRD adds modules), topbar (Nera logo, notifications, empty-state wand, Light / Dark, user menu), Poppins, dark by default. Dashboard shows its empty state.
- Team docs: `CLAUDE.md` (rules), `docs/PATTERNS.md` (PMO behaviors), `docs/PRD/` (spec goes here).
- Verified: TypeScript check and production build pass.
