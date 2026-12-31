# Bans

Habits that make a screen read as generated. The person's request, their Seenry taste and the project's own system come first; after that, do not ship these. `detect.mjs`, `measure.mjs`, `check.mjs`, `critic.mjs` and MCP `design_review` look for the codes below.

Building an app, a tool or a dashboard: read down to [Public pages](#public-pages) and stop there.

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
| Initials in a circle | a real person has no photograph | an invented cast has no faces |

## Every screen

### Surfaces

- Boxing every element in a card. Separate with space first, a small step in tone second, a hairline last.
- **`CARD_SOUP_NESTING`**: bordered or shadowed cards nested inside cards without a job. One inset panel in a card is fine. Group everything else with space.
- **`RADIUS_SPRAWL`**: more than four corner radii across one product. Nested corners share a centre: the inner radius is the outer one minus the gap.
- Resting card drop-shadow spam or neon colored glows (`DROP_SHADOW_SLOP`). Shadows belong to what floats, at 10% or less.
- Harsh raw borders (`>= 2px` opaque `#000` stamped on resting content cards, `HARSH_BORDER_SLOP`). Hairlines sit at 6 to 12% on panes and up to 24% on controls.
- A full-width line between every section or short list. Use space, then size, then tone, and keep the line for an edge that matters.
- Permanent underlines on buttons, headings or navigation. Underline links inside running text.
- **`VISUAL_RICHNESS_DEFICIT`**: an empty wireframe with no media, no working part and no steps in tone. Restraint only works around something real.

### Colour

- Default framework blue (`#3b82f6`, `#2563eb`, `#2b62e3`, `#6366f1`) or pale tinted panels in several hues.
- Purple, indigo or cyan gradient meshes, blurred blobs, glossy cards or glowing dark-mode auras.
- Frosted cards stacked over decorative gradients, or callouts floating over the corners of a mockup.
- Navy-slate dark mode (`#0f172a`, `#080a0f`), or pure `#000000` with glowing borders. Use two to four close, neutral planes.
- **`AI_BEIGE_SLOP` / `PALETTE_MONOTONY`**: warm paper, charcoal button, serif headline and mono garnish. The subject decides the palette, and a photograph can carry the colour.
- Cream with terracotta or rust, and beige with forest green and gold. Both are what a model picks when it has not looked at the subject.
- **`TIER4_SPEC_SHEET_SLOP`**: `#F5F4F0` stone and `#E8491D` vermilion with canvas squiggles or invented `LAT`, `EPOCH` and `Plate 02` notes.
- Pastel washes on alert rows or saturated number cards (`ROW_WASH_SLOP`). Put the state in one chip, or a dot and a word.

### Type

- A second or third family added for flavour, or one italic serif word inside a sans headline. Add a family only for a job the first cannot do.
- **`HEAVY_BOLD_SLOP`**: bold on ordinary interface text. Regular carries body, cells and large type; medium carries titles, buttons and key numbers.
- Untuned `Inter`, `Roboto` or `system-ui`. Load the real face, tighten the large sizes and keep the scale short.
- Coloured uppercase labels or icons above every heading, and monospace used as decoration.

### Data and controls

- **`CRM_TABLE_SLOP`**: a bare gray table with initials, four or more chips a row, one view and nothing to open. Give rows the views and actions the work needs.
- **`TIER3_BADGE_SOUP`**: three or more pastel pills inside one card, or a page scattered with them. Keep one status per record and write the rest as text.
- **`CHUNKY_BI_CHART`**: chart library defaults, such as fat multi-hue bars or a thick rainbow donut. One series matters, the rest are quiet, and every value can be read.
- Repeated solid or bordered buttons on every row (`BORDERED_ACTION_SPAM`, `REPEATED_ROW_ACTION_SLAB`). Keep row actions quiet, reachable by touch and keyboard, and stronger on hover.
- **`UX_CHOICE_OVERLOAD`**: options hide the decision. Test finding and comparing before regrouping them.
- **`UX_FORM_NO_LABEL`**: a field named only by its placeholder, or more than eight fields in one step. Put a visible label above each field, in one column.
- **`UX_TOUCH_TARGET`**: targets under 44px on a phone or under 24px on a desktop (WCAG 2.2 SC 2.5.8). Leave at least 8px between them on a phone.
- **`UX_READABILITY_MEASURE`**: running text wider than 76 characters, or a line height outside 1.35 to 1.95. Aim for 65 characters at 1.45 to 1.65.
- **`UX_GESTALT_PROXIMITY`**: less space between groups than inside them. Keep the outer gap at least twice the inner one.
- **`UX_MOTION_CLS_SAFETY`**: animated layout, no reduced-motion path, or pictures without a size. Animate transform and opacity, and reserve the box.
- **`MOBILE_WEB_SHRINK`**: a desktop header, footer or hamburger squeezed onto a phone. Use safe areas, three to five tabs or one bottom tray, and sheets that can be dragged.

### Content

- Lorem ipsum, unfinished instructions like “replace this copy”, dead controls, or an invented cast shown as bare initials. Keep truthful source, demo data and storage disclosures visible.
- **`LLM_PERSONA_CLICHE`**: recycled names (`Maya Chen`, `David Okafor`, `Kitepay`, `Vektor`, `Sarah Jenkins`, `Alex Rivera`, `Acme Corp`). Use names that belong to the place and the trade.
- **DACH / LLM monoculture**: one region staffs everything (`Hendrik Vermeer`, `Lukas Brenner`, `Martin Lindqvist`, `Soren Lindholm`).
- **`BRAND_IDENTITY_THIN`**: a plain-text logo without a mark, or icons with mismatched strokes. Use one drawn mark and one icon set.
- **`AI_SLOP_BRAND_NAME`**: synthetic brand names (`ApexAir`, `NovaJet`, `LuminaFlow`, `AuraSync`, `SkyJet`). Take a name from a place, a craft or a surname.
- Internal `data-seenry-*` attributes left in the delivered page.

## Public pages

Landing, shop, studio, pricing and sales pages. Everything above applies too.

### The first screen

- **`TIER3_ANNOUNCEMENT_PILL`**: rounded pill or pulsing-dot badge above the headline, even inside a link. Let the headline open the page. A real announcement can be a plain link.
- **`TIMID_DISPLAY_TENSION`**. Check that readers can find the title. Give the work room before increasing the type.
- **`FIRST_SCREEN_WORD_BLOAT`**: more than 55 marketing words above the fold, 110 with the product's own words, or a headline over 14.
- **`HERO_ELEMENT_CLUTTER`**: more than three unrelated widgets in the first screen. Stage one thing.
- **`HERO_TEMPLATE_CLICHE`**: a full-bleed stock photo with white text at the bottom left, whatever the subject.
- **Boxed-photo-under-white-bar hero trap**: a white bar, a line of copy and a rounded 16:9 photo below it. See [arrangements](iconic-direction.md) that give the subject more room.
- **Cloned 3-zone SaaS header on brand sites**: `[icon+text] · [4 links] · [CTA box]` on every brand. Let the brand and its real navigation decide.
- **`TIER3_FAKE_WINDOW_CHROME`**: three dots or a browser bar around a drawing. Put the working product in a plain frame with its own navigation.
- **`PRODUCT_DEPTH_MISSING`**: static boxes with made-up numbers standing in for software. Let the visitor change something and see what follows.

### Down the page

- The SaaS conveyor belt: centered hero, logo strip, three icon cards, alternating splits, testimonials, FAQ, gradient CTA.
- **`TEMPLATE_SPINE_BROCHURE`**: hero, about, contact form and a giant dark footer, with nothing to do or see on the way. Let the story set the order.
- **`SECTION_RHYTHM_MONOTONY`**: three or more sections on one grid skeleton. Change the arrangement where the content changes, not to a schedule.
- **Flat single-tone landing scroll**: section after section on one surface with no picture, change of scale or shift in tone. One surface is fine when the content changes.
- **`TIER3_ICON_BOX_BENTO`**: the same decorative icon tile on every feature card. Show a small working piece of the product instead.
- **`TIER3_SAAS_PRICING_CLONE`**: shadowed plan cards, a `Most popular` pill and walls of checkmarks. Compare what changes between plans in plain values.

### Pictures

- **`ART_DIRECTION_DEFICIT`**: a placeholder or decorative graphic displaces the subject. Show the subject or omit the filler.
- **`SYNTHETIC_CANVAS_CRUTCH`**: a procedural wave or particle `<canvas>` standing in for hero art. Show the product, a photograph that belongs to it, or artwork drawn for it.
- **`FAKE_TEXT_MEDIA`**: a poster made of text inside an SVG, or media covered in words. Keep fewer than 15 words over a picture.
- Gradient boxes or broken stock links standing in for photographs. Without a photograph, let type and the product carry the page.
- Stock people pointing at laptops, isometric 3D blobs, glowing brains, tilted 3D screenshots, or emoji as icons.

### Words and proof

- AI buzzword copy: *Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one, Crafted for modern teams*.
- **Stiff agency-brochure prose**: mission statements and "We partner with ambitious brands". Write concrete sentences of 8 to 18 words.
- False urgency: countdown timers, invented scarcity, exit pop-ups or fake `$19,997 VALUE — FREE` stacks.

## Allowed when it is meant

Judge deliberate choices by their effect on the task. These examples and optional studies are prompts for comparison.

| Idiom | Reference or study | Why it works |
| --- | --- | --- |
| `11–12.5px` tabular indices and captions | Aino, Lué Studio, Spiral, Mosby's Files | They hold real provenance, dates or measurements, never tinted pills or invented coordinates |
| Display type at `88–284px` | RXK Studio, Pangram Pangram, Dennis Snellenberg | One deliberate jump at weight 300 to 500 with tight tracking |
| One size for the whole page | The New Company, Are.na | Position, ink and hairlines replace size everywhere |
| Hairline grids and ledgers | RXK Studio, Spiral, Vercel | The lines align real columns |
| Flat blocks of strong colour | Memphis Milano | A strict grid holds the pigment, with no gradients |
| Quiet Monograph Columns | Author study | A narrow measure lets the writing and work lead |
| Radiant Halftone and dithered canvas | Print study | The dots reveal the relationship between the plate and the printed tone |
| Horizontal Exhibition Strips | Gallery study | Compare works in sequence using keys or touch while preserving normal page scrolling |
