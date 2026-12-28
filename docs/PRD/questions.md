# Open questions (Cost module, PRD v2.0)

Each question shows what the prototype does now, so the screens work while the answer is pending. When an answer arrives, update the code, this file and `cost-module-prd.md` together. v1.0 questions that v2.0 answered or made moot (tickets, cascading cost lines, default categories, Overdue vs Partially paid) were removed on 2026-12-16.

| # | Question | Prototype does now |
|---|---|---|
| Q1 | Can a budget line sit on a main category that has subcategories? PRD 3.4 shows the plus icon on every category, but 3.4.3 says a main category's amount is the sum of its children. | Lines go only on leaf categories (subcategories, or main categories without subcategories). Main categories with subcategories have no plus icon. |
| Q2 | Card "Utilization": spend ÷ budget, or planned ÷ budget? | Actual spend ÷ total budget (the module's meaning of utilization). |
| Q3 | Can a main category that already has budget lines get subcategories later? | No: it isn't offered as a parent, so its amounts keep adding up. |
| Q4 | Which category / year do Business trips and Spare parts link into? | Budget lines in the year of the trip's end date / the part's date. The cost must fit the line's remaining planned amount and the year budget, or the link is refused. |
| Q5 | Are actual spend dates limited to the budget line's year? | Yes, the date picker allows only that year. |
| Q6 | Can actual spend be added once a line is Utilized? | No, "Add actual spend" is disabled on Utilized lines. |
| Q7 | Deleting a budget line (or a budget) that has spend records | Manual spend records are deleted; linked trips and spare parts are unlinked and stay in their sections. The confirmation says so. |
| Q8 | Deleting a category used by budget lines or a category budget | Not allowed; the popup suggests deactivating it. A category with subcategories can't be deleted either. |
| Q9 | Changing the total from "manual" to a smaller amount than the categories already plan | Save is blocked with "Categories already plan ⃁ X. The total can't be less." |
| Q10 | Can a year's budget be added for any year? | The previous year, this year and the next two years, one budget per year. |
| Q11 | Type labels: the PRD writes "OPEx" and "OpEx". | Shown as "OpEx" and "CapEx". |
| Q12 | Which classifications / systems exist for trips and spare parts, and how often do new records arrive? | Sample records; the Filter drawer lists the values found in the data. |
| Q14 | Contracts: which types does CLM send? | Sample types: Construction, Maintenance, Service, Supply. |
| Q15 | Contracts: which year's budget lines can a contract link to, when it runs over two years? | Lines in the year of the contract's start date. All its items go to that one line, whatever their received date. |
| Q16 | Contracts: what if new items from CLM pass the linked line's planned amount? | Checked only when linking: the items received so far must fit the line's remaining planned amount and the year budget. The contract budget itself is not compared. |
| Q17 | Should the Reserved amount limit anything (e.g. contract budgets above the planned amount, or money left to spend)? | No, it is only shown. |
| Q13 | Dashboard KPIs and charts | Dashboard shows a "coming soon" empty state. |
