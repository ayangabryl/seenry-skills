# Components

For a control or repair, use [Seenry Components](../../seenry-components/SKILL.md) in the real parent. Match a working peer. The four layers and optional spec card below help plan a new pattern.

## The four layers

```
1. GRID          base unit, outer radius, inset
2. SAFE SPACE    padding box → named content areas → gaps
3. STRUCTURE     hierarchy placed into areas: title, body, caption, media, controls
4. TYPE + STATE  real sizes/weights (≤3 each), color roles, every state
```

**Layer 1: grid.** Start from the outer radius, then pick the inset. `inset >= radius / 2` keeps content clear of the curve; `inset == radius` gives a clean rectangular safe area. Common pairs: r24/i24 (feature cards, players), r16/i16 (standard cards), r12/i12 or r10/i12 (menus, popovers), r10/i4 (segmented and inline groups). Nested media follows `inner = outer − inset`.

**Layer 2: safe space and areas.** Draw the padding box. Inside it, name areas and give each one a fixed or flexible size: `media 96×96`, `text stack (flex)`, `controls row (auto)`, `meta (auto)`. Set gaps between areas on the scale, obeying the 2x rule: related items (title→subtitle) 4–8, areas (text→controls) 16–24.

**Layer 3: structure.** Anchor every element to an edge or center line of another: a title's top to the media's top, a control row's bottom to the media's bottom, a progress bar to the media's left edge, a price baseline to the plan name's baseline. Choose one leading alignment edge and align everything that is not deliberately centered to it. An element that aligns to nothing reads as floating, and floating is what makes generated UI look off. Decide what grows, what truncates (with `min-width: 0` and ellipsis or line clamp), and what wraps. Controls sit on a shared baseline or center line.

**Layer 4: type and states.** Assign type from the page scale, max 3 sizes and 3 weights inside the component. Most great components use 2 weights (400 + 500/600). Then render every state that can occur.

## Spec card

```
Component: <name>                     Used in: <pages>
Grid:   <project spacing step> · radius <r> · inset <i> · min/max width
Areas:  [area wxh] [area flex] ...
Gaps:   a→b <n> · b→c <n> ...
Type:   <size>/<weight> role · ... (≤3 sizes, ≤3 weights)
Color:  surface, text roles, accent usage
States: default · hover · active · focus-visible · disabled · loading · empty · error · selected · overflow
Ref:    <Seenry or site reference studied, and what was taken from it>
```

## Composition moves studios use

- **Chrome shell + content card.** An outer surface-2 shell (radius R, inset 4) holds a header row of small labels and a footer toolbar; the white content card inside has radius R − 4. It gives a widget structure and a place for secondary actions without cluttering the content.
- **Scale contrast, not weight contrast.** A large number or title at 400–500 next to 11–12px labels in mono or muted text reads more premium than bold everywhere.
- **A detail layer.** One row of precise metadata (times, counts, IDs, dates, units) in the smallest size. It signals a real product.
- **Material first.** The component is designed around its real image, avatar or data, and the accent comes from that material.
- **Mini-UI instead of icons.** In feature cards, show a small, specific piece of the product (three table rows, a status chip, a chart) instead of a generic icon.

## Component anatomies

Use the project's controls, density, focus treatment and timing first. The [benchmarks](../../seenry/references/benchmarks.md) below offer starting values for missing patterns.

### Button

| Size | Height | Padding-x | Text | Radius (soft / pill) | Icon |
| --- | --- | --- | --- | --- | --- |
| sm | 28 | 10–12 | 13/500 | 8 / full | 14–16 |
| md | 36 | 14–16 | 14/500 | 10 / full | 16 |
| lg | 44–48 | 20–24 | 15–16/500 | 12 / full | 18–20 |

- Hierarchy: primary = filled accent or filled text-1 (inverted); secondary = surface fill + 1px border or ring; tertiary/ghost = text only with hover fill. One primary per region.
- Icon-leading padding: reduce padding on the icon side by 2–4px so the visual weight balances.
- Use native or `:active` press feedback. Keep the action on `click` or form `submit`.
- While loading, keep the width and accessible name stable and prevent repeat submits.
- Never gradient fills, never a drop shadow bigger than level 2, never all-caps with wide tracking for product buttons.

### Input, select, textarea

