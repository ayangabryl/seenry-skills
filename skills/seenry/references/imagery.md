# Imagery, icons and fonts

This guide decides *what* material a design needs. Sourcing, downloading, generating and recording it is done with `seenry-assets` and its assets tool.

Material decides whether a page feels real. Generated gradients and stock illustrations are the fastest route to "AI template".

## Decide whether to include an image

Compare with a text or working product version. Keep photography that shows the work, a diagram that makes a hidden relationship clear or art that is itself the product or identity. Remove a duplicate rendering or generic decoration. A rating and an image count cannot make this choice. Use [the assets skill](../../seenry-assets/SKILL.md) for sourcing and provenance.

## Rules

- None of the image [bans](bans.md): stock people at laptops, isometric blobs, a gradient mesh behind every section.
- Use one visual language across the page: same crop style, same corner radius, same frame, same lighting.
- Compose every image into the layout with a technique from [image composition](image-composition.md): type on a calm field, a cut-out in front of the type, product UI over the image, an edge blended into the ground. A boxed photo floating in an empty band reads as stock however good the photo is.
- **The first-screen image looks photographed, not generated.** One subject, close and large (about half the frame or more), in natural, true-to-life light and colour: soft daylight is fine. Never cinematic: no glow, steam, rim light, lens flare, golden haze or perfect styling; that polish is what people read as AI. Never too perfect either: a flawless, symmetrical subject with evenly repeated texture (every hole in the bread the same) reads as generated, so leave a real day's small accidents in. The photograph runs edge to edge behind the whole first screen, and the field for type is the subject's own sky, wall or shadow. `image.mjs` refuses a hero whose main subject is small or far off.
- Check the chosen image in place at both widths. Remove a weak optional image. Never regenerate just to raise a score.
- Generate the hero for its composition. When the subject should overlap type, cards or the next section, generate it on a transparent background at the slot's ratio and compose it into the layout, rather than boxing a scene behind the content.
- Product UI mockups use the real design system, real copy and consistent data (names, dates, amounts that add up).
- Logos in proof strips: monochrome (text-2 or text-3), equal optical size, official SVGs only. Never recreate a logo by hand.
- Record source, license and author for every external asset in `DESIGN.md`. Unsplash/Pexels images need the photographer credited in the record even when attribution is optional.

## Art-direct every generated image

`scripts/image.mjs` refuses a job that only names a subject and a setting. Each job declares, before anything is generated:

| Field | Decides |
| --- | --- |
| `palette` | Shadow and highlight as hex from the page tokens; an accent only for a duotone or one-accent grade, or a brand that owns a colour |
| `grade` | `full-color` (the default for a photograph), or `monochrome`, `duotone`, `desaturated-one-accent` when the brand calls for a grade |
| `concept` | The idea the image carries, not the literal scene |
| `light`, `light_reason` | One light, and why it belongs to this brand |
| `texture`, `texture_reason` | Grain, halftone, torn paper, collage or none, and why |
| `placement` | `slot` on the page, the empty `field` kept for type or UI, `mode`: `cutout`, `tile` or `bleed` |
| `prop` | The brand's own colour or mark inside the frame, when it has one |

`image.mjs` builds the prompt from these (`--dry` prints it). `--raw` still generates a free-text prompt as written, and reports its stock tells. `photo_check.mjs --palette "<shadows>,<highlights>,<accent>"` scores `palette_fit`, and an image cannot score more than two points above it.

Before, a stock brief:

> female general counsel in a charcoal blazer, bright modern office, holding a contract, smiling

After, art-directed:

> A woman general counsel in her 40s reading one sheet of contract paper held close, mid-thought, not looking at camera. Concept: the moment a lawyer finds the one clause that matters. Grade: desaturated, shadows #2B1314, highlights #E6E0D5; the only saturated colour is #6B1F24, carried by a small wax seal on the paper. Light: one hard window light from the left, deep falloff. Texture: heavy 35mm grain. Subject on the right third, the left two-thirds an empty dark wall for the headline.

What makes a generated image pass for a photograph a studio commissioned:

- **Graded to the page.** A fintech page in green puts a green jacket on green grass; an oxblood page uses a black-and-white portrait. The image belongs to the palette before any type is set.
- **A real moment, plainly shot.** One true scene from the subject's world, as a photographer would find it on an ordinary day. A staged metaphor or a too-perfect scene reads as generated.
- **Ordinary camera, ordinary light.** A normal lens at eye level, slight imperfection, light as it was; no cinematic grade.
- **Composed for the layout.** An empty field where the headline sits, crops made for the tile they fill, product UI cards laid over the photograph.
- **The brand inside the frame, when it has one.** A device carrying the logo mark, a prop in the brand's own colour. With no brand colour, the scene keeps its natural colours; never add a coloured blanket, door or throw to carry an invented accent.

## Icons

- One family: Lucide, Phosphor, Heroicons, Radix Icons, SF Symbols (Apple platforms) or the brand's own. One stroke weight.
- Brand marks from official press kits or Simple Icons (check the trademark terms).
- Don't use emoji as UI icons.

## Fonts

- Prefer the brand font. Otherwise use fonts with clear licenses: Google Fonts (OFL), Fontshare (ITF free license), or system stacks.
- Self-host with `@font-face` and `font-display: swap`; subset to the scripts needed; ship WOFF2.
- Record family, weights, source and license in `DESIGN.md`.

## Seenry MCP for material research

`search_designs` with `family: "sections"` for imported component and section designs, `family: "motion"` for creator motion references; `get_reference_asset` returns the image. Use them to decide the *kind* of material and its treatment, then produce original material for this brand. Never copy a reference's image, illustration or logo into the build.
