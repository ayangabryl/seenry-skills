# Iconic Art Direction Playbook (Seenry v10.0 / Top-5 Studio & Otherkind Engine)

> **v10.0 Otherkind Extension:** The 5 Hero Blueprints below pair with the **6 Cultural Concepts** (`CULTURAL_CONCEPTS`), **6 Signature Craft Toys** (`SIGNATURE_CRAFT_TOYS`), **6 Closing Grammars** (`CLOSING_GRAMMARS`), and 0→1 founder voice in **[Otherkind Craft](otherkind-craft.md)** — eliminating the repetitive 5-section agency brochure spine across brand, landing, and editorial surfaces.

Empirical craft formulas bridging **8/10 Clean Swiss Boutique** to **9.5+/10 Iconic Top-5 Design Studio** (*Otherkind, Pentagram, Collins, Basic/Dept, Teenage Engineering, Apple, Stripe, Linear*) — grounded in Seenry's live production 5★ catalog (`103` human-curated 5★ editorial reviews, `22` R2-measured 5★ sites, `524` 5★ Heroes, `6,634` craft-scored assets, and `12,144` `video_motion_analysis` records).

## 1. Archetype Scope Law (Zero Collateral Damage to Product UI)

Every blueprint, scale-tension threshold, and tonal-inversion rule in this file is **strictly scoped by surface archetype**:

| Surface Class | Archetypes | Rule |
| --- | --- | --- |
| **Iconic Brand & Editorial Surfaces** | `landing`, `marketing`, `studio`, `ecommerce`, `vsl` | Apply **1 of 5 Iconic Hero Blueprints** (or Zero-Photo Poster fallback), `>= 5.0×` monumental scale tension (`>= 4.5×` floor; or `1.0×` Swiss monoscale), `>= 2` high-contrast tonal chapters, bespoke wordmark/monogram, and `2–3` GPU-only `measured` motion beats. |
| **Exempt Product UI & Native Mobile** | `crm`, `dashboard`, `docs`, `mobile-app`, `pricing` | **EXEMPT.** Keep Linear / Attio / ElevenLabs / iOS 26 HIG restraint (`18–28px` CRM/dashboard headers, `28–34pt` iOS Large Titles, calm monolithic workspace density, `0` resting card shadows). Never force monumental landing heroes or dark/light chapter flips on workspace tools. |

## 2. Live 5★ Catalog Benchmarks (The 8/10 → 9.5/10 Gap)

| Dimension | Polite 8/10 Trap | Live Seenry 5★ Catalog Benchmark | 9.5+/10 Target |
| --- | --- | --- | --- |
| **Display Scale Tension** | `56–68px` (`3.5×–4.1×`), timid corporate middle | Median **`5.61×`**, p75 **`6.45×`** (`12/22` 5★ sites `>= 5.0×`, `96–371px`, `lh: 0.77–1.05`) | **`96–136px`** (`>= 5.0×` body, `lh: 0.86–0.96`, tracking `-0.04em..-0.055em`) or deliberate `1.0×` monoscale |
| **Hero Stage & Seams** | Opaque white `<header>` + rounded `16:9` photo boxed inside `1240px` container (`79%` width) | Median **`100svh`**; `full-bleed` beats `card-framed` **`4.64×`** (`37.2%` vs `8.0%`); **`95.5%`** sharp `0–2px` media; **`81.8%`** `0` drop shadows | **`100svh`** edge-bleed (`heroBleedRatio >= 0.98`) or flush-edge split (`>= 0.85`), **`0px`** plate seams, `0` plate drop shadows |
| **Tonal Chapter Rhythm** | 4–6 consecutive pale gray/cream bands (`tonalInversionCount = 1`, dark exiled to footer) | **`63.6%`** combine high-contrast Dark + Light polarity; **`81.8%`** deploy dark/light inversions or flat architectural pigment | **`>= 2` high-contrast full-width tonal bands** (`ΔL >= 0.30`, target `>= 0.60`), razor-sharp `0px` chapter cuts |
| **Zero-Photo Mastery** | Collapses into empty gradient boxes or broken stock hotlinks when photos are absent | **`52.3%`** (`274/524`) of 5★ Heroes use **zero photography**; top 35 pure-type posters average **`92.7%` whitespace** & `0.0634` edge density | Pivot straight to `monumental-poster-zero-photo` (`>= 5.5×` scale + exposed `1px` grid + bespoke SVG/live artifact) |
| **Header Silhouette** | Cloned 3-zone SaaS bar `[24px icon+text] · [4 links] · [CTA box]` on every brand | Flagship 5★ studios drop boxed header CTAs and rotate floating rails, integrated column mastheads, and hairline edition bars | Rotate across the **5 Header Silhouettes** below; mobile `<= 640px` collapses `>= 3` links into `Menu` drawer (`<= 3` top-bar items) |
| **Motion Cadence** | Static cardboard OR noisy spring loops / `translateY(-6px)` hover lifts | **`81.8%`** carry motion; **`86.4%`** use **`measured`** cadence (`cubic-bezier(0.16, 1, 0.3, 1)`) | **`2–3` GPU-only `measured` motion moments** (`transform`, `opacity`, `clip-path`) + full `prefers-reduced-motion` |

