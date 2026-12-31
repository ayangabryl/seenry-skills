# AI prompt

## Identity

Give the working prompt room to stand alone. Directly beneath it, pair each result with the exact request that produced it so a reader can inspect the difference.

## Type

- Headline: one or two lines, 48–72px at 1440 (`3×–4.5×` body), weight 400–520, line-height 1.0–1.08, tracking −0.03em in `Geist`, `Funnel Display`, `Hedvig Letters Serif` or `Instrument Sans`.
- Prompt 16–18px; body 14–15px; tool traces and parameter metadata 11–12.5px tabular `Geist Mono`.

## Colour roles

- Ground: warm archival paper or matte obsidian; zero cold navy-slate.
- Input: solid or clean hairline surface (`0` heavy shadows), one filled send button.
- Keep each example closer to its trace than to the next example.
- Accent: one disciplined hue on active execution state and primary action.
- Images: monochrome or duotone plates graded to the ground.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "3:2",
  "subject": "<the product's medium: sound, code, pages or signal> as vertical bands of light with soft falloff, brightest along a horizontal seam at 60% height",
  "concept": "<the idea line>: raw material before the agent shapes it",
  "palette": {"shadows": "<ground hex>", "highlights": "<glow hex>", "accent": "<hue hex>"},
  "grade": "duotone", "light": "emitted from inside the bands", "light_reason": "the model is the light source",
  "texture": "fine film grain", "texture_reason": "it stops the gradient banding",
  "placement": {"slot": "hero panel behind the prompt box", "field": "centre 45%: even and calm for the input", "mode": "bleed"},
  "prop": "the seam of light", "exclude": "text, robots, brains, sparkles, circuit lines"},
 {"out": ".seenry/canvas/img/<direction>-crop.jpg", "extends": "hero",
  "subject": "a close crop of the same bands, <one output's colour> entering at one edge",
  "placement": {"slot": "grounds of output tiles", "field": "centre: calm, for one control and a cursor", "mode": "tile"}}]
```

## How image and interface meet

The input spans 45–55% width in open space above a quiet light seam; live output plates sit flat below, captioned with the exact prompt that produced them.

## Below the hero

- **Contact-sheet outputs**: real artifacts laid edge-to-edge with exact mono prompt captions.
- **Input-to-result trace** aligns each prompt with its output and highlights the changed passage.
- **Scrubbable parameter bench**: clickable constraints updating the preview without layout shift.
- **Tool index** groups tools by task, with each action beside its output format.
- **Closing prompt**: the working input returned clean in open paper.

## Phone

Headline 32–40px; input spans full width with two starter prompts; outputs scroll horizontally or stack cleanly.

## Never

- Purple, indigo or pink gradient mesh blobs.
- Sparkle, robot or glowing-brain icons.
- Fake chat bubbles or typewriter headlines.
- A dead prompt box that does nothing.
- AI buzzwords (*Supercharge*, *Unlock*, *Next-gen*).
- Glassmorphism stacked over loud gradients.

## Seen in

Vercel `157690cfadcb49e5be01e6b2e5402966`; Spiral `aaa89096b73645088c5cfaf0fd6e258`; Rauno Freiberg `55ccd30567286d84b610c2c791a04fdc`.
