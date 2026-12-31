---
name: seenry-craft
description: "Exact values for interface polish: type scale, spacing, concentric radius, shadows, borders, color roles, contrast, icons, hit areas and component states. Use while building or polishing a screen or component, or when something looks slightly off, cheap or unfinished. Not for choosing fonts and colors (seenry-identity), motion (seenry-motion) or a findings report (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.11.0"
---

# Seenry Craft

This skill holds the values that make an interface look finished. It applies to any screen in any style, once the structure is right.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| The project's tokens and the screen being built | The corrected screen and the checked "Before you finish" list | `seenry-break`, then `seenry-review` |

## Project tokens first, these values second

Where the project has tokens, a component library or a density, use them and match them. A deliberate, consistent project choice is not a fault. The same detail done two ways in one project is.

With neither, start from [the base](../seenry/references/base.md). `base.mjs` writes a scale, radii, colours and parts that already agree, so the values below come built in. Use this page to tune the custom piece and to judge the result with the actual content, typeface and input method. Keep accessibility and functional requirements intact.

## Few sizes, few weights

Reuse project type tokens. For new work, start with a regular weight for reading and one for emphasis. Use the same tokens for the same job across states and pages. A third weight needs a distinct role. The ranges below help choose a value once per role. Avoid tuning each label independently.

| Role | Size | Line height | Weight | Tracking |
| --- | --- | --- | --- | --- |
| Marketing display | Try a headline on the actual phone and desktop layout | Match the glyphs | Match the face | Check letter pairs |
| Heading | 24–40px | 1.12–1.28 | Emphasis, or regular at display size | -0.015 to -0.026em |
| Card title / KPI | 16–20px (KPI 24–36px `tabular-nums`) | 1.15–1.35 | Emphasis | -0.012 to -0.025em |
| Body, long-form | 16–18px | 1.48–1.60 | Regular | -0.006 to -0.010em |
| Inputs, menus, rows | 14–16px | 1.42–1.48 | Regular, emphasis for selection | 0 to -0.005em |
| Caption, table header, meta | 13px (body meta) | 1.40 | Regular | 0 to +0.004em |
| Real codes, coordinates, versions | 12px, tabular, mono only if the project has one | 1.35 | Regular | 0 to +0.02em |

