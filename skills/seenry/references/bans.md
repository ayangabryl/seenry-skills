# Bans

The habits that make a page read as AI-generated slop. Never ship these unless the person asks for one by name or their Seenry taste lists it under Allowed. Many are enforced by `measure.mjs`, `review_board.mjs`, `check.mjs` and MCP `design_review`; the rest are on your eye. A style brief's own Never list adds to these.

## Layout slop

- Boxing every element in a card. Separate with generous negative space first, a paper tone shift second, a `1px` hairline last.
- The SaaS conveyor belt: centered hero, logo strip, three icon cards, alternating splits, testimonials, FAQ, gradient CTA.
- Three equal centered icon-above-title cards or generic Bento-box tile soup where every block carries equal weight.
- Timid 50/50 split heroes or everything centered because no asymmetric composition was decided.
- Repeating the same section header (title left, small note right) or identical section heights down the page.
- Rewriting a whole screen to fix one fault. Patch the fault surgically.

## Color and surface slop

- Purple, indigo or cyan SaaS gradient meshes, radial blur blobs or glowing dark-mode auras.
- Frosted glassmorphism blur cards stacked over decorative gradients or nested card-inside-card boxes.
- Default framework blue (`#3b82f6`, `#2563eb`, `#2b62e3`, `#6366f1`) or pale tinted panels in multiple hues.
- The "tasteful AI" default: warm ember, amber, terracotta or oxide accent on cream or near-black with no brand origin.
- Muddy navy-slate dark mode (`#0f172a`) or pure `#000000` with glowing borders; dark mode uses matte `#121212`–`#181818` and `1px` hairlines.
- Drop shadows on every card or typed raw hex/pixel literals where design tokens belong.

## Type slop

- Untuned `Inter` or `system-ui` as the sole brand voice on a landing, studio or editorial page.
- Timid `1.5×–2.0×` display-to-body scale, loose `0em` display tracking or heavy `700–800` default headings.
- Decorative pill eyebrows or colored status dots above every section heading.
- Two-tone headlines with a grey second clause or an italic serif accent word inside a sans headline.
- Monospace as decorative garnish on ordinary marketing paragraphs or marketing subheads.

## Imagery and icons slop

- Stock people pointing at laptops, isometric 3D blobs, glowing brains, handshakes or globes.
- Icons inside tinted circles, emoji as UI icons, or sparkle/robot icons to signify AI.
- Screenshots floating at tilted perspective angles or small boxed photos placed on tinted color panels.
- Over-polished AI hero photos: cinematic rim light, lens flare, steam, golden haze, or a tiny distant subject.
- A bare chart in a box standing in for a whole product, or a cloud of tiny chips to say "many".

## Copy and proof slop

- AI buzzword copy: *Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one, Crafted for modern teams*.
- Lorem ipsum, "Feature one" or production notes left on the page (*placeholder, illustrative, demo data*).
- Invented customers, quotes, logos or fake metrics (`99.9%`, `10x`, `50k+`) unless the brief marks the company fictional.
- Dead buttons, links or shortcut hints with nothing wired behind them, or bare initials circles for people.

## Real studio idioms (ALLOWED — never false-flag as slop)

| Studio idiom | Real Seenry benchmark | How it differs from slop |
| --- | --- | --- |
| **`11–12.5px` tabular monospace catalog indices & colophons** | Aino (`A002 SANDISK`), Lué Studio (`01 · IST 22:09`), Spiral (`episode_1c88a4`), Mosby's Files | Real provenance, taxonomy, timestamps or measured telemetry — unboxed, never tinted pill eyebrows. |
| **Monumental editorial mastheads (`88–284px`)** | RXK Studio (`120px`), Pangram Pangram (`145px`), Dennis Snellenberg (`216px`), Bürocratik (`284px`) | Deliberate `4×–16×` optical scale with tight negative tracking (`-0.03em` to `-0.05em`), never bloated bold defaults. |
| **Deliberate `1.0×` Swiss archival monoscale** | The New Company (`13px` Neue Haas), Are.na (`12.5/19.2px`), Fey (`21px` letter) | Grid position, ink contrast, open paper and hairlines replace size scaling across the whole surface. |
| **`1px` architectural hairline grids & rules** | RXK Studio, Spiral, Vercel, PP Neue Montreal (`1px` structural seams) | Crisp `0` drop-shadow geometry aligning real columns/indices, never nested shadowed boxes. |
| **Flat grid-locked postmodern color blocks** | Memphis Milano (`#00b84c`, `#f8d400`, `#fe8a3d` in `#000` grid, `0px` radii, `0` gradients) | Flat architectural pigment disciplined by strict grid geometry, never muddy gradients or pastel blobs. |
