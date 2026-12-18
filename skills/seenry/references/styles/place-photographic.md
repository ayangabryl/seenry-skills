# Place photographic

## Identity

A real place in its own natural light: one full-bleed photograph fills the opening while hours, address and booking stay immediately clear without SaaS clutter. Warm paper, zero drop shadows and deliberate display typography feel like stepping inside.

## Type

- Display: 64–136px at 1440 (`4×–8.5×`), weight 350–500, line-height 0.92–1.08, tracking −0.03em in `Instrument Serif`, `EB Garamond`, `Newsreader` or `Familjen Grotesk`.
- Section names 32–56px; body 15–16px `Hanken Grotesk` or `Instrument Sans`; hours and prices 12–13.5px `Geist Mono`.

## Colour roles

- Ground: ivory, linen or espresso charcoal sampled from the rooms.
- Ink: dark neutral or one house ink carrying type and `1px` rules.
- Accent: none (rooms own chroma), or one subtle hue for booking.
- Elevation: zero shadows; `0–4px` plate edges and open paper.
- Images: natural daylight or lamplight — never cinematic AI glow.

## Imagery

The venue's own photographs come first; these stand-ins go under "Assumed".

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "3:2",
  "subject": "<the room at its best hour> from the doorway, one table or bed lit, nobody posing",
  "concept": "<what an evening here feels like before you sit down>",
  "palette": {"shadows": "<deep hex>", "highlights": "<ground hex>", "accent": "<ink hex>"},
  "grade": "full-color", "grade_reason": "food and rooms keep their true colour",
  "light": "the room's own lamps", "light_reason": "guests will see it this way",
  "texture": "film grain", "texture_reason": "it suits lamplight",
  "placement": {"slot": "full-bleed hero", "field": "left third, in shadow, for the name", "mode": "bleed"},
  "prop": "one lit object", "exclude": "text, faces toward the lens"},
 {"out": ".seenry/canvas/img/<direction>-plate.png", "extends": "hero",
  "subject": "<one dish, drink or detail> on its plate, from above, hard daylight",
  "placement": {"slot": "beside section lettering, crossing its edge", "field": "none; it overlaps the type", "mode": "cutout"}}]
```

## How image and interface meet

The venue name rests on the photograph's quiet third while booking (date, guests, Reserve) aligns on the baseline — never cluttered with charts, app panels or promo badges.

## Below the hero

- **Asymmetric room plates**: full-bleed and unequal paired photos separated by open paper.
- **Typeset menu ledger**: `1px`-ruled rows with dish left and tabular price right, never PDF-only.
- **Service hours colophon**: meal times, address and phone in crisp tabular columns.
- **Proprietor's note**: one portrait plate beside a `52ch` plain letter on warm paper.
- **Closing triptych**: three daylight plates meeting flush above the reservation link.

## Phone

Full-height opening plate keeps venue name and direct Reserve control; menus stack cleanly with prices on the dish baseline.

## Never

- Stock food photos or cinematic AI steam and flare.
- A map embed or SaaS panel as the hero.
- Booking buried in a menu or PDF-only menus.
- Three equal centered values icon cards.
- Drop shadows, tinted photo boxes or mixed filters.
- AI buzzwords (*Elevate your stay*, *Seamless hospitality*).

## Seen in

DAIKUHARA `97012fcd5ced4f66b8877e8da84ca0da`; Bang & Olufsen `cd130d3ce79141bdac3cbb3db10e0e90`; Sommerro `02d97f2bf3f44657a5771dd3906b3a02`.