- Line height is unitless. Text that can wrap to three lines gets 1.4 or more.
- Compare weights in the loaded typeface. Emphasize the next decision and check small labels for legibility in both themes.
- Try 60–75 characters for long-form prose. Adjust for language, typeface, text size and reading distance.
- `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs.
- `font-variant-numeric: tabular-nums` on prices, timers, counters and number columns.
- An input's text is 16px on phones, or iOS zooms the page.
- Font smoothing is set once on the root.

## Layout follows the task

- **Editorial and landing pages.** Identify the primary text or image. Check its outline, crop and relation to the next useful fact. Leave enough space to separate ideas while keeping related evidence together.
- **Repetition.** Keep comparable objects aligned so a person can scan them. Change the layout when the reading order or content changes.
- **Data and CRM.** Use a realistic row count, long names, missing values and a selected record. Keep headers, identifiers, focus and the current view legible while opening details and returning.
- **Mobile.** [Choose the surface](references/components.md#choose-the-surface) again at phone width. Try the action one-handed, with the keyboard open and with larger text. Respect actual safe areas.
- **Elevation.** Use the project’s existing hierarchy. Inspect a popover against light and dark surfaces and keep the boundary clear when shadows disappear.

## Group with space before lines

- Reuse the project spacing scale. A 4px step can be a starting point for a new one.
- Keep gaps within a group smaller than gaps between groups. A label and error should belong to the same field even when the copy wraps.
- Hide the dividers and read again. Use space first, a change of surface second, a line last. Keep boundaries that help scanning or show state. Remove decorative lines beside headings, labels and prices, including CSS pseudo-elements. Use plain sentences in new subtitles. Preserve supplied text.
- When you do draw a line, it has one job (separate rows, start a section, or bound an object you can act on), runs in one direction per group, is exactly as wide as what it rules, and never meets another line to form a box. Side-by-side columns get a short rule on top of each, not dividers between them. See [lines](references/lines.md).
- Align related content along shared edges. Keep intentional optical corrections for icons, punctuation and irregular image outlines.
- Give the main task a clear path. Keep frequent alternatives visible and group rare actions where people can find them.

## Outer radius equals inner radius plus padding

A card of radius 16 with 8px padding holds a child of radius 8. The same radius on a parent and its inset child looks swollen. Past 24px of padding, treat them as separate surfaces.

- A control's radius is at most a quarter of its height, or a full pill. 40px tall takes 8–10px.
- A button beside an input shares its radius and height. Compare the painted area with the label and nearby work. Start at content width with padding. Reserve a broad fill for a step that benefits from reach or emphasis. Keep the whole target focusable.
- An edge that touches its container is square on that side.

## Shadows for elevation, whisper hairlines for structure

- A surface that floats (menu, dialog, toast) gets a layered, transparent shadow (`4–12%` alpha). A surface in the flow gets a step of tone or a fine ring instead. One raised object per screen can cast a soft shadow, and so can the thing being dragged. Never the same shadow on every card.
- Panel edges are `1px` at 6–10% ink on light and 7–11% white on dark. A control's edge is a little stronger than the panel it sits on. Never `>= 1.5px` strokes or an opaque `#ccc`, `#999` or `#000` around resting content.
- A content image gets a 1px inset outline: `oklch(0 0 0 / 0.1)` on light, `oklch(1 0 0 / 0.1)` on dark. Never a tinted or accent outline.
- Keep `border: 1px solid transparent` under a shadow ring, so forced-colors mode still draws an edge.

## Color is roles, not swatches

- Components use role tokens (`--color-text-secondary`, `--color-bg-surface`), never a raw value or a hue name.
- Use the fewest text and surface roles that make the intended differences legible. Derive new colors from the work. Do not force a tinted background.
- One accent, used only for the primary action, selection and focus. One color carries one meaning across the product.
- Exactly one filled action per view. The color goes on the background, not the label.
- Body text measures 4.5:1 on the surface it renders on; large text and control edges 3:1. Measure it; never estimate.
- Dark mode is its own palette: canvas lightness 0.14–0.21 in OKLCH and never `#000`, surfaces step up by 0.03–0.04, accent chroma lowered. Secondary and tertiary text stay two different greys.
- Color is never the only carrier of a state. Pair it with an icon or a label.

## Icons match the text beside them

One icon set per product. Stroke is `1.5px` beside weight `400–500` (2px only on explicit brutalist/bold marks). Icons use `currentColor` and take every state from CSS. Outline is the default and filled marks the active state. An icon-only button has an accessible name.

## Controls respond on press

