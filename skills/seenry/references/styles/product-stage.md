# Product stage

## Identity

Let the working software fill the opening at true scale. Leave enough quiet space around it to see where the product begins and which action changes the result.

## Type

- Headline: 56–76px at 1440 (`3.5×–5×`), weight 400–520, line-height 0.98–1.08, tracking −0.03em in `Hedvig Letters Serif`, `Funnel Display`, `Geist` or `Instrument Sans`.
- Section heads 40–52px; body 15–16px; UI 13–14px; identifiers 11–13px `Geist Mono`.

## Colour roles

- Ground: warm paper or matte obsidian on one neutral ramp.
- Stage: monochrome sweep or paper step — never a gradient card.
- Accent: zero or one razor hue for active state and primary action.
- Use a narrow outline only where the product edge disappears into the backdrop.
- Images: monochrome architectural textures graded to ground.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "16:9",
  "subject": "<a surface from the product's world> as an empty studio sweep, a soft band of light across the lower third, dark above",
  "concept": "<the idea line: the bench this product's work is laid on>",
  "palette": {"shadows": "<ground hex>", "highlights": "<surface hex>", "accent": "<accent hex>"},
  "grade": "monochrome", "light": "one soft overhead strip", "light_reason": "plinth light shows the object only",
  "texture": "fine grain", "texture_reason": "it stops the gradient banding",
  "placement": {"slot": "the stage under the app, full-bleed", "field": "upper 60%, dark, for the headline", "mode": "bleed"},
  "prop": "a faint accent reflection", "exclude": "objects, people, text, devices"},
 {"out": ".seenry/canvas/img/<direction>-edge.jpg", "extends": "hero",
  "subject": "the same surface close, <its grain or weave> raking across the frame",
  "placement": {"slot": "the ground of one quote tile and the closing statement", "field": "all of it, calm enough for type", "mode": "tile"}}]
```

## How image and interface meet

Give the live product 85–92% of the stage width. Let its bottom edge merge into the ground where the work continues below the fold.

## Below the hero

- **Asymmetric specimen** aligns a short statement with the control it describes in a full-scale panel.
- **Action index** groups related tasks under a shared heading, with space between groups.
- **Empirical proof strip**: real measured numbers or footnotes in tabular mono beside live output.
- **Contact-sheet workflow**: horizontal edge-to-edge sequence of real states ending in `+N`.
- **Closing stage**: focused primary action anchored in generous negative space.

## Phone

Headline 36–42px; show one crisp working pane at 1:1 reading size (never scaled-down desktop); index and cells stack cleanly.

## Never

- Untuned `Inter` defaults or timid 1.5×–2× headline scale.
- Tilted perspective mockups or blurred SaaS shadows.
- Three equal centered icon-in-circle cards.
- A bare chart box standing in for a real interface.
- Eyebrow pills above every section or AI buzzwords (*Elevate*, *Unlock*).
- More than one saturated accent hue.

## Seen in

Midday `4758c441259e4b2d86e7d49174c766bf`; Linear `51936621b48340b3af54ddd41d9496c7`; Spiral `aaa89096b73645088c5cfaf0fd6e258`; Vercel `157690cfadcb49e5be01e6b2e5402966`.