## 3. The 5 CSS-Explicit Iconic Hero Blueprints

### Blueprint 1: `fullbleed-horizon-cinema`
- **Breaks:** Solid white header bar + boxed `16:9` photo underneath centered copy.
- **Worlds:** `aviation`, `hospitality`, `fitness`, `editorial-brand`.
- **Header Silhouette (`transparent-floating-rail`):** `position: fixed; inset: 0 0 auto 0; background: transparent;` at `scrollY === 0` (no opaque fill, no bottom rule, no boxed header CTA — custom wordmark left + `<= 4` quiet links right).
- **CSS Skeleton:**
```css
.hero-cinema { position: relative; width: 100%; height: 100svh; min-height: 680px; max-height: 1040px; overflow: hidden; border-radius: 0; }
.hero-cinema__plate, .hero-cinema__plate img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 0; }
/* Whisper directional edge feather only (<= 0.22–0.32α); NEVER a muddy dark rectangle behind text */
.hero-cinema__stage { position: relative; z-index: 2; height: 100%; display: grid; grid-template-rows: auto 1fr auto; padding: 92px clamp(24px, 3.5vw, 56px) 28px; }
.hero-cinema__title { font-size: clamp(3.75rem, 8.2vw, 8.5rem); font-weight: 400; line-height: 0.90; letter-spacing: -0.045em; max-width: 11ch; }
.hero-cinema__dock { display: grid; grid-template-columns: minmax(0, 1.2fr) auto auto; align-items: end; gap: 32px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.2); font-variant-numeric: tabular-nums; }
```
- **Targets:** `heroBleedRatio = 1.0`, `displayBodyRatio >= 5.0`.

### Blueprint 2: `asymmetric-edge-bleed`
- **Breaks:** Centered container holding a floating `10px`-rounded photo card surrounded by dead margin.
- **Worlds:** `healthcare`, `real-estate`, `food-bev`, `luxury-fashion`, `education`, `consumer`, `fintech`, `saas-ops`.
- **Header Silhouette (`integrated-column-masthead`):** Brand mark and quiet links live inside the left `42%` column above a `1px` hairline, letting the right `58%` photographic wing bleed flush to top, right, and bottom viewport edges (`margin: 0; border-radius: 0`).
- **CSS Skeleton:**
```css
.hero-split { display: grid; grid-template-columns: minmax(420px, 42fr) minmax(0, 58fr); min-height: 100svh; width: 100%; border-bottom: 1px solid var(--hairline); }
.hero-split__editorial { display: grid; grid-template-rows: auto 1fr auto; padding: 28px clamp(28px, 4vw, 60px); border-right: 1px solid var(--hairline); }
.hero-split__title { font-size: clamp(3.5rem, 6.8vw, 7.25rem); font-weight: 400; line-height: 0.94; letter-spacing: -0.042em; max-width: 10ch; }
.hero-split__foot { margin-top: auto; padding-top: 20px; border-top: 1px solid var(--hairline); display: flex; justify-content: space-between; align-items: center; }
.hero-split__media { position: relative; margin: 0; min-height: 100svh; overflow: hidden; border-radius: 0; }
.hero-split__media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 0; }
@media (max-width: 960px) { .hero-split { grid-template-columns: 1fr; min-height: auto; } .hero-split__media { min-height: 58svh; } }
```
- **Targets:** `heroBleedRatio >= 0.85` (flush-edge `0px` seam), `displayBodyRatio >= 4.8`.

