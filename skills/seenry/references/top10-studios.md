# Top 10 Global Design Studios — Empirical Craft & Case Study Reference

Measured live production CSS across **12 world-class studio websites** (10 canonical slots including 2 paired benchmarks: Gretel / Base Design and Dia Studio / Bureau Borsche), paired with **20+ case studies** and Seenry catalog cross-references. Use these real numbers to calibrate weight restraint, hairline opacity, shadow discipline, radii, optical display tension, and negative space — never fall back to loud SaaS template defaults.

## 1. Live Production CSS Matrix (12 Top-Studio Benchmarks)

| # | Studio | Site | Primary Families | Shipped `font-weight` Distribution | Display Tracking | Display `line-height` | Real `box-shadow`s | Dominant `border-radius` | Hairline / Border Colors |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **1** | **Pentagram** | `pentagram.com` | `Plain` (`350/375/400`), `NeueHaas` | `400`:19 · `500`:10 · `375`:3 · `350`:2 · `600`:2 · `700`:3 (**87% ≤500**) | `-0.02em` to `-0.04em` | `1.0–1.05` | **0** / 17 | `0`, `4px`, `8px`, `9999px` | `1px`: `#ffffff14` (8%), `#f2f2f2`, `rgba(255,255,255,.2)` |
| **2** | **Collins** | `wearecollins.com` | `Portrait Text` (serif), `Graphik` | `500`:3 · `400`:2 (**100% ≤500**) | `-0.25px` | `1.2`, `72px` display | Overlays only (`4–10%` α) | `16px`, `24px`, `4px` micro | `1px` minimal; `#f8f8f7` ↔ `#f7f7f7` ↔ `#1d1d1d` |
| **3** | **Metalab** *(Seenry)* | `metalab.com` | `Basis Grotesque Pro`, `PP Eiko`, `Suisse Int'l`, `ABC Diatype Mono` | `400`:116 · `240`:26 · `350`:12 · `500`:10 · `300`:7 · `450`:4 (**0 ≥600**) | `-0.01em` to `-0.05em` | `1.0–1.20` (`1.40` body) | **0** (autofill hack only) | `8px`, `16px`, `50%` | `1px`: `#313033`, `rgba(255,255,255,.3)`, `#c7c7c7` |
| **4** | **Work & Co** | `work.co` | `HelveticaNowDisplay`, `adobe-garamond-pro` | `500`:61 · `400`:53 · `700`:5 · `600`:3 (**87% 400/500**) | `-0.025rem` to `-0.2rem` | Tight fixed rem (`2.4–5.2rem`) | 2 subtle floating (`0 2px 20px rgba(0,0,0,.14)`) | `0`, `50px` pill, `50%` | `1px`: `rgba(0,0,0,.2)` |
| **5** | **Bakken & Bæck** | `bakkenbaeck.com` | `bbSans`, `jetBrainsMono` | `400`/`500` tokens (`500`:1, `700`:4) | `-0.5px`, `-1px` | `1.12–1.20` | **Hairline rings only:** `0 0 0 1px` + `0 1px rgba(0,0,0,.05)` | `0`, `3px`, `4px` | **0 `border` declarations** — inset rings + `#f5f5f5`/`#ededed`/`#e5e5e5` |
| **6** | **Instrument** | `instrument.com` | `Instrument-Sans`, `Instrument-Serif`, `Instrument-Mono` | `400`:16 (**100% `400`**) | `-0.01em` to `-0.05em` | **`0.79–0.85`** display | **0** / 1 | `8px`, `999px`, `24px`, `32px` | `1px` tied to `--theme-foreground` |
| **7** | **Studio Dumbar** *(Seenry)* | `studiodumbar.com` | `Graphik`, `Haas`, `HaasDisplay` | `400`:16 · `600`:2 · `700`:1 (**84% `400`**) | `-0.02em` to `-0.04em` | `0.90–1.05` | Minimal controls/modals | `0`, `4px` | `1px` (`11×`) |
| **8** | **Locomotive** | `locomotive.ca` | `LocomotiveNew`, `HelveticaNowDisplay` | `400`:10 · `600`:10 · `700`:8 · `450`:1 | `0`, `+.04em` caps micro | `1.0–1.10` (`4.67×–7.33×` scale) | Toggle/focus rings + overlays | `0`, `10px`, `50%` | `1px`: `#d4dae0`, `#e4eaed`, `#f0f4f7` |
| **9a** | **Gretel** | `gretelny.com` | `Akkurat` (`400`/`600`) | Custom `Akkurat` `400`/`600` | `-0.02em`, `+.02em` | `1.0–1.25` | Modal only (`0 4px 33px rgba(0,0,0,.22), 0 0 0 1px rgba(0,0,0,.04)`) | `0`, `3px`, `300px` pill | `1px`: `rgba(0,0,0,.08–.12)`, `rgba(255,255,255,.15)` |
| **9b** | **Base Design** | `basedesign.com` | `baseGrotesk` (`100`, `300`) | `300`:60 · `100`:9 · `400`:1 · `800`:1 (**97% ≤300**) | `-0.02em` (`+.01em` body) | `1.0–1.10` | **0** / 3 | **`0`** (`100%` sharp) | `1px`: `#e0e0e0`, `#eee`, `#121212` |
| **10a** | **Dia Studio** | `dia.tv` | `JJannon-Book` (+ Italic) | Book (`~400`) serif only | Restrained literary serif | Editorial film framing | **0** | Sharp film frames | Zero UI border noise |
| **10b** | **Bureau Borsche** | `bureauborsche.com` | `Arial, sans-serif` | `400`:1 (**100% `400`**) | System default | `1.0`, `1.2` | **0** (focus ring only) | `8px`/`16px` var, `50%` | `1px` (`4×`) minimal chrome |

