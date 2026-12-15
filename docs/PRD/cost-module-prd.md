# MEM – Cost Management Module (PRD summary)

Source: Google Doc "Nera l MEM l Cost Module Highlevel Features" (v1.0, initial requirements baseline, currency SAR). This file is the Markdown copy the team builds from. When the Google Doc changes, update this file in the same commit as the code. Open points: [`questions.md`](questions.md).

## 1. Overview
- A new **Cost** item in the MEM side menu with three sub-tabs: **Cost category**, **Cost management**, **Dashboard**. Dashboard requirements come later.
- Goals: centralized cost management, hierarchical cost categories, annual budgets, planned cost lines, actual spend, payment progress and overdue tracking, financial statistics.

## 2. Cost category
A hierarchical lookup (parent and child categories) used to classify costs.

**Default categories** (created by default, root level, linked to MEM data): Staff, Spare Parts, Business Trips, Asset Master Data. They **cannot be deleted**, but they can be edited and activated / deactivated.

**Add category** popup:

| Field | Requirement | Notes |
|---|---|---|
| Category name | Mandatory | |
| Description | Optional | |
| Linked parent | Optional | Existing category. If set, the new category is created as its child. |
| Type | Mandatory | Staff / Operation. Inherited from the parent and read-only when a parent is selected; picked by the user otherwise. |

Workflow: Add category → popup → Add → validate → create, success message, row appears under its parent.

**Table**: Category name, Description, Type, Status (Active / Inactive), Actions. Main categories expand and collapse to show children. Paginated.

**Actions**: Edit, Delete (eligible categories only), Activate, Deactivate.

## 3. Cost management
### 3.2 Annual budget
- **Add budget** popup: Financial year (mandatory), Budget amount (SAR, mandatory). (Description field removed at Salma's request, 2026-12-15.) Save → validate → saved, success message, Total budget statistic updated.
- Rules: budgets are annual and tied to a financial year. Planned costs must not exceed the available annual budget. Actual spend must not exceed the planned amount or the annual budget. History stays accessible. A new budget can be created for a new year.
- Year transition scenarios: a new year's budget; previous year's records are kept; unpaid costs from the previous year must be handled; carry-forward vs reset is a business decision.

### 3.3 Cost lines
Planned expenses, monitored against actual spend. They support a cascading parent-child hierarchy.

**Add a cost line** popup:

| Field | Requirement | Notes |
|---|---|---|
| Name | Mandatory | |
| Cost category | Mandatory | |
| Planned amount (SAR) | Mandatory | |
| Linked to: Fixed date | Mandatory | Planned cost date (date picker). |
| Linked to: Ticket | Mandatory | Dropdown of the allowed maintenance tickets. |

Save → validate the fields and the available budget → created, success message, row appears in the table.

**Table**: Name, Category, Planned (SAR), Actual (SAR), Utilization, Linked to (Fixed date / Ticket), Date, Status, Actions. Lines expand and collapse to show their child lines.

**Actions**: Edit, Delete, Add actual spend.

**Rules**: every line has a name, category, planned amount and date. The planned amount is validated against the annual budget, and actual spend can't exceed the planned amount or the annual budget. A line can be deleted even when it has actual spend records.

## 4. Actual spend
- A cost line can hold many actual spend records, each shown on its own row under the line.
- **Add actual spend** popup: Name (mandatory), Date (mandatory), Amount (SAR, mandatory). Add → validate → record linked to the line. The line's Actual, Utilization and Status are recalculated.
- Listing columns: Name, Date, Amount (SAR), Actions (Edit / Delete). Editing or deleting a record recalculates the line.
- The line's Actual is the sum of its records. The total must not exceed the planned amount or the annual budget.

## 5. Calculations and payment status
- **Utilization (%)** = Actual / Planned × 100. Recalculated on every spend change.
- **Status**:

| Status | Condition |
|---|---|
| Planned | No actual spend, planned date not passed |
| Partially paid | 0 < actual < planned, date not passed |
| Paid | Actual equals planned |
| Overdue | Date passed and not fully paid |

Priority: Paid → Overdue → Partially paid → Planned. BR-14: Overdue overrides Partially paid once the date passes. BR-15: Paid stays Paid.

## 6. Financial statistics (statistics bar on Cost management)
| Indicator | Calculation |
|---|---|
| Total budget | Allocated budget for the selected financial year |
| Planned cost | Sum of planned amounts in the year |
| Spend | Sum of actual spend records in the year |
| To be paid | Sum of remaining amounts (planned − actual) |
| Due this month | Remaining amounts of lines whose planned date is in the current month |

Parent and child cost lines must not be double-counted (BR-18).

## 7. Dashboard
Defined in a later requirements phase.

## 8. Business rules
BR-01 four default categories · BR-02 defaults can't be deleted · BR-03 defaults can be edited and activated / deactivated · BR-04 children inherit Type · BR-05 inherited Type is read-only · BR-06 budgets are annual · BR-07 planned ≤ available budget · BR-08 actual ≤ planned and budget · BR-09 cascading cost lines · BR-10 many spend records per line · BR-11 each record belongs to one line · BR-12 actual = sum of records · BR-13 utilization formula · BR-14 overdue overrides partially paid · BR-15 paid stays paid · BR-16 lines can be deleted with spend records · BR-17 statistics recalculate on change · BR-18 no double counting.

## 9. Pending business decisions (from the PRD)
PD-01 nesting depth for cost lines / spend records · PD-02 can a budget be edited · PD-03 carry forward or reset unused budget · PD-04 unpaid costs from the previous year · PD-05 budget increase / decrease with existing planned costs · PD-06 does deleting a line delete its spend records · PD-07 deleting categories linked to cost lines · PD-8 deactivating a parent category · PD-9 dashboard.

## 10. Scope
In scope: everything above. Cost dashboard: requirements pending.