### Blueprint 3: `monumental-poster-zero-photo` (**Zero-Photo 9.5/10 Mastery**)
- **Breaks:** Empty gradient placeholder boxes, broken stock hotlinks, and procedural `<canvas>` wave crutches when no photography exists.
- **Worlds:** Any zero-photo brief, `kinetic-typographic-poster`, type foundries, design manifestos, cultural agencies.
- **Header Silhouette (`hairline-poster-masthead`):** Full-width 3-track `1px` Swiss rule bar (`wordmark | location/issue mono | quiet text nav` — `0` boxed CTA buttons).
- **Zero-Photo Mastery Protocol (5 Ingredients):**
  1. **Colossal Scale Shock (`>= 5.5×–9.0×`):** `clamp(4.25rem, 9.5vw, 9.5rem)` (`68–152px` desktop), `line-height: 0.88–0.94`, `letter-spacing: -0.048em..-0.055em`, weight `300–500`. Commit the heading to one upright voice (use structural line contrast, muted lead-in line, or superscript mono index `[01]` — NEVER a single italic serif word inside a sans `<h1>`!).
  2. **Exposed `1px` Architectural Grid:** Full-bleed `1px` hairlines dividing unequal quadrants with **at least one open negative-space void** (`whitespace >= 0.70`).
  3. **Structural Anchor + Crisp Focal Artifact:** Oversized ghosted numeral/edition watermark (`0.055` opacity) paired with **one bespoke `1–1.5px` geometric `<svg>` technical diagram** (`<= 2` short text labels so it never triggers `FAKE_TEXT_MEDIA`) OR one live interactive domain instrument inside a `1px` grid bay.
  4. **Committed Ground Polarity:** Matte Obsidian (`#0a0b0d`), Flat Architectural Pigment (`#bd410c` / `#e2432c` / `#012094` / `#183126`), or Gallery Broadsheet Paper (`#f5f4f0`).
  5. **Zero Placeholders & Tonal Inversion:** `0` empty photo cards, `0` `<canvas>` wave crutches, and `>= 2` high-contrast full-width tonal bands across scroll.
- **CSS Skeleton:**
```css
.hero-poster { min-height: 96svh; display: grid; grid-template-rows: auto 1fr auto; background: var(--ground); color: var(--ink); overflow: hidden; }
.poster-rail { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 24px; padding: 20px clamp(20px, 3vw, 48px); border-bottom: 1px solid var(--hairline); }
.poster-canvas { position: relative; display: flex; align-items: center; padding: clamp(48px, 7vh, 96px) clamp(20px, 3vw, 48px); border-bottom: 1px solid var(--hairline); }
.poster-title { font-size: clamp(4.25rem, 9.5vw, 9.5rem); font-weight: 400; line-height: 0.88; letter-spacing: -0.052em; max-width: 13ch; }
.poster-band { display: grid; grid-template-columns: 0.8fr 1.35fr 1fr; }
.poster-cell { padding: 28px clamp(20px, 3vw, 48px); display: flex; flex-direction: column; justify-content: space-between; }
.poster-cell + .poster-cell { border-left: 1px solid var(--hairline); }
```
- **Targets:** `zeroPhotoPosterMode = true`, `displayBodyRatio >= 5.5`, `tonalInversionCount >= 2`.

