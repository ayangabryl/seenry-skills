# E-Commerce PDP & Brand Store Mechanics (`ecommerce`)

> **Primary [Studio Lineages](../studio-lineages.md):** `editorial-commerce` (luxury, hardware, apparel, DTC) · `swiss-architectural-grid` (audio, instruments, industrial hardware — Teenage Engineering) · `sculptural-gallery` (consumer tech — Apple).

## 1. Job & Mental Model
Let the object's physical materiality, consistent studio light, and honest engineering create desire while making variant configuration, specification lookup, logistics clarity, and Add-to-Bag effortless on desktop and thumb-driven mobile — NEVER a Shopify template with discount popups, benefit-icon cards, or fake urgency tickers.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Gallery & Buy-Box Treatment | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Editorial Commerce** | Material ground (ivory `#fcfaee`, celadon `#929479`, alabaster `#f8f8f7`, espresso `#191817`), `0` resting card shadows, `0–4px` plates + `9999px` pill triggers | Full-bleed architectural photography, understated sticky buy rail, heritage provenance | Bang & Olufsen (`page:cd130d3ce79141bdac3cbb3db10e0e90`), DAIKUHARA (`page:97012fcd5ced4f66b8877e8da84ca0da`), Mesh Optical (`page:dac58a6149cb4d8fa67f6a9d45e9e4a3`) |
| **`R3` Industrial Precision** | Swiss `1px` utility grid, `0px` sharp corners, crisp technical mono specs, flat hardware light | Synced finish swatches, ruled `1px` acoustic/material dossier, live `<canvas>` cutaway or response curve | Polestar (`page:34ce9b0b5a67417395a6c016866dd3a5`), Teenage Engineering (`design:f1653f1f993fee5cf0dbdab7d32f46aa`), Nothing (`page:8c6c70d542a949d4a3fbd1ad249df33d`) |
| **`R4–5` Expressive Flagship** *(Default)* | Committed brand pigment or high-contrast studio plates, tactile finish configurator | Interactive hardware storytelling, live SKU/price sync, flat color planes (`0` muddy gradients) | Apple (`page:2596e89daf8e48ea86693c1596d118bd`), Nike (`page:677604d6c6d740b0b801e51a49910c9a`), Bragg (`page:39ad18c1639240e39fa1cff07c4c0cb5`), Memphis Milano (`page:c8012a9f01134eb7bbb7d3d9756185b9`) |

## 3. Level-3 Structural & Conversion Mechanics
1. **Unframed Studio Gallery (`0` Card Nesting):** High-res primary gallery (`0–4px` sharp plates on material ground; mobile swipe with `01 / 06` tabular counter) that updates imagery and active angle live when finish/color switches.
2. **Sticky Architectural Buy Rail:** Product title (`>= 56px` / `3.6×–6.0×` desktop display at `400–500`), exact `tabular-nums` price, clickable finish/size swatches updating SKU, lead time, and price live, size/fit disclosure, and high-contrast **Add to Bag** CTA above the fold.
3. **Calm Logistics & Provenance Line (Zero Icon-Box Cards):** Delivery window, shipping threshold, and warranty in one ruled line directly under Add to Bag (*"Ships within 24h · Free 30-day returns · 5-year warranty"*).
4. **Ruled Material / Acoustic Specification Dossier:** `1px` tabular spec rows (dimensions, materials, custom hairline `<svg>`/`<canvas>` frequency/performance curve — NEVER chunky BI bars!), macro texture plates, and honest SKU comparison ledger.
5. **Structured Verified Reviews:** Hairline `4px` horizontal score distribution bars + filterable verified buyer notes with fit/room/use-case attributes — zero 5-star carousel cards.
6. **Slide-Over Bag Drawer Continuity:** Calm slide-over overlay (`alpha <= 0.10` scrim) carrying exact variant, `−/+` steppers updating `tabular-nums` subtotal live, remove-to-empty recovery, and checkout summary. Strip `data-seenry-*` before shipping.

## 2b. Hero Composition Matrix

| Hero Architecture | When to Use | Layout & Media Grammar |
| --- | --- | --- |
| **60/40 Asymmetric Studio Gallery + Buy Rail** *(Default PDP)* | Audio, cameras, furniture, appliances, eyewear | Unframed multi-angle studio plates left on material ground; `400–500` display title, `$price` `tabular-nums`, swatches, Add-to-Bag right (`nestedCardDepth: 0`) |
| **Monumental Launch Stage** *(Apple / Teenage Engineering / Nothing)* | Flagship product drops, iconic hardware | Centered studio object + tight `64–96px` display headline + single pill trigger |
| **Campaign Full-Bleed** *(Bang & Olufsen — Earned Photography Only)* | Flagship lifestyle/luxury photography with natural negative space | Whisper scrim (`<= 0.35α`) only; minimal edge chrome (`Menu | Brand | Bag`) |

## 4. Numeric Ergonomic Floors
- **Display Tension (`1440px`):** `>= 56px` AND `>= 3.4×` body (`3.6×–7.5×` target; `30–40px` phone); `>= 75%` of text at `400–500`; `tabular-nums` on every price/subtotal.
- **Surface, Radii & Whitespace:** `48–66%` whitespace; `<= 2–3` structural radii (`0–4px` plates + `9999px` triggers); `0` resting card shadows (`nestedCardDepth <= 1`); `>= 44×44px` tap targets; `0px` mobile overflow.

## 5. Zero Tier-3 Template & Scam Traps to Kill
- Fake scarcity tickers (*"14 people viewing now!"*, *"ONLY 2 LEFT!"*), spinning discount wheel popups, announcement promo bars above H1 (`TIER3_ANNOUNCEMENT_PILL`), or neon sale ribbons over photography.
- 3 equal centered benefit-icon cards (`Free Shipping / Secure / Fast` — `TIER3_ICON_BOX_BENTO`), mixed-lighting packshots on gray shadowed cards (`CARD_SOUP_NESTING`), dead variant buttons, or `Most popular` tier badges (`TIER3_SAAS_PRICING_CLONE`).

## 6. Verified Live Seenry Reference Anchors
- **Apple / Polestar / Teenage Engineering / Nothing:** `page:2596e89daf8e48ea86693c1596d118bd` (`design:6b39ccf5d0feda2a9a64edefae5df08c`) · `page:34ce9b0b5a67417395a6c016866dd3a5` · `design:f1653f1f993fee5cf0dbdab7d32f46aa` · `page:8c6c70d542a949d4a3fbd1ad249df33d` (`design:1fc18c17b0ddcf822e7c7dccb922cd6c`).
- **Nike / Bragg / Mesh Optical / Pangram Pangram:** `page:677604d6c6d740b0b801e51a49910c9a` · `page:39ad18c1639240e39fa1cff07c4c0cb5` · `page:dac58a6149cb4d8fa67f6a9d45e9e4a3` · `page:5a00dc0fd9d8438bb63315ad67e6b23b`.
- **Bang & Olufsen / Memphis Milano / DAIKUHARA:** `page:cd130d3ce79141bdac3cbb3db10e0e90` · `page:c8012a9f01134eb7bbb7d3d9756185b9` · `page:97012fcd5ced4f66b8877e8da84ca0da`.
- **Verify:** `node scripts/detect.mjs <src> --archetype ecommerce --richness 4` + `node scripts/measure.mjs <url> --archetype ecommerce --probe`.
