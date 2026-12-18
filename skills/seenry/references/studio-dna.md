# Real Design Studio DNA

Measured craft laws extracted from Seenry's live archive (**36,643 calibrated craft scores**, **213,629 visual metrics**, **12,144 analyzed motion videos**) and direct inspection of **25 benchmark 5★ design studios and product teams**. Use this file to calibrate composition, typography, negative space, surface restraint and motion before writing a single line of CSS.

> **Curation warning:** Automated visual craft scores reward quiet minimalism and can under-rate bold kinetic or maximalist studios (`ang-studio.com`, `memphis.it`, `neithernor.studio`, `lue.studio`, `linear.app`, `are.na`). Always prioritize human 4–5★ editorial reviews and direct pixel inspection alongside automated craft scores.

## Empirical Proof: 5/5 Studio Craft vs 1–2/5 AI Slop

| Tier | Assets (`n`) | Avg Whitespace | Avg Edge Clutter | `% Dense` | `% Light` Mode |
| --- | ---: | :---: | :---: | :---: | :---: |
| **5/5 Studio Benchmark** | 3,055 | **70.5%** | **0.097** | **10.9%** | **71.8%** |
| **4/5 Strong** | 21,450 | 66.6% | 0.107 | 14.7% | 76.4% |
| **3/5 Average** | 11,687 | 62.0% | 0.118 | 21.5% | 64.3% |
| **1–2/5 Slop** | 451 | **59.5%** | **0.127–0.139** | **24–28%** | 68–73% |

Top measured defects in 1–2/5 pages: promo/eyebrow badge clutter, low-contrast gray body text, generic gradient slop, dense text walls, cramped card padding, misaligned icon baselines, flat typographic hierarchy, and competing primary CTAs.

## The 10 Studio Craft Laws

