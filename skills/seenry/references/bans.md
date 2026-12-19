# Bans

The habits that make a page read as AI-generated slop. Never ship these unless the person asks for one by name or their Seenry taste lists it under Allowed. Many are enforced by `detect.mjs`, `measure.mjs`, `review_board.mjs`, `check.mjs` and MCP `design_review`; the rest are on your eye. A style brief's own Never list adds to these.

## Layout, line and chrome slop

- **`FIRST_SCREEN_WORD_BLOAT`**: > 50 words (warn) or > 75 (blocker) in `y < 900`, or > 10-word headlines. Real studios open at `12–40` words: 1 crisp headline + 1 calm line + 1 real visual + 1 primary button.
- **`HERO_ELEMENT_CLUTTER`**: > 2 panels (warn), > 3 widgets (blocker), or border depth >= 2 in Screen 1. Move calculators, tables, forms, KPI grids, and chapter lists below the fold.
- **`FAKE_TEXT_MEDIA`**: fake text-inside-SVG posters or text-heavy media frames without `<img>`/`<video>`/`<canvas>`. Keep `< 15` overlaid words (`>= 15` no media / `>= 25` overlaid is a blocker) + 1 quiet play button.
- Boxing every element in a card. Separate with generous negative space first, a paper tone shift second, a `1px` hairline last.
- The SaaS conveyor belt: centered hero, logo strip, three icon cards, alternating splits, testimonials, FAQ, gradient CTA.
- Three equal centered icon-above-title cards or generic Bento-box tile soup where every block carries equal weight.
- Timid 50/50 split heroes or everything centered because no asymmetric composition was decided.
- Repeating the same section header or cloning one outer header/footer chrome across unrelated projects. Rotate across 8 studio chrome architectures.
- Stacking full-width `border-top` / `border-bottom` dividers between every section or short list. Step down the ladder: Whitespace (`80–144px`) → Scale → Borderless tonal shift → Earned `1px` hairline (`<= 4` on expressive pages).
- Permanent standalone underlines on buttons, hero secondary CTAs, headings, card titles or nav links (`0/25` real studios). Reserve underlines strictly for inline `<p>` prose links.
- Double-bordered box-in-box nesting (`nestedBorderDepth >= 2`) or thick colored `border-left` card stripes.
- Harsh borders (`>= 1.5px` or opaque `#000`/`#999`/`#ccc`/`#cbd5e1` `>= 0.14α`); use `1px` `0.06–0.08α` light / `0.07–0.09α` dark.
- Repeated bordered row-action buttons (`BORDERED_ACTION_SPAM`). Use ghost-first actions revealed on row hover.
- Full-width pastel alert row washes or mint KPI slabs (`ROW_WASH_SLOP`). Use a `6px` dot + muted AA word on clean ground.
- Cloning `"Darkroom"` / theme toggle buttons into unrelated top-right headers next to primary CTAs.
- Rewriting a whole screen to fix one fault. Patch the fault surgically.

## Color and surface slop

- Purple, indigo or cyan SaaS gradient meshes, radial blur blobs or glowing dark-mode auras.
- Frosted glassmorphism blur cards stacked over decorative gradients or nested card-inside-card boxes.
- Default framework blue (`#3b82f6`, `#2563eb`, `#2b62e3`, `#6366f1`) or pale tinted panels in multiple hues.
- Tier 2 "new AI slop" palette defaults: warm cream + terracotta/rust OR beige + forest green + gold (`0/25` real studios). Rotate across 8 domain-true palette families (crisp white, cool stone, lab white, matte obsidian, pure black, mineral pigment, flat Swiss chromatic, earned warm paper).
- Muddy navy-slate dark mode (`#0f172a`) or pure `#000000` with glowing borders. Dark mode uses matte `#121212`–`#181818` and quiet tonal steps.
- In-flow card drop shadows (`blur >= 6px`, `DROP_SHADOW_SLOP`) or raw hex literals. Keep `1px` micro-rings and floating scrims only.

## Type slop

- Untuned `Inter`, `Roboto` or `system-ui` as the sole brand voice on a landing, studio or editorial page.
- Tier 2 font monoculture: reflexive `Instrument Serif`, `Fraunces`, `Syne` or `Space Grotesk` defaults. Rotate across 12 OFL voices (`Geist`, `Plus Jakarta Sans`, `DM Sans`, `Schibsted Grotesk`, `Archivo`, `Bricolage Grotesque`, `Funnel Display`, `Newsreader`, `Hedvig Letters`, `EB Garamond`, `Source Serif 4`, `Libre Baskerville`).
- Single italic serif word inside a sans headline (`0/25` real studios) or two-tone headlines with a grey second clause.
- **`HEAVY_BOLD_SLOP`**: `700–900` headings/KPIs/buttons/`th`, `>= 600` UI labels, or `> 8%` bold ratio. Cap at `400–500` (`top10-studios.md`).
- Decorative pill eyebrows or colored status dots above every section heading.
- Monospace as decorative garnish on ordinary marketing paragraphs, captions or footers.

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
