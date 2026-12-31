# Pricing page

## Identity

Make the price the first thing readers can compare. Align plans on a common surface so their costs, limits and actions can be read straight across.

## Type

- Headline: 48–84px (`3.5×–5×` body), weight 400–550, line-height 1.0–1.08, tracking −0.03em in `Instrument Sans`, `Hedvig Letters Serif`, `Geist` or `Switzer`.
- Price 44–56px tabular, interval 13px beside it; plan names 18–20px; inclusions 14–16px; limits 11–12.5px `Geist Mono`.

## Colour roles

- Ground: warm archival paper or matte charcoal; zero stock gradients behind plans.
- Leave a gutter between plans. A subtle tint can identify the recommended tier.
- Action: one filled primary CTA on the recommended tier; others crisp hairline outlines.
- Accent: surgical hue strictly on annual saving note and primary focus.
- Images: one calm monochrome object or none.

## Imagery

A pricing page is type and ledger; optional imagery stays to one object and its closing crop.

```json
[{"out": ".seenry/canvas/img/<direction>-object.png", "ratio": "1:1",
  "subject": "<one object that stands for the product>, whole, centred, straight on",
  "concept": "<the idea line: the one thing every plan buys>",
  "palette": {"shadows": "<ink hex>", "highlights": "<ground hex>", "accent": "<accent hex>"},
  "grade": "desaturated-one-accent", "light": "one soft light from above", "light_reason": "a price needs nothing dramatic",
  "texture": "none", "texture_reason": "the table beside it is flat",
  "placement": {"slot": "behind the plan block", "field": "its centre, calm, for the price", "mode": "cutout"},
  "prop": "the object's lit rim", "exclude": "text, coins, people, price tags"},
 {"out": ".seenry/canvas/img/<direction>-rim.jpg", "extends": "hero",
  "subject": "the same object cropped to <its lower edge>, filling the width",
  "placement": {"slot": "the closing band", "field": "upper half, for the action", "mode": "bleed"}}]
```

## How image and interface meet

Columns use CSS subgrid so plan titles, tabular prices, copy and CTAs align on identical horizontal tracks; dotted underlines explain technical capabilities inline without clutter.

## Below the hero

- **Plan grid** can use a shared `1px` column boundary when readers lose track of a plan down a long comparison.
- **Comparison ledger**: grouped rows stating real limits plainly ("Unlimited", "50 credits", "OAuth 2.1").
- **Inheritance line**: higher tiers open with "Everything in Free, plus:".
- **Monochrome proof strip**: real customer marks in neutral ink at equal optical height.
- **Billing answers** keep each question close to its answer, with a larger gap before cancellation terms.

## Phone

Plans stack cleanly with recommended tier clear under the billing switch; price stays >=36px; ledger switches plans via a picker instead of sideways scroll.

## Never

- Three floating cards with the middle tier scaled up.
- Fake scarcity counters ("98 of 100 spots left") or strikethrough gimmicks.
- Stock sky-gradient backgrounds inside pricing cards.
- Mismatched CTA heights across columns.
- Green ticks, red crosses or "Most popular" ribbons.
- "Contact us" hiding every price.

## Seen in

Mobbin pricing `ed7391db1f844735b1ef2131e3e1cb65`; Vercel `157690cfadcb49e5be01e6b2e5402966`; Linear `51936621b48340b3af54ddd41d9496c7`.
