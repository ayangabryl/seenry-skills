# Empirical UX Science & First-Shot Consistency Handbook

Studio craft and cognitive usability are multiplicative, not interchangeable. Processing fluency ([Reber et al., 2004]) and rapid aesthetic impressions (**17–50 ms**, [Lindgaard et al., 2006; Tuch et al., 2012]) establish trust immediately, while the Aesthetic-Usability boundary ([Kurosu & Kashimura, 1995; Moran / NN/g, 2017]) proves one broken control, placeholder-only form, tiny mobile tap target, or unreadable wall of text shatters that halo on Shot 1.

Apply these empirical invariants on **Shot 1** before writing layout CSS or HTML.

## 1. Fitts's Law & Mobile Thumb-Zone Ergonomics (`UX_TOUCH_TARGET`)

- **Empirical basis:** Fitts (1954) & MacKenzie (1992) Shannon law (`MT = a + b log2(D/W + 1)`); MIT Touch Lab adult fingertip pad (**8–10 mm**, ~44–48 CSS px); Steven Hoober (>1,300 observed users: **49%** one-handed, **~75%** thumb-driven); Apple HIG (`44×44pt`), Material (`48×48dp`), WCAG 2.2 SC 2.5.8 (`24×24px` AA) & SC 2.5.5 (`44×44px` AAA).
- **Every `<= 480px` viewport (ALL archetypes — not just `mobile-app`):** Size interactive buttons, links, inputs, selects, and tabs to **`>= 44×44px`** hit boxes with **`>= 8px`** separation; place primary mobile action in lower thumb reach (`y >= 62%`) or sticky bottom chrome above safe-area insets.
- **Desktop (`>= 1024px`):** Primary conversion CTA **`>= 44px`** tall; every standalone interactive control **`>= 24×24px`** (or 24px spacing clearance per WCAG 2.2 SC 2.5.8). Inline prose `<a>` inside `<p>` is exempt.

## 2. Hick–Hyman Law, Von Restorff & Choice Overload (`UX_CHOICE_OVERLOAD`)

- **Empirical basis:** Hick (1952) & Hyman (1953) decision latency (`RT = a + b log2(n + 1)`); Iyengar & Lepper (2000, 6 vs 24 choices: **30%** vs **3%** conversion); Chernev, Böckenholt & Goodman (2015, 99-study meta-analysis); von Restorff (1933) isolation effect.
- **Header navigation:** Cap top-level `<header>`/`<nav>` links at **`<= 6`** (`<= 3` on VSL, `3–5` mobile bottom tabs). Move secondary links to footer or disclosure. On phones (`<= 640px`), fold `>= 3` desktop nav links into a clean `Menu` button/drawer (`<= 3` items in mobile top bar) and keep `0` numbered `01 · / 01 /` eyebrows above headings.
- **Hero CTA isolation:** Exactly **`1`** high-contrast solid primary CTA visible above the fold + max **`1`** quiet secondary action (ghost/hairline/text link). Never place 3+ competing solid buttons in Viewport 1.
- **Pricing & cards:** Cap pricing at **`<= 3`** primary tiers (flat architectural ledger, subtle structural anchor — never carnival `Most popular` ribbons). Cap card/tile payload at **`3–5`** distinct data points (**Cowan, 2001**, `4 ± 1` working-memory chunks) with explicit outcome scent (**Pirolli & Card, 1999** — e.g. *"Compare Plans"*, never vague *"Explore"*).

## 3. NN/g Eye-Tracking, 5-Second Clarity, Jakob's Law & Peak-End

- **5-Second Above-the-Fold Clarity (Fessenden / NN/g, 2018):** Visitors spend **57%** of viewing time above the fold and **74%** in the first two screenfuls. Viewport 1 must answer *(a) what this is, (b) who it serves, and (c) the single next action* without scrolling or buzzwords.
- **Layer-Cake Scanning (NN/g, 2017/2019):** Write concrete, noun-led headings and 2–4 line paragraphs so eyes jump heading-to-heading instead of regressing into an F-shaped skim.
- **Banner Blindness (Benway, 1998; NN/g):** Boxed promo strips and floating pills above `<h1>` are blind-spotted while adding clutter (`TIER3_ANNOUNCEMENT_PILL`).
- **Faces, Numerals & Directional Cues (NN/g; Friesen & Kingstone, 1998; CXL):** Real portraits and authentic product photos earn fixation (decorative stock models are ignored); digits (`18 ms`, `312 teams`) halt scanning and boost factual credibility; gaze and layout vectors steer fixation toward the primary CTA.
- **Jakob's Law (Nielsen, 2000) & Peak-End Rule (Kahneman et al., 1993):** Innovate in typography, color, media, and composition — never break native scroll, top-left home links, `<button>`/`<a>` semantics, or keyboard Escape/Tab/Enter. Deliver **one unmistakable craft peak** and **one dignified closing band** with clear confirmation states.

## 4. Baymard Form Usability (`UX_FORM_NO_LABEL`)

- **Empirical basis:** Baymard Institute longitudinal benchmarks (**~70.19%** cart abandonment; 39–48% unexpected costs, 17–22% form friction); Matteo Penzo (2006) eye-tracking; Katie Sherwin / NN/g (2014) *"Placeholders in Form Fields Are Harmful"*.
- **Visible top-aligned `<label for>` always:** Never ship placeholder-only `<input>`/`<textarea>`/`<select>` fields (exempt `type="search"` only when paired with `aria-label`). Top-aligned labels minimize eye saccades and prevent working-memory loss while typing.
- **Single-column, `<= 7–8` visible fields:** Keep forms single-column (only coupled micro-pairs like `MM/YY + CVC` or `City / State / ZIP` share a row). Compress flows to `<= 8` visible fields per step (`1–4` for lead capture); mark optional/required consistently.
- **Validation & risk reversal:** Validate on-blur (clear live while correcting) with `aria-invalid` + `aria-describedby`. Surface upfront pricing, billing cadence, and plain-spoken risk reversal (*"Cancel anytime · No credit card required"*) directly adjacent to the primary CTA.

