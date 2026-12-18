# Commerce product

## Identity

The physical object leads: photographed sharply in real light on clean paper or matte ink, with material provenance, options and price quiet on the baseline. Zero promo stickers, zero drop shadows and ~70% breathing room make every piece feel house-authored.

## Type

- Display: 56–120px at 1440 (`3.5×–7.5×` body), weight 350–500, line-height 0.98–1.08, tracking −0.03em in `Instrument Serif`, `Switzer`, `General Sans` or `Hanken Grotesk`.
- Product names 15–18px; tabular prices, dimensions and SKUs 11.5–13px `Geist Mono` or body sans.

## Colour roles

- Ground: gallery white, warm stone or matte charcoal.
- Ink: deep neutral or one committed brand ink carrying type and `1px` rules.
- Accent: none (products own chroma), or one razor signal for active variant/bag count.
- Elevation: zero drop shadows; sharp `0–4px` plate edges.
- Images: consistent key light across shots; zero shadowed white-box packshots.

## Imagery

Real product photography comes first; these stand-ins go under "Assumed".

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "3:2",
  "subject": "<the product> standing on <an object that says when it is used>, straight on, dark seamless ground",
  "concept": "<the moment of day this product is for>",
  "palette": {"shadows": "<dark hex>", "highlights": "<ground hex>", "accent": "<ink hex>"},
  "grade": "desaturated-one-accent", "light": "one hard key light", "light_reason": "packaging needs a crisp edge",
  "texture": "none", "texture_reason": "the label must stay legible",
  "placement": {"slot": "full-bleed hero", "field": "lower-left quarter, dark, for a line and one pill", "mode": "bleed"},
  "prop": "the product in the brand ink", "exclude": "faces, other brands, text"},
 {"out": ".seenry/canvas/img/<direction>-scene.jpg", "extends": "hero", "ratio": "2:3",
  "subject": "the product among <leaves, fabric or skin>, from above, close",
  "placement": {"slot": "tall category tiles", "field": "top-right corner, for the category name", "mode": "tile"}}]
```

## How image and interface meet

Large unboxed plates (`0–4px` corners) anchor each view; name, material and tabular price sit directly underneath on one baseline while variant choices and Add to bag stay clear beside the plate.

## Below the hero

- **Asymmetric plate wall**: alternate a large lead plate beside an offset vertical detail and open void.
- **Contact-sheet variants**: edge-to-edge horizontal filmstrip of angles ending in a `+N` signal count.
- **Ruled material dossier**: dimensions, lead time, care and shipping in `1px` tabular rows.
- **Macro split**: half full-bleed texture detail, half variant selector + price + Add to bag.
- **House wordmark**: full-width brand mark anchored above a minimal colophon footer.

## Phone

Hero crops cleanly to the object with price and buy on screen one; rails scroll sideways; names and prices hold one baseline.

## Never

- Stock lifestyle photos or shadowed white-box packshots.
- Sale ribbons, countdown timers or scarcity badges.
- Three equal centered benefit-icon cards.
- Prices hidden until hover.
- Mixed lighting or inconsistent corner radii.
- AI buzzwords (*Elevate your everyday*, *Crafted for modern living*).

## Seen in

Pangram Pangram `5a00dc0fd9d8438bb63315ad67e6b23b`; Bang & Olufsen `cd130d3ce79141bdac3cbb3db10e0e90`; Memphis Milano `c8012a9f01134eb7bbb7d3d9756185b9`.
