# Studying design studios

Use these notes to choose a comparison. Start with [the task and the scale of the work](level-reference.md). For a control, study it beside the content it changes. For a full project, study how the opening, working view and destination relate.

## What to look for

| Decision | Where to look | What to try |
| --- | --- | --- |
| Several names share a small space | [Pentagram](https://www.pentagram.com/) and [Bureau Borsche](https://bureauborsche.com/) | Compare how you enter a project from its title and from its image. Try the longest title and a missing image. |
| A technical explanation needs a visual | [Otherkind’s Cloudflare project](otherkind-craft.md) and [Work & Co](https://work.co/) | Identify what the visual explains. Change one input and keep its effect in view. Verify the new output. |
| A title and a long passage live together | [Collins](https://www.wearecollins.com/) and [Dia](https://dia.tv/) | Read the first sentence after the title on a phone. Test punctuation, a byline and the first line of the next section. |
| A sequence uses motion | [Studio Dumbar](https://studiodumbar.com/) and [Locomotive](https://locomotive.ca/) | Watch where the eye rests before and after the change. Try a fast reversal and a still version. Keep actions reachable. |

Inspect the actual current work. A missing or unrelated page is a reason to choose a different example. For application controls use the [component checks](../../seenry-components/references/checks.md) and a relevant product reference. An agency’s project index cannot settle a question about an account form.

## Earlier CSS observations

These are historical notes from the library. Dates, coverage and viewport details vary. A declaration may be unused, inherited by many elements or overridden at the width you need. Counts describe the sampled stylesheets. Verify the loaded face, measured size and actual ink before applying an observation.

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

## Apply a finding

Test the project font with real names, dates, prices and units. Use the [type catalog](../../seenry-identity/references/type.md) to investigate an alternative only when the brief calls for one. Check the licence, supported languages and required weights. A similar classification does not guarantee matching metrics.

Trade one change at a time. For a busy table, try grouping labels and values more closely before adding a divider. For a form with weak edges, compare the field boundary against the background and test focus. For a large heading, check the tightest pair of letters at the smallest width. Retain the treatment that helps the person read and act.

Use [local checks](outcome-checks.md) to confirm the result. Decide spacing, weight, use of a shadow and amount of motion from this product’s roles and content. Avoid applying global numerical targets from another site's stylesheet.
