# Bans

The habits that make a page read as AI-generated slop. Never ship these unless the person asks for one by name or their Seenry taste lists it under Allowed. Many are enforced by `detect.mjs`, `measure.mjs`, `review_board.mjs`, `check.mjs` and MCP `design_review`; the rest are on your eye. A style brief's own Never list adds to these.

## Layout, line and chrome slop

- **`FIRST_SCREEN_WORD_BLOAT`**: > 55 marketing words (> 110 total with staged UI/workbench) in `y < 900`, or > 14-word headlines. Calibrate word budget to hero architecture instead of forcing starved 40w folds.
- **`HERO_ELEMENT_CLUTTER`**: > 3 unrelated non-product clutter widgets or nested border depth >= 3 in Screen 1. Clean multi-pane staged product UI and interactive workbenches are allowed and encouraged.
- **`HERO_TEMPLATE_CLICHE`**: cloned full-bleed stock photo + bottom-left white text stack repeated across domains. Rotate across 10 hero architectures; use full-bleed only with bespoke domain-specific media and whisper scrims (`<= 0.35α`).
- **`FAKE_TEXT_MEDIA`**: fake text-inside-SVG posters or text-heavy media frames without `<img>`/`<video>`/`<canvas>`. Keep `< 15` overlaid words (`>= 25` overlaid is a blocker) + 1 quiet play button.
- **`SECTION_RHYTHM_MONOTONY`**: consecutive cloned sections or >= 3 sections sharing the same grid skeleton. Rotate layout grammar, column ratio, surface polarity, width, and proof type down the scroll.
- **`VISUAL_RICHNESS_DEFICIT`**: sparse empty wireframe lacking media, product depth, tonal steps, or icons. Restraint amplifies craft only when the underlying artifact is rich, specific, and real.
- **`BRAND_IDENTITY_THIN`**: plain-text logo with zero geometric SVG mark or icon-starved UI with mismatched strokes. Ship an integer-grid SVG mark, one unified icon library (`lucide`/`phosphor`), and authentic proof.
- **`PRODUCT_DEPTH_MISSING`**: static mock boxes with fake KPIs standing in for software UI. Software landings and dashboards must ship working interactive controls and real visualizations even without `data-seenry-product`.
- Boxing every element in a card. Separate with generous negative space first, a paper tone shift second, a `1px` hairline last.
- The SaaS conveyor belt: centered hero, logo strip, three icon cards, alternating splits, testimonials, FAQ, gradient CTA.
- Three equal centered icon-above-title cards or generic Bento-box tile soup where every block carries equal weight.
- Timid 50/50 split heroes or everything centered because no asymmetric composition was decided.
- Repeating the same section header or cloning one outer header/footer chrome across unrelated projects. Rotate across 8 studio chrome architectures.
- Stacking full-width `border-top` / `border-bottom` dividers between every section or short list. Step down the ladder: Whitespace (`80–144px`) → Scale → Borderless tonal shift → Earned `1px` hairline.
- Permanent standalone underlines on buttons, hero secondary CTAs, headings or nav links (`0/25` real studios). Reserve underlines for inline `<p>` prose links and active tab indicators.
- Double-bordered box-in-box nesting (`nestedBorderDepth >= 3`) or thick colored `border-left` card stripes.
- Harsh raw borders (`>= 2px` opaque `#000` stamped on resting content cards, `HARSH_BORDER_SLOP`). Crisp `1px` control rims up to `0.24α` (WCAG 1.4.11) and `1.5–2px` active/selected indicators are allowed.
- Repeated bordered row-action buttons (`BORDERED_ACTION_SPAM`). Use ghost-first actions revealed on row hover.
- Garish pastel alert row washes or saturated KPI slabs (`ROW_WASH_SLOP`, light chroma `>= 0.045`). Use a `6px` dot + muted AA word on clean or very subtle tinted ground.
- Cloning `"Darkroom"` / theme toggle buttons into unrelated top-right headers next to primary CTAs.
- Rewriting a whole screen to fix one fault. Patch the fault surgically.
- Leaking internal `data-seenry-*` attributes into final production HTML. Strip authoring attributes before delivery.

## Color and surface slop

