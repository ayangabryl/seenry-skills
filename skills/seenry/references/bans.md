# Bans

Habits that make a page read as generated. The person's request, their Seenry taste and the project's own system come first; after that, do not ship these. `detect.mjs`, `measure.mjs`, `review_board.mjs`, `check.mjs`, `critic.mjs` and MCP `design_review` look for them.

**Judge the habit, not the shape.** Finished products are full of chips, tiles, panels and shadows. Each one does a job. Removing them all leaves an empty wireframe, which reads as generated too.

| Shape | Good when | Slop when |
| --- | --- | --- |
| Tinted icon tile | it identifies one thing among many: a company, an integration, a file type, a category | the same tile decorates every heading or feature |
| Status chip | a record has one state and the same few states repeat across the product | a card carries three or more, or the word is not a state |
| Panel inside a card | it holds one part that works on its own: a meter, a map, a reply | every row of text gets a box |
| Rounded bars and meters | there is a track, a scale, a readable value and one bar that matters | a chart library drew them and nobody changed it |
| Window or phone frame | the working product runs inside it | three dots decorate a drawing |
| Icon rail or tab bar | every icon has a name and opens a real view | the rail is scenery |
| Shadow | the layer floats: a menu, a dialog, a dragged row, one raised object | every resting card has one |
| Blur | content scrolls under a bar | a frosted card sits on a gradient |
| Count or badge | something is new and the badge clears once it is seen | it says "New" for ever |

## Tier-4 Tech-Brutalist Vermilion Spec-Sheet & Surface Bans (Hard Cap <= 72 / C)

- **`TIER4_SPEC_SHEET_SLOP`**: unprompted `#F5F4F0` stone + `#E8491D` vermilion + `<canvas>` squiggle or `LAT`/`EPOCH`/`Plate 02` copy. Commit to 1 of 12 domain-true [Studio Lineages](studio-lineages.md); vermilion is hardware-only.
- **`SYNTHETIC_CANVAS_CRUTCH`**: procedural sine-wave or particle `<canvas>` standing in for hero art on marketing, VSL or e-commerce. Show the product working, photography that belongs to it or drawn artwork made for it.
- **`ART_DIRECTION_DEFICIT`**: a placeholder or decorative graphic displaces the subject. Show the subject or omit the filler.
- **`CRM_TABLE_SLOP`**: bare static gray table with initials circles, >= 4 chips/row and zero view switcher or contact drawer. Ship warm multi-view kanban/table, slide-over dossier drawer, inline edits and real avatars.
- **`MOBILE_WEB_SHRINK`**: desktop header, web footer, hamburger primary nav or < 44pt targets shrunk onto a phone frame. Use iOS 26 safe areas, 3–5 bottom tabs, thumb-zone CTAs and spring detented sheets.
- **DACH / LLM monoculture**: recycled names (`Hendrik Vermeer`, `Lukas Brenner`, `Martin Lindqvist`, `Soren Lindholm`) or font colophons. Use globally diverse human names and authentic brand voice.

## Tier-3 v0 / Tailwind / Tremor SaaS Template Bans (Hard Cap <= 72 / C)

