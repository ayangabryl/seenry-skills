# The system

## One token system, everywhere

In an [existing project](../../seenry/references/existing-project.md), use its theme, tokens and shared parts. If values live in ordinary CSS, compare the same variant in a working view. Keep its grid, density, corner shapes, focus styles and timing. Fix local overrides at their source and check a second instance.

Only convert styles when the owner requests a token migration. Preview `node ../seenry/scripts/token_convert.mjs <styles folder>` first. It merges type sizes and radii, rounds spacing to a 4px grid and changes durations. Use `--apply` only if those changes fit the brief. For edits, `node ../seenry/scripts/token_lint.mjs <project folder> --changed` checks changed files.

## Starting a new system

The following examples use [the starter tokens](../../seenry/assets/tokens.css). Adapt them to the content and identity.

- **Type.** Choose six to nine reusable steps. Define fluid display sizes once with `clamp()`.
- **Space.** Choose padding, gaps and section spacing from a shared scale.
- **Radius.** Keep nested corners concentric.
- **Motion.** The starter provides `--dur-1/2/3` (120, 180, 240ms) for state changes and `--dur-scene-1/2/3` (600, 900, 1200ms) for page choreography.

## Base grid

- Try a 4px spacing step and multiples of 8 for gutters, card insets and gaps between groups.
- Choose line heights for the loaded face. Try 16/24 for body text and 14/20 for controls.
- Icons are 16, 20 or 24. Avatars 20, 24, 32, 40, 48, 64. Controls 28, 32, 36, 40, 44, 48 tall.
- Size hairlines and focus indicators for visibility independently of spacing.

