# Dark technical

## Identity

Show the developer tool at working scale on matte charcoal. Set real commands and their output on the same left edge so a reader can follow a session.

## Type

- Headline: two lines, 56–88px at 1440 (`4×–6×` body), weight 400–550, line-height 0.98–1.08, tracking −0.03em to −0.05em in `Geist`, `Funnel Display`, `Hedvig Letters Serif` or `Instrument Sans`.
- Body 15–16px; UI 13–14px; telemetry, paths and commands 11–13px tabular `Geist Mono`.

## Colour roles

- Ground: matte obsidian or warm charcoal (never navy-slate); two quiet surface steps.
- Distinguish editable code from read-only output with a small shift in tone.
- Ink: ivory primary and WCAG AA+ titanium secondary.
- Signal: zero or one razor accent for active focus; syntax stays inside code.
- Images: monochrome architecture or duotone graded to ground.

## Imagery

```json
[{"out": ".seenry/canvas/img/<direction>.jpg", "ratio": "16:9",
  "subject": "<what the product makes faster> as ribbed glass bars in darkness, lit hard from one side, running diagonally",
  "concept": "<the idea line: the one signal that cuts through>",
  "palette": {"shadows": "<ground hex>", "highlights": "<ink hex>", "accent": "<signal hex>"},
  "grade": "duotone", "light": "one hard raking light", "light_reason": "a single source reads as a signal",
  "texture": "fine grain", "texture_reason": "it holds dark gradients together",
  "placement": {"slot": "behind the headline, full-bleed", "field": "the centre, dimmed, for two lines of type", "mode": "bleed"},
  "prop": "the lit edge of each bar", "exclude": "text, logos, people, devices, a second hue"},
 {"out": ".seenry/canvas/img/<direction>-arc.jpg", "extends": "hero",
  "subject": "the same light as one thin horizon arc over <the product's dark field>",
  "placement": {"slot": "the top edge of one lower band", "field": "everything under the arc, black", "mode": "bleed"}}]
```

## How image and interface meet

Let the working interface span 85–95% of the backdrop. Keep its edge visible where the code scrolls and let the surrounding matte show through the margins.

## Below the hero

- **Lab grid** uses shared `1px` borders to line up simultaneous traces against one time scale.
- **List and live diff**: working issue list beside a selectable code diff and real paths.
- **Interactive workbench**: split prose left with clickable live parameter tokens right.
- **Release log** groups changes under each date, newest open. Indent the affected file paths together.
- **Closing command bar**: tight statement beside a copyable install command.

## Phone

Set the headline at 36–44px. Keep 13px code with local horizontal scrolling. Stack each trace with its label and time scale.

## Never

- Purple, indigo or cyan radial blur blobs and glowing cards.
- Navy-slate dark backgrounds or glassmorphism blur spam.
- Mono garnish on ordinary marketing copy.
- Tilted isometric screenshots or fake terminals.
- Syntax rainbow colors outside code blocks.
- AI buzzwords (*Supercharge*, *Next-gen*, *Seamless*).

## Seen in

Midday `4758c441259e4b2d86e7d49174c766bf`; Vercel `157690cfadcb49e5be01e6b2e5402966`; Linear `51936621b48340b3af54ddd41d9496c7`; Metalab `a3ccfe1cf04347b399b596abda70494d`.
