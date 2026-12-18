# App shell

## Identity

A precision working instrument, never a marketing page: the work (table, ledger, archive or record) opens inside screen one under a thin summary bar. Hierarchy relies on calm neutral paper/charcoal steps, `1px` hairlines and zero card-shadow soup.

## Type

- Page title 20–24px at weight 550–600, tracking −0.02em; region heads 14–16px; tables and UI 13–14px in `Instrument Sans`, `Geist`, `Hedvig Letters Sans` or `Switzer`.
- Summary figures 24–28px tabular; archival IDs, shortcuts and timestamps 11–12.5px tabular `Geist Mono`.

## Colour roles

- Surfaces: three neutral steps on one warm paper or matte charcoal ramp.
- Lines: `1px` hairlines between panes and rows; zero shadows on in-flow panels.
- Accent: one razor hue for active focus, primary action and selection.
- Status: word + mark; semantic color only for failure, warning or live state.
- Controls: consistent `4–6px` or `8px` radii; images monochrome.

## Imagery

No hero picture competes with work; quiet art appears only in sign-in or genuine empty regions.

```json
[{"out": ".seenry/canvas/img/<direction>-ground.jpg", "ratio": "3:4",
  "subject": "<the material the product's users handle> as a quiet out-of-focus surface",
  "concept": "<the idea line: the desk before the work arrives>",
  "palette": {"shadows": "<ink hex>", "highlights": "<canvas hex>", "accent": "<accent hex>"},
  "grade": "monochrome", "light": "soft window light from the left", "light_reason": "an all-day tool lives in daylight",
  "texture": "none", "texture_reason": "the interface beside it is flat",
  "placement": {"slot": "the side panel of sign-in and first run", "field": "upper half, for one line of type", "mode": "tile"},
  "prop": "one edge in the accent", "exclude": "people, text, screens, devices"},
 {"out": ".seenry/canvas/img/<direction>-object.png", "extends": "hero",
  "subject": "one small <object from that material>, alone",
  "placement": {"slot": "an empty region, above its one line and action", "field": "none", "mode": "cutout"}}]
```

## How image and interface meet

Imagery never sits behind live data; it holds empty regions cleanly and leaves once real rows arrive. Navigation stays lean (`<= 6` items) with instant keyboard transitions.

## Below the hero

- **Ruled work ledger**: identifying column first, right-aligned figures, word statuses, selection bar.
- **Inline filter strip**: exposed text facets (`View / Status / Order`) above a `1px` rule.
- **Split master-detail**: scannable row list left beside a full-height record dossier right.
- **Command bar**: real search opened by button or `⌘K` with 0ms delay.
- **Empty region**: full-height footprint with one sentence, primary action and secondary starter path.

## Phone

Sidebar becomes a bottom bar or sheet; rows stack on two lines with right-aligned amounts; split panes use push navigation.

## Never

- Marketing hero or display sizes inside an app screen.
- Four equal shadowed KPI cards with delta arrows.
- Nested card-inside-card boxes around every panel.
- Rainbow status pills or decorative colored dots.
- Sluggish animations on frequent keyboard actions.
- Untuned `Inter` defaults with low-contrast body text.

## Seen in

Midday `4758c441259e4b2d86e7d49174c766bf`; Linear `51936621b48340b3af54ddd41d9496c7`; Are.na `9ca5af3f63c8463ebfdbd3e4b3708b0b`.