Define type by role. Pair the loaded face with its size, line height, weight and tracking in one reusable style. Compare the same role on a control, in a list and in detail. Plain text and an interactive label can share a size while needing different line heights. [Geist typography](https://vercel.com/geist/typography) shows how heading, button, label and copy styles differ.

## Spacing scale

```
--space-1: 4px    tight icon-to-label, badge padding
--space-2: 8px    inside a group: label → input, title → subtitle
--space-3: 12px   control padding-x (small), list row gap
--space-4: 16px   control padding-x, card gap, phone gutter
--space-5: 24px   card inset, between groups, phone section gap
--space-6: 32px   between groups in roomy layouts, desktop gutter
--space-7: 48px   section inner spacing, desktop gutter (wide)
--space-8: 64px   phone section rhythm, product page padding-block
--space-9: 96px   desktop section rhythm
--space-10: 128px desktop section rhythm (spacious marketing)
```

Rules:

- **Group related items.** Try an 8px gap within a group and 16px between groups. Check the visible space between the lines of ink. Line height can supply part of the gap.
- **Preserve shared edges.** For a new layout, try a 32px page gutter, 24px panel inset and 8px label gap. Let a nested heading share its column’s text edge when added indentation would break alignment.
- Check the grouping before introducing a new spacing value.

## Radius

Pick a scale of at most 4 values plus pill:

| Token | Typical value | Used for |
| --- | --- | --- |
| `--radius-sm` | 6px | badges, checkboxes, small inputs in dense UI, inline code |
| `--radius-md` | 10px | buttons (non-pill), inputs, menu items, tooltips |
| `--radius-lg` | 16px | cards, popovers, menus, images inside large cards |
| `--radius-xl` | 24px | hero cards, dialogs, sheets, feature panels |
| `--radius-full` | 9999px | pills, avatars, toggles, pill buttons |

Choose the family deliberately: sharp (2–6px, Stripe, Cursor, Supabase feel engineered and financial), soft (8–16px, Notion, Linear, Raycast feel like tools), round (16–32px with pill buttons, Loom, Figma, consumer apps feel friendly). Do not mix families.

**Concentric corners.** When a rounded shape sits inside another with inset `p`:

```
inner radius = max(outer radius − p, 0)
```

- Card r24, inset 8 → image r16.
- Card r24, inset 16 → image r8.
- Card r24, inset 24 → content r0 (or a tiny 4 for images). This is the "24px radius + inset 24" construction: the inset equals the radius, so content sits in a clean rectangular safe area.
- Segmented control r10, inset 2 → thumb r8.
- Button inside an input (r10, inset 4) → button r6.

Wrong: a r16 card containing an r16 image with 12px padding. The corners visibly fight.

## Elevation and borders

Default to flat surfaces separated by value, hairlines and space.

| Level | Treatment | Used for |
| --- | --- | --- |
| 0 | background only | page |
| 1 | surface-1 fill, or 1px `--border` | cards, table containers, inputs |
| 2 | ring + small shadow: `0 0 0 1px rgb(0 0 0/.06), 0 1px 2px rgb(0 0 0/.06)` | buttons on a surface, raised tiles |
| 3 | ring + layered soft shadow: `0 0 0 1px rgb(0 0 0/.06), 0 4px 12px rgb(0 0 0/.06), 0 16px 32px rgb(0 0 0/.08)` | menus, popovers, dropdowns |
| 4 | level 3 + scrim `rgb(0 0 0/.4)` | dialogs, sheets |

Rules:

- Shadows are layered (2–4 layers), low alpha (0.02–0.10 each) and neutral or slightly tinted with the background hue. A single `0 10px 30px rgba(0,0,0,.25)` is a tell.
- In dark mode, elevation is expressed by a lighter surface and a light inner hairline (`inset 0 0 0 1px rgb(255 255 255/.06)`), not by darker shadows.
- Reserve border space across states. Check focus and selection in forced colors, where shadows may disappear.

## Layout grid

- **Content width:** 1200px for product marketing, 1080px for text-led pages, 680–720px for reading columns (65–75 characters).
- **Page gutter:** 16px below 480px, 24px to 768px, 32px to 1280px, 48px beyond.
- **Columns:** 12 columns, 24px gutter on desktop; 4 columns, 16px gutter on phone.
- **Header height:** 56–64px desktop, 48–56px phone.
- **Breakpoints come from content.** Start from phone 390 and desktop 1440, then find the width where the layout actually breaks.

Every region (header, each section, footer) aligns to the same content box. The single most common structural defect is a section whose inner edge drifts from the header's logo edge.

## Density modes

| Mode | Body | Row height | Control height | Used for |
| --- | --- | --- | --- | --- |
| Comfortable | 16px | 48–56px | 40–48px | marketing, onboarding, consumer |
| Default | 14px | 36–44px | 32–36px | product UI, settings |
| Compact | 13–14px | 28–32px | 28px | tables, lists, pro tools, sidebars |

Pick one mode per surface. Marketing and product pages can differ, but a product page never mixes modes within one panel.

## Color role shorthand

The guides use short role names; the tokens use the two-tier names from [color](color.md) and `palette.py`:

| Shorthand | Token |
| --- | --- |
| bg | `--color-bg` |
| surface-1 / surface-2 | `--color-bg-surface` / `--color-bg-sunken` (hover: `--color-bg-hover`) |
| text-1 / text-2 / text-3 | `--color-text` / `--color-text-secondary` / `--color-text-tertiary` |
| border-1 / border-2 | `--color-border` / `--color-border-control` |
| accent / accent-soft | `--color-accent-solid` / `--color-accent-subtle` |
| focus | `--color-focus` |

## Starter tokens

For a new site without an established system, adapt [assets/tokens.css](../../seenry/assets/tokens.css). Check its semantic roles in both light and dark themes.

## DESIGN.md

Record the system in the project's `DESIGN.md` using [the template](../../seenry/assets/DESIGN.template.md): tokens, the page shell, one spec card per component, references studied, and rejected directions. Later agents read this file before touching the UI. It is the mechanism that keeps page 12 consistent with page 1.


### Compact rows

Before shrinking text, shorten repeated labels and tune the vertical padding. Compare a 14px value in a 32px row against the current compact style, with a long identifier, a unit and an exception present. [Carbon’s data table](https://carbondesignsystem.com/components/data-table/style/) pairs a 16px expansion icon with a larger target. Reserve the target width when the icon turns. Keep the first text edge aligned with the column header and check that touch users can open the same action without hovering.