- Height 36 (default) or 40–44 (comfortable); padding-x 12; radius md; 1px border-2; 14–16px text (16px on phone to stop iOS zoom).
- Label above, 13–14/500, 6–8px gap to the field. Help text below 12–13/400 text-2, 6px gap. Error replaces help text, in negative color, with an icon; the border turns negative.
- Use one focus indicator. Let the field or its wrapper own it. Replace the resting border visually without changing its width. A clear or reveal button keeps its own keyboard stop and indicator.
- Keep the error message and `aria-invalid` when focused. Try Tab in both directions, including in a newly opened dialog and in forced colors.
- Field group gap 16–20; section gap 32. Pair short fields (first/last name) side by side only on desktop.
- Placeholders are examples, never labels.

For a standalone field on a light surface, adapt these colors to the project's tokens. Check that the focus color has at least 3:1 contrast with its surroundings. Keep a visible replacement whenever overriding native focus styles.

```css
.field-control { border: 1px solid var(--field-edge, #747880); }
.field-control[aria-invalid="true"] { border-color: var(--error-edge, #a32c25); }
.field-control:focus-visible {
  border-color: transparent;
  box-shadow: none;
  outline: 2px solid var(--focus, #2456bd);
  outline-offset: -1px;
}
@media (forced-colors: active) {
  .field-control:focus-visible { outline-color: Highlight; }
}
```

For a label containing one native radio and no other controls, keep the checked dot visible when focus leaves. The row below shows focus even if `:focus-visible` does not follow an arrow key after pointer entry. Try click, arrow key, then Tab in both Chromium and WebKit. Check that one outline moves with focus and disappears when you leave the group.

```css
.choice-row { display: block; border: 1px solid var(--field-edge, #747880); }
.choice-row:focus-within {
  border-color: transparent;
  outline: 2px solid var(--focus, #2456bd);
  outline-offset: -1px;
}
.choice-row:focus-within input[type="radio"] { outline: none; }
@media (forced-colors: active) {
  .choice-row:focus-within { outline-color: Highlight; }
}
```

### Card

- Radius lg (16) with inset 16–24, or xl (24) with inset 24. Surface-1 on bg with a ring; no shadow unless it moves.
- Structure: optional media (full-bleed top with concentric top radius, or inset with `r − inset`), then text stack: title 16–20/600, body 14–15/400 text-2, then a meta/controls row pinned to the bottom (`margin-top: auto` in a flex column so rows of cards align).
- A card with one destination can be a link. Keep any secondary actions outside that link.
- Cards in a grid share the same height per row and the same internal area order.

### List row

- Height 32 (compact), 40–44 (default), 56–72 (with avatar and two lines). Padding-x 12–16.
- Add an icon or avatar when it helps identify the record. Align titles even where the image is missing. Keep actions reachable by keyboard and touch.
- Keep metadata closer to the title than to the next row. Start separators at the text edge.
- Numbers right-aligned with `font-variant-numeric: tabular-nums`.

### Navigation bar (web)

- Height 56–64. Logo left, primary links (13–14/500, text-2 → text-1 on hover/active) grouped, actions right: one secondary (text or ghost) + one primary small button.
- Sticky with a translucent bg (`color-mix(in oklch, var(--bg) 80%, transparent)` + `backdrop-filter: blur(12px)`) and a hairline that appears only after scroll.
- Max 5–7 top-level links. Phone: logo + one CTA + menu button; the menu is a full-height sheet with 48px rows.

### Sidebar (app shell)

- Width 224–260, compact density: items 28–32 tall, 13/500, icon 16, radius 6–8, padding-x 8. Section labels 11–12/500 text-3, 16–24 above.
- Active item: surface-2 fill + text-1. Not an accent bar plus accent text plus bold.
- Workspace switcher at top, search/command right under it, settings and account at bottom.

### Tabs and segmented control

- Tabs (navigation between views): 13–14/500, text-2 inactive, text-1 active with a 2px underline indicator the width of the label; 16–24 between tabs; baseline-aligned with the section title. Draw the indicator as its own straight bar (an absolutely positioned `::after` or a shared indicator element, square or 1px-rounded ends), never as `border-bottom` on the tab: buttons and links usually carry a corner radius, and a one-sided border on a rounded box curves up at both ends. A filter row of three to five options reads better as a segmented control than as underlined tabs.
- Metric tabs (a row of figures that switches a chart) follow the same rule: inactive figures in text-2, the active one in text-1, the indicator the width of its label and figure. Never a tinted band behind the inactive tabs with the active one cut out in white and a full-cell bar under it: that reads as a stuck-out card, not a selection.
- For a segmented value picker, try a surface-2 container with radius md and inset 2–3, a surface-1 thumb with radius `md − inset` and item height 28–32. Verify selection stays clear with motion off.

