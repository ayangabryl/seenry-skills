# Luxury minimal

## Identity

Museum-grade silence and materiality: 80–85% untouched archival paper, warm ivory or mineral stone frames one commanding photograph or serif statement. Nothing is boxed, zero drop shadows appear, and price, provenance and action stay quiet and exact.

## Type

- Headline: 64–96px at 1440 (`4×–6×`), weight 300–400, line-height 1.0–1.08, tracking −0.03em in `Cormorant Garamond`, `EB Garamond` or `Newsreader`.
- Object names 18–20px serif; nav and prices 13–14px `Hanken Grotesk` or `Instrument Sans`; indices 11–12px `Geist Mono`.

## Colour roles

- Ground: warm ivory, linen, celadon or espresso charcoal.
- Ink: deep near-black or reversed cream at WCAG AA+.
- Accent: none — photographs supply all chroma.
- Rules: `1px` spine or hairlines; zero drop shadows.
- Images: soft window light graded to ground; `0–2px` plate edges.

## Imagery

The house's own photographs come first; these stand-ins go under "Assumed".

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "1:1",
  "subject": "<the objects or the room> as an overhead still life, cropped so two pieces leave the frame, one material in sharp focus",
  "concept": "<what owning it feels like, told through materials>",
  "palette": {"shadows": "<ink hex>", "highlights": "<ground hex>", "accent": "<object hex>"},
  "grade": "desaturated-one-accent", "light": "soft window light from one side", "light_reason": "materials read by their shadows",
  "texture": "fine grain", "texture_reason": "it softens sharpness",
  "placement": {"slot": "full-bleed hero", "field": "upper centre, soft and out of focus, for two lines", "mode": "bleed"},
  "prop": "the object's own colour", "exclude": "text, faces, other brands"},
 {"out": ".seenry/canvas/img/<direction>-macro.jpg", "extends": "hero",
  "subject": "<one object> alone on a pale seamless ground, so close it leaves the frame",
  "placement": {"slot": "the large mosaic tile", "field": "lower-left corner, for a name", "mode": "tile"}}]
```

## How image and interface meet

Type rests directly on a calm area of the plate or across an open margin beside a `1px` vertical spine. Actions stay understated — one hairline link or single quiet pill.

## Below the hero

- **Vertical spine manifesto**: `1px` left spine with rotated colophon and asymmetrical indented serif prose.
- **Unequal museum plates**: two unbordered photos of distinct scales separated by wide paper.
- **Edge-to-edge diptych**: two plates meeting flush without gutters, one quiet action each.
- **Object baseline row**: pieces on open ground, name left and tabular price right.
- **Hairline mosaic**: `1px`-ruled cells pairing a double-height macro beside single plates.
- **Full-width wordmark**: monumental house mark anchored across matte ink.

## Phone

Headline 38–48px; diptych and plates stack cleanly with vertical silence; prices hold the object-name baseline.

## Never

- Sale stickers, timers or colored promo badges.
- Drop shadows, cards or glassmorphism over photos.
- Gold gradients, foil or cinematic AI flare.
- Star ratings near the opening frame.
- Corners over 4px on photographs.
- Letter-spaced all-caps serif headings.

## Seen in

DAIKUHARA `97012fcd5ced4f66b8877e8da84ca0da`; Bang & Olufsen `cd130d3ce79141bdac3cbb3db10e0e90`; The Obsidian Assembly `2071a76a2c974da9aa81cf1e8c9fae3f`.
