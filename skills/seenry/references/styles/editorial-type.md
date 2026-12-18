# Editorial type

## Identity

Type is the architecture: either a fearless display masthead (`4×–16×` body) or disciplined Swiss monoscale drives hierarchy on crisp paper with ~75% open space. Zero card chrome and zero shadows let letterforms, `1px` hairlines and quiet plates read like print.

## Type

- Masthead: 96–220px at 1440, weight 300–500, line-height 0.94–1.06, tracking −0.03em to −0.05em in `Instrument Serif`, `EB Garamond`, `Switzer` or `Funnel Display`; or 13–21px Swiss monoscale.
- Standfirst 36–52px; reading text 16–20px (`52–65ch`) in `Newsreader` or `Hedvig Letters Serif`; folio indices 11–12.5px tabular `Geist Mono`.

## Colour roles

- Ground: crisp white, warm linen or matte obsidian; deep calibrated ink.
- Accent: none, or one surgical vermilion signal for active links and marks.
- Rules: `1px` structural hairlines marking columns and folio rows; zero drop shadows.
- Images: graded calmly to the ground; zero tinted wrappers.

## Imagery

The lead story's plate and its details; stand-ins go under "Assumed".

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "2:1",
  "subject": "<the lead story's subject> small in a wide frame, seen from behind, horizon in the upper half",
  "concept": "<what the issue is about, as one observed moment>",
  "palette": {"shadows": "<ink hex>", "highlights": "<ground hex>", "accent": "<accent hex>"},
  "grade": "desaturated-one-accent", "light": "flat overcast daylight", "light_reason": "a plate must not compete with the masthead",
  "texture": "fine film grain", "texture_reason": "it reads as print",
  "placement": {"slot": "full-bleed band under the masthead", "field": "lower-left corner, calm, for a small story title", "mode": "bleed"},
  "prop": "one object in the accent", "exclude": "text, logos, posed faces"},
 {"out": ".seenry/canvas/img/<direction>-plate.jpg", "extends": "hero",
  "subject": "a detail of the same story: <an object, a hand, a path> filling the frame",
  "placement": {"slot": "index row plates", "field": "none; the title sits beside it", "mode": "tile"}}]
```

## How image and interface meet

The masthead spans full width over a sharp plate (`0–4px` radius), with a quiet mono folio line (`01 · Issue`) pinned to the margin spine — or one `52ch` letter column floats in >80% paper.

## Below the hero

- **Indented standfirst**: 40–52px paragraph indented behind a quiet mono index.
- **Ruled index rows**: `1px` full-bleed rows pinning title left and sharp plate right.
- **Exposed filter bar**: inline `View / Order / Topic` switches on a hairline, zero dropdowns.
- **Unequal specimen rail**: sideways strip of plates at varied widths.
- **Bottom colophon dock**: compact dark pill eliminating top-bar clutter.

## Phone

Masthead scales to 52–72px; index rows stack title above plate; reading text stays left-aligned at 16–18px.

## Never

- Three equal story cards or Bento grids.
- Category pills or eyebrow badges above headings.
- Centered multi-line reading prose.
- Tinted panels, gradients or drop shadows.
- Image corners over 4px.
- Italic accent words inside sans headlines.

## Seen in

Bürocratik `7f4a5d4d49fc4fbc8aeba01df5379d5e`; Lué Studio `3ca4a4f7f841485ab36a0ecc5ca53eb6`; Pangram Pangram `5a00dc0fd9d8438bb63315ad67e6b23b`; Fey `3d5f9b4ab2ea4109a6bd656cd7f91751`.
