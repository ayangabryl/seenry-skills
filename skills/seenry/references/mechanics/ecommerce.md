# E-Commerce PDP & Brand Store Mechanics (`ecommerce`)

## 1. Job & Mental Model
Let the object's materiality, lighting, and lived utility create desire while making variant configuration, technical/size specs, logistics trust, and Add-to-Bag effortless on desktop and thumb-driven mobile. Rich, colorful, or tactile DTC commerce is just as studio-grade as quiet luxury when disciplined by consistent light and layout.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Gallery & Buy-Box Treatment | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Quiet Artisan / Luxury** | Crisp alabaster, cool stone, or mineral paper (`#929479`), subtle hardware contact shadows, generous gallery void | Full-bleed architectural photography, understated sticky buy rail, heritage provenance | Bang & Olufsen (`page:cd130d3ce79141bdac3cbb3db10e0e90`), DAIKUHARA (`page:97012fcd5ced4f66b8877e8da84ca0da`), Mesh Optical (`page:dac58a6149cb4d8fa67f6a9d45e9e4a3`) |
| **`R3` Industrial Precision** | Dieter-Rams utility grid, crisp technical mono specs, flat hardware light | Synced finish swatches, ruled `1px` spec table, honest flat packshots | Polestar (`page:34ce9b0b5a67417395a6c016866dd3a5`), Teenage Engineering (`design:f1653f1f993fee5cf0dbdab7d32f46aa`), Nothing (`page:8c6c70d542a949d4a3fbd1ad249df33d`) |
| **`R4–5` Rich Expressive / DTC** *(Default)* | Bold brand pigment, editorial photography, tactile finish configurator | Interactive hardware storytelling, live SKU/price sync, vibrant flat color blocks | Apple (`page:2596e89daf8e48ea86693c1596d118bd`), Nike (`page:677604d6c6d740b0b801e51a49910c9a`), Bragg (`page:39ad18c1639240e39fa1cff07c4c0cb5`), Memphis Milano (`page:c8012a9f01134eb7bbb7d3d9756185b9`) |

## 3. Required Structural & Conversion Mechanics
1. **Product-as-Character Gallery (Consistent Light & Ratio):** High-res primary gallery (desktop vertical plate stack or thumbnail rail + zoom; mobile swipe with `01 / 06` tabular counter) that **updates imagery and active angle live** when color/finish variants switch.
2. **Sticky Buy Box with Live Variant, SKU & Stock Clarity:** Product title, exact `tabular-nums` price, clickable finish/size swatches updating SKU, lead time, and price live (out-of-stock crossed/notifiable, never dead clicks), size/fit guide disclosure, and full-width high-contrast **Add to Bag** CTA above the fold (plus compact mobile sticky bar below fold).
3. **Calm Logistics & Trust Line (Zero Badge Clutter):** Delivery window, shipping threshold, and warranty/returns in one scannable line directly under Add to Bag (*"Ships within 24h · Free 30-day returns · 5-year warranty"*).
4. **Ruled Material / Specification Dossier:** `1px` tabular spec rows (dimensions, materials, acoustic/technical readings, care/ingredients), macro texture plates, and honest model comparison when selling multiple SKUs.
5. **Verified Reviews & Attribute Breakdown:** Score distribution bar + filterable verified buyer reviews with structured attributes (fit, room size, use case) — never generic unverified 5-star carousel cards.
6. **Slide-Over Bag Drawer Continuity:** Clicking **Add to Bag** opens a crisp slide-over drawer showing the exact selected finish/variant, quantity `−/+` steppers updating subtotal live, remove-to-empty-bag recovery state, and Checkout summary without losing scroll position.

## 2b. Hero Architecture Diversity Matrix & Required Production Artifacts

