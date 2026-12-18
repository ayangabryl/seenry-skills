# Docs content

## Identity

An archival reading instrument: quiet navigation, a `60–70ch` prose column, a page outline, and the first runnable command or parameter bench visible on screen one. Zero hype, zero drop shadows and honest clarity earn trust on sight.

## Type

- Page title 32–44px at 1440, weight 400–520, line-height 1.08–1.18, tracking −0.025em in `Hedvig Letters Serif`, `Newsreader`, `Geist` or `Instrument Sans`; headings 22–26px.
- Body 16px at 1.6 leading; nav 13–14px; code and indices 12–13.5px tabular `Geist Mono`.

## Colour roles

- Ground: warm archival paper or matte obsidian; zero slate glare.
- Ink: body text at 7:1+ contrast; secondary notes WCAG AA+.
- Signal: one accent strictly for active links, current nav and scrubbable tokens.
- Structure: `1px` hairlines dividing sidebar, prose and outline; zero card shadows.
- Code blocks: quiet sunken surface with copy button; single-ink diagrams.

## Imagery

Docs images are line diagrams or spot drawings: one cover scene, then single objects from it.

```json
[{"out": ".seenry/canvas/img/<direction>.png", "ratio": "1:1",
  "subject": "<the product's world as a small scene: houses, a machine, a map> drawn in ink line with watercolour wash",
  "concept": "<what the product does for the reader, as a place>",
  "palette": {"shadows": "<ink hex>", "highlights": "<ground hex>", "accent": "<brand hex>"},
  "grade": "duotone", "light": "flat, shadowless", "light_reason": "a drawing explains",
  "texture": "paper tooth", "texture_reason": "a hand made it",
  "placement": {"slot": "right of the quickstart, docs home", "field": "none; text never crosses it", "mode": "cutout"},
  "prop": "one figure in the brand hue", "exclude": "text, gradients, 3D render"},
 {"out": ".seenry/canvas/img/<direction>-spot.png", "extends": "hero",
  "subject": "one object from that scene alone: <a ladder, a balloon, a pin>",
  "placement": {"slot": "beside a section heading", "field": "none; it sits in the margin", "mode": "cutout"}}]
```

## How image and interface meet

Diagrams sit flush inside the `720–780px` column with selectable live text labels; interactive workbenches sit beside dimmed prose paragraphs so active concepts lead focus.

## Below the hero

- **Quickstart command rail**: copyable install block on screen one with the next verification check.
- **Interactive workbench**: split prose left with clickable live code tokens right.
- **Ruled endpoint index**: grouped links divided by `1px` hairlines across three columns, zero cards.
- **Architectural stack diagram**: single-stroke SVG layers joined by arrows, active layer in signal ink.
- **Colophon edit line**: provenance, version and "Edit this page" under one top rule.

## Phone

Sidebar becomes a Menu drawer, outline a disclosure above the title; code scrolls inside its block at 13px.

## Never

- Marketing gradient hero on docs home.
- Centered reading prose or lines over 75ch.
- Boxing every link in a shadowed card.
- Code blocks with no copy control.
- Two link colors or rainbow callouts.
- Untuned `Inter` defaults or body under 15px.

## Seen in

Are.na `9ca5af3f63c8463ebfdbd3e4b3708b0b`; Rauno Freiberg `55ccd30567286d84b610c2c791a04fdc`; Spiral `aaa89096b73645088c5cfaf0fd6e258`; Vercel `157690cfadcb49e5be01e6b2e5402966`.
