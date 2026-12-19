# The look

How to choose typography, color, surface character and imagery with design-studio rigor. Skip when an existing project already has an established brand system; inherit and tune it instead.

## Start from real material

A brand's wordmark, product interface, physical object, photograph or venue decides more than any default here. Sample palette and typographic voice from that material and from the three studio references inspected at full size. Quiet minimal paper is a fallback only when nothing is supplied; a [level reference](level-reference.md) outranks every house default.

## Typography: studio voice and bimodal optical scale

Empirical truth from Seenry's 25-studio canon ([Studio DNA](studio-dna.md)) and the 12 measured global studios ([Top 10 Studios](top10-studios.md)): **12/12 top studios avoid default `Inter`, and `≥ 80%` of declarations stay at weight `300–500` (`400` is the single highest-signal studio weight — Instrument 100% `400`, Bureau Borsche 100% `400`, Metalab 0 declarations ≥ `600`).** Untuned `Inter` or `system-ui` on a brand surface reads as generated. Choose an intentional, self-hostable typeface from `seenry-identity` ([type catalog](../../seenry-identity/references/type.md)) that sounds like the subject's real headline.

Commit to **bimodal scale discipline** — never the timid `1.5×–2.0×` dead zone:
- **Expressive display mode (`3.4×–16×` H1:body):** Tight negative tracking (`-0.025em` to `-0.05em`), `0.85–1.10` leading, restrained weight (**`300–500`**, rare `600` max; `700+` only for explicit poster/brutalist briefs). Seen in `Spiral` (`3.43×`), `DAIKUHARA` (`4.38×`), `Vercel` (`4.57×`), `Cosmos` (`4.63×`), `Mobbin` (`5.00×`), `Metalab` (`5.50×`), `RXK Studio` (`7.50×`), `Pangram Pangram` (`10.36×`), `Dennis Snellenberg` (`12.50×`), `Bürocratik` (`16.17×`).
- **Swiss archival monoscale (`1.0×` uniform scale):** One disciplined reading size (`12.5–21px`) where column position, `1px` rules, open paper and ink value carry 100% of hierarchy. Seen in `The New Company` (`13px`), `Are.na` (`12.5px`/`19.2px`), `Fey` (`21px`).

### Proven 100% OFL / Fontshare Studio Pairings (Rotate — No Monoculture)

| Studio Voice | Display | Body / UI | Archival Index / Data |
| --- | --- | --- | --- |
| Swiss Editorial (Pentagram / Vercel) | `Geist` or `Switzer` (`ITF-FFL`) | `Geist` / `Switzer` (`400–500`) | `Geist Mono` |
| Brand Cinema + Literary (Collins) | `Newsreader` (upright `400`, `opsz`) | `Hanken Grotesk` (`400–500`) | `IBM Plex Mono` |
| Warm editorial minimal (Midday 5/5) | `Hedvig Letters Serif` (`400`) | `Hedvig Letters Sans` (`400`) | `Geist Mono` |
| Obsidian product stage (Metalab) | `General Sans` (`ITF-FFL`) + `Newsreader` | `General Sans` (`400–450`) | `Geist Mono` |
| Functional minimal (Work & Co) | `Albert Sans` or `Geist` | `Albert Sans` (`400–500`) | `Commit Mono` |
| Scandinavian warm tech (Bakken & Bæck) | `Schibsted Grotesk` or `Manrope` | `Schibsted Grotesk` (`400–500`) | `JetBrains Mono` |
| Technical lab / telemetry (Spiral 5/5) | `Funnel Display` | `Host Grotesk` (`400–500`) | `Geist Mono` |
| Literary / museum / print (Base / Dia) | `EB Garamond` or `Source Serif 4` (`400`) | `Hanken Grotesk` / `Golos Text` | `IBM Plex Mono` |

- Measure kept references with `node scripts/type_probe.mjs <url>` or MCP `get_tokens`.
- Expressive display faces (`Funnel Display`, `Hedvig Letters Serif`, `Bricolage Grotesque`, `Syne`, `Fraunces`, `Archivo`, `Big Shoulders Display`) work brilliantly when tuned with real optical tracking, paired with a disciplined UI face, and grounded in the brief — never left at loose defaults or paired with italic-word gimmicks.
- Self-host WOFF2 files with verified licenses via `seenry-identity` (`node ../seenry-identity/scripts/identity.mjs fetch`). Never claim a commercial foundry font you did not license.

## Color: 1 Paper + 1 Ink + 0–1 Razor Accent

Every palette must name its real origin (material, photograph, archive paper, product hardware). A palette with no origin drifts back to AI defaults.

- **Archival paper grounds (light primary — 71.8% of 5/5 benchmarks):** warm linen `#f4f3ed`, warm stone `#f5f5f0`, ivory `#fcfaee`, crisp gallery `#fafafa` or pure `#ffffff`, or intentional mineral pigment (`#929479` DAIKUHARA). Never cold generic Tailwind slate.
- **Calibrated ink:** deep neutral `#101010`–`#1c1c1c` primary, `#595959`–`#646464` secondary (always WCAG AA+ — low-contrast gray body text is the #1 empirical flaw in 1–2/5 pages).
- **Zero or one surgical accent:** Cultural archives and galleries (`Cosmos`, `Are.na`, `Aino`, `RXK`, `Midday`) use **zero** chrome accent so real photography/artifacts supply 100% of chroma. When a brand deploys one accent, surgical vermilion (`#c74025`, `#e04018`, `#ef4b45`, `#ff2f00`), deep mineral ink or flat grid-locked pigment (`Memphis Milano`) outperforms default blue/purple every time.
- **Photographed subjects:** Sample paper and ink from the photograph's own lights and darks; keep chrome neutral unless the brand owns a signature hue.
- **Dark mode is a darkroom, never inverted light:** Matte charcoal/obsidian (`#121212`–`#181818`), subtle `1px` hairlines (`rgba(255,255,255,0.08–0.14)`), crisp ivory ink (`#f4f3ee`), lower accent chroma, and **zero radial glow blobs**.
- Build OKLCH scales and verify contrast with `python3 scripts/palette.py "<hex>"` or `identity.mjs ramp`.

## Surfaces, radii and imagery

- **Zero muddy drop shadows by default.** Pentagram, Metalab, Instrument, Base Design, Dia, and Bureau Borsche ship `0` real card shadows. Separate in-flow surfaces with tonal steps and whisper `1px` hairlines (`rgba(0,0,0,0.06–0.08)` light / `rgba(255,255,255,0.07–0.09)` dark); reserve `1px` micro-rings for controls and low-alpha (`4–12%`) scrims strictly for floating overlays (menus, dialogs, toasts).
- **Ban default Tier 2 palettes** (cream+terracotta, beige+forest-green) and Tier 1 indigo/purple neon gradients.
- **Strict radius discipline (`<= 2` values):** Either architectural sharp (`0–4px`, like Aino, Midday, RXK, Spiral) OR cohesive gallery frames (`12–16px`) with pill controls (`999px`).
- **One imagery decision hero to footer:** Flat full-resolution product UI (`Linear`, `Midday`, `Spiral`), commissioned-grade photography plates in one lighting/crop grammar (`Aino`, `Cosmos`, `DAIKUHARA`), or pure typographic architecture (`Bürocratik`, `Fey`, `RXK`). See [imagery](imagery.md) and [image composition](image-composition.md).
