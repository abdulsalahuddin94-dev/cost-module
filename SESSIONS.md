# Sessions log

Newest first. Every session that changes code adds an entry: date, what changed, how it was verified, who (Abdul / Salma / tool).

## 2026-12-08 — Figma working rules (Claude, for Abdul)
- Added `docs/FIGMA.md`: the Figma rules the team follows (same as PMO), linked from `CLAUDE.md`.

## 2026-12-08 — Nera foundations from PMO (Claude, for Abdul)
- Ported the PMO DS02 base: `src/styles.css` tokens (Light / Dark), all DS02 `ui` components, `ds` components (PageShell, PageToolbar, EmptyState, ScrollableTabs, PageActionsSlot), PageHeader, TableRowActions, StyledTable, TablePagination, ConfirmDeleteDialog, KpiCard, Pill, `lib/icons`, date format, empty-state preview, logos and empty-state art, `DESIGN.md` and `DS02/DESIGN.md`.
- App shell like PMO: sidebar (Dashboard only until the PRD adds modules), topbar (Nera logo, notifications, empty-state wand, Light / Dark, user menu), Poppins, dark by default. Dashboard shows its empty state.
- Team docs: `CLAUDE.md` (rules), `docs/PATTERNS.md` (PMO behaviors), `docs/PRD/` (spec goes here).
- Verified: TypeScript check and production build pass.