- **`TIER3_ANNOUNCEMENT_PILL`**: rounded pill or pulsing-dot badge above hero H1, even inside `<a>` or `<button>`. Let the headline open the page. A real announcement can be a plain link.
- **`TIER3_FAKE_WINDOW_CHROME`**: fake macOS `•••` traffic-light dots or browser titlebars wrapping mockups. Put the working product in a plain frame with its own navigation.
- **`TIER3_ICON_BOX_BENTO`**: the same decorative icon tile stamped on every bento, feature or KPI card. Keep tiles that identify a company, file type or category. Elsewhere show a small working piece of the product.
- **`TIER3_SAAS_PRICING_CLONE`**: dark-gradient or shadowed SaaS pricing cards with `Most popular` pills and checkmark walls. Compare what changes between plans in plain values and raise the one you recommend.
- **`TIER3_BADGE_SOUP`**: `>= 3` pastel pills inside one card or `>= 8` non-table pills on a landing/VSL page. Keep one status per record and write the rest as text.
- **`CARD_SOUP_NESTING`**: bordered or shadowed cards nested inside cards without a job (`nestedCardDepth >= 2` or `nestedBorderDepth >= 2`). One inset panel in a card is fine. Group everything else with space.
- **`TIMID_DISPLAY_TENSION`**: marketing or editorial desktop H1 under `56px` or `< 3.4×` body without monoscale. Commit to `56–140px` (`3.8×–9×`) optical display or deliberate `1.0×` monoscale.
- **`RADIUS_SPRAWL`**: more than `3–4` distinct structural corner radii across one system. Commit to `<= 2–3` concentric radii (`0–2px` sharp or `8px`/`12px` product) plus pills.
- **`CHUNKY_BI_CHART`**: untouched chart library defaults, such as fat multi-hue bars or a thick rainbow donut. Style it for the question: one series matters, the rest are quiet, and a value can be read at every point.
- **`LLM_PERSONA_CLICHE`**: recycled AI names (`Maya Chen`, `David Okafor`, `Kitepay`, `Vektor`, `Sarah Jenkins`, `Alex Rivera`, `Acme Corp`). Use grounded, domain-authentic names and realistic entities.

## Layout, line and chrome slop

- **`FIRST_SCREEN_WORD_BLOAT`**: > 55 marketing words (> 110 total with staged UI/workbench) in `y < 900`, or > 14-word headlines. Calibrate word budget to hero architecture.
- **`HERO_ELEMENT_CLUTTER`**: > 3 unrelated clutter widgets or nested border depth >= 2 in Screen 1. Stage one clean architectural centerpiece instead of floating collage cards.
- **`HERO_TEMPLATE_CLICHE`**: cloned full-bleed stock photo + bottom-left white text stack repeated across domains. Rotate across the 12 [Studio Lineages](studio-lineages.md) with whisper scrims (`<= 0.35α`).
- **`FAKE_TEXT_MEDIA`**: fake text-inside-SVG posters or text-heavy media frames without `<img>`/`<video>`/`<canvas>`. Keep `< 15` overlaid words (`>= 25` is a blocker) + 1 quiet play trigger.
- **`SECTION_RHYTHM_MONOTONY`**: consecutive cloned sections or >= 3 sections sharing one grid skeleton. Change the arrangement where the content changes, not to a schedule.
- **`VISUAL_RICHNESS_DEFICIT`**: sparse empty wireframe lacking media, product depth, tonal steps, or focal artifact. Restraint amplifies craft only when the underlying artifact is rich and real.
- **`BRAND_IDENTITY_THIN`**: plain-text logo with zero geometric SVG mark or mismatched icon strokes. Ship an integer-grid SVG mark and uniform `1.5px` stroke parity without padding icon count.
- **`PRODUCT_DEPTH_MISSING`**: static mock boxes with fake KPIs standing in for software UI. Let the visitor change something and see what follows.
- Boxing every element in a card. Separate with generous negative space first, a paper tone shift second, a `1px` hairline last.
- The SaaS conveyor belt: centered hero, 6-icon logo strip, three icon cards, alternating splits, testimonials, FAQ, gradient CTA.
- Permanent standalone underlines on buttons, hero secondary CTAs, headings or nav links (`0/25` real studios). Reserve underlines strictly for inline `<p>` prose links and active tab bars.
- Harsh raw borders (`>= 2px` opaque `#000` stamped on resting content cards, `HARSH_BORDER_SLOP`). Use whisper `0.06–0.12α` hairlines on panes and crisp `<= 0.24α` rims on controls.
- Repeated bright solid-fill or bordered row-action buttons (`BORDERED_ACTION_SPAM`, `REPEATED_ROW_ACTION_SLAB`). Use quiet row actions that stay reachable by touch and keyboard and get stronger on hover.
- Garish pastel alert row washes or saturated KPI slabs (`ROW_WASH_SLOP`, light chroma `>= 0.045`). Put the state in one chip or a dot and a word.
- Stacking full-width `border-top` / `border-bottom` dividers between every section or short list. Step down the ladder: Whitespace (`80–144px`) → Scale → Borderless tonal shift → Earned `1px` hairline.
- Leaking internal `data-seenry-*` attributes into final production HTML or cloning `"Darkroom"` toggles next to CTAs. Strip authoring attributes before delivery.
- **Boxed-photo-under-white-bar hero trap**: solid white header + rounded 16:9 photo boxed under copy. Use 1 of 5 [Iconic Blueprints](iconic-direction.md).
- **Cloned 3-zone SaaS header on brand sites**: `[icon+text] · [4 links] · [CTA box]` on every brand. Let the brand and its real navigation decide.
- **Flat single-tone landing scroll**: 4–6 brand sections stuck on one pale surface with 0 dark cuts. Change the surface where the story turns.
- **Empty zero-photo placeholders**: gradient boxes or broken stock hotlinks faking photos. Pivot straight to monumental-poster-zero-photo.
- **`TEMPLATE_SPINE_BROCHURE`**: cloning Hero → About → Contact Form → dark giant colophon with zero craft toys. Pick 1 of 6 [Otherkind Concepts](otherkind-craft.md), 1 craft toy and a varied closing grammar.

