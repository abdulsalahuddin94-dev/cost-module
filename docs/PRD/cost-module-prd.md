# MEM – Cost Management Module (PRD summary, v2.0)

Source: Google Doc "Nera l MEM l Cost Module Highlevel Features", tab **business in v2** (version 2.0, consolidated requirements, currency Saudi riyal). v2.0 replaces v1.0 (2026-12-16). This file is the Markdown copy the team builds from. When the Google Doc changes, update this file in the same commit as the code. Open points: [`questions.md`](questions.md).

## 1. Overview
- A new **Cost** item in the MEM side menu with seven sections: **Cost category**, **Budget management**, **Cost management**, **Business trips**, **Spare parts**, **Contracts** (added by Salma, 2026-12-28), **Dashboard** (dashboard requirements come later).
- Goals: centralized cost management, two-level cost categories, annual budgets allocated to categories, budget lines, actual spend, payment progress and overdue tracking, Business trips and Spare parts costs linked to budget lines, financial statistics.

## 2. Cost category
A hierarchical lookup with **two levels only**: main category (parent) → subcategory (child). No deeper nesting. Empty state when there are none.

**Add category** popup:

| Field | Requirement | Notes |
|---|---|---|
| Category name | Mandatory | |
| Description | Optional | |
| Linked parent | Optional | Only main categories. Empty = new main category. |
| Type | Mandatory | **OpEx** (operating expenditure) / **CapEx** (capital expenditure). Inherited from the parent and read-only when a parent is selected. |

**Table**: Category name, Description, Type (OpEx / CapEx), Status (Active / Inactive), Actions (Edit, Delete, Activate, Deactivate). Main categories expand to show subcategories. Paginated.

