# Figma working rules (Cost Module)

How Abdul, Salma and any AI tool work in Figma for Cost. Same rules as Nera PMO. Read before any Figma change; when one of these rules changes, update this file in the same push.

## Files
| File | What | Who may change what |
|---|---|---|
| **Design System - NERA** (shared by every Nera product) | Variables, text / effect styles, shared components | Only the page **💰 Cost Component**. Never change Nera variables, styles, components or other pages (PMO, CRMS, CLM... use them). A missing variable or a change to a shared component is proposed to Abdul first. |
| **Cost Module** | All Cost screens | Everything, using Nera library instances only. |

- After any change on 💰 Cost Component: **Publish** the Nera library, then **Accept updates** in Cost Module. Say in the team chat what was published.
- Save a named version (File > Save to version history) before a large change.

## Build order and atomic tiers
1. Never build a screen part from scratch if a Nera component already does it. Search the library and the existing screens (PMO SYSTEM shows the same patterns) before proposing a new component.
2. New components go on 💰 Cost Component, built only on Nera variables and styles, in this order: Atoms (button, badge, icon...), Molecules (2+ atoms: input field, list item...), Organisms (cards, tables, bars), Patterns (page sections).
3. Before building one: name its tier, check its lower-tier parts exist (build those first), post its structure. Expose nested booleans, texts and instance swaps up to the top (component properties), so screens never need detaching.
4. Variant, State, Size and Icon are component properties, never separate components. Content areas that change per screen are SLOT properties.

## Tokens, no raw values
- Every fill, stroke and text color is bound to a Nera **Semantic** variable (never a Primitive, never a raw hex). Transparency = a separate layer with layer opacity, not paint opacity on a bound color.
- Every gap and padding is bound to the Nera **Space** variables (Space 1 = 4, Space 2 = 8, Space 3 = 16, Space 4 = 24...). Radius bound to radius variables.
- Every text uses a Nera text style. No local font sizes or weights.
- A value with no matching variable is listed and asked about; never snapped silently to the nearest one.

## Naming and structure
- Components: `Category / Component`, full words (Button, not Btn). Layers have meaningful names (Button Label, Assignee Text); never `Frame 123` or `Rectangle 4`.
- Auto Layout on every component and container. Icon vectors use Scale constraints.
- Every component description holds Purpose, Usage rules and Accessibility (min size, contrast), and matches the code component.
- Icons: instances of the Nera icon components with an instance-swap property, colored by icon tokens. Use the same icon the product already uses for the same action (copy it from an existing screen; e.g. row Edit / Delete), never a look-alike.
- Tooltips use the Nera Tooltip (dark).

## Screens (Cost Module file)
- Page structure like PMO SYSTEM: Cover, `✅ ----- Final Designs ----- ✅`, then one page per module (named like the sidebar), then 🗄️ Archive for replaced frames (never delete old work; move it there).
- Screens are Desktop **1440 x 1024** (height at least 900). LTR only, English only, sentence case (no ALL CAPS).
- Per feature, left to right: the **empty state first**, then the screen, then beside it every popup, side drawer, filter drawer (and its sub-panels), every dropdown shown open with its options, and success toasts. A developer must never have to guess what is inside anything.
- Screens use library instances only: no detached instances, no local components, real content (no placeholder text), real icons.
- Respect manual edits: never overwrite something a teammate changed by hand; ask first.

## Working safely
- Every Figma script starts by checking it is in the right file, and ends by reading back what it changed (no raw values left).
- After any change, take a screenshot of each new or changed frame (and each variant) and compare it with the code or the reference; fix before calling it done.
- Never move nodes between slots of an instance: create new content inside the target slot and remove the old content.
- A fresh `createInstance()` from the library may carry its own Light/Dark mode: clear the explicit mode so it follows the frame.
- A style that belongs only to some variants (e.g. strikethrough on Checked) is set per variant, then read back per variant.
- Before replacing a detached part with an instance, compare both screenshots: if the detached copy looks newer, the component needs updating first (ask Abdul).
- After a failed script, list what it already created and remove only that before running it again.
- After building or changing screens, run a design-system audit (no raw colors, unbound spacing, detached or local instances, unstyled texts, default names) and fix everything it finds.

## Code and Figma stay one system
- Same names for components, properties, variants and texts in code (`src/components`) and in Figma.
- A change made in one is made in the other in the same task, and logged in `SESSIONS.md` (code) and the team chat (Figma).