1. **Refuse default `Inter` on brand surfaces.** 21 of 24 measured studio sites do **not** use Inter as their primary voice. When Inter appears in a top product (`Linear`), it is paired with a sharp monospace (`Berkeley Mono`) and tuned optical weights/tracking.
2. **Bimodal typographic scale — never the `1.5×–2.0×` dead zone.** Either commit to expressive display contrast (**3.4×–16.2×** H1:body: `Spiral 3.43×`, `DAIKUHARA 4.38×`, `Vercel 4.57×`, `Cosmos 4.63×`, `Mobbin 5.00×`, `Metalab 5.50×`, `RXK 7.50×`, `Pangram Pangram 10.36×`, `Dennis Snellenberg 12.50×`, `Bürocratik 16.17×`) with `-0.025em` to `-0.045em` tracking and `0.95–1.08` leading, OR commit to **1.0× Swiss archival monoscale** (`The New Company 13px`, `Are.na 12.5/19.2px`, `Fey 21px`) where grid position, hairlines and ink weight carry hierarchy.
3. **Vary section skeletons — kill the SaaS template conveyor belt.** No two adjacent sections share identical width, alignment and column count. Study **Aino** (2-up → large left + offset small right with huge open void → panoramic → 3-up strip), **The Bones Co.** (colossal bottom-left mark counterbalancing narrow right serif manifesto), and **DAIKUHARA** (`1px` left spine + indented right column + unequal photographic plates).
4. **Treat negative space as structure (~70% floor).** Benchmark studio work averages `70.5%` whitespace and reaches `80–87%` on editorial openings (`RXK Studio`, `The Bones Co.`, `Fey`, `Curated Supply`). Never fill calm paper with decorative chips, sub-captions or floating badges.
5. **Default to zero drop shadows.** 13 of 24 inspected 5/5 studio sites declare **zero (`0`) `box-shadow`s**. Build hierarchy with generous spacing, subtle paper tonal steps (`#ffffff` ↔ `#f4f3ed` / `#eceae3`), and crisp `1px` structural hairlines (`#171717`, `#e5e5e5`, or `rgba(255,255,255,0.08–0.14)` on dark). Keep `<= 2` radius values per system (either architectural `0–4px` OR cohesive `12–16px` frames + `999px` pill controls).
6. **1 Paper + 1 Ink + 0–1 Razor Accent.** Ground pages in warm/crisp archival paper (`#f4f3ed` RXK, `#f5f5f0` Aino, `#fcfaee` Bang & Olufsen, `#fafafa` Pangram Pangram/Fey/Rauno, `#ffffff` Spiral/Bürocratik) or intentional mineral pigment (`#929479` DAIKUHARA), paired with deep calibrated ink (`#101010`–`#1c1c1c`) and WCAG AA+ secondary ink (`#595959`–`#646464`). Many archives use **zero chrome accent** so real work supplies 100% of chroma (`Cosmos`, `Are.na`, `Aino`, `Midday`); when one accent is used, surgical vermilion (`#ff0000`, `#ff2f00`, `#ef4b45`, `#e04018`, `#d52223`) or flat locked pigment (`Memphis Milano` — `0` gradients, `0px` corners) dominates.
7. **Stage real work flat and large.** Show art-directed photographic plates without tinted card wrappers (`Cosmos`, `Aino`, `Ang Studio`, `Pangram Pangram`) or flat, razor-sharp live software UI (`Linear`, `Midday`, `Vercel`, `Spiral`, `Rauno`). Never tilt screenshots at perspective angles or float icons inside pastel circles.
8. **Minimalist navigation (3–6 links max).** `The Bones Co.` (3 links), `Spiral` (3 + CTA), `Ang Studio` (4), `Cosmos` (4 + search), `Mobbin` (floating pill with `MCP`), `Metalab` (`Menu | Wordmark | LDN 1:34 PM`). Or move chrome out of the top edge via floating bottom docks (`Bürocratik`) and exposed inline typographic filter matrices (`The New Company`).
9. **Use authentic archival metadata — never decorative pill eyebrows.** Real studios pair monumental type with quiet `11–12.5px` tabular monospace provenance: `A002 SANDISK` (`Aino`), `01 · IST 22:09` (`Lué Studio`), `episode_1c88a4 · t+3.4s` (`Spiral`), `7.435 days` (`Bürocratik`), `Organic & Early Modernism` (`Mosby's Files`). These carry real catalog/time/measurement facts with no pill boxes.
10. **Light archival default; matte obsidian dark mode.** 71.8% of 5/5 studio benchmarks are light mode. Dark studio work (`Midday`, `Aino`, `Are.na`, `Metalab`, `Linear`, `Mosby's Files`) commits to matte `#121212`–`#181818` charcoal, crisp `1px` low-alpha hairlines, ivory ink, and **zero radial purple/cyan glow blobs**.

## 5 Studio Archetype Blueprints (Verified Seenry Canon)