## 5. Bringhurst Typography, Grids & APCA / WCAG 2.2 (`UX_READABILITY_MEASURE`)

- **Reading measure & leading (Bringhurst, 1992; Dyson, 2004):** Clamp running body `<p>` prose to **`max-width: 65ch`** (`45–75ch`, warn `> 76ch`, fail `> 90ch`) and body `line-height: 1.45–1.65` (fail `< 1.25` on multi-line prose; display `>= 40px` sits tight at `0.92–1.10`).
- **Optical tracking & numerics:** Tighten display (`>= 40px`) by `-0.02em` to `-0.045em`; open micro uppercase (`<= 13px`) by `+0.04em` to `+0.08em`; set `font-variant-numeric: tabular-nums` on prices, KPIs, and tables.
- **Grid order (Müller-Brockmann, 1981):** Anchor asymmetry (`5/7`, `4/8`, `3/6/3`) onto shared 12-col desktop / 4-col mobile rails so scan entropy stays low while rhythm stays editorial.
- **APCA polarity & WCAG 2.2 technical floors:** On dark matte obsidian (`#09090b–#121212`), temper body ink (`#e8e8ec–#f4f4f6`) to avoid optical halation while meeting WCAG 2.2 AA (`4.5:1` body, `3:1` large) and comfortable APCA `|Lc| >= 75`. Give **interactive control rims** (inputs, toggles, focus rings) `>= 3:1` non-text contrast (SC 1.4.11) and unobstructed `:focus-visible` outlines (SC 2.4.7 / 2.4.11).

## 6. Gestalt Proximity & Common Region (`UX_GESTALT_PROXIMITY`)

- **Empirical basis:** Max Wertheimer (1923); Stephen Palmer (1992) Law of Common Region; Reber et al. (2004) Processing Fluency.
- **Mathematical proximity rule:** Maintain `innerPadding < itemGap < groupGap`, with **outer section separation `>= 2×` inner card padding** (`proximityRatio >= 1.35`, blocker `< 1.0` on expressive desktop; alternating full-bleed color bands count inner section vertical padding). Keep label-to-input gap (`4–8px`) `<= 0.4×` inter-field gap (`16–24px`).
- **Common Region restraint:** Cap boxed nesting at `0–1` depth; separate sibling regions with space or a tonal shift before adding borders.

## 7. Doherty Threshold & Core Web Vitals (`UX_MOTION_CLS_SAFETY`)

- **Empirical basis:** Doherty & Thadani (1982, `< 400 ms` flow loop); Nielsen (1993, `0.1s` instant / `1s` uninterrupted / `10s` attention ceiling); Core Web Vitals (**INP `<= 200 ms`**, **CLS `<= 0.1`**); WCAG 2.2 SC 2.3.3.
- **Composite-only motion:** Animate only `transform`, `opacity`, and `clip-path` — never layout-thrashing `width`, `height`, `top`, `left`, `margin`, or `padding`.
- **Tactile & vestibular safety:** Keep `:active` press (`scale(0.97)`) `<= 100ms`, declare `@media (prefers-reduced-motion: reduce)` across the project stylesheet union, and set explicit `width`/`height` attributes or `aspect-ratio` / fixed `inset: 0` cover frames on every `<img>`/`<video>` so **CLS ≈ 0**.

## 8. Enforcement Map (Zero False Positives)

| Gate Code | Static (`detect.mjs`) | Live DOM (`measure.mjs` + `review_board.mjs` + `design_review`) |
| --- | --- | --- |
| **`UX_CHOICE_OVERLOAD`** | — | `layout.navLinkCount > 6` (`> 3` VSL), `ux.mobileCrowdedNav` (`<= 480px`), `layout.aboveFoldPrimaryCtaVisible === false`, `ux.heroCompetingPrimaryCtas >= 2` (`>= 3` blocker) |
| **`UX_FORM_NO_LABEL`** | Placeholder-only `<input>` without `<label for>` / wrapping `<label>` (exempt search w/ `aria-label`) | `ux.unlabeledInputsCount >= 1` (blocker), `ux.formMaxVisibleFields > 8` (warn) |
| **`UX_TOUCH_TARGET`** | Mobile-app `< 44px` button check | **Every `width <= 480` render (all archetypes):** `mobile.touchTargetFailures >= 3` or `< 36px` (blocker; `1–2` warn, exempt inline `<p> <a>`); desktop `ux.desktopUndersizedControls >= 3` (warn) |
| **`UX_READABILITY_MEASURE`** | — | `typography.bodyMeasureCh > 76` (`> 90` blocker), `typography.bodyLineHeight < 1.35` or `> 1.95` on multi-line `<p>` `>= 60` chars (`< 1.25` blocker) |
| **`UX_MOTION_CLS_SAFETY`** | Project-wide `prefers-reduced-motion` union across CSS/HTML/JSX/TSX | `motion.layoutPropertyAnimations >= 1` or `!motion.respectsReducedMotion` (blocker), `ux.unsizedImagesCount >= 2` (warn, exempt `aspect-ratio` / `inset: 0` covers) |
| **`UX_GESTALT_PROXIMITY`** | — | Expressive desktop `ux.proximityRatio < 1.35` (warn), `< 1.0` (blocker; measures section padding on touching color bands) |

See [bans](bans.md) for the complete ban catalog and [design practices](design-practices.md) for visual craft rules.