| Hero Architecture | When to Use | Layout & Media Grammar |
| --- | --- | --- |
| **60/40 Asymmetric Studio Stage** *(Default Hardware/PDP)* | Audio, cameras, furniture, appliances, eyewear | Multi-angle studio gallery left (seamless ground, soft finish switcher); `400–600` title, `$price` `tabular-nums`, swatches, Add-to-Bag right |
| **Monumental Launch Stage** *(Apple / Teenage Engineering / Nothing)* | Flagship product drops, iconic hardware | Centered studio object + bold tight display headline + single hairline pill / buy link |
| **Campaign Full-Bleed** *(Bang & Olufsen — Earned Media Only)* | Flagship lifestyle/luxury photography with natural negative space | Whisper scrim (`<= 0.35α`) only; minimal edge chrome (`Menu | Brand | Bag`) + pill trigger |

**Required Production Artifacts:** geometric SVG brand mark, unified icon library (`lucide`/`phosphor`, uniform `1.5px` stroke), live finish/variant → SKU/price/gallery switching, interactive feature hotspots or schematic cutaway, slide-over bag drawer with quantity steppers & subtotal sync, real attribute-distribution chart (`echarts`/`chart.js`/`recharts`) for reviews, varied section grammar (`60/40 stage → unequal macro strip → dark hotspot cutaway → ruled spec ledger → in-situ lifestyle → 3-model comparison → related objects`), and cohesive lighting grade across every shot. Strip all `data-seenry-*` attributes from final HTML.

## 4. Numeric Ergonomic Floors
- **Whitespace:** `48–66%` (`D3`). **Display:Body:** `2.8×–7.5×` (`44–96px` desktop, `30–40px` phone).
- **Type, Color & Elevation:** `400–700` weight scale (`500–600` prices, CTAs, active swatches allowed); `12–14px` sans UI metadata (`>= 4.5:1` AA); up to `2` disciplined brand hues + semantic stock/rating tokens; refined layered elevation (`0 1px 2px` + `0 8px 24–32px rgba(0,0,0,<=0.10)`) on hardware stages, sticky buy-boxes, and bag drawers.
- **Tap targets:** `>= 44×44px` on variant swatches, quantity steppers, and bag controls; exact `tabular-nums` on every price and subtotal.

## 5. Domain Anti-Slop Traps to Kill
- Fake scarcity tickers (*"14 people viewing this right now!"*, *"ONLY 2 LEFT!"*), spinning discount wheel popups, or neon red sale ribbons slapped over photography.
- Dead variant buttons that don't actually update SKU, price, gallery state, or cart contents.
- Mixed lighting white-box packshots dropped onto grey cards, or 3 equal centered benefit-icon cards (*Free Shipping / Secure / Fast*).

## 6. Verified Live Seenry Reference Anchors
- **Apple / Polestar / Teenage Engineering / Nothing:** `page:2596e89daf8e48ea86693c1596d118bd` (`design:6b39ccf5d0feda2a9a64edefae5df08c`) · `page:34ce9b0b5a67417395a6c016866dd3a5` · `design:f1653f1f993fee5cf0dbdab7d32f46aa` · `page:8c6c70d542a949d4a3fbd1ad249df33d` (`design:1fc18c17b0ddcf822e7c7dccb922cd6c`).
- **Nike / Bragg / Mesh Optical / Pangram Pangram:** `page:677604d6c6d740b0b801e51a49910c9a` · `page:39ad18c1639240e39fa1cff07c4c0cb5` · `page:dac58a6149cb4d8fa67f6a9d45e9e4a3` · `page:5a00dc0fd9d8438bb63315ad67e6b23b`.
- **Bang & Olufsen / Memphis Milano / DAIKUHARA:** `page:cd130d3ce79141bdac3cbb3db10e0e90` · `page:c8012a9f01134eb7bbb7d3d9756185b9` · `page:97012fcd5ced4f66b8877e8da84ca0da`.
- **Verify:** `node scripts/detect.mjs <src> --archetype ecommerce --richness 4` + `node scripts/measure.mjs <url> --archetype ecommerce --probe`.
