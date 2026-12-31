# Clinic warm

## Identity

A human practice felt through daylight, warm linen paper and calm editorial type — never clinical blue or wellness templates. One honest studio photograph or ink-and-wash plate carries warmth while booking and hours stay clear.

## Type

- Headline: two lines, 56–76px at 1440 (`3.5×–4.7×` body), weight 300–450, line-height 1.0–1.08, tracking −0.025em to −0.04em in `Hedvig Letters Serif`, `Newsreader` or `Fraunces` (upright only).
- Body and schedules 15–16px `Hedvig Letters Sans`, `Instrument Sans` or `Figtree`; room codes 11.5–12.5px tabular `Geist Mono`.

## Colour roles

- Ground: warm linen or stone paper; subtle tonal step for schedule sheets.
- Deep: one botanical, mineral or espresso ink from the space — never amber/terracotta-on-cream unless owned.
- Ink: dark neutral at WCAG AA+ contrast.
- Separate practitioner schedules with generous space. Keep each name near its first opening.
- Images: natural daylight photos or ink-and-wash plates graded to paper.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "16:9",
  "subject": "<the act of care this service gives: two hands meeting, a fitting, a consultation> drawn in ink line with sepia watercolour wash, spanning the full width on bare paper",
  "concept": "<what changes for the patient>, shown as touch",
  "palette": {"shadows": "<ink hex>", "highlights": "<paper hex>", "accent": "<deep hex>"},
  "grade": "desaturated-one-accent", "light": "soft window daylight", "light_reason": "care happens in rooms, by day",
  "texture": "watercolour paper grain", "texture_reason": "a hand made it",
  "placement": {"slot": "full-width band under the headline", "field": "top 40%: bare paper for a centred headline", "mode": "bleed"},
  "prop": "one garment in the deep hue", "exclude": "text, faces to camera, stethoscopes, clinical blue"},
 {"out": ".seenry/canvas/img/<direction>-spot.png", "extends": "hero", "ratio": "1:1",
  "subject": "one quiet object from the practice (<a linen towel, ceramic bowl, notebook>) drawn in the same ink line",
  "placement": {"slot": "beside the closing note", "field": "none; sits in open paper", "mode": "cutout"}}]
```

## How image and interface meet

The headline sits in open warm paper over a full-bleed plate or drawing, with booking anchored on the same grid edge — never boxed inside tinted cards.

## Below the hero

- **Practitioner letter**: one portrait plate beside a `55ch` plain practice note.
- **Availability by day** keeps each fee beside its visit type and aligns times right.
- **Treatment index** pairs each service name with its description. Leave more space between specialties.
- **Location colophon**: address, transit note and hours set with architectural clarity.
- **Closing booking row**: one direct action beside clear cancellation and deposit terms.

## Phone

Headline 36–44px; plate crops cleanly around the subject; booking stays reachable on screen one.

## Never

- Stock smiling doctors, stethoscopes or clinical blue gradients.
- Default terracotta/amber-on-cream AI palette with `01 /` eyebrows.
- Three equal centered icon-in-circle cards.
- Drop-shadowed cards or glassmorphism panels.
- Invented patient reviews or fake statistics.
- AI buzzwords (*Elevate wellness*, *Seamless care*).

## Seen in

DAIKUHARA `97012fcd5ced4f66b8877e8da84ca0da`; Fey `3d5f9b4ab2ea4109a6bd656cd7f91751`; RXK Studio `20aff10239e144e5a99bf985431b409e`.