### Blueprint 4: `darkroom-hardware-stage`
- **Breaks:** Tailwind navy-slate `#0f172a` + glowing purple/cyan radial blobs + fake macOS window dots.
- **Worlds:** `developer`, `ai-voice`, `industrial`, dark-polarity landings, hardware/audio launches (and dark zero-photo fallback).
- **Header Silhouette (`darkroom-telemetry-bar`):** Quiet matte `#0a0b0d` top hairline rail with crisp wordmark, mono spec indicator, and minimal links.
- **CSS Skeleton:**
```css
.hero-darkroom { min-height: 94svh; background: #0a0b0d; color: #f4f5f7; display: grid; grid-template-rows: auto 1fr auto; border-bottom: 1px solid rgba(255,255,255,0.09); }
.hero-darkroom__title { font-size: clamp(3.5rem, 7.5vw, 8.0rem); font-weight: 400; line-height: 0.92; letter-spacing: -0.045em; }
.hero-darkroom__stage { background: #121418; border: 1px solid rgba(255,255,255,0.09); border-radius: 0; } /* dead-flat hardware photo OR selectable workbench; zero glows */
```
- **Targets:** `displayBodyRatio >= 4.8`, `tonalInversionCount >= 2` (break dark scroll with `>= 1` sunlit warm-bone/alabaster monograph chapter below the fold).

### Blueprint 5: `editorial-broadsheet-grid`
- **Breaks:** Generic SaaS eyebrow pill + stacked centered copy + 3 identical feature cards.
- **Worlds:** `legal`, `media`, `editorial-monograph` studios and advisory houses.
- **Header Silhouette (`broadsheet-edition-rule`):** Full-width `1px` hairline masthead rule (`display: grid; grid-template-columns: 1fr auto 1fr; border-bottom: 1px solid var(--hairline); padding: 14px 0;`) carrying location, edition, and date in `11–12px` tabular mono.
- **CSS Skeleton:**
```css
.hero-broadsheet { min-height: 94svh; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: 24px; padding: 0 clamp(24px, 3.5vw, 56px) 56px; }
.broadsheet-masthead { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr auto 1fr; padding: 16px 0; border-bottom: 1px solid var(--hairline); font: 400 11.5px/1.2 var(--font-mono); font-variant-numeric: tabular-nums; }
.broadsheet-title { grid-column: 1 / 11; font-size: clamp(3.75rem, 8.2vw, 8.5rem); font-weight: 400; line-height: 0.92; letter-spacing: -0.045em; margin-block: 36px 28px; }
.broadsheet-meta { grid-column: 1 / 5; max-width: 46ch; display: flex; flex-direction: column; justify-content: space-between; }
.broadsheet-plate { grid-column: 5 / -1; margin: 0; border-radius: 0; overflow: hidden; }
.broadsheet-plate img { width: 100%; height: 100%; object-fit: cover; border-radius: 0; }
```
- **Targets:** `displayBodyRatio >= 4.8`, `heroBleedRatio >= 0.85` (or sharp edge-flush crop).

## 4. Tonal Chapter Inversion Rhythm, Bespoke Wordmarks & Colophon Footer

- **Tonal Chapter Inversion (`tonalInversionCount >= 2`, `ΔL >= 0.30`, target `>= 0.60`):** Never stack 4–6 brand sections on one uniform light ground. Never put fuzzy gradients between chapters — cut cleanly at `0px`:
  - **Sunlit Monograph (Light base):** Light opening (`100svh`) → Paper thesis → Tinted interactive instrument → **Deep Obsidian / Mineral Inversion** (`#0a0b0d` / `#14221f`, `72–112px` H2) → Crisp paper ledger → Deep ink colophon footer.
  - **Obsidian Stage (Dark base):** Obsidian opening → Hairline index → **Sunlit Warm-Bone Monograph Inversion** (`#f5f4f0`) → Obsidian case stage → Focal pigment band → Pure obsidian colophon.
- **Bespoke Brand Wordmark (`brand.hasCustomWordmark = true`):** Retire `[24px thin stroke icon + 17px regular body font]`. Build either:
  1. **Tracked Architectural Wordmark + Structural Modifier:** `SAANEN` (`600`, `+0.16em`) + `1px` rule + `10px` mono `AIR`, or serif caps + superscript number (`BREDGADE` `41`).
  2. **Tight-Kerned Grotesk Wordmark:** `kestrel®` (`>= 18px`, `600`, `-0.045em`) in a distinct non-generic font.
  3. **Solid Architectural Monogram SVG:** `2–3` crisp filled geometric primitives on a `24×24` or `32×20` integer `viewBox` (`fill="currentColor"`).
- **Monumental Colophon Footer Wordmark:** Repeat the brand wordmark across the bottom edge of the footer at `clamp(4rem, 13.5vw, 14rem)` (`line-height: 0.80; letter-spacing: -0.055em`) for an unmistakable closing signature.

