# SaaS & Product Landing Mechanics (`landing`)

## 1. Job & Mental Model
Orient a skeptical buyer in 3 seconds on *what this product does, who it serves, and why it works better*, prove it with real flat product evidence or a live interactive specimen, and guide them cleanly to one primary conversion action without generic SaaS conveyor-belt fluff.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Hero & Proof Staging | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Quiet Precision** | Crisp neutral or matte obsidian, restrained micro-rings + tonal steps, focused brand hue | Flat full-res product UI or asymmetric split, zero marketing garnish | Linear (`page:51936621b48340b3af54ddd41d9496c7`), Midday (`page:4758c441259e4b2d86e7d49174c766bf`), Granola (`page:163318f1eaf84d0a8218e1ddd3d4e9ca`) |
| **`R3` Balanced Interactive** *(Default)* | Crisp light or technical dark, live interactive component/calculator right on canvas | Layered flat product stage or live workbench, varied section skeletons, empirical footnotes | Clerk (`page:41a7a1ff195a4bdfa6f12bf5ebf4298b`), Resend (`page:0108e1dd4a3e456baa3e802c31135ac1`), Wise (`page:b5e0aead73b1419f8470212a79311ccd`) |
| **`R4–5` Rich Tactile Flagship** | Bold domain color + semantic status tokens, layered stage elevation, confident kinetic choreography | Interactive product stories, dual brand hues + chart tokens, refined tactile depth | Stripe (`page:edbb225b221e486abb324e54280b4933`), Raycast (`page:f303204a97564b5ebacbb6c483693be8`), Framer (`page:9a101f31cf284f6e8c5f58e7d26d45d3`), Figma (`page:c7a3888c937e4ffba1b5f24aa4f79c9d`) |

## 2b. Hero Architecture Diversity Matrix (Never Default to Full-Bleed Photo + Bottom-Left Text)

Select the hero structure from the product's actual proof — **prohibit defaulting to a dark-scrimmed full-bleed stock photo with bottom-left white text** on SaaS/B2B/fintech/devtools.

| Hero Architecture | When to Use | Layout & Proof Grammar |
| --- | --- | --- |
| **Centered Flat Product Stage** *(Linear / Midday / Raycast)* | B2B SaaS, workspaces, desktop tools | Concise 2-line headline + 1 CTA + quiet directional link above a **full-res layered interactive app frame** (sidebar + toolbar + data view + contextual popover) |
| **Split Narrative + Real UI Depth** *(Mercury / Ramp / Harvey / Clay)* | Enterprise fintech, vertical SaaS, CRM/GTM | Asymmetric `40/60` or `45/55` split: tight promise + primary CTA left; cropped ultra-crisp real product interface or interactive card stack extending to viewport edge right |
| **Live Interactive Workbench** *(ElevenLabs / Spiral / Framer)* | AI voice/audio/data tools, sandboxes, calculators | Working stateful widget directly in the fold (playable audio/signal scrub, live calculator, filterable preview) paired with concise thesis |
| **Dark Developer Terminal / SDK Hero** *(Cursor / Resend / Vercel AI SDK)* | Devtools, APIs, infra, CLI/MCP servers | Matte `#09090b`–`#121212` obsidian canvas, copyable install command, syntax-highlighted SDK snippet, live latency/diff output |

## 3. Required Production Artifacts & Structural Beats

> **v5.0 Fold Calibration (`1440×900`):** Keep marketing prose crisp (`12–55` words, `4–9` word headline), while allowing `40–110` total fold words when a **live staged product UI, interactive workbench, or SDK terminal** supplies authentic labels. Separate bands with alternating layouts, polarity shifts, and tonal depth — never bare wireframe prose.

