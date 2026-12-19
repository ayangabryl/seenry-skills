# VSL funnel

## Identity

A focal video briefing earns conviction before asking for commitment, staged like a calm studio screening room instead of a loud sales page. Disciplined typography, matte cinema or crisp paper ground, and ruled deliverables replace urgency chrome.

## Type

- Headline: 48–80px at 1440 (`3×–5×`), weight 400–520, line-height 1.0–1.08, tracking −0.03em in `Newsreader` upright, `Hedvig Letters Serif`, `Funnel Display` or `Geist`.
- Section heads 32–44px; prose 16–17px (`58–66ch`); timestamps and totals 12–13px `Geist Mono` (`tabular-nums`).

## Colour roles

- Ground: matte charcoal or crisp white with zero glowing blur blobs.
- Stage: dark 16:9 frame holding poster, play control and chapters.
- Accent: one brand hue for active chapter, play focus and primary CTA.
- Rules: sparse hairlines on deliverables; separate bands mainly by open whitespace.
- Trust tone: quiet ink-on-paper signed letter for risk reversal.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "16:9",
  "subject": "<briefing host or craft artifact>, natural editorial framing, quiet lower third",
  "concept": "<idea line: honest studio screening room>",
  "palette": {"shadows": "<ground hex>", "highlights": "<surface hex>", "accent": "<accent hex>"},
  "grade": "full-color", "light": "soft directional window light", "light_reason": "keeps surfaces believable without hype sheen",
  "texture": "fine film grain", "texture_reason": "gives documentary authority",
  "placement": {"slot": "16:9 hero poster", "field": "lower-left quiet for play control", "mode": "tile"},
  "prop": "none", "exclude": "neon glow, fake badges, stock smiles, pointing hands"},
 {"out": ".seenry/canvas/img/<direction>-proof.jpg", "extends": "hero",
  "subject": "close documentary view of <real deliverable or workbook>, flat daylight",
  "placement": {"slot": "beside proof ledger below video", "field": "calm for caption", "mode": "bleed"}}]
```

## How image and interface meet

The 16:9 poster sits flat under a two-line promise with zero nav leakage. Play, mute, captions, chapters and transcript toggle live directly on the stage frame — never unmuted autoplay or hostage timers.

## Below the hero

- **Chaptered rail**: clickable timestamps switching active chapter and transcript live.
- **Mechanism diagram**: three-part architectural view showing how the outcome works.
- **Proof ledger**: concrete case rows with before, after and methodology footnotes.
- **Ruled offer stack**: single-pay and split-pay totals in tabular figures with deliverables.
- **Guarantee letter**: plain risk reversal beside objection disclosures and booking intake.

## Phone

Headline 32–40px; 16:9 video fills width; chapters scroll inside their strip with zero overflow; primary CTA and offer link sit below.

## Never

- Fake looping countdown timers or fabricated scarcity notices.
- Exit-intent hostage modals or fake live-purchase toast popups.
- Inflated crossed-out bonus value tables or red-italic hype walls.
- Locking pricing behind an unskippable video delay.
- Unmuted autoplay audio or multi-link top navigation leakage.
- Centered icon cards or AI buzzwords (*Elevate*, *Unlock*).

## Seen in

Shift Nudge `d66b5e95cee44d8e8f2a8dc5a8f8331e`; MasterClass `91961a2fcc8b40c8a95265f9e54f1e4a`; Voy `78126c3637e6fd2b9a3e5c769268df31`; Loom `94e7043b2dc64e67bfdc5ab6b505e80f`; Screen Studio `5692c8e100ea4c8a9d5e618783c28125`.