## 5. Three GPU-Only `measured` Motion Recipes (`motion.motionSignatureCount >= 2`)

Strictly GPU-composited (`transform`, `opacity`, `clip-path`), weighted with `cubic-bezier(0.16, 1, 0.3, 1)` (`86.4%` of 5★ sites), **zero** negative `translateY` hover lifts, and mandatory reduced-motion bypass:

```css
/* Recipe A: Architectural Plate Curtain Reveal */
.plate-reveal { clip-path: inset(100% 0 0 0); opacity: 0.01; transition: clip-path 780ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease-out; }
.plate-reveal img { transform: scale(1.06); transition: transform 1050ms cubic-bezier(0.16, 1, 0.3, 1); }
.plate-reveal[data-inview="true"] { clip-path: inset(0 0 0 0); opacity: 1; }
.plate-reveal[data-inview="true"] img { transform: scale(1); }

/* Recipe B: Masked Line-by-Line Display Entrance (< 850ms total) */
.line-mask { display: block; overflow: hidden; padding-bottom: 0.08em; margin-bottom: -0.08em; }
.line-mask > span { display: block; transform: translateY(108%); transition: transform 640ms cubic-bezier(0.16, 1, 0.3, 1); transition-delay: calc(var(--i, 0) * 70ms); }
[data-ready="true"] .line-mask > span { transform: translateY(0); }

/* Recipe C: Tactile Hairline Index Hover Inversion + Active Press (zero translateY lift!) */
.index-ledger:hover .index-row:not(:hover) { opacity: 0.42; }
.index-row { transition: opacity 220ms ease, transform 280ms cubic-bezier(0.16, 1, 0.3, 1); }
.index-row:hover .index-row__title { transform: translateX(8px); }
.btn-sharp:active { transform: scale(0.97); }

@media (prefers-reduced-motion: reduce) {
  .plate-reveal, .plate-reveal img, .line-mask > span, .index-row, .index-row__title, .btn-sharp {
    clip-path: none !important; opacity: 1 !important; transform: none !important; transition: none !important; animation: none !important;
  }
}
```

## 6. The 6 Measured v9.0/v10.0 Evaluation Signals (`measure.mjs` → `design_review`)

| # | Signal | Telemetry Path | Iconic Target (`landing`/`marketing`/`studio`/`ecommerce`/`vsl`) |
| :-: | --- | --- | --- |
| 1 | **`heroBleedRatio`** *(+ `boxedPhotoUnderHeaderTrap`)* | `hero.heroBleedRatio`, `hero.boxedPhotoUnderHeaderTrap` | `>= 0.98` (full-bleed cinema) or `>= 0.85` (flush-edge split); `boxedPhotoUnderHeaderTrap === false` |
| 2 | **`displayBodyRatio`** | `typography.displayBodyRatio` | `>= 5.0×` (`96–136px` desktop H1; floor `4.5×`, warn `< 4.2×`, or `1.0×` monoscale) |
| 3 | **`tonalInversionCount`** *(+ `tonalLuminanceSpread`)* | `sections.tonalInversionCount`, `sections.tonalLuminanceSpread` | `>= 2` high-contrast full-width tonal bands (`tonalLuminanceSpread >= 0.30`) on `>= 4` sections |
| 4 | **`hasCustomWordmark`** | `brand.hasCustomWordmark` | `true` (geometric SVG monogram, wide SVG wordmark, or bespoke tracked/display wordmark) |
| 5 | **`zeroPhotoPosterMode`** | `hero.zeroPhotoPosterMode`, `richness.zeroPhotoPosterMode` | `true` when zero-photo (`>= 4.8×`–`5.5×` scale + `1px` grid/SVG/interactive + `0` placeholder boxes) |
| 6 | **`motionSignatureCount`** | `motion.motionSignatureCount` | `2–3` distinct GPU-composited `measured` motion signatures + `prefers-reduced-motion` |

See also: [Otherkind Craft](otherkind-craft.md), [Studio Lineages](studio-lineages.md), [Brief Expansion](brief-expansion.md), [Bans](bans.md), and [UX Science](ux-science.md).
