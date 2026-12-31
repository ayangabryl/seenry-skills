---
name: seenry-assets
description: "Finds or generates the images a design needs: photos, hero art, product shots, icons, illustrations, textures and font files, license-clear with provenance recorded. Use when a page would ship with placeholders, gradients or stock clichés, or when asked for an image, an icon set or fonts. Not for choosing the brand typeface or palette (seenry-identity)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.19.0"
---

# Seenry Assets

Real material is the difference between a studio result and a template. A placeholder gradient where a cover image should be, or an emoji where an icon should be, makes everything around it look fake. Every asset in a Seenry build is real, license-clear, art-directed and recorded.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| `.seenry/compose.md` or the screen that needs material, and `tokens.css` for the grade | The files and a provenance row for each in `DESIGN.md` | Back to `seenry-canvas` to place them |

## Decide whether an image helps

Name the specific object, process, comparison or brand idea this image would convey. Try the actual page without it first. Keep supplied or requested work. Omit generic illustrations that restate a heading, repeat a photograph or merely balance a column. No surface has an image quota.

- A project page can lead with a single photograph. Add a drawing only if it reveals a relationship the photograph cannot. Verify geometry, labels and crop. A traced silhouette rarely explains a section.
- For software, show the real product state. In an empty state, make the next action clear before considering an image.
- When the product is about a physical thing (a room, a dish, a garment, a route), show that thing inside the product too. A tool for it that never shows it is only a table. Use a photograph or draw it from the product's own data: the floor plan, the label, the map.
- For an illustration-led identity or an art product, the artwork itself may be essential. Check the actual artwork at output size and thumbnail size. Keep the light, perspective, materials and color treatment consistent across related assets.

Before sourcing, name each asset’s subject, crop, role and location. If two serve the same purpose, keep the stronger one. See [imagery](../seenry/references/imagery.md).

Then take the first route that can produce it at quality:

1. **Supplied or brand assets.** The user's logos, product shots, photos and fonts always win. Ask if they likely exist.
2. **Build it in code.** Product UI, charts and diagrams are sharper and more honest as HTML/CSS/SVG than as images. For people and companies you invented for a demo, `node ../seenry/scripts/base.mjs --people "Ada Osei" "Tomas Lind" --out public/people` and `--marks "Northgate Dairy" --out public/marks` draw repeatable SVG avatars for demo records. Keep them out of the product identity. Proof a new name on its own.
3. **License-clear sources.** Photos, icons and fonts from the sources below via [the assets tool](scripts/assets.py).
4. **Generate.** When the host has an image generation tool (an MCP image tool, a built-in image model, the Codex CLI through `seenry/scripts/image.mjs`, or `OPENAI_API_KEY` / `GEMINI_API_KEY` for the assets tool), generate art-directed images: hero visuals, 3D-style icons, textures, covers, illustrations. Follow [generation](references/generation.md).
5. **Go type-led.** If none of the above reaches quality, remove the image and let typography, layout and one detail carry the design. A weak image is worse than none.

## Sources

| Need | Source | License to check | Tool |
| --- | --- | --- | --- |
| Paintings, drawings, prints (one art-directed set) | The Met Open Access | CC0 | `assets.py art-set --style <family>` |
| Photos | Openverse (aggregates Flickr, Wikimedia, StockSnap and others) | CC0 or Public Domain Mark by default | `assets.py images` |
| Photos (API key or manual) | Unsplash, Pexels | Unsplash License, Pexels License (free commercial use, no resale as-is) | host browser or their APIs |
| UI icons | Lucide (ISC), Phosphor (MIT), Tabler (MIT), Heroicons (MIT), Iconoir (MIT), Radix (MIT) through Iconify | Permissive; the tool refuses unlisted sets | `assets.py icons` / `icon` |
| Brand marks | The owner's press kit; Simple Icons (CC0 files, marks stay trademarks) | Trademark rules: unmodified, used to refer to that brand | `assets.py icon simple-icons:<name>` |
| 3D and illustrative icons | 3dicons (CC0), or generate a matched set | CC0 / provider terms | download or `generate` |
| Textures, HDRIs, materials | Poly Haven (CC0) | CC0 | download |
| Fonts | Google Fonts (OFL), Fontshare (ITF FFL), Open Runde (OFL), Inter (OFL), Geist (OFL) | OFL allows self-hosting and commercial use; ITF FFL is free for commercial use but not redistributable | `node ../seenry-identity/scripts/identity.mjs fetch "<family>"` writes WOFF2, `fonts.css` and licenses |

```sh
python3 scripts/assets.py images "portrait autumn" --count 6 --orientation square --out assets/raw
python3 scripts/assets.py icons "calendar" --set lucide --count 4 --out assets/icons
python3 scripts/assets.py icon lucide:play ph:pause-fill --out assets/icons
python3 scripts/assets.py generate "<art-directed prompt>" --size 1536x1024 --out assets/gen
python3 scripts/assets.py sheet --out assets/raw     # contact.html for side-by-side review
```

Openverse search is literal: use one or two concrete nouns ("vinyl", "portrait", "harbor fog"), then judge the results.

## Select like an art director

- Download 6–12 candidates, open the contact sheet, and crop each to the real aspect and size before choosing. An image that works full-bleed can fail at 48px.
- Choose for one coherent set: same light direction, color temperature, grain, camera distance and treatment across the page.
- Reject: watermarks, visible logos or artwork you have no rights to (a public-domain photo of a copyrighted album cover does not clear the cover), recognizable people in contexts that imply endorsement, AI artifacts (hands, text, melted edges), low resolution for the display size, and clichés (handshakes, people pointing at laptops, glowing brains, isometric blobs).
- Try an image-derived accent beside the neutral version. Keep it only if it clarifies the hierarchy and meets contrast requirements on all relevant surfaces.

## Integrate

- Export at 1x and 2x of the largest display size; WebP or AVIF for photos, PNG for transparency, SVG for icons and marks. Set `width`/`height` or `aspect-ratio`; `object-fit: cover` with a deliberate `object-position`.
- Icons: one set, one stroke weight, sized 16/20/24, colored with `currentColor`. Filled variants only for active or primary states.
- Transparent PNG icons and cutouts sit on the surface color they were designed for; check both themes.
- Fonts: self-host WOFF2, only the weights used, `font-display: swap`, preload the above-the-fold file.

## Record provenance

The assets tool writes `manifest.json` next to the files (source page, creator, license, URL, date, prompt for generated images). Carry the entries into the project's `DESIGN.md` asset table and keep any required attribution in the shipped product on a credits page or a small footer link. Never put a creator credit in a caption or overlay on imagery that stands in for the owner's own work or product (portfolio pieces, case studies, product shots, team photos): it tells visitors the work belongs to someone else. Before shipping, open the source page once more to confirm the license still shows.

## Never

- Fabricate a real company's logo, a real person's likeness, customer testimonials, press quotes or product screenshots.
- Ship a reference image from Seenry MCP or any gallery as final material; references teach direction, not files.
- Use an image whose license you could not verify. Say so and use a type-led or code-built alternative.
- Never substitute a procedural `<canvas>` wave/particle squiggle or empty gradient box for hero art direction on `marketing`, `vsl`, or `ecommerce`.
- Fill lists with grey initials for invented people. Draw portraits as above. Real people keep their own photo, or initials when there is none.