### Menu, dropdown, popover

- Radius 12, inset 4–6; items 32 tall, radius `12 − inset`, padding-x 8–10, 13–14/400; shortcut hints right-aligned 12/400 text-3 mono or tabular.
- If the menu animates, keep its origin on the trigger side when placement flips.
- Group related actions with space. Keep destructive items last and name the consequence. Add a rule only if the groups are still hard to distinguish.

### Choose the surface

Trace one real record from finding it through changing it and going back. Count interruptions, including dialogs that replace each other. Mock the narrow path separately. Pick the simplest path that keeps the decision and the information it needs together.

| Task | Where there is room | When space is tight |
| --- | --- | --- |
| Pick one value | A native control or an anchored menu beside its label | Keep a short, legible native choice. Enlarge the target. |
| Combine filters | Keep frequent choices visible. Put secondary choices in a popover beside the trigger. | Keep search available. Try a labelled Filters button and a bottom sheet with grouped options, a clear selection and a reachable result action. |
| Inspect and edit a record | Keep the list beside a detail pane. Put a reversible edit beside the value. | Give the record a page with Back when it needs space. Keep the value, edit and validation together. Restore the same row, position, query and filters. |
| Confirm a consequential action | A single focused dialog naming the object and consequence | Leave room for the keyboard and safe area. Reserve confirmation for genuine risk. |

For an inventory, try a count field with step buttons beside the reserved and available amounts. If a detail dialog leads straight to an edit dialog, remove the extra step. Changing the title inside the same dialog can still interrupt the task. For necessary steps, expose progress, Back and retained input.

**Prove the interaction.** Match the search and trigger heights, align their icons optically, and reserve checkmark space. Test the longest option. Use comfortable hit areas around small glyphs. Show selection without moving the next target. Check the following before handing off.

- Open a menu at both viewport edges. It should fit or flip, with its motion origin following the trigger. Test arrows, typeahead where applicable, Escape and outside dismissal.
- Press the same trigger twice. The second press should close it. Reach the last item on a short screen. When it opens a dialog, the menu should close and the dialog should own focus. Try a global shortcut and Delete in a text field. The page behind it must stay unchanged.
- Try the next action during the exit. Return focus to the trigger or a useful successor. Keep confirmation and failure feedback in view on a short phone, including when the keyboard is up.
- Choose whether filters apply immediately or on commit. For drafts, show the resulting count, let people reset, and verify that dismissal leaves the previous results intact. Keep a way to remove active filters on the list.
- Keep a sheet's actions within reach when its content scrolls. Give a drag handle real behavior, an accessible close alternative and safe-area space. Try a short pull, a flick, an interrupted close and a resize.
- Use [motion recipes](../../seenry-motion/references/recipes.md) for press feedback, origins and faster exits. Test keyboard, reduced motion and the actual result on both sides of the layout change.

### Dialog and sheet

- Width 400–560 (confirm/form), 720+ (content). Radius 16–24, inset 24. Title 17–20/600, body 14–15/400 text-2, actions row right-aligned (desktop) or stacked full-width (phone), 24 above.
- Destructive confirm: name the object and consequence in the title ("Delete 'Q3 plan'?"); the destructive button says the verb.
- For a draggable phone sheet, pair the grabber with a larger touch area and an explicit way to dismiss. Skip a pretend handle.

### Table

- Container with a ring, radius lg, overflow hidden. Header row 32–36, 12–13/500 text-2, bg surface-2 or transparent with a bottom hairline.
- Body rows 40–48, 13–14/400, hairline separators. Right-align tabular numbers. Use one date format. Reserve status color for exceptions.
- Identify the record in the first column. Keep row actions reachable without hover. Try a sticky header on long tables.

### Badge, tag, status

