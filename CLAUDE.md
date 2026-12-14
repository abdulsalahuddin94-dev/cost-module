# Cost Module (Nera)

Read this file first in every session, then `docs/PATTERNS.md`, `docs/FIGMA.md` (before any Figma work), `DESIGN.md` and the newest entries of `SESSIONS.md`. Everyone on the team (Abdul, Salma, any AI tool) works the same way.

## What this is
Cost Module is a Nera product built on the **same design system, shell, rules and patterns as Nera PMO**. It must look and behave exactly like PMO; only the modules (from the PRD / RSD) are new. When a question is not answered here, do what PMO does.

- Stack: TanStack Start (React 19 + TypeScript), TanStack Router (file routes in `src/routes/`), Tailwind CSS v4 + shadcn/ui (restyled to DS02), sonner toasts, Poppins.
- Connected to Lovable: pushes to `main` sync to the Lovable project and its preview. Keep `main` working (see `AGENTS.md`, Lovable block).
- Product spec: `docs/PRD/` (add the PRD / RSD there when it arrives). Build only what it says; ask when it is unclear.

## Design system (DS02, from PMO)
- Tokens live only in `src/styles.css` (CSS variables, Light + Dark, dark is default). Never write hex / rgb / arbitrary colors or font sizes in components: use the Tailwind classes that map to the tokens (`bg-background`, `text-muted-foreground`, `bg-accent`, `border-border`, `bg-rag-red`...). A new color = a new token in `styles.css`, in both modes.
- Full reference: `DESIGN.md` (shared rules: toolbar, filter drawer, modal vs drawer, dates, buttons, badges, empty states, confirmation and standard popups, forms, tables with row actions and pagination, charts) and `DS02/DESIGN.md` (scales and changelog).
- Components: `src/components/ui/*` (DS02 shadcn), `src/components/ds/*` (PageShell, PageToolbar, EmptyState, ScrollableTabs, PageActionsSlot), plus `PageHeader`, `TableRowActions` (+ `StatusPill`), `StyledTable`, `TablePagination`, `ConfirmDeleteDialog`, `KpiCard`, `Pill`. Reuse them; never build a second version of something that exists.
- Icons: only through `src/lib/icons.tsx` (Solar / Iconsax mapped names). Add a new icon there, never import an icon library directly in a page.
- Shell: **Syntro look** (Salma, 2026-12-14), copied from the Nera PPMS staging app. `AppSidebar` (token-driven; brand block with yellow corner, "Enabling innovation in aviation" tagline, periwinkle bottom corner; two levels: a module item with a chevron and its sub-pages as dotted sub-items `?tab=`, never in-page tabs), `AppTopbar` (same as the PPMS Project details top bar: menu tile, "SYNTRO, COST!" greeting with typing taglines, UTC clock, Light / Dark tile showing the current mode, user initials tile whose menu shows name, role, "Preview empty states" and a red Logout — Salma, 2026-12-14), footer "© NERA / Crafted with ♥ by Innovation Team". New modules are added to the sidebar `items` list and to `MODULES` in `components/ds/PageShell.tsx`.

## Rules every change follows
1. **Same as PMO.** Before building anything, check how PMO does the same thing (pattern list: `docs/PATTERNS.md`). Same layout, spacing, wording style, popups, empty states and behaviors.
2. **Every list, table, chart and section has an empty state** (shared `EmptyState`, an entry in `src/lib/empty-states.ts`) so "Preview empty states" in the user menu can show it.
3. **Popups:** confirmation popups use `ui/confirm-dialog`; forms use the standard popup (`ui/form-dialog`) or a side drawer per the Modal vs Drawer rule in `DESIGN.md`. Destructive actions always confirm.
4. **Tables:** `StyledTable` + `TableRowActions` (round Edit / Delete, red trash) + `TablePagination`; filters through `PageToolbar` (search + filter drawer + primary CTA).
5. **Dates** follow the Date Display Standard in `DESIGN.md` (`src/lib/date-format.ts`).
6. **Text:** sentence case, no ALL CAPS labels, English only (the product is LTR only; no RTL work).
7. **Branding: Nera / Syntro / TeamSmart / SANS only**; no vendor names in the UI.
8. **Money:** show the Saudi riyal sign, never the text "SAR": `RiyalSign` / `Money` from `src/components/Riyal.tsx` (headers like "Planned (⃁)").
9. **Business comes only from the Costing PRD** (`docs/PRD/`). PPMS / PMO pages are a styling reference only: never copy their columns, figures, statuses or rules into Cost.
10. **Keep it small:** comments only when the why is not obvious; no dead code or unused files.
11. **Check before done:** `npm run build` passes, the page is checked in the browser in Dark and Light, and the empty state is checked with "Preview empty states" in the user menu.

## Figma (the design source)
- Design system: Figma "Design System - NERA". Cost components live only on its page **💰 Cost Component**; never change anything else in Nera (variables, styles, other pages).
- Screens: Figma file **Cost Module**, same page structure as PMO SYSTEM (Cover, Final Designs, one page per module; per feature the empty state first, then the screen, then every popup, drawer, open dropdown and toast beside it).
- Code and Figma must match: same component names, same texts, same states.
- Full Figma working rules (Nera read-only except 💰 Cost Component, tokens and Space variables only, atomic tiers, naming, page layout, publish / accept updates, safety checks): `docs/FIGMA.md`.

## How we work together (Abdul + Salma)
- **No pull requests and no waiting for review (Abdul, 2026-12-08).** Work on `main`: `git pull` before you start, work in small steps, run `npm run build`, then commit and push to `main` yourself. Lovable shows `main`, so the preview updates on its own. If a tool opened a branch or PR anyway, merge it into `main` yourself as soon as the build passes.
- Never force push or rewrite pushed history (Lovable sync). If `git push` is rejected, `git pull --rebase` (only your unpushed commits move), fix any conflict, build, push again.
- Every session that changes code adds an entry at the top of `SESSIONS.md` (date, what changed, how it was verified). This is the shared memory: read it before starting.
- A new rule or lesson that should apply from now on goes into this file or `docs/PATTERNS.md` in the same commit, so the next person's AI tool follows it.
- Never commit secrets (`.env`, keys, tokens). Lovable manages secrets.