| Archetype | Reference Anchors (Seenry ID) | Signature Compositional Moves |
| --- | --- | --- |
| **1. Editorial / Cultural Studio** | **RXK Studio** (`page:20aff10239e144e5a99bf985431b409e`), **The Bones Co.** (`page:bc1e68acef1e43b5bd760a733f8cb66b`), **Aino** (`page:2512a1e25af54f35971b7ce98c9e30c3`), **Bürocratik** (`page:7f4a5d4d49fc4fbc8aeba01df5379d5e`), **Lué Studio** (`page:3ca4a4f7f841485ab36a0ecc5ca53eb6`), **Ang Studio** (`page:d93e4922befb4d03a08c3ee87765525a`) | 2-color linen/obsidian polarity, 0 shadows, asymmetric plate cadence (`0px` edges), `7.5×–16×` display scale or `1px` ruled work rows, quiet live-clock/coordinate colophon, monumental footer wordmark. |
| **2. Archive / Design Library / Tool** | **Cosmos** (`page:4cd8dcd8693a4a65a2471b7d0437530a`), **Are.na** (`page:9ca5af3f63c8463ebfdbd3e4b3708b0b`), **The New Company** (`page:e7f553e76b144454b8566600772ed945`), **Mobbin** (`page:ed7391db1f844735b1ef2131e3e1cb65`), **Curated Supply** (`design:2f788409801b84d014c29137206d1123`) | Zero chrome color (curated work owns chroma), inline typographic filter matrix (`Filters / View / Order`), zero-gap horizontal contact-sheet strips with `+N` signal count, anti-hype book-index voice. |
| **3. Technical Lab / Craft Software** | **Midday** (`page:4758c441259e4b2d86e7d49174c766bf`), **Spiral** (`page:aaa89096b73645088c5cfaf0fd6e258`), **Vercel** (`page:157690cfadcb49e5be01e6b2e5402966`), **Linear** (`page:51936621b48340b3af54ddd41d9496c7`), **Metalab** (`page:a3ccfe1cf04347b399b596abda70494d`) | Flat full-resolution product stage on monochrome photography or `1px` lab grid, sharp `0–6px` controls, tabular mono telemetry (`Geist Mono`), empirical footnotes over hype copy. |
| **4. Product / Commerce / Type-Led** | **Pangram Pangram** (`page:5a00dc0fd9d8438bb63315ad67e6b23b`), **PP Neue Montreal** (`design:2bb8b5488c074fbcae4b73860b95c8d9`), **DAIKUHARA** (`page:97012fcd5ced4f66b8877e8da84ca0da`), **Bang & Olufsen** (`page:cd130d3ce79141bdac3cbb3db10e0e90`), **Memphis Milano** (`page:c8012a9f01134eb7bbb7d3d9756185b9`), **Fey** (`page:3d5f9b4ab2ea4109a6bd656cd7f91751`) | Full-bleed specimen-as-hero (`10×–11×` display), warm stone/ivory/celadon ground OR flat grid-locked postmodern pigments (`0` gradients), single `52ch` letter column with margin scroll ruler. |
| **5. Expressive Motion & Interaction** | **Dennis Snellenberg** (`page:b22631d0fd2e42479f3a6f485713cee9`), **Mosby's Files** (`design:0adb973f45fc4551b347901e250585a2`), **The Obsidian Assembly** (`design:2071a76a2c974da9aa81cf1e8c9fae3f`), **Rauno Freiberg** (`design:55ccd30567286d84b610c2c791a04fdc`), **Studio Dumbar** (`design:c0d9f82f2ba94002fb686b3b58dcb534`), **Emil Kowalski** (`design:f721505e9bb2160e1d60a289cb39b16e`) | Pointer-intent row previews, tactile physical archive tabs, scrubbable inline CSS parameter pills, blur-to-sharp staggered reveals, scroll-progressive ink opacity — zero hover card lifts. |

## Proven 100% OFL / Self-Hostable Studio Type Pairings

| Voice | Pairing | Proven In |
| --- | --- | --- |
| **Warm Editorial Minimal** | `Hedvig Letters Serif` (display) + `Hedvig Letters Sans` (UI/body) + `Geist Mono` (indices) | Midday (5/5) |
| **European Editorial Studio** | `EB Garamond` or `Instrument Serif` (display) + `Instrument Sans` (UI/body) + `Geist Mono` | Lué Studio / RXK |
| **Technical Lab / Data** | `Funnel Display` (display) + `Instrument Sans` (body) + `Geist Mono` (telemetry) | Spiral (5/5) |
| **Swiss Architectural** | `Geist` (display & body, tight tracking) + `Geist Mono` | Vercel (4.5/5) |
| **Bold Independent Studio** | `General Sans` or `Switzer` (display & UI) + `Newsreader` (editorial statements) + `Geist Mono` | The Bones Co. / Studio portfolios |
| **Cultural / Tactile Print** | `Fraunces` or `Cormorant Garamond` (display only, never hairline body) + `Hanken Grotesk` + `Geist Mono` | Luxury / Museum / Publishing |