1. **Authentic Brand Header & Geometric SVG Mark:** Real integer-grid `<svg>` logo mark (`>= 2` primitives, `16–40px`) + tracked wordmark + `3–6` top links + 1 primary CTA. Never plain `<a>Brand</a>` alone.
2. **Cohesive Icon & Chart Craft:** One unified icon library (`lucide` / `phosphor`, uniform `1.5px` stroke parity, `>= 8` UI icons across the page) and real data visualization library (`echarts` / `chart.js` / `recharts` with axes, ticks, legend, hover crosshair/tooltip).
3. **Interactive Multi-State Product Depth:** Stage a real multi-pane product surface or live interactive sandbox (`tabs`, `filters`, `rows`, `drawer`, `⌘K`, calculator) with real DOM mutations on click — never static mock KPI boxes.
4. **Varied Section Rhythm (Anti-Cloning Law):** No two consecutive sections share the same grid skeleton, column ratio, or polarity. Alternate: *hero stage → optically normalized monochrome SVG partner logo row → interactive workbench → asymmetric bento (2/3+1/3) → dark code/proof contrast band → real portrait customer story → focused closing CTA + 4-col footer*.
5. **Authentic Proof & Cohesive Art-Directed Media:** Consistent lighting/color grade across all plates, real portraits (no initials circles), real partner SVG marks (no typed spans), grounded metrics with methodology footnotes.
6. **Production CSS & Clean Markup:** Strip all `data-seenry-*` attributes from final production HTML.

## 4. Numeric Ergonomic Floors
- **Fold budget (`1440×900`):** `12–55` marketing words (`40–110` total with live staged UI/workbench); `h1` `4–9` words (blocker `> 14`).
- **Whitespace:** `54–70%` outer canvas breathing room paired with rich, authentic density inside embedded product stages. **Display:Body:** `2.8×–7.5×` (`48–88px` desktop, `32–44px` phone), `-0.025em` to `-0.045em` display tracking.
- **Type, Color & Elevation:** `400–700` weight scale (`500–600` on buttons, tabs, card titles, KPIs allowed); `12–14px` sans UI labels (`>= 4.5:1` AA), `15–16px` prose (`<= 68ch`); 1 primary brand hue + optional secondary accent + semantic status/chart hues; tasteful layered elevation (`0 1px 2px rgba(0,0,0,0.04–0.06), 0 8px 24–32px rgba(0,0,0,0.05–0.10)`) on focal product stages, popovers, and drawers.
- **Mobile (`390px`):** Hero visual/specimen visible in first `844px`; `0px` horizontal overflow; primary CTA `>= 48px` tall.

## 5. Domain Anti-Slop Traps to Kill
- The SaaS conveyor belt: centered purple-gradient hero → logo cloud → 3 equal icon-in-circle feature cards → 3 alternating 50/50 splits → 3 identical boxed pricing cards → gradient banner CTA.
- Tilted 3D screenshots with neon glow, decorative pill eyebrows above every `<h2>`, sparkle/brain AI badges, and buzzword copy (*Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one*).
- Dead interactive tabs/calculators that don't actually update the DOM when clicked.

## 6. Verified Live Seenry Reference Anchors
- **Restrained:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Granola `page:163318f1eaf84d0a8218e1ddd3d4e9ca`.
- **Balanced Interactive:** Clerk `page:41a7a1ff195a4bdfa6f12bf5ebf4298b` · Resend `page:0108e1dd4a3e456baa3e802c31135ac1` · Wise `page:b5e0aead73b1419f8470212a79311ccd`.
- **Rich Expressive:** Stripe `page:edbb225b221e486abb324e54280b4933` · Raycast `page:f303204a97564b5ebacbb6c483693be8` · Framer `page:9a101f31cf284f6e8c5f58e7d26d45d3` · Figma `page:c7a3888c937e4ffba1b5f24aa4f79c9d` · Monzo `page:2620ec951e824d52a0724048a968c687` · Superhuman `page:a33bc80fef8042d4bbeae6e466ac5c33`.
- **Verify:** `node scripts/detect.mjs <src> --archetype landing` + `node scripts/measure.mjs <url> --archetype landing --probe`.