- Show a category like “Wholesale” as a quiet, legible **[tag](https://primer.style/product/components/label/accessibility/)**. Use a button if it filters orders.
- Keep a **[count](https://primer.style/product/components/counter-label/accessibility/)** and its noun (“12 returns”) together on one baseline. Use tabular figures for changing totals.
- A **notification** marks new activity. Name the trigger “Returns, 3 unread” and clear the marker when read.
- Write the **[status](https://primer.style/product/components/state-label/accessibility/)** in words. Add a warning icon beside “Payment failed” if it helps spot blocked orders without color. Hide the redundant icon from screen readers.

Test the longest translation beside the price and action. If tight, drop optional icons, then let the full status wrap below the order number. Keep amounts aligned.

### Toast

- Bottom-center or bottom-right, width 320–380, radius 12, inset 12–16, level-3 elevation. Icon 16 + one line of text 14/500 + optional action (text button). Stack max 3; enter from and exit toward the same edge.

### Empty state

- Inside the region that is empty, not a full page. A small (48–64) monochrome icon or illustration in text-3, a title 15–16/600 that states what is missing, one line of body text-2 saying why it matters, and one primary action that fixes it.

### Stat / metric tile

- Label 13/500 text-2 on top, value 28–40/500 tabular with -0.02em tracking, delta 13/500 in status color with an arrow, optional sparkline 24–32 tall. Units smaller than the number.

### Pricing tier

- Prefer one shared container divided by 1px lines (Vercel, Linear) over separate floating cards.
- Order inside each tier: plan name 13–14/500, price 32–48/500 tabular with the period 13–14/400 text-2 beside it, one-line description, CTA, then "Everything in X, plus:" and 5–8 features with 16px check icons.
- CTAs aligned on the same horizontal line across tiers. Only the recommended tier's CTA is filled; mark it with a small badge, not a scaled-up card.

### Media player

The finished reference is [assets/examples/player-card.html](../../seenry/assets/examples/player-card.html); its keylines are explained in [alignment](alignment.md).

- Card r28, optical inset 16 on all four sides, ring border, no shadow unless it floats. Cover 96 square (about 24% of a 400 card) at r12 (`28 − 16`), real artwork.
- Right column on keyline V2 (cover right + 16): title 15/600 trimmed to cap height so its capitals start exactly at the cover's top; artist 13/400 text-2 8px below; transport row (previous · 40 pause/play circle · next, glyphs 20) pulled left so the previous glyph's ink sits on V2, and the play circle's bottom meets the cover's bottom.
- Scrubber 20 below the cover, from the cover's left edge to the right inset: 4px track, accent fill sampled from the cover, 12px thumb with a ring. Elapsed and remaining times 11/500 mono tabular, 12 below, baseline 16 from the card bottom.
- 3 sizes (15, 13, 11), 3 weights, 2 families (sans + mono). Accent appears only on progress.
- States: paused/playing swap in the same circle, scrubbing shows a time tooltip above the thumb, buffering replaces the fill with a subtle shimmer, a missing cover shows surface-2 with a 24px music glyph, long titles truncate with ellipsis.

## States checklist

Check applicable states in place and compare an unaffected sibling.

- default, hover, active/pressed, focus-visible (keyboard), disabled
- loading (skeleton matching final layout, or reserved-width spinner)
- empty, error (with recovery), success
- selected / checked / expanded / current
- overflow: 2x longer text, 1-character text, 5-digit numbers, missing image, RTL if supported
- narrow container (320px) and wide container

Then the states that only appear in use. Each of these shipped once on a reviewed page and was caught only by eye; the review board now checks the first four:

- **Tooltips at the edges.** Hover the first and last mark of every chart. The tooltip shifts inside its container (never clipped by an `overflow` ancestor) and its pointer stays on the anchor.
- **Selects.** Match the closed control to nearby field heights, radii and alignment. Keep the native picker when it works. Check custom menus with a keyboard and touch.
- **Dialogs opening.** Choose initial focus for the task. Give it one clear indicator, keep Tab inside and let Escape dismiss only the active step. Check both keyboard and pointer entry.
- **Pinned headers.** Scroll a long table. One rule under the pinned header, not a border plus a shadow, and the rounded panel stays rounded (`overflow: clip` on the panel).
- **Sort indicators.** Only the sorted column shows its arrow; other headers hint on hover. Changing direction swaps the glyph instantly; a rotating chevron reads as a glitch.
- **Cards side by side share a height.** Two panels in one row end on the same line; the shorter one spreads its rows evenly (rows grow, content stays tight in each) rather than stopping early or ending in a blank tail.
- **Hover bands in rounded containers.** A row hover fill has the container's inner radius at its ends, never square corners against a rounded panel, and the rules above and below the hovered row step aside so the band does not sit on lines.
- **Pinned toolbars on phone.** Only search and filters stay pinned; counts and sort scroll away. The pinned region is opaque with one rule under it, so no row shows through.

## Research a component

When a new pattern needs a reference, use [research](../../seenry/references/research.md) to compare the same action at a similar density. If connected, try Seenry MCP's `search_sections` or `search_app_screens`. For a named site, use `get_design` or `get_tokens`. Record what you measured and adopted.
