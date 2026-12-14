# Open questions (Cost module)

Each question shows what the prototype does now, so the screens work while the answer is pending. When an answer arrives, update the code, this file and `cost-module-prd.md` together.

## From the PRD (pending business decisions)
| ID | Question | Prototype does now |
|---|---|---|
| PD-01 | How deep can cost lines nest? | Unlimited nesting for cost lines. Spend records don't nest. |
| PD-02 | Can an annual budget be edited after it's created? | No edit. "Add budget" offers only years without a budget. |
| PD-03 | Is unused budget carried forward or reset? | Reset. Each year stands alone. |
| PD-04 | What happens to unpaid costs from the previous year? | They stay in their year and show as Overdue. |
| PD-05 | What happens when a budget goes up or down and planned costs already exist? | Not possible yet (no budget edit). |
| PD-06 | Does deleting a cost line delete its spend records? | Yes. It also deletes its sub cost lines, and the confirmation popup says how many. |
| PD-07 | Can a category used by cost lines be deleted? | No. The popup suggests deactivating it instead. A category with subcategories can't be deleted either. |
| PD-8 | What happens when a parent category is deactivated? | It and its subcategories can't be picked for new cost lines. Existing lines keep them. |
| PD-9 | Dashboard KPIs and charts | Dashboard tab shows a "coming soon" empty state. |

## Found while building
| # | Question | Prototype does now |
|---|---|---|
| Q1 | PRD 5.2 says Overdue applies when "the remaining amount is zero", and the example table gives Partially paid for a passed date with 4,000 of 10,000 paid. Both contradict BR-14. | Follows BR-14: a passed date with anything unpaid is **Overdue**. |
| Q2 | "Linked to" is Fixed date **or** Ticket, but the rules say every line has a date. Does a ticket-linked line still need a date, or does it take the ticket's date? | Date is always required. Ticket is an extra dropdown when "Ticket" is chosen. |
| Q3 | Which tickets are "allowed" in the Ticket dropdown (open only? PM and corrective?), and where do they come from in MEM? | A sample list of 7 tickets. |
| Q4 | The Add cost line popup has no parent field, but cost lines must cascade. Where does the user choose the parent? | Optional **Parent cost line** field in the popup. |
| Q5 | Is a child line's amount part of its parent's amount, or a separate expense? (BR-18) | Separate expenses: every line counts once in the statistics. A parent's Actual only sums its own spend records. |
| Q6 | Which financial year does a cost line belong to? | The year of its planned date. A year picker on Cost management switches budget, statistics and lines. |
| Q7 | Can actual spend be added once a line is Paid? | No. "Add actual spend" is disabled on Paid lines. |
| Q8 | Are there limits on the actual spend date (inside the financial year, not in the future)? | No limits yet. |
| Q9 | Which Type do the default categories have? | Staff = Staff. Spare Parts, Business Trips and Asset Master Data = Operation. |
| Q10 | Can a default category be moved under a parent? | No. Defaults stay main categories (their parent field is locked). |
