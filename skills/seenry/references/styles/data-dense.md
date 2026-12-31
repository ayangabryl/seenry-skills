# Data dense

## Identity

Set a concrete finding above each chart. Plot related signals in one hue on a common scale so the reader can compare their timing and magnitude.

## Type

- Headline: two lines, 48–64px at 1440 (`3.4×–4.5×` body), weight 400–520, line-height 1.0–1.08, tracking −0.025em to −0.04em in `Funnel Display`, `Geist` or `Instrument Sans`.
- Key figures 40–56px tabular; body 14–16px; telemetry, axis ticks and footnotes 11–12.5px tabular `Geist Mono`.

## Colour roles

- Ground: crisp lab white or matte obsidian; zero muddy slate.
- A `1px` grid can carry a time or value across adjacent plots. Use spacing between unrelated measures.
- Marks: one hue in tonal steps; time shown by opacity or hatching.
- Signal: one highlight strictly for the active reading or breach.
- Images: monochrome technical plates graded to the ground.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "16:9",
  "subject": "<the thing being measured> seen from far above at dusk as a field of small lights",
  "concept": "<the idea line: the pattern the product reads in this field>",
  "palette": {"shadows": "<ground hex>", "highlights": "<ink hex>", "accent": "<hue hex>"},
  "grade": "monochrome", "light": "last light on the horizon", "light_reason": "low light keeps marks readable",
  "texture": "fine grain", "texture_reason": "it matches the hairline charts",
  "placement": {"slot": "behind the dashboard, full-bleed", "field": "upper 40%, calm, for the headline", "mode": "bleed"},
  "prop": "the brightest cluster of lights", "exclude": "text, people, charts, a second hue"},
 {"out": ".seenry/canvas/img/<direction>-near.jpg", "extends": "hero",
  "subject": "the same field close, <a few of its lights> forming one clear line",
  "placement": {"slot": "the ground of the closing statement", "field": "centre, dark, for the figure and action", "mode": "tile"}}]
```

## How image and interface meet

Align the table’s time labels with the corresponding samples in the trace. Keep photography behind the headline or closing band, clear of the numerals.

## Below the hero

- **Live signal strip** keeps units beside each reading. Reserve space for the widest value so updates leave neighbouring readings still.
- **Finding-led chart cell**: one sentence stating the delta over a labeled single-hue chart.
- **Empirical footnote rail**: quiet inline mono citations grounding every claim.
- **Interactive parameter bench**: scrubbable values updating live chart state without jump.
- **Comparative ledger**: aligned tabular rows with right-aligned figures, zero vertical grid clutter.

## Phone

Headline 34–40px; charts crop cleanly with horizontal scroll inside their pane; figures remain tabular.

## Never

- Rainbow multi-hue pie or donut charts.
- Bare unlabeled SVG lines floating in boxes.
- Four equal shadowed KPI cards with delta arrows.
- Unsourced invented metrics (`99.9%`, `10x`).
- Nested card boxes or pill clutter.
- Untuned `Inter` defaults.

## Seen in

Spiral `aaa89096b73645088c5cfaf0fd6e258`; Midday `4758c441259e4b2d86e7d49174c766bf`; Fey `3d5f9b4ab2ea4109a6bd656cd7f91751`.
