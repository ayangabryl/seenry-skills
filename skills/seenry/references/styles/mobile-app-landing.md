# Mobile app landing

## Identity

Show the lived human moment first, then stage crisp 1:1 app screens cleanly in true proportions — never tilted 3D phone mockups over purple gradients. Generous ~70% breathing room, restrained palette and sharp framing let the mobile craft speak immediately.

## Type

- Headline: two lines, 56–76px at 1440 (`3.5×–4.7×` body), weight 400–550, line-height 0.98–1.08, tracking −0.03em in `Instrument Sans`, `Open Runde`, `Hedvig Letters Serif` or `General Sans`.
- Body 15–17px; screen captions and store rating metadata 11.5–13px tabular `Geist Mono` or UI sans.

## Colour roles

- Ground: warm archival paper or matte charcoal; zero stock gradient backdrops.
- Accent: one signature hue sampled from the app or photography; zero rainbow pills.
- Surfaces: `1px` hairlines or calm tonal wells (`0` heavy shadows) so real screens lead.
- Controls: consistent pill or precision store actions with crisp contrast.
- Images: candid natural photography of the real moment matching the ground's light.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "4:5",
  "subject": "a hand holding a phone in <the real place the app is used>, screen facing camera, natural candid angle",
  "concept": "<the moment of the day this app makes better>",
  "palette": {"shadows": "<ink hex>", "highlights": "<ground hex>", "accent": "<field hex>"},
  "grade": "full-color", "grade_reason": "real life reads in true colour",
  "light": "natural light of that hour", "light_reason": "the moment must feel lived in",
  "texture": "subtle film grain", "texture_reason": "candid, not ad studio",
  "placement": {"slot": "right half of the hero or full-bleed", "field": "left side, calm, for headline and one store CTA", "mode": "bleed"},
  "prop": "one object in the field colour", "exclude": "faces to camera, text, logos, a second phone"},
 {"out": ".seenry/canvas/img/<direction>-detail.jpg", "extends": "hero",
  "subject": "<the same place> in close detail without the phone: hands, objects, the field colour once",
  "placement": {"slot": "square photo tiles between screen tiles", "field": "none", "mode": "tile"}}]
```

## How image and interface meet

The opening shows the lived moment or one straight-on real screen (`260–360px` wide) — never shrunk thumbnails or floating callout clutter.

## Below the hero

- **Contact-sheet flow**: five consecutive real screens edge-to-edge with mono step indices (`01 → 05`).
- **Moment + screen pair**: candid daylight photo beside one crisp flat app state in open paper.
- **Ruled capability index**: plain answers separated by `1px` hairlines, zero icon cards.
- **Rating colophon**: real App Store score and review count in tabular type.
- **Closing download anchor**: store button paired cleanly with a desktop QR code.

## Phone

Headline 36–42px; direct store CTA above the fold; flow screens scroll sideways at 1:1 proportions; QR collapses to the store button.

## Never

- Isometric floating phones with blurred shadows.
- Placeholder screens drawn from grey divs.
- Laptop mockups for a phone-first app.
- Purple/indigo gradients behind devices.
- Three equal centered icon cards or AI buzzwords.

## Seen in

Mobbin `ed7391db1f844735b1ef2131e3e1cb65`; Cosmos `4cd8dcd8693a4a65a2471b7d0437530a`; Headspace `f9d69d09ce1f434cacfda8007ae6de32`.