## 2. Studio Craft Signatures & Case Studies

- **Pentagram** (*Sentence-Filter Index & Monographs*): editorial prose navigation (`We design [Discipline] for [Sector]`), `350/375/400` weights, unbordered full-bleed exhibition plates, monochrome chrome letting client work supply 100% of color.
- **Collins** (*Spotify, Robinhood, Bose*): `400/500` serif+grotesk pairing, delicate `#f8f8f7` off-white → `#140700` off-black polarity, surgical single orange accent (`#ff7600`), layered `4–10%` α shadows strictly on floating overlays.
- **Metalab** (*Slack, Coinbase*): `0` declarations ≥ `600` across 300 KB of CSS; pure matte `#000` with `#cac5ca`/`#79767a` ink ladder, `8px`/`16px` two-step radii, 1 sculptural centerpiece, sparse 3-point top bar.
- **Work & Co** (*Aesop, Gatorade Gx, Planned Parenthood Roo*): ruthless utility editing — `87%` `400/500`, sharp `0px` + `50px` pill, real shipped products shown straight-on, zero decorative chrome.
- **Bakken & Bæck** (*Coinbase Custody, Sierra, Kron*): literally `0` `border` declarations — uses `0 0 0 1px` hairline rings + `oklch()` tonal steps (`#fff → #f5f5f5 → #ededed → #e5e5e5`) and `bbSans` + `jetBrainsMono`.
- **Instrument** (*Google, Nike, Dropbox*): `100%` weight-`400` CSS proof that size ratio, serif/sans voice contrast, and tight leading (`0.79–0.85`) beat bold shouting. *(Borrow Instrument's weight-400 discipline — never clone `Instrument Serif` + 1 italic word as a universal AI default.)*
- **Studio Dumbar / DEPT®** (*DEMO Festival, Refraction*): dead-still `400`-weight Swiss archival chrome amplifying ONE explosive kinetic typographic focal moment.
- **Locomotive** (*Baillat Studio, Age of Union*): fearless `4.67×–7.33×` scale (`15px → 70px → 110px`), cool steel-gray hairlines (`#d4dae0`, `#e4eaed`, `#f0f4f7`), hard `#fff ↔ #000` chapter cuts, weighted scroll choreography.
- **Gretel & Base Design** (*Netflix, Viceland, Whitney Museum, MoMA*): Gretel's whisper hairline formula (`rgba(0,0,0,.08–.12)` light / `rgba(255,255,255,.15)` dark) and Base Design's `97% ≤ 300` weight + `0px` sharp museum geometry.
- **Dia Studio & Bureau Borsche** (*Squarespace, Balenciaga, Highsnobiety*): literary `JJannon-Book` framing kinetic reels (Dia) and pure `Arial 400` normcore catalog utility (Borsche) proving restraint and imagery beat 50 widgets.

## 3. The 12 Universal Laws of Top-10-Studio Craft

| # | Universal Law | Quantitative Target |
| --- | --- | --- |
| **1** | **Weight-500 Ceiling Law** | `≥ 80%` of text at `300–500`. Body `400`; headings/KPIs/nav/buttons `400–500`. `700–900` banned on UI titles, KPIs, tables & buttons (`600` banned on UI labels) unless explicit brutalist/poster brief. |
| **2** | **Zero Muddy Shadow Law** | `0` in-flow card/panel drop shadows (`blur >= 6px`). Use surface tone or a `1px` micro-ring (`0 0 0 1px rgba(0,0,0,0.06)` + optional `0 1px 1px rgba(0,0,0,0.04)`). Layered low-alpha (`4–12%`) shadow reserved for true floating overlays. |
| **3** | **Whisper Hairline Law** | When a border exists: `1px` max width at `rgba(0,0,0,0.05–0.12)` light / `rgba(255,255,255,0.07–0.15)` dark (or cool neutral `#e4eaed` / `#f0f4f7` / `#f2f2f2`). Ban `>= 1.5px` strokes and perceived alpha `>= 0.14` (`#ccc`, `#999`, `#000`, `#cbd5e1`, `#d1d5db`). |
| **4** | **Space-Before-Lines Law** | Separate sections with whitespace (`80–160px`) first, tonal step second, `1px` hairline last (`≤ 3` full-width rules outside ledger/index tables). |
| **5** | **Two-Radius Camp Law** | Commit to `≤ 2` structural radii per system (+ `9999px`/`50%` for circular icons/pills): Camp A sharp (`0–4px`) OR Camp B soft refined (`8–12px` panels / `6–8px` controls / `16px` studio plates). |
| **6** | **Optical Display Compression Law** | Any headline `≥ 36px` uses negative tracking (`-0.015em` to `-0.05em`) and tight leading (`0.85–1.12`). Body holds `1.40–1.58` leading and `≤ 65ch` measure. |
| **7** | **Bimodal Scale Ratio Law** | Never sit in the timid `1.5×–2.2×` dead zone on brand/editorial pages: commit to expressive `3.4×–12×` OR Swiss monoscale `1.0×–1.4×`. (Dashboards hold ergonomic `1.35×–2.5×`.) |
| **8** | **Anti-Inter / Anti-Cliché Voice Law** | `12/12` studios avoid untuned `Inter 700`. Rotate across OFL/Fontshare pairings matched to domain; zero blind `Instrument Serif` + single italic word inside a sans H1. |
| **9** | **Flat Neutral Ground & Media-Owns-Chroma Law** | 1 crisp canvas + 1–2 tonal steps + 1 calibrated ink + `0–1` surgical accent. Real media supplies 90–100% of chroma; ban cream+terracotta & purple+indigo defaults. |
| **10** | **`≥ 65–72%` Negative Space & Zero Box-Soup Law** | Landing/editorial/studio whitespace `≥ 0.65` (`5/5` empirical mean `70.5%`, edge density `≤ 0.105`); `nestedBorderDepth ≤ 1` across all products. |
| **11** | **Zero Orphan Underline & Minimal Chrome Law** | Top nav `3–5` bare links; never put standalone underlined secondary CTAs beside filled hero buttons; never clone `"Darkroom"` toggles into unrelated headers. |
| **12** | **Concentrated Kinetic Focal Law** | Chrome stays 100% still. Zero uniform fade-ups or hover-lifts (`translateY(-...)`). Concentrate motion into 1 intentional focal mechanic; hover tints color/opacity only (~`120ms`). |

## 4. Verified Free / OFL Studio Equivalent Pairings

Never claim or spoof a licensed foundry face without a commercial license — map each studio voice to its verified free/OFL or Fontshare (`ITF-FFL`) counterpart:

| Studio Archetype | Licensed Studio Original | Verified Free / OFL Equivalent Pairing | Target Weights | Tracking / Leading |
| --- | --- | --- | --- | --- |
| **Swiss Editorial (Pentagram)** | `Plain` + `NeueHaas` | `Geist` or `Switzer` (`ITF-FFL`) + optional `Geist Mono` | `300`, `400`, `500` | `-0.025em` / `1.02` |
| **Brand Cinema + Literary (Collins)** | `Portrait Text` + `Graphik` | `Newsreader` (or `Hedvig Letters Serif`) + `Hanken Grotesk` | `400`, `500` | `-0.02em` / `1.05` |
| **Obsidian Product Stage (Metalab)** | `Basis Grotesque` + `PP Eiko` + `ABC Diatype Mono` | `Satoshi` / `General Sans` (`ITF-FFL`) + `Newsreader` + `Geist Mono` | `300`, `400`, `500` | `-0.02em` / `1.05` |
| **Functional Product Minimal (Work & Co)** | `Helvetica Now Display` + `Adobe Garamond Pro` | `Geist` or `Albert Sans` + `EB Garamond` (rare editorial) | `400`, `500` | `-0.03em` / `1.00` |
| **Scandinavian Warm Tech (Bakken & Bæck)** | `bbSans` + `JetBrains Mono` | `Manrope` or `Schibsted Grotesk` + `JetBrains Mono` | `400`, `500` | `-0.02em` / `1.10` |
| **Weight-400 Restraint (Instrument)** | `Instrument Sans/Serif/Mono` *(cliché if blind)* | `Figtree` / `Host Grotesk` + `Literata` + `IBM Plex Mono` | **`400` only** | `-0.025em` / `0.90–1.05` |
| **Kinetic Swiss Authority (Dumbar / Locomotive)** | `Haas Display` / `Locomotive New` | `Funnel Display` or `Geist` + `Geist Mono` | `400`, `500` | `-0.035em` / `0.92–1.00` |
| **Light Museum Luxury (Base Design / Gretel)** | `baseGrotesk` (`100/300`) / `Akkurat` | `Archivo` / `General Sans` / `DM Sans` (`opsz`) light cuts | `300`, `400` | `-0.02em` / `1.05` |
| **Normcore / Literary Anti-Luxury (Dia / Borsche)** | `J. Jannon Book` / `Arial` | `EB Garamond` (Dia) or `Helvetica Neue, Arial` (Borsche) | **`400` only** | `0` to `-0.015em` / `1.05–1.20` |

See also [type catalog](../../seenry-identity/references/type.md) for the 16 Foundry Benchmarks and optical tracking formula, and [dashboard mechanics](mechanics/dashboard.md) for `ELEVENLABS_CLASS_SPEC` product UI tokens.

## 5. Quantitative Enforcement Targets (`measure.mjs` / `detect.mjs` / `review_board.mjs`)

```json
{
  "weightCeiling": { "headingMax": 500, "kpiMax": 500, "uiLabelMax": 500, "heavyBoldElementRatioMax": 0.08, "minPctAtOrBelow500": 0.80 },
  "borders": { "maxWidthPx": 1, "lightAlphaRange": [0.05, 0.12], "darkAlphaRange": [0.07, 0.15], "harshPerceivedAlphaGte": 0.14, "maxNestedBorderDepth": 1, "maxFullWidthRules": 3 },
  "shadows": { "maxCardDropShadowCount": 0, "maxInFlowBlurSumPx": 8, "allowedMicroRing": "0 0 0 1px rgba(0, 0, 0, 0.06)", "overlayMaxAlpha": 0.12 },
  "radii": { "maxStructuralRadii": 2, "campSharp": [0, 4], "campSoft": [8, 12, 16] },
  "spaceAndChrome": { "minWhitespaceRatio": 0.65, "targetWhitespaceRatio": 0.705, "maxTopNavLinks": 5, "maxOrphanUnderlinedCtas": 0 }
}
```