## Color and surface slop

- Purple, indigo or cyan SaaS gradient meshes, radial blur blobs, glossy gradient Visa cards or glowing dark-mode auras.
- Frosted glassmorphism blur cards stacked over decorative gradients or floating overlapping callout cards on mockup corners.
- Default framework blue (`#3b82f6`, `#2563eb`, `#2b62e3`, `#6366f1`) or pale tinted panels in multiple hues.
- Tier 2 AI palette defaults: warm cream + terracotta/rust OR beige + forest green + gold (`0/25` real studios). Rotate across domain-true palettes with intentional chroma restraint.
- **`AI_BEIGE_SLOP` / `PALETTE_MONOTONY`**: warm paper/stone + charcoal monochrome CTA + serif headline + mono garnish. Commit to domain-authentic materiality instead of the monochrome beige clone.
- Muddy navy-slate dark mode (`#0f172a`, `#080a0f`) or pure `#000000` with glowing borders. Dark mode uses true matte obsidian (`#0a0a0b`–`#181818`) and quiet tonal steps.
- Resting card drop-shadow spam or neon colored glows (`DROP_SHADOW_SLOP`). Keep resting in-flow cards at `0` drop shadow; reserve refined `alpha <= 0.10` elevation for 1–2 focal stages or overlays.

## Type slop

- Untuned `Inter`, `Roboto` or `system-ui` on a landing, studio or editorial page. Load the real face, tighten large sizes and use a short scale. One well-set sans is enough for a whole product and its site.
- A second or third family added for flavour, or a single italic serif word inside a sans headline (`0/25` real studios). Add a second family only for a job the first cannot do, such as long reading or code.
- **`HEAVY_BOLD_SLOP`**: weight obesity (`< 75%` text at `<= 500`, `> 35%` at `>= 700`, or `800–900` on ordinary UI chrome). Keep `400` primary for body/cells/display and `500` for titles/buttons/KPIs.
- Colored uppercase section eyebrows or icon-prefixed kickers above every `<h2>`, and monospace garnish on marketing copy. Let display scale or unboxed `11–12.5px` tabular archival indices pace sections.

## Imagery, copy and proof slop

- Stock people pointing at laptops, isometric 3D blobs, glowing brains, tilted 3D screenshots, or emoji as UI icons.
- AI buzzword copy: *Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one, Crafted for modern teams*.
- Scammy VSL urgency: fake countdown timers, fabricated scarcity, exit-intent hostage modals or fake `$19,997 VALUE — FREE` stacks.
- Lorem ipsum, production notes (*placeholder, illustrative, demo data*), dead controls, or bare initials circles for people.
- **`AI_SLOP_BRAND_NAME`**: cliché synthetic brand names (`ApexAir`, `NovaJet`, `LuminaFlow`, `AuraSync`, `SkyJet`). Invent grounded place, craft or surname marks.
- **Stiff agency-brochure prose**: 3-paragraph mission statements or "We partner with ambitious brands" boilerplate. Write 0→1 founder voice: 8–18 word concrete sentences and 50–90 word monograph intros.

