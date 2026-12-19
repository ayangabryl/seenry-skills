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
5. **Separate by space and tone FIRST — ration `1px` hairlines and zero default shadows.** 19 of 25 (**76%**) inspected 5★ studios use **0 section divider lines**, and 13 of 24 declare **zero (`0`) `box-shadow`s**. Step down the separation ladder: **Whitespace (`80–144px`) → Scale/Alignment → Borderless Tonal Surface Shift (`1–4%` lightness) → Earned `1px` Hairline** (at most `2–4` structural seams on expressive pages OR one explicit `data-seenry-ledger` index — never wireframe borders around every section and row, and **0/25** studios put permanent underlines on standalone hero CTAs or buttons). Keep `<= 2` radius values per system.
6. **Rotate across 12 living chromatic worlds — zero cream+terracotta OR bone+vermilion monoculture.** `0/25` real 5★ studios pair warm cream with terracotta/rust, and `#F5F4F0 + #E8491D` bone+vermilion is now Tier-4 AI slop unless building explicit industrial hardware (`swiss-architectural-grid`, 1 of 12 [Studio Lineages](studio-lineages.md)). Match the project's material world across Sunlit Plaster & Lacquered Forest, Butter & Espresso, Warm Cream & Oxblood, Crisp Alabaster & Cobalt, Celadon-Moss (`#929482`), Matte Obsidian & Mint/Ice, Warm Limestone & Bronze, or Gallery White where commissioned photography owns 100% of chroma.
7. **Stage real work flat and large.** Show art-directed photographic plates without tinted card wrappers (`Cosmos`, `Aino`, `Ang Studio`, `Pangram Pangram`) or flat, razor-sharp live software UI (`Linear`, `Midday`, `Vercel`, `Spiral`, `Rauno`). Never tilt screenshots at perspective angles or float icons inside pastel circles.
8. **Minimalist navigation (3–6 links max).** `The Bones Co.` (3 links), `Spiral` (3 + CTA), `Ang Studio` (4), `Cosmos` (4 + search), `Mobbin` (floating pill with `MCP`), `Metalab` (`Menu | Wordmark | LDN 1:34 PM`). Or move chrome out of the top edge via floating bottom docks (`Bürocratik`) and exposed inline typographic filter matrices (`The New Company`).
9. **Use authentic archival metadata — never decorative pill eyebrows.** Real studios pair monumental type with quiet `11–12.5px` tabular monospace provenance: `A002 SANDISK` (`Aino`), `01 · IST 22:09` (`Lué Studio`), `episode_1c88a4 · t+3.4s` (`Spiral`), `7.435 days` (`Bürocratik`), `Organic & Early Modernism` (`Mosby's Files`). These carry real catalog/time/measurement facts with no pill boxes.
10. **Light archival default; matte obsidian dark mode.** 71.8% of 5/5 studio benchmarks are light mode. Dark studio work (`Midday`, `Aino`, `Are.na`, `Metalab`, `Linear`, `Mosby's Files`) commits to matte `#121212`–`#181818` charcoal, crisp `1px` low-alpha hairlines, ivory ink, and **zero radial purple/cyan glow blobs**.
11. **Weight-500 ceiling & whisper-stroke restraint (v4.2).** Live CSS across the 12 top global studios ([Top 10 Studios](top10-studios.md)) and ElevenLabs UI (`ELEVENLABS_CLASS_SPEC` in [dashboard mechanics](mechanics/dashboard.md)) puts `≥ 80%` of declarations at `300–500` (`400` body/cells, `500` titles/KPIs/buttons, `0` muddy card drop shadows, `1px rgba(0,0,0,0.06–0.08)` / `rgba(255,255,255,0.07–0.09)` hairlines).
12. **Otherkind Human Studio Taste & 10-Archetype Coverage (v7.0).** Pair **12 diverse human studio worlds** ([studio-lineages.md](studio-lineages.md)) with **5 Explicit Taste Dials** (`Variance · Warmth · ArtDirection · Density · Motion`) across **10 first-class archetypes** (`landing`, `marketing`, `crm`, `dashboard`, `vsl`, `pricing`, `ecommerce`, `studio`, `docs`, `mobile-app`) — enforcing Positive Art Direction (commissioned photography/3D/editorial art or 150ms visual entity anchors in software; zero procedural `<canvas>` crutches).

## 5 Studio Archetype Blueprints (Verified Seenry Canon)