Rules: one parent at most; max Parent → Child; children inherit Type (read-only); **only active categories are available for budget allocation**. (v1's four default categories are gone.)

## 3. Budget management
- Empty state with **Add budget** CTA; saved budgets show as **cards**, newest year first: Financial year, Budget, Planned, Utilization (progress bar + %). Cards can be edited and deleted; clicking a card opens its details.
- **Add budget** opens a dedicated page:
  - **Budget information**: Financial year (mandatory); Total budget (⃁) — entered manually **or** calculated automatically as the sum of the category budgets. Both must be supported. Amounts show in financial format.
  - **Cost category budget allocation**: all active categories, Main → Sub, each with Category name, Type, Planned budget (⃁), and a plus icon "Add budget line".
    - Planned budget: English numerals, financial format. A category budget above the remaining year budget shows "Amount cannot exceed the year budget. Remaining ⃁ [amount]" and is blocked.
    - Each category without subcategories has two options in a small menu inside its amount field: **Enter manually** or **Calculate from budget lines** (Salma, 2026-12-29). A calculated amount is read-only. With no planned budget entered, a category = sum of its budget lines.
    - A main category = sum of its subcategories.
  - **Add budget line** popup (plus icon with tooltip "Add budget line"): Name (mandatory; English letters and numbers only), Cost category (mandatory; preselected and locked from the plus icon), Planned amount (⃁, mandatory; English numerals; must not exceed the remaining category planned budget when one is set: "Amount cannot exceed the category planned budget. Remaining ⃁ [amount]"), Date (mandatory; date picker limited to the selected financial year). Without a year: "Choose the budget Financial Year first".
  - **Buffer**: category planned budget − its budget lines, shown as a "Buffer (amount)" tag when positive.
  - Budget lines can be edited and deleted; category and main category amounts recalculate. Nothing is saved until **Save budget**: leaving with unsaved changes asks "Leave without saving?" (Leave without saving / Continue editing) (Salma, 2026-12-23).
  - **Save**: validates, saves the budget with its categories and lines, success message, back to the listing.
- **Drafts** (Salma, 2026-12-28): Budget management has two tabs under the title, **Active** and **Drafts**, each with its count.
  - **Save as draft** on Add budget, and in its "Leave without saving?" popup (Leave without saving / Save as draft; the X stays on the page). Nothing is mandatory in a draft.
  - Draft card: Financial year ("Not selected" when empty), Budget, Planned, number of budget lines, last saved date. Clicking it opens the draft read-only (Salma, 2026-12-29).
  - Draft page: **Edit**, **Delete** and **Publish budget**; nothing can be changed or added on it. Edit opens the form with **Cancel** (back to the draft page), **Save as draft** and **Publish budget**.
  - **Publish budget** validates the draft, asks for confirmation and moves it to Active. When something is missing, the form opens with those fields marked.
  - Drafts count in no statistic, and don't show in Cost management or the Dashboard. One budget per year, draft or active: a year that has a draft can't be picked for another budget. A category used in a draft can't be deleted.
  - A saved (active) budget can't go back to draft: Edit budget has no Save as draft, on the page or in its leave popup (Salma, 2026-12-29).
- **Budget details**: all saved information; each subcategory has an icon before its name, with a tooltip that explains its option (Enter manually or Calculate from budget lines; a category with nothing planned shows Enter manually). Main categories have no icon (Salma, 2026-12-29); budget lines can be added under a category directly (no Edit needed). Editing and deleting budget lines is done from Edit budget only (Salma, 2026-12-22).
- No general **Add budget line** CTA at the top of the page: lines are added from the plus icon of their category (Salma, 2026-12-22; the Google Doc still lists it).

## 4. Cost management
- **Financial year** filter: current year by default; lists only years with a budget; statistics and lines follow the year. Empty state when the year has no budget.
- **Table** (budget lines grouped under their categories; each line expands to its actual spend records): Name, Category / Type, Planned (⃁), Actual (⃁), Utilization, Date, Status, Actions.
- **Status** (PRD 4.4, 8.3), priority Utilized → Overdue → Partially utilized → Planned:

| Status | Condition |
|---|---|
| Planned | No actual spend and the planned date has not passed |
| Partially utilized | 0 < actual < planned (stays so after the date passes) |
| Utilized | Actual equals planned (whatever the date) |
| Overdue | The planned date has passed and actual is zero |

- Budget line actions: Edit, Delete, Add actual spend. Manual spend records: Edit, Delete. Records from Business trips / Spare parts / Contracts can't be edited or deleted here.

## 5. Actual spend
- From a budget line's plus icon (tooltip "Add actual spend"): Name, Date, Amount (⃁), all mandatory.
- From the **Add actual spend** CTA at the top of Cost management: Name, Category (hierarchical), Budget line (lines of that category), Date, Amount.
- Shown under the budget line (Name, Date, Amount). Edit / delete recalculates actual, utilization, status and statistics.
- Rules: many records per line; each belongs to one line; line actual = sum of records; actual can't exceed the line's planned amount or the annual budget; external records can't be edited or deleted from Cost management.

## 6. Business trips
- Records come from another database table (not created by users). Empty state when none. Paginated table: Employee name, Department, Destination, Start / end date, Classification (Corrective, Preventive, Training, Certification…), Ticket no., Cost, Linked to. (Cost date removed, Salma 2026-12-21; the trip's end date is used instead.)
- **Linked to**: "Not linked" until linked; on row hover a round link icon (tooltip "Link to a budget line") opens **Link to a budget line** (Category hierarchical → Budget line). Once linked: shows the line name; actions Edit link, Unlink (the trip stays).
- **Filter:** Classification, Destination (searchable list), Date (the trip starts on or after the start date and ends on or before the end date; either can be empty; Salma, 2026-12-28), Linked to.
- **Edit** (Salma, 2026-12-28): only trips that are not linked, from a pencil beside the link icon on row hover. The **Edit business trip** popup changes Classification (dropdown), Ticket no. and Cost, all mandatory; the other fields stay as received. A linked trip has no Edit: unlink it first.
- Linking creates an actual spend record under the line: Name = employee name + ticket no., Date = trip end date, Amount = cost. Not editable from Cost management; link changes are reflected there.

## 7. Spare parts
- Records come from another database table. Paginated table: Item name, Location, System, Date, Equipment, Reasoning, Price / unit, Quantity, Cost (= price / unit × quantity), Linked to.
- **Filter:** System, Reasoning (list, no search), Date (from the start date to the end date, both included; either can be empty; Salma, 2026-12-28), Linked to.
- Same link / edit / unlink flow as Business trips. Linked record: Name = item name, Date = spare part date, Amount = calculated cost.

## 7A. Contracts (Salma, 2026-12-28; not in the client's v2.0 document)
- Contracts come from the CLM product (not created or edited here). Paginated table: Contract name, Type, Start / end date, Budget, Approval date, Linked to. Empty state when none.
- A contract row expands to its **payment milestones** (its actual spend items): Name of payment milestone, Received date, Cost. A contract with no items yet has no expand arrow.
- **Filter:** Type, Date (same rule as Business trips). Search by contract name.
- Same link / unlink flow as Business trips, for the whole contract. Every item of a linked contract shows under the budget line in Cost management: Name = item name, Source = Contract, Date = received date, Amount = cost. Not editable there. Items of an unlinked contract don't count as actual spend.
- **Reserved** (Salma, 2026-12-28): linking a contract reserves its full budget on the budget line, so its payment milestones (the contract's actual spend items) always have their budget. Each milestone received moves its cost from Reserved to Actual: Reserved = contract budget − milestones received, summed over the line's contracts. Cost management shows it in a column after Planned ("—" when nothing is reserved).
- Reserved money can't be used by anything else: manual spend, business trips, spare parts and other contracts must fit planned − actual − reserved, and a line's planned amount can't go below actual + reserved. A contract can be linked only when its full budget fits. Unlinking releases what is reserved.

## 8. Calculations
- Total budget: manual, or sum of category budgets. Category planned budget: manual, or sum of its lines. Main category: sum of its children. Buffer = category planned budget − its lines.
- Actual = sum of spend records. Utilization = actual / planned × 100. Remaining = planned − actual. Spare part cost = price / unit × quantity.

## 9. Financial statistics (Cost management)
| Indicator | Calculation |
|---|---|
| Total budget | Total annual budget of the selected year, with its number of budget lines and categories under it |
| Spend | Sum of actual spend records (manual and linked) |
| Remaining | Sum of remaining amounts (planned − actual) |
| Due this month | Remaining amounts of lines dated in the current month |

Planned cost was removed from the bar, and "To be paid" renamed to "Remaining" (Salma, 2026-12-28).

No double counting of parent / child amounts (BR-34). Plus a **CapEx / OpEx** chart: total spend (riyal sign), CapEx (theme accent, indigo in Light and lavender in Dark) and OpEx (blue) amounts and shares, matching PMO.

## 10. Dashboard
Defined separately.
- **Contracts analysis** (Salma, 2026-12-28), after Spare parts analysis: "Contracts – Monthly spending" and "Contracts – Cost by type". Both count the actual spend items received in the selected year, by received date, from linked and unlinked contracts (same as Business trips and Spare parts).

## 11. Business rules
BR-01 two levels · BR-02 main categories hold children · BR-03 children inherit Type · BR-04 inherited Type read-only · BR-05 only active categories for allocation · BR-06 annual budgets · BR-07 year mandatory · BR-08 total manual or calculated · BR-09 category budgets ≤ year budget · BR-10 main = sum of children · BR-11 lines belong to a category · BR-12 line dates inside the year · BR-13 line names English letters and numbers · BR-14 lines ≤ remaining category budget · BR-15 buffer · BR-16 current year default · BR-17 year filter lists budget years · BR-18 many spend records per line · BR-19 actual ≤ planned · BR-20 actual ≤ annual budget · BR-21 manual records editable · BR-22 system records not editable here · BR-23 utilization formula · BR-24 fully spent = Utilized · BR-25 zero spend + passed date = Overdue · BR-26 partial spend is never Overdue · BR-27 trips from another table · BR-28 linking a trip creates spend · BR-29 parts from another table · BR-30 part cost = price × quantity · BR-31 linking a part creates spend · BR-32 link changes update spend · BR-33 statistics recalculate · BR-34 no double counting.

## 12. Scope (v2.0)
Everything above is included. Cost dashboard: requirements pending.
