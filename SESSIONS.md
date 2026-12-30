# Sessions log

Newest first. Every session that changes code adds an entry: date, what changed, how it was verified, who (Abdul / Salma / tool).

## 2026-12-30 — Contracts: Approval date removed (Salma + Claude)
- Contracts table no longer has the "Approval date" column; the field is also removed from the contract type and the demo data. PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; table and an expanded contract checked in the browser, Dark and Light. Figma updated (16 Contracts screens).

## 2026-12-30 — Contracts: more space after the Cost column (Salma + Claude)
- Payment milestones table inside a contract: Cost no longer sits against the right border; it lines up under "Linked to". The table stays full width.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; checked in the browser, Dark and Light. Figma updated.

## 2026-12-29 — Budget details: how each category was planned (Salma + Claude)
- Budget details (live and draft): icon with a tooltip before each subcategory, never a main category (hand = entered manually, calculator = calculated from budget lines; `AllocationModeIcon.tsx`). It replaces the "Sum of budget lines" text (kept on main categories) and the file icon on budget lines there; Edit budget keeps both. The tooltips explain each option, and also show on Edit budget (icon and menu options). PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; icons and tooltips checked in the browser, Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-29 — Category budget: enter manually or calculate from budget lines (Salma + Claude)
- Add / Edit budget: the amount field of each category without subcategories has a small icon menu (hand tapping / calculator) with the two options (`AllocationInput.tsx`). Calculated amounts are read-only; switching to manual starts from the current sum. No data model change. PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; switching checked in the browser, Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-29 — Drafts open read-only, with Edit, Delete and Publish (Salma + Claude)
- Clicking a draft card opens it read-only with Delete, Edit and Publish budget, in that order (`/cost/budgets/new?draft=<id>`). Edit (`&edit=true`, also the card's pencil) has Cancel, Save as draft and Publish budget; Cancel and Save as draft go back to the draft page.
- Publish budget asks first, then moves the draft to Active. A draft that isn't ready opens in edit with its fields marked (`&check=true`).
- Active budgets have no Save as draft, on Edit budget or in its leave popup (rule confirmed by Salma; no code change needed). PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; full flow checked in the browser, draft page in Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-28 — Demo: 2028 goes back to draft on refresh (Salma + Claude)
- Every refresh restores the 2028 example draft when it was moved to Active or deleted (`withExampleDraft`), so the draft case is always visible. A 2028 budget saved as active is removed with its lines on refresh; edits to the draft itself are kept. Demo behavior only, not a business rule.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; move to Active, delete and edit, each followed by a refresh, checked in the browser.

## 2026-12-28 — Add budget: two buttons in the leave popup (Salma + Claude)
- "Save as draft" replaces "Continue editing" in the Add budget leave popup; the X stays on the page. The third button is removed from `ConfirmDialog`. Edit budget keeps "Continue editing".
- Cancel on Add / Edit budget is now a secondary (grey) button.
- Demo data: example draft for 2028. Saved demo data is kept and gets the example once (`SEED_VERSION` 7, no reset). Add budget now offers years up to three ahead, so 2029 can still be picked. PRD and PATTERNS copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; popup, Cancel and the example draft checked in the browser in Dark and Light, with new and older saved data.

## 2026-12-28 — Budget: save as draft, Active and Drafts tabs (Salma + Claude)
- Add budget: new "Save as draft" button, also in the leave popup (`ConfirmDialog` can now take a third button, `middleLabel`). Budget management has Active and Drafts tabs (`?view=drafts`); a draft opens again on `/cost/budgets/new?draft=<id>`, and Save budget moves it to Active. PRD and PATTERNS copy updated.
- Drafts are stored in `drafts`, apart from `budgets` and `lines`, so no figure counts them. Saved demo data is kept (no `SEED_VERSION` change). A year with a draft can't be picked again, and a category used in a draft can't be deleted.
- Edit budget and drafts now wait for the saved data before filling the form; before, a refresh on Edit budget filled it from the demo data.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; full flow checked in the browser (save from the button and the popup, reload, continue, delete, move to Active, older saved data), Dark and Light, and the empty state. Figma not updated yet (waits for approval).

## 2026-12-28 — Cost management: shorter statistics bar (Salma + Claude)
- Total budget now shows the lines and categories count under it ("11 lines · 7 categories"), Planned cost is removed from the bar, and "To be paid" is now "Remaining" (still planned − actual). PRD copy and the empty state text updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; bar checked in the browser in Dark and Light, and the empty state. Figma not updated yet (waits for approval).

## 2026-12-28 — Contracts wording (Salma + Claude)
- Contracts table: "Contract budget" column is now "Budget", and the nested column "Name of actual spend" is now "Name of payment milestone". Cost management keeps "Name of actual spend". PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; checked in the browser.

## 2026-12-28 — Dashboard: Contracts analysis (Salma + Claude)
- New section after Spare parts analysis with two charts: Contracts – Monthly spending (blue bars) and Contracts – Cost by type (donut with the total in the middle, so it differs from Cost by reasoning above it). They count the items received in the selected year, linked or not. PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; section checked in the browser in Dark and Light, and in a year without contracts. Figma not updated yet (waits for approval).

## 2026-12-28 — Reserved holds the budget for payment milestones (Salma + Claude)
- Linking a contract reserves its full budget on the line; each milestone received moves its cost from Reserved to Actual (`reservedOf` = contract budget − received). Replaces "total budget, information only" from the entry below.
- Reserved money is protected: manual spend, trips, spare parts and other contracts must fit planned − actual − reserved (`spendLimitError`, `spendAvailable`), the planned amount can't go below actual + reserved, and "Add actual spend" is disabled with a tooltip when all that is left is reserved.
- Linking a contract now checks its full budget, not only the items received. Demo contract Technician outsourcing is 45,000; `SEED_VERSION` 6.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; column, disabled button, refused and accepted links, and a refused manual spend checked in the browser. Figma not updated yet (waits for approval).

## 2026-12-28 — Cost management: Reserved column (Salma + Claude)
- Cost management table: new Reserved column between Planned and Actual, the total budget of the contracts linked to the budget line ("—" when none, `reservedOf`). Information only; totals and status don't use it. PRD copy and question Q17 added.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; table checked in the browser in Dark and Light, and after linking a contract.

## 2026-12-28 — Contracts: no "Linked to" filter (Salma + Claude)
- Contracts filter drawer has only Type and Date; the Linked to column stays. PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; drawer checked in the browser.

## 2026-12-28 — Nested tables: full width, even columns (Salma + Claude)
- Contracts and Cost management: the nested actual spend table reaches the right edge of the main table and keeps the vertical guide line on its left, with its columns spread evenly instead of pushed to the right.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; both pages checked in the browser, in Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-28 — Contracts page (Salma + Claude)
- New Cost sub-page Contracts (`?tab=contracts`, `ContractsTab.tsx`): contracts from CLM (name, type, start / end date, contract budget, approval date, linked to), each expanding to its actual spend items (name, received date, cost). Search, filters (Type, Date, Linked to), link / unlink to a budget line, empty state `cost-contracts`.
- Items of a linked contract show in Cost management as actual spend with source "Contract" (read only, "Managed in Contracts") and count in every total. Deleting a budget or budget line unlinks its contracts.
- Demo data: "Insulation materials" on Roof insulation block A is now two items of a linked contract (same 120,000, so totals don't change). `SEED_VERSION` 5 resets saved demo data. The store now removes the old saved data on a version change; before, a second load could read it and crash the page. PRD section 7A and questions Q14 to Q16 added.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; page, expand, Type filter, link, unlink, Cost management and the empty state checked in the browser, page in Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-28 — Spare parts: reasoning and date filters (Salma + Claude)
- Spare parts filter drawer: new Reasoning (multi-select, no search) and Date (start and end date, both included). PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; both filters checked in the browser, drawer in Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-28 — Link and Edit are both row icons, trip filters (Salma + Claude)
- Business trips and Spare parts: the "Budget line" button is now a round link icon on row hover, same as Edit and Unlink; the cell shows "Not linked" at rest. PRD copy updated.
- Business trips filter drawer: new Destination (multi-select with search) and Date (start and end date).
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; checked in the browser: both filters, hover, Link and Edit popups on Business trips (Light), the link icon on Spare parts (Dark). Figma not updated yet (waits for approval).

## 2026-12-28 — Business trips: edit an unlinked trip (Salma + Claude)
- Business trips: rows that are not linked show an Edit pencil on hover, beside "Budget line". The Edit business trip popup (`TripDialog.tsx`) changes only Classification (dropdown), Ticket no. and Cost, all mandatory. Linked rows have no Edit (unlink first). PRD copy updated.
- `AmountInput` (all amount fields): tabbing into a filled amount and typing now replaces it; before, the new digits were added to the old amount.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; hover, required errors, saving and the linked row checked in the browser, row and popup in Dark and Light. Figma not updated yet (waits for approval).

## 2026-12-23 — Budget: "Continue editing" in the unsaved changes popup (Salma + Claude)
- Add / Edit budget popup: "Save changes" is now "Continue editing" and only closes the popup (nothing is saved); the title is "Leave without saving?". Saving is done with Save budget. PRD and PATTERNS copy updated.
- Figma Cost Module: same texts in Add 8 and Edit 5 (frames renamed "Leave without saving").
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; both answers, the X, Cancel and the sidebar checked in the browser on Edit budget, popup in Dark and Light.

## 2026-12-22 — Dashboard: Spending overview is about planned (Salma + Claude)
- Spending overview: the whole bar is the planned amount, split into Actual spending (solid) and Remaining budget (striped, planned − actual). "Available budget" and the fixed "Planned" line are gone; the end of the bar reads "Planned" with its amount. Percentages are of planned, not of the total budget.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; checked in the browser in Dark and Light with each figure hovered.

## 2026-12-22 — Budget details: no top Add budget line button (Salma + Claude)
- Budget details header has only Edit budget, now the Primary button. Lines are added from the plus icon on their category. PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; checked in the browser in Dark and Light.

## 2026-12-22 — Edit budget: save before leaving (Salma + Claude)
- Add / Edit budget with unsaved changes: Cancel, sidebar, breadcrumb and browser back ask "Save changes before leaving?" (Leave without saving / Save changes; the X stays). Replaces the "Discard unsaved changes?" popup, which only covered Cancel. Refresh and tab close show the browser's own prompt.
- Save changes validates first; with an error the user stays on the page and sees the field.
- Adding, editing or deleting a line there now says "Save the budget to confirm." instead of a success message, and so does the delete popup. `ConfirmDialog` has an optional `onCancel`.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; each way out, both answers and the invalid total checked in the browser on Edit budget, popup in Dark and Light.

## 2026-12-22 — Budget details: no budget line edit / delete (Salma + Claude)
- Budget details (view): budget line rows no longer show Edit / Delete; lines are edited and deleted from Edit budget only. Adding a line from the view stays. PRD copy updated.
- Verified: `npx tsc --noEmit`, `npm test` and `npm run build` OK; checked in the browser in Dark and Light, the empty state preview, and that Edit budget still shows both actions.

## 2026-12-22 — Dashboard is the first Cost page (Salma + Claude)
- Dashboard moved to the top of the Cost sub-items in the sidebar and is now the default page: `/` and `/cost` open `?tab=dashboard` (AppSidebar `defaultTab`, `COST_TABS` order, `index.tsx` redirect, `cost.index.tsx` default).
- Verified: `npm run build` OK; in the browser `/` lands on Dashboard and the sidebar reads Dashboard, Cost category, Budget management, Cost management, Business trips, Spare parts.

## 2026-12-22 — Spare parts "Item" (Salma + Claude)
- Spare parts table: column "Item name" renamed "Item".
- Attention required stays as it was (rows open the list of items); a link-only version was tried and reverted the same day.
- Verified: `npm run build` OK.

## 2026-12-21 — Dashboard polish (Salma + Claude)
- Top cost destinations: amounts in the main text color (white in Dark, black in Light), fuller bars (solid for the first 40%, then a partial fade), 12px between cities.
- Spare parts analysis: 8px more above and below both card titles, taller rows in Cost by reasoning, both cards the same height (monthly chart grows to fill, gridlines spread over its height).
- Verified: `npm run build` OK; checked in the browser (Dark; amount color also in Light).

## 2026-12-21 — Dashboard tab from the "MEM Cost dashboard" proposal (Salma + Claude)
- New Dashboard sub-page (`?tab=dashboard`, `DashboardTab.tsx`), the PRD says the dashboard is defined separately, so the proposal defines it. Financial year select in the title row (PageActions).
- Budget overview and Spending overview: two interactive bullet-bar cards (`OverviewCards.tsx`): solid / striped textures, hovering a figure highlights its part of the bar with a bracket; Total budget fills the bar blue; Spending shows a fixed "Planned" limit line.
- Attention required: two cards (`AttentionCard.tsx`), Financial (overdue and nearing-limit budget lines) and Integration (business trips / spare parts not linked to a budget line); rows expand to the first 3 items and link to the page that fixes them.
- CapEx vs OpEx: one card per type with planned / actual labelled bars on a shared scale, utilization and remaining; Year to date / Full year (`CapexOpexCompare.tsx`).
- Budget allocation by category: donut beside a table that is its legend (color box per category, Share column, hover links both); table capped at about 5 rows with a sticky header.
- Monthly spending performance: key top right, y axis on the gridlines, wider bars.
- Business trips: monthly bars (no caption), cost by classification as a Nightingale (rose) chart with the total in the center, top cost destinations as fading bars (new `--chart-rank` token = CapEx chip purple) with a small red "Highest" badge.
- Spare parts: teal monthly bars; cost by reasoning as a stacked share bar plus a ranked list, total top right.
- Business trips: Cost date removed (Salma); the trip end date is used for the linked spend date, the year and the dashboard. PRD copy updated. Demo trip amounts changed for clearer charts; `SEED_VERSION` 4 so saved demo data resets.
- `PageActionsSlot` renders nothing until mounted, so actions no longer flash under the title.
- Verified: `npx tsc --noEmit` and `npm run build` OK after every change; checked in the browser in Dark (hover states, empty space, alignment). Light mode and the dashboard empty-state preview not checked yet.

## 2026-12-21 — Cost category: blocked delete lists years only (Salma + Claude)
- The "can't be deleted" popup for a category used by budget lines now lists only the financial years (each once, linked to that year's budget), not the budget line names. Text: "It is used by budget lines in the following financial year(s). You can deactivate it instead."
- Verified: `npm run build` OK.

## 2026-12-21 — Budget cards: actual amount (Salma + Claude)
- Budget management cards show Budget, Planned and Actual (actual spend in the year) side by side, millions in short form (e.g. 1.5M), thousands in full (e.g. 397,000); 4px between the riyal sign and the amount. Hovering a value shows the full amount.
- Verified: `npm run build` OK; checked in the browser (Dark).

## 2026-12-17 — Cost management: no budget line edit / delete (Salma + Claude)
- Budget line rows in Cost management no longer show Edit or Delete on hover; budget lines are edited and deleted only in Budget management. The row keeps "Add actual spend", and the expanded actual spend records keep their own Edit / Delete.
- Verified: `npx tsc --noEmit` and `npm run build` OK.

## 2026-12-16 — Reference layout for category/type (Lovable)
- Cost management now uses a compact wrapping name block with the 8px-corner classification badge to its right, centered vertically beside the whole name. This replaces the rejected inline-flow layout that let the badge drop below the text.
- Verified: platform build OK; browser checks in Dark and Light at 1590px, 1280px and 900px confirmed full Contract technicians text, an 8px name-to-badge gap, vertically centered badges and working empty-state preview. Screenshots match the reference arrangement; classification data and colors are unchanged. The existing chart clip-path hydration warning remains unrelated.
- Other classification surfaces read: Cost category and Budget page use separate Type columns; Category dialog and filter options use text choices; CapEx/OpEx chart uses legend labels. None shares the combined-cell layout defect.

## 2026-12-16 — Full category names beside cost badges (Lovable)
- Cost management category/type cells now show the full category name in inline text flow, wrapping when space is limited instead of cutting it off with an ellipsis. The classification badge stays immediately after the text with its PMO colors and 8px corners.
- Verified: platform build OK; browser checks at 1590px, 1280px and 900px in Dark and Light confirmed the full Contract technicians name fits within its cell, badge corners remain 8px, and the empty-state preview still works. An unrelated existing chart clip-path hydration warning appeared during the browser check.

## 2026-12-16 — CapEx / OpEx badge shape and placement (Lovable)
- `Pill` gained a `shape` prop (`"pill"` by default, `"rounded"` = 8px corners). CapEx / OpEx badges use `shape="rounded"` in Cost category, the budget page and Cost management, matching PMO's classification badge. In Cost management the category cell keeps the name on one truncated line with the badge directly beside it, so a two-line name no longer pushes the badge to the far edge of the cell.
- Verified: platform build OK; browser measurement confirmed 8px corners and a 6px name-to-badge gap at both 1590px and 900px widths, in the Cost category and Cost management tables.

## 2026-12-16 — PMO CapEx / OpEx colors (Lovable)
- Cost type pills now use PMO's shared classification treatment: CapEx is indigo in Light and lavender in Dark, OpEx is blue, with colored text on a soft borderless fill. The CapEx / OpEx donut and legend use the same mapping (CapEx theme accent, OpEx blue) in both themes; the PRD and patterns record the rule.
- Verified: platform build OK; browser checks confirmed the rendered badge and pie-slice colors in Dark and Light, and the Cost category / Cost management empty states.

## 2026-12-16 — Add actual spend: read-only budget line field (Claude, for Salma)
- Add / Edit actual spend popup opened from a budget line: the hint "Budget line: … · Planned …" is replaced by a disabled "Budget line" field showing the line name (after Name). From the page CTA the Category and Budget line pickers are unchanged.
- Verified: `npm run build` passes; opened the popup from a line's plus icon in the browser.

## 2026-12-16 — Actual spend list text (Claude, for Salma)
- Cost management, actual spend list under a budget line: rows use `text-sm` and `text-foreground` (was `text-xs`, with Source / Date muted); column titles are regular weight in the table header gray (`text-table-header-fg`). Each spend row has a top divider (`border-t border-border`), so rows are separated by lines.
- Verified: `npm run build` passes; checked an expanded line in the browser (Dark).

## 2026-12-16 — Cost management: compact CapEx / OpEx, no group rows (Claude, for Salma)
- CapEx / OpEx is now the last tile of the Financial statistics strip (small ring + "⃁ 162K CapEx · 41%" legend, info tooltip like the other tiles), replacing the separate chart section. `FinancialStatistics` takes an `aside` tile; with no spend the tile shows a gray ring and the `cost-capex-opex` empty-state text (shortened to fit).
- Budget lines table: the category group header rows ("Business trips › Flights · 1 budget line · Planned …") are removed as redundant with the Category / type column. Lines stay sorted by category path, then date; pagination now counts budget lines, not categories.
- Verified: `npm run build` passes; checked in the browser in Dark and Light.

## 2026-12-16 — Budget page Save in the header (Claude, for Salma)
- Add budget / Edit budget page: Cancel and Save budget moved from the bottom of the page into the title row, replacing the header "Add budget line" button (lines are still added from each category row's "+"). The details (view) page is unchanged.
- Verified: `npm run build` passes; checked Add budget in the browser, including Save with empty fields (errors and toast still show).

## 2026-12-16 — Table dates match other cells (Claude, for Salma)
- Date cells in Budget page, Cost management, Business trips and Spare parts tables dropped `text-xs` (and `text-muted-foreground` where set); they now look like the other cells. Rule added to `docs/PATTERNS.md`.
- Verified: `npm run build` passes; checked Business trips in the browser.

## 2026-12-16 — Budget lines in the budget table (Claude, for Salma)
- Budget page, Cost category budget allocation: budget line rows no longer say "Budget line" in the Type column. They hang from their category on a tree guide line (├ / └, `muted-foreground/60`, continuous across the row gaps) and carry a document icon in a small primary tile. Rows are a plain gray (new token `--table-row-nested`: Light `--p-neutral-100` 60% with white, Dark `--p-neutral-700`; Tailwind `bg-table-row-nested`; lavender tints looked off). Table cells paint their own background, so row tints must target `[&>td]`.
- Verified: `npm run build` passes; checked in the browser in Dark and Light.

## 2026-12-16 — Category dropdown hierarchy (Claude, for Salma)
- `CategorySelect` (Add budget line, Add actual spend, Link to a budget line): main categories are bright semibold headings, their subcategories hang indented from a vertical guide line, and every main category (also one without subcategories) starts its own section with a divider. Styled with the `--select-menu-*` tokens in `styles.css` (`data-select-main`, `data-select-tree`, `data-select-section`), since the open dropdown is always dark. Subcategory text uses the new `--select-menu-fg-sub` token (`--p-neutral-300`) so it doesn't read as disabled.
- Verified: `npm run build` passes; checked the open dropdown in the Add budget line popup.

## 2026-12-16 — Budget management cards (Claude, for Salma)
- Removed the general "Add budget line" button from the Budget management page (Salma's call; budget lines are still added inside a budget page). Only "Add budget" stays in the title row.
- The current financial year card shows a "Current" pill in its top-right corner; on hover it swaps for the Edit / Delete actions (same as table status pills), and a primary bar on the card's top edge (an inner `span`, so the card content stays aligned with the other cards).
- Utilization bars on the cards are green (`rag-green` token); `ui/progress` takes an optional `indicatorClassName`.
- Verified: `npm run build` passes; checked in the browser in Dark and Light, and the hover swap.

## 2026-12-16 — Link / unlink icons (Claude, for Salma)
- Business trips and Spare parts: the link and unlink icons are now Solar chain icons (`LinkLine` = link-round-angle, interlocked chain links; `Unlink` = unlink, linear), via a new `solarLinear()` helper in `lib/icons.tsx`. Used on the "Budget line" button, the linked-line chip, the Unlink row action and the Unlink confirmation.
- Verified: type check passes; checked in the browser (Light) with a linked row hovered.

## 2026-12-16 — Budget management buttons in the title row (Claude, for Salma)
- "Add budget line" and "Add budget" now sit on the same line as the "Budget management" title (through `PageActions`, like the other pages' main CTA) instead of a row above the cards.
- Verified: `npm run build` passes; checked in the browser.

## 2026-12-16 — PRD v2.0 applied (Claude, for Salma)
- Client's v2.0 PRD ("business in v2" tab of the Google Doc) replaces v1.0; `docs/PRD/cost-module-prd.md` rewritten, `questions.md` reset to the v2 open points (v1 questions removed).
- Data model (`lib/cost-data.ts`, seed v2, so stored demo data resets once): categories are two levels with OpEx / CapEx types and no default categories; budgets hold a manual or calculated total plus category planned budgets; cost lines became **budget lines** (no nesting, no ticket link, date inside the budget year); Business trips and Spare parts records whose link to a budget line creates a read-only actual spend record. Statuses are Planned / Partially utilized / Utilized / Overdue (Overdue only with zero spend).
- Sidebar: Cost category, Budget management, Cost management, Business trips, Spare parts, Dashboard. Routes: `/cost` is now a layout (`cost.tsx`) with `cost.index.tsx` for the sub-pages and `/cost/budgets/new`, `/cost/budgets/$year` (`?edit=true`) for the Add / Edit / details budget page, with a Cost › Budget management breadcrumb.
- New: budget cards, budget page (total mode, category allocations with year / category limits, buffer tags, budget line popup with English-only name and numerals, discard prompt), general Add budget line and Add actual spend CTAs with hierarchical category dropdowns, Link to a budget line popup (edit / unlink), CapEx / OpEx donut (tokens `--chart-capex` blue, `--chart-opex` lavender, CVD-checked; new primitive `--p-lavender-450`). Empty states for every new list, section and chart.
- `DatePicker` opens on a month inside its min / max range; `EmptyRegion` takes `onCta`; new `Unlink` icon.
- Verified: `npm run build` and tests pass, no type errors; checked in the browser in Dark and Light: Cost management (statistics, chart, grouped lines), Budget management cards, 2026 budget in edit mode, category limit error in Add budget line, linking a business trip to a budget line.

## 2026-12-15 — No Parent cost line field (Claude, for Salma)
- Add / Edit cost line popup: removed the "Parent cost line (Optional)" field (not in the PRD's Add cost line fields). New lines are main lines; editing keeps a line's existing parent.
- Verified: `npm run build` passes; popup opened in the browser shows Name, Cost category, Planned amount, Linked to, Date.

## 2026-12-15 — Ticket-linked cost line has no date field (Claude, for Salma)
- Add / Edit cost line: the Date field shows only for "Fixed date". A ticket-linked line takes its date from the ticket (each mock ticket in `TICKETS` now has a date; `ticketDate()`), which still drives the budget year check, status and "Due this month". Seed line "Chiller filter set" uses its ticket's date.
- Verified: `npm run build` passes; in the browser, choosing Ticket hides Date and saving a TK-1071 line shows it dated 25 Nov, 2026.

## 2026-12-15 — Add budget popup without Description (Claude, for Salma)
- Removed the optional Description field from the Add budget popup; the popup now asks only for Financial year and Budget amount. `Budget` no longer has a `description` (seed data updated). PRD line updated to note the change.
- Verified: `npm run build` passes; popup opened in the browser and shows only the two fields.

## 2026-12-14 — Segmented control switched to Nera "Segmented control" (Claude, for Salma)
- `SegmentedControl` now follows Design System - NERA node 2566:18972 (Monthly / Yearly), replacing the "secondary tabs" look: 36px container, 1px #46464F border, 8px radius, 1px inner padding, #1D1D1F fill; 32px tabs, 16px side padding, 12px medium text (line height 18); selected #292931 with white text, others #A0A0A0 on transparent. No icons (the component's icon slot is off).
- `--segmented-*` tokens updated. Light: white fill, Gray 200 border, Gray 100 selected with dark text.
- Verified: `npm run build` passes; computed styles checked against Figma in Dark; Light checked in the browser.

## 2026-12-14 — Segmented control restyled to Nera "secondary tabs" (Claude, for Salma)
- `SegmentedControl` now follows Design System - NERA › Shared components › "secondary tabs" (node 151:3205): no inner padding, 8px gap, 1px outline (#45464F Gray 600 in Dark, darker than Figma's #767680 at Salma's request), 8px radius; tabs 16 × 8 padding, 12px regular, line height 14 (30px tall); selected lavender (#DEC9FF) with #121319 text, others #A0A0A0 on #121319.
- New `--segmented-*` tokens in `styles.css` (Dark from the Figma component; Light uses white with the indigo primary for the selected tab).
- Verified: `npm run build` passes; computed styles checked against Figma in Dark; Light checked in the browser.

## 2026-12-14 — Category segmented control on Cost management (Claude, for Salma)
- New `components/ds/SegmentedControl` copied from the PMO Financials "Charts / Table" switch (36px group, 1px border, 2px padding; 32px segments, 12px medium text, active `bg-secondary`, others muted with hover to foreground).
- Cost management: All / Staff / Spare parts / Business trips / Asset master data above the cost lines table. Each segment shows the lines under that default root category (PRD default categories), sub-categories included; it stacks with search and the filter drawer. Statistics stay for the whole year.
- Verified: `npm run build` passes; checked in the browser in Dark and Light.

## 2026-12-14 — Category on two lines, outline button from Nera (Claude, for Salma)
- Cost management table: the Category name wraps to at most two lines, with the Staff / Operation tag beside it, vertically centered; row height unchanged (60px).
- Outline button matches Nera "Button / Type=outline" (Figma Design System - NERA, node 1:1081): 20px icon and 12px gap (was 16 / 8); colors, 36px height, 24px padding and 8px radius already matched. Applies to every outline button, including Add budget.
- Verified: `npm run build` passes; checked in Dark in the browser.

## 2026-12-14 — Outline buttons like PMO (Claude, for Abdul)
- "Add budget" and the "Add <year> budget" banner button now use `variant="outline"` (lavender border and text), the same as PMO's "My actions", instead of the gray `secondary`.
- `docs/PATTERNS.md`: page buttons beside the Primary use `outline`, never `secondary`.
- Verified: `npm run build` passes.

## 2026-12-14 — Top bar like PPMS Project details (Claude, for Salma)
- Rebuilt `AppTopbar` from PPMS staging /Project/Details/200: 100px tall, menu tile, "SYNTRO, COST!" greeting with typing taglines, UTC clock (16px bold time, 14px date), Light / Dark tile (shows the current mode's icon, like PPMS), initials tile. Tiles 48px with 20% radius. No notifications or wand tile.
- User menu like PPMS: initials, name and role, then "Preview empty states" (kept for the empty-state rule) and a red Logout.
- Verified: `npm run build` passes; Light and Dark checked, user menu opened.

## 2026-12-14 — Top bar trimmed, §6 financial statistics (Claude, for Salma)
- Top bar now shows only the Light / Dark toggle and the user (initials tile + name and role). Removed the menu tile, greeting, typing taglines, UTC clock, notifications and the wand; "Preview empty states" moved into the user menu.
- PRD §6 financial statistics is its own component `components/cost/FinancialStatistics.tsx`: the five indicators (Total budget, Planned cost, Spend, To be paid, Due this month) for the selected financial year, each with an info tooltip quoting the PRD calculation. Each cost line counts once with its own amounts, so parents and children are not added twice (BR-18); figures are derived, so they recalculate on every change (BR-17). "Due this month" shows "—" for other years.
- Verified: `npm run build` passes; Dark and Light checked, tooltip and user menu checked.

## 2026-12-14 — Spend column name (Claude, for Salma)
- Nested actual spend table under a cost line: first column header is now "Name of actual spend" (was "Actual spend").
- Verified: `npm run build` passes.

## 2026-12-14 — PPMS colors and hover everywhere (Claude, for Salma)
- Read the PPMS staging theme (`theme-tokens.css`, sidebar and button rules) in Light and Dark and mapped it onto our tokens: table header text (gray 600 / gray 300), white rows in Light, row hover #FBF8FF (Light) / #46464F (Dark), lilac buttons with #332D44 text in Dark, filter button (tags bg, input border, primary text).
- Sidebar like PPMS: items #061237 (Light) / #A1A8BD (Dark) with muted icons (#96A0B5 / #4D6089); hover, active and open group turn text + icon primary (#515B92 / #DEC9FF); Dark adds the faint rgba(239,238,82,.03) fill on hover / active sub-items; open group has no fill; weight stays 500. Tagline gradient yellow → white → periwinkle in Dark, #DDD rules.
- Hover behavior like PPMS: buttons keep their colors and fade to 90%; pagination numbers fade to 85%; the Filter button does not change on hover (replaces the purple hover from the previous session).
- Verified: `npm run build` passes; Light and Dark checked with sidebar and table-row hover.

## 2026-12-14 — Syntro logo and Filter button (Claude, for Salma)
- Sidebar uses the Syntro logo (`src/assets/syntro-logo.png`, collapsed `syntro-mark.png`, downloaded from the PPMS staging app with Salma's OK). The file has white lettering, so Light mode flips it with a CSS filter (`.syntro-logo`).
- Filter button (shared `PageToolbar`) styled like Syntro: grey border (`--filter-button-border`), transparent fill, indigo text and 20 px icon, 8 px radius. Hover turns it purple (primary border + 10% primary tint) in both modes.
- Verified: `npm run build` passes; checked Light and Dark, hover state and the filter drawer.

## 2026-12-14 — Cost sub-pages back in the sidebar (Claude, for Salma)
- Salma meant sidebar sub-items, not a tab bar: Cost category, Cost management and Dashboard are sub-items under "Cost" again (Syntro style: chevron, dot bullets, 13 px, active = indigo text), and the page title is the sub-page name. Removed the in-page tabs. Collapsed sidebar opens them in a popover.
- Verified: `npm run build` passes; checked in the browser.

## 2026-12-14 — Syntro shell, riyal sign, Cost tabs (Claude, for Salma)
- Shell copied from the Nera PPMS staging app (Syntro): white sidebar in Light / #12131A in Dark with the yellow top corner, gradient "Enabling innovation in aviation" tagline and periwinkle bottom corner; 100 px top bar with "SYNTRO, COST!", typing taglines, UTC clock and square icon tiles; footer. Tokens: `--header-icon-*`, `--brand-*`, Syntro primitives in `styles.css` (both modes). Sidebar is 270 px, nav text 13 px, active item = indigo text (no pill).
- The sidebar logo is still the Nera logo: the Syntro logo files need Salma's OK to download.
- Money shows the Saudi riyal sign (`src/components/Riyal.tsx`, SVG from the staging app) in table headers, statistics, popup labels and validation messages. `Field` label / error accept React nodes.
- Business stays on the PRD (Salma): removed the "Cost lines" column on categories and the extra statistic figures / utilization colors taken from PMO; statistic hints now restate the PRD §6 calculations.
- Theme toggle reads the stored theme after mount (fixes its hydration mismatch). New rules in `CLAUDE.md` (8 money, 9 PRD-only business, Syntro shell).
- Verified: `npm run build` passes; both tabs checked in Light and Dark at 1440 wide.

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