## Empirical UX-Science & Ergonomics Bans

- **`UX_CHOICE_OVERLOAD`**: options obscure a decision. Test finding and comparing before regrouping them.
- **`UX_FORM_NO_LABEL`**: placeholder-only form inputs lacking a visible `<label>` or single-step forms over 8 fields. Use visible top-aligned `<label for>` in a single column.
- **`UX_TOUCH_TARGET`**: tap targets < 44×44px at <= 480px on any archetype or desktop controls < 24×24px (WCAG 2.2 SC 2.5.8). Size mobile controls >= 44px with >= 8px clearance.
- **`UX_READABILITY_MEASURE`**: body `<p>` prose wider than 76ch or body line-height outside 1.35–1.95 on multi-line copy. Clamp prose to `max-width: 65ch` at `1.45–1.65` leading.
- **`UX_MOTION_CLS_SAFETY`**: layout-thrashing CSS animations, missing `prefers-reduced-motion`, or unsized `<img>` frames. Animate transform/opacity and reserve explicit aspect boxes.
- **`UX_GESTALT_PROXIMITY`**: outer section separation tighter than inner card padding (`proximityRatio < 1.35`, blocker `< 1.0`). Keep section gaps >= 2× inner container padding.

## Real studio idioms (ALLOWED — never false-flag as slop)

| Studio idiom | Real Seenry benchmark | How it differs from slop |
| --- | --- | --- |
| **`11–12.5px` tabular monospace catalog indices & colophons** | Aino (`A002 SANDISK`), Lué Studio (`01 · IST 22:09`), Spiral (`episode_1c88a4`), Mosby's Files | Real provenance, taxonomy, timestamps or measured telemetry — unboxed, never tinted pill eyebrows or fake GPS/plate cosplay. |
| **Monumental editorial mastheads (`88–284px`)** | RXK Studio (`120px`), Pangram Pangram (`145px`), Dennis Snellenberg (`216px`), Bürocratik (`284px`) | Deliberate `4×–16×` optical scale at weight `300–500` with tight tracking (`-0.03em` to `-0.05em`). |
| **Deliberate `1.0×` Swiss archival monoscale** | The New Company (`13px` Neue Haas), Are.na (`12.5/19.2px`), Fey (`21px` letter) | Grid position, ink contrast, open paper and hairlines replace size scaling across the whole surface. |
| **Earned `1px` architectural hairline grids & ledgers** | RXK Studio, Spiral, Vercel (`0px–2px` sharp corners, `0` drop shadows) | Crisp zero-shadow geometry aligning real columns/indices, never rounded Russian-doll boxes. |
| **Flat grid-locked postmodern color blocks** | Memphis Milano (`#00b84c`, `#f8d400`, `#fe8a3d` in `#000` grid, `0px` radii, `0` gradients) | Flat architectural pigment disciplined by strict grid geometry, never muddy gradients or pastel blobs. |
| **Quiet Monograph Columns & dotted inline links** | Otherkind homepage (`452px` column, `14px` monoscale, dotted links, live city dock) | Centered single column with colossal Bezier SVG wordmark, `0` shadows, and fixed utility dock — never an empty wireframe. |
| **Radiant Halftone / Bayer-dithered Canvas2D craft toys** | Otherkind Cloudflare Workers (`4×4` Bayer 3D globe on burnt orange pigment) | Interactive ordered-dither/Floyd-Steinberg `<canvas>` artifact on committed brand pigment — never a `#F5F4F0` wave crutch. |
| **Horizontal Exhibition Strips (`0` body overflow)** | Otherkind Case Studies (`600px` `24px`-radius shadowless horizontal track) | Dedicated `overflow-x: auto` exhibition reel with wheel/drag/key nav and live index counter (`documentElement` overflow = 0). |