- Purple, indigo or cyan SaaS gradient meshes, radial blur blobs or glowing dark-mode auras.
- Frosted glassmorphism blur cards stacked over decorative gradients or nested card-inside-card boxes.
- Default framework blue (`#3b82f6`, `#2563eb`, `#2b62e3`, `#6366f1`) or pale tinted panels in multiple hues.
- Tier 2 "new AI slop" palette defaults: warm cream + terracotta/rust OR beige + forest green + gold (`0/25` real studios). Rotate across 8 domain-true palette families with intentional brand hue + semantic status/chart tokens.
- **`AI_BEIGE_SLOP` / `PALETTE_MONOTONY`**: warm paper/stone + charcoal monochrome CTA + serif headline + mono garnish. Commit to domain-authentic brand color and semantic accents instead of the 2026 monochrome editorial clone.
- Muddy navy-slate dark mode (`#0f172a`) or pure `#000000` with glowing borders. Dark mode uses matte `#09090b`–`#181818` and quiet tonal steps.
- Muddy heavy card drop-shadow spam or neon colored glows (`DROP_SHADOW_SLOP`). Tasteful layered elevation (`0 1px 2px` + `0 8px 24–32px rgba(0,0,0,<=0.10)`) is allowed on focal product stages, popovers, drawers, and elevated controls.

## Type slop

- Untuned `Inter`, `Roboto` or `system-ui` as the sole brand voice on a landing, studio or editorial page.
- Reflexive single-font monoculture. Rotate across 16+ reconciled OFL pairings (`Geist`, `Plus Jakarta Sans`, `DM Sans`, `Schibsted Grotesk`, `Archivo`, `Bricolage Grotesque`, `Funnel Display`, `Newsreader`, `Hedvig Letters`, `EB Garamond`, `Source Serif 4`, `Libre Baskerville`, `Switzer`, `General Sans`, `Hanken Grotesk`, `Geist Mono`, plus `Instrument Serif`/`Fraunces` only upright and brief-earned, never italicized-word cliché).
- Single italic serif word inside a sans headline (`0/25` real studios) or two-tone headlines with a grey second clause.
- **`HEAVY_BOLD_SLOP`**: weight obesity (`>35%` text at `>=700`, or `800–900` on body cells and ordinary UI chrome). Use `400–700` across a disciplined scale (`<= 5` weights); `500–600` on buttons, tabs, `th`, card titles, and KPIs is production-standard.
- Decorative pill eyebrows or colored status dots above every section heading.
- Monospace as decorative garnish on ordinary marketing paragraphs, captions or footers. Use crisp `12–14px` sans UI labels (`>= 4.5:1` AA) instead of abusing mono loopholes.

## Imagery and icons slop

- Stock people pointing at laptops, isometric 3D blobs, glowing brains, handshakes or globes.
- Icons inside tinted circles, emoji as UI icons, or sparkle/robot icons to signify AI.
- Screenshots floating at tilted perspective angles or small boxed photos placed on tinted color panels.
- Over-polished AI hero photos: cinematic rim light, lens flare, steam, golden haze, or a tiny distant subject.
- A bare chart in a box standing in for a whole product, or a cloud of tiny chips to say "many".

## Copy and proof slop

- AI buzzword copy: *Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one, Crafted for modern teams*.
- Scammy VSL urgency: fake countdown timers, fabricated scarcity, exit-intent hostage modals or fake `$19,997 VALUE — FREE` stacks.
- Lorem ipsum, "Feature one" or production notes left on the page (*placeholder, illustrative, demo data*).
- Invented customers, quotes, logos or fake metrics (`99.9%`, `10x`, `50k+`) unless the brief marks the company fictional.
- Dead buttons, links or shortcut hints with nothing wired behind them, or bare initials circles for people.

## Real studio idioms (ALLOWED — never false-flag as slop)

| Studio idiom | Real Seenry benchmark | How it differs from slop |
| --- | --- | --- |
| **`11–12.5px` tabular monospace catalog indices & colophons** | Aino (`A002 SANDISK`), Lué Studio (`01 · IST 22:09`), Spiral (`episode_1c88a4`), Mosby's Files | Real provenance, taxonomy, timestamps or measured telemetry — unboxed, never tinted pill eyebrows. |
| **Monumental editorial mastheads (`88–284px`)** | RXK Studio (`120px`), Pangram Pangram (`145px`), Dennis Snellenberg (`216px`), Bürocratik (`284px`) | Deliberate `4×–16×` optical scale with tight negative tracking (`-0.03em` to `-0.05em`), never bloated bold defaults. |
| **Deliberate `1.0×` Swiss archival monoscale** | The New Company (`13px` Neue Haas), Are.na (`12.5/19.2px`), Fey (`21px` letter) | Grid position, ink contrast, open paper and hairlines replace size scaling across the whole surface. |
| **Earned `1px` architectural hairline grids & ledgers** | RXK Studio, Spiral, Vercel (`data-seenry-ledger` / `<= 4` expressive seams) | Crisp `0` drop-shadow geometry aligning real columns/indices, never wireframe borders around every section. |
| **Flat grid-locked postmodern color blocks** | Memphis Milano (`#00b84c`, `#f8d400`, `#fe8a3d` in `#000` grid, `0px` radii, `0` gradients) | Flat architectural pigment disciplined by strict grid geometry, never muddy gradients or pastel blobs. |