- Give a pointer press immediate feedback. Try a subtle scale on compact buttons or a tint on wide rows. Keep text entry, keyboard actions and disabled controls still. Respect reduced motion.
- Gate hover styling with `@media (hover: hover) and (pointer: fine)` to avoid a sticky state after touch.
- Keep keyboard focus visible at 3:1 contrast. Put one indicator on the field or its wrapper. Replace a redundant border on focus, keep separate controls like password reveal distinct and check the invalid state and forced colors. Never suppress a native indicator without a visible replacement.
- A hit area is at least 44×44px on touch and 24×24px with a pointer. Grow it with padding or a pseudo-element, never by enlarging the visual.
- A scrollable dialog, drawer or menu sets `overscroll-behavior: contain`.
- Compare the same anchors on a short route, a long route, Back, empty results and a scroll lock. Use `scrollbar-gutter: stable` on the actual scroller. Test classic and overlay scrollbars. Keep one compensation method. [Check positions](../seenry/references/outcome-checks.md#scrollbar-changes).
- `transition` names its properties. Never `transition: all`.
- Motion decisions, curves and durations belong to `seenry-motion`.

## Align by eye where geometry looks wrong

Geometric alignment first. Then: a button with an icon takes 2px less padding on the icon side, a play triangle sits 1–2px toward its point, an icon centers on the text's cap height and not its line box, and a 64px headline pulls back about `-0.04em` so its stem meets the body text edge.

## Check the component in context

Use the [component pass](../seenry/references/components.md). Compare default, focus, pressed, selected, disabled, loading, empty and error where relevant. Include one item and many. Let long labels wrap and provide a route to any truncated value. Check the component again after assembly.

## Before you finish

Search what you changed. Fix each hit or defend it in one sentence.

| Pattern | Fix |
| --- | --- |
| `transition: all` or `transition-all` | Name the properties |
| `line-height` in `px` | A unitless value |
| A padded parent and child with the same radius | Add the padding to the outer radius |
| A hex or `rgb(` literal in a component where a token exists | The role token |
| Near-identical weights on equivalent labels | Choose the same project token and compare rendered controls, dialogs and headings |
| A timer, price or number column without `tabular-nums` | Add it |
| `:hover` outside `@media (hover: hover)` | Wrap it |
| `:active` scale with no `:disabled` exclusion | `:not(:disabled):active` |
| `<input>` under 16px with no phone override | 16px on phones |
| `height:` fixed on a box that holds text | `min-height` |
| `width: 100vw`, or `100vh` on a phone pane | `100%`, `100dvh` |
| More than eight text sizes or four radii on one screen | Move each stray value to the neighbour the audit names |
| A motion with no `prefers-reduced-motion` branch | Add the resting state |
| A raw number, amount or ISO date in the interface (`54000`, `2027-02-12`) | `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.PluralRules`; a word for zero and for missing ("Unpaid", "No date") |
| Data written into the page as HTML (`innerHTML` with a name or title) | Escape it, or set `textContent` |
| A flex or grid child holding text without `min-width: 0` | Add it, then choose wrap, clamp or truncate with the full value in `title` |
| Decorative pill eyebrows or all-caps labels on ordinary UI fields | Sentence case in body face (mono is for real codes) |
| Lines in both directions, or a rule wider than its content | [lines](references/lines.md) |
| A list, table, card or profile only ever seen with tidy demo data | Run `seenry-break` |

`node ../seenry/scripts/audit_page.mjs <url or file> --widths 1440,390` reads the page as rendered and answers in order: what is broken, which sizes, radii, heights and gaps left the scale and the value each should join, then what to look at closely. Fix from the top. `--grid 4` sets another step, `--all` prints every line. It needs Playwright in the project.

## Deeper files

Read one only when the task is in that area.

| Area | File |
| --- | --- |
| Type: scale, wrapping, fonts, numbers | [typography](references/typography.md) |
| Color: ramps, tokens, dark mode, contrast | [color](references/color.md) |
| Tokens, spacing scale, grid, density | [system](references/system.md) |
| Alignment and optical corrections | [alignment](references/alignment.md), [optical](references/optical.md) |
| Icons, hit areas, borders, small details | [craft](references/craft.md) |
| Rules, dividers and borders: when to draw one and how | [lines](references/lines.md) |
| Component anatomies with measured defaults | [components](references/components.md) |
| Accessibility checks | [accessibility](references/accessibility.md) |
| Phone browser quirks | [mobile web](references/mobile-web.md) |
| Interface copy | [writing](references/writing.md) |
| `better-ui`, `better-typography`, `better-colors`, `better-layout` or `better-writing` is installed | [companions](../seenry/references/companions.md): they check; these values and the tokens lead |

Parts of this skill adapt MIT-licensed work by Jakub Krehel and Emil Kowalski; see [the notice](licenses/NOTICE.md).
