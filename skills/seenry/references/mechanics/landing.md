# SaaS & Product Landing Mechanics (`landing`)

## 1. Job & Mental Model
Orient a skeptical buyer in 3 seconds on *what this product does, who it serves, and why it works better*, prove it with real flat product evidence or a live interactive specimen, and guide them cleanly to one primary conversion action without generic SaaS conveyor-belt fluff.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Hero & Proof Staging | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Quiet Precision** | Warm paper or matte obsidian, `0` shadows, `1px` rules, calm single-accent restraint | Flat full-res product UI or warm human opening, zero marketing garnish | Linear (`page:51936621b48340b3af54ddd41d9496c7`), Midday (`page:4758c441259e4b2d86e7d49174c766bf`), Granola (`page:163318f1eaf84d0a8218e1ddd3d4e9ca`) |
| **`R3` Balanced Interactive** *(Default)* | Crisp light or technical dark, live interactive component/calculator right on canvas | Live sandbox/estimator in hero, varied section skeletons, empirical footnotes | Clerk (`page:41a7a1ff195a4bdfa6f12bf5ebf4298b`), Resend (`page:0108e1dd4a3e456baa3e802c31135ac1`), Wise (`page:b5e0aead73b1419f8470212a79311ccd`) |
| **`R4–5` Rich Tactile Flagship** | Bold editorial color, tactile hardware lighting, confident kinetic choreography | Interactive product stories, expressive color discipline (up to 2 brand hues), tactile depth | Stripe (`page:edbb225b221e486abb324e54280b4933`), Raycast (`page:f303204a97564b5ebacbb6c483693be8`), Framer (`page:9a101f31cf284f6e8c5f58e7d26d45d3`), Figma (`page:c7a3888c937e4ffba1b5f24aa4f79c9d`) |

## 3. First-Screen Restraint & Required Structural Beats

> **Above-the-Fold Law (`1440×900`):** Open with **1 calm screen-1 thesis**: `1` crisp `4–9` word headline + `1` calm line + `1` real visual (`<img>`/`<video>`/`<canvas>` or single quiet staged preview) + `1` primary button (`12–40` words ideal, `<= 50` target, blocker `> 75`, `<= 2` sub-panels, nested border depth `< 2`). **Move interactive calculators, multi-row forms, KPI strips, workflows, and data tables calmly below the fold — one idea per scroll band.**

1. **Quiet Header (3–6 links max) + 3-Second Category Framing:** Exact product job + audience + 1 primary CTA + optional low-emphasis secondary path visible above the fold.
2. **Honest Product Staging (One Calm Hero Frame):** Full-bleed/large art-directed contextual photograph (`<img>`), real video frame (`<video>`), or one calm dead-flat product preview (`data-seenry-product`) staged over real media — **never** cramming a live calculator form + 4 KPI cards + data table into Screen 1 (`HERO_ELEMENT_CLUTTER`), and **never** tilted isometric mockups. Interactive calculators, workflows, and multi-column proofs live cleanly in dedicated bands **below the fold**.
3. **Varied Narrative Proof Cadence (Kill the Conveyor Belt):** Alternate structural skeletons down the page (e.g., asymmetric interactive specimen → `1px` ruled capability index → live before/after comparison or empirical proof strip → focused closing action). No two adjacent sections share identical grid/column counts.
4. **Objection-Clearing & Workflow Reality:** Name real formats, SDKs, integrations, migration path, and security/compliance specifics rather than vague *"Integrates seamlessly with your stack"* fluff.
5. **Authentic Social / Empirical Proof:** Named customer outcomes, verifiable benchmarks with methodology footnotes, or working interactive proof (if fictional/pre-launch, stage the live product instead of fake `50,000+ teams` badges).
6. **Focused Closing Action + Grounded Footer:** Restate the single conversion action cleanly with validated inline form or direct handoff; compact structured footer.

## 4. Numeric Ergonomic Floors
- **First-screen restraint (`1440×900`):** `12–40` visible words ideal (`<= 50` target, blocker `> 75`), `h1` `4–9` words (blocker `> 14`), `<= 2` sub-panels (blocker `> 3` or nested border depth `>= 2`).
- **Whitespace:** `54–70%` (`D2`). **Display:Body:** `2.8×–7.5×` (`48–88px` desktop, `32–44px` phone) with `-0.025em` to `-0.045em` display tracking and `0.98–1.08` leading.
- **Nav budget:** `3–6` top links + 1 primary CTA. **Body measure:** `<= 68ch`.
- **Elevation:** `0` shadows at `R1–2`; subtle layered elevation allowed on interactive stages at `R4–5`, never nested card-in-card depth `>= 2`.
- **Mobile (`390px`):** Hero visual/specimen or monumental headline visible in first `844px`; `0px` horizontal overflow; primary CTA `>= 48px` tall.

## 5. Domain Anti-Slop Traps to Kill
- The SaaS conveyor belt: centered purple-gradient hero → logo cloud → 3 equal icon-in-circle feature cards → 3 alternating 50/50 splits → 3 identical boxed pricing cards → gradient banner CTA.
- Tilted 3D screenshots with neon glow, decorative pill eyebrows above every `<h2>`, sparkle/brain AI badges, and buzzword copy (*Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one*).
- Dead interactive tabs/calculators that don't actually update the DOM when clicked.

## 6. Verified Live Seenry Reference Anchors
- **Restrained:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Granola `page:163318f1eaf84d0a8218e1ddd3d4e9ca`.
- **Balanced Interactive:** Clerk `page:41a7a1ff195a4bdfa6f12bf5ebf4298b` · Resend `page:0108e1dd4a3e456baa3e802c31135ac1` · Wise `page:b5e0aead73b1419f8470212a79311ccd`.
- **Rich Expressive:** Stripe `page:edbb225b221e486abb324e54280b4933` · Raycast `page:f303204a97564b5ebacbb6c483693be8` · Framer `page:9a101f31cf284f6e8c5f58e7d26d45d3` · Figma `page:c7a3888c937e4ffba1b5f24aa4f79c9d` · Monzo `page:2620ec951e824d52a0724048a968c687` · Superhuman `page:a33bc80fef8042d4bbeae6e466ac5c33`.
- **Verify:** `node scripts/detect.mjs <src> --archetype landing` + `node scripts/measure.mjs <url> --archetype landing --probe`.