| Archetype | Reference Anchors (Seenry ID) | Signature Compositional Moves |
| --- | --- | --- |
| **1. Editorial / Cultural Studio** | **RXK Studio** (`page:20aff10239e144e5a99bf985431b409e`), **The Bones Co.** (`page:bc1e68acef1e43b5bd760a733f8cb66b`), **Aino** (`page:2512a1e25af54f35971b7ce98c9e30c3`), **Bürocratik** (`page:7f4a5d4d49fc4fbc8aeba01df5379d5e`), **Lué Studio** (`page:3ca4a4f7f841485ab36a0ecc5ca53eb6`), **Ang Studio** (`page:d93e4922befb4d03a08c3ee87765525a`) | 2-color linen/obsidian polarity, 0 shadows, asymmetric plate cadence (`0px` edges), `7.5×–16×` display scale or `1px` ruled work rows, quiet live-clock/coordinate colophon, monumental footer wordmark. |
| **2. Archive / Design Library / Tool** | **Cosmos** (`page:4cd8dcd8693a4a65a2471b7d0437530a`), **Are.na** (`page:9ca5af3f63c8463ebfdbd3e4b3708b0b`), **The New Company** (`page:e7f553e76b144454b8566600772ed945`), **Mobbin** (`page:ed7391db1f844735b1ef2131e3e1cb65`), **Curated Supply** (`design:2f788409801b84d014c29137206d1123`) | Zero chrome color (curated work owns chroma), inline typographic filter matrix (`Filters / View / Order`), zero-gap horizontal contact-sheet strips with `+N` signal count, anti-hype book-index voice. |
| **3. Technical Lab / Craft Software** | **Midday** (`page:4758c441259e4b2d86e7d49174c766bf`), **Spiral** (`page:aaa89096b73645088c5cfaf0fd6e258`), **Vercel** (`page:157690cfadcb49e5be01e6b2e5402966`), **Linear** (`page:51936621b48340b3af54ddd41d9496c7`), **Metalab** (`page:a3ccfe1cf04347b399b596abda70494d`) | Flat full-resolution product stage on monochrome photography or `1px` lab grid, sharp `0–6px` controls, tabular mono telemetry (`Geist Mono`), empirical footnotes over hype copy. |
| **4. Product / Commerce / Type-Led** | **Pangram Pangram** (`page:5a00dc0fd9d8438bb63315ad67e6b23b`), **PP Neue Montreal** (`design:2bb8b5488c074fbcae4b73860b95c8d9`), **DAIKUHARA** (`page:97012fcd5ced4f66b8877e8da84ca0da`), **Bang & Olufsen** (`page:cd130d3ce79141bdac3cbb3db10e0e90`), **Memphis Milano** (`page:c8012a9f01134eb7bbb7d3d9756185b9`), **Fey** (`page:3d5f9b4ab2ea4109a6bd656cd7f91751`) | Full-bleed specimen-as-hero (`10×–11×` display), warm stone/ivory/celadon ground OR flat grid-locked postmodern pigments (`0` gradients), single `52ch` letter column with margin scroll ruler. |
| **5. Expressive Motion & Interaction** | **Dennis Snellenberg** (`page:b22631d0fd2e42479f3a6f485713cee9`), **Mosby's Files** (`design:0adb973f45fc4551b347901e250585a2`), **The Obsidian Assembly** (`design:2071a76a2c974da9aa81cf1e8c9fae3f`), **Rauno Freiberg** (`design:55ccd30567286d84b610c2c791a04fdc`), **Studio Dumbar** (`design:c0d9f82f2ba94002fb686b3b58dcb534`), **Emil Kowalski** (`design:f721505e9bb2160e1d60a289cb39b16e`) | Pointer-intent row previews, tactile physical archive tabs, scrubbable inline CSS parameter pills, blur-to-sharp staggered reveals, scroll-progressive ink opacity — zero hover card lifts. |

## 12 Proven OFL / Self-Hostable Studio Type Voices (Rotate — Never Monoculture)

Zero single-italic-serif-word-in-sans-headline tropes (`0/25` real studios). Do not repeat `Instrument Serif` / `Fraunces` / `Geist Mono` across unrelated prompts.

| Voice | Pairing | Domain Fit |
| --- | --- | --- |
| **1. Precision Swiss Tech** | `Geist` (`-0.035em`, `500`) + `Geist Mono` (code/data only) | Dev platforms, CLI/MCP, cloud infra (`Vercel`) |
| **2. Geometric Modern Product** | `Plus Jakarta Sans` (`-0.03em`) + `IBM Plex Mono` | Consumer SaaS, fintech, marketplaces |
| **3. Rational Humanist** | `DM Sans` (`-0.025em`) + `JetBrains Mono` | Mobile apps, galleries, utilities |
| **4. Sharp Industrial Grotesk** | `Schibsted Grotesk` + `Albert Sans` + `IBM Plex Mono` | Hardware, industrial, logistics, automotive |
| **5. Wide Architectural Grotesk** | `Archivo` (`-0.03em`) + `Fragment Mono` | Brutalist/Swiss studios, architecture, athletic |
| **6. Expressive Contemporary Sans** | `Bricolage Grotesque` + `DM Sans` + `Azeret Mono` | Indie products, creative tools, bold DTC |
| **7. Sculpted Data Display** | `Funnel Display` + `Albert Sans` + `Geist Mono` | AI labs, robotics, telemetry (`Spiral`) |
| **8. Editorial Literary (Upright)** | `Newsreader` (upright `400`) + `Plus Jakarta Sans` | Journalism, essays, research, finance memos |
| **9. Quiet Scandinavian Serif** | `Hedvig Letters Serif` + `Hedvig Letters Sans` | Calm fintech, boutique software (`Midday`) |
| **10. Classical Book / Museum** | `EB Garamond` (full-sentence) + `Albert Sans` | Museums, monographs, architecture (`Lué`) |
| **11. Press & Monograph Serif** | `Source Serif 4` or `Literata` + `Source Sans 3` | Docs, academic, publishing, legal/trust |
| **12. Dignified Heritage Serif** | `Libre Baskerville` + `DM Sans` / `Work Sans` | Institutions, hospitality, craft workshops |
