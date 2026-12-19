# Archetype & Conversion Mechanics Router

Load **one** matching playbook below before writing CSS or markup. Every archetype spans the **Simple / Restrained ↔ Rich / Expressive** spectrum — never collapse an operational dashboard, high-trust VSL funnel, or vibrant brand store into one gallery-minimalist uniform.

## 8 First-Class Archetypes

| Archetype | Playbook | Default Dials (`R · D · V · M · Pol`) | Whitespace Band | Display:Body Scale |
| --- | --- | --- | :---: | :---: |
| **`vsl`** | [VSL Funnel & Offer](vsl-funnel.md) | `R3 · D2 · V3 · M2 · light/dark` | `52–68%` | `2.8×–6.5×` |
| **`dashboard`** | [Operational Dashboard](dashboard.md) | `R2 · D4 · V2 · M1 · dual-adaptive` | `36–52%` | `1.35×–2.5×` |
| **`landing`** | [SaaS & Product Landing](landing.md) | `R3 · D2 · V3 · M2 · brief-matched` | `54–70%` | `2.8×–7.5×` |
| **`pricing`** | [Pricing & Checkout](pricing-checkout.md) | `R2 · D3 · V2 · M1 · dual-adaptive` | `48–64%` | `2.4×–5.5×` |
| **`ecommerce`** | [E-Commerce PDP & Store](ecommerce.md) | `R4 · D3 · V3 · M2 · light/pigment` | `48–66%` | `2.8×–7.5×` |
| **`studio`** | [Editorial Studio & Archive](studio-editorial.md) | `R3 · D1 · V5 · M3 · light/dark` | `66–85%` | `3.4×–16×` or `1.0×` |
| **`docs`** | [Docs & DevTools Workbench](docs-devtools.md) | `R2 · D3 · V2 · M1 · dual-adaptive` | `48–62%` | `2.0×–3.4×` |
| **`mobile-app`** | [Mobile App, Onboarding & Paywall](mobile-app.md) | `R3 · D3 · V3 · M3 · dual-adaptive` | `44–62%` | `1.6×–3.0×` |

> Dial shorthand: `R` = Richness (`1–5`), `D` = Density (`1–5`), `V` = Variance (`1–5`), `M` = Motion (`0–4`), `Pol` = Polarity. Full dial calibration & 14 surgical steering verbs live in [Dials & Verbs](../dials-and-verbs.md).

## Simple ↔ Rich Spectrum Anchors (Verified Live Seenry IDs)

| Archetype | Restrained / Minimal Anchor (`R1–2`) | Rich / Expressive Anchor (`R4–5`) |
| --- | --- | --- |
| **`vsl`** | Screen Studio `page:5692c8e100ea4c8a9d5e618783c28125` · Voy `design:78126c3637e6fd2b9a3e5c769268df31` | MasterClass `design:91961a2fcc8b40c8a95265f9e54f1e4a` · Shift Nudge `page:d66b5e95cee44d8e8f2a8dc5a8f8331e` |
| **`dashboard`** | Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf` | Attio `page:f73e4f74639e472a8eb81c1757d74891` · PostHog `page:075293b02c6e4f57a4f931d3825e507a` |
| **`landing`** | Granola `page:163318f1eaf84d0a8218e1ddd3d4e9ca` · Linear `page:51936621b48340b3af54ddd41d9496c7` | Stripe `page:edbb225b221e486abb324e54280b4933` · Figma `page:c7a3888c937e4ffba1b5f24aa4f79c9d` |
| **`pricing`** | Mobbin `page:ed7391db1f844735b1ef2131e3e1cb65` · Linear `page:dfe0b0ffd2d24bc0b2c46cf91e4f2c16` | PostHog `page:83f8b57c769d4e19878c6a9f08f16b74` · Superhuman `page:362065951b674a4cbfc9839119001895` |
| **`ecommerce`** | Bang & Olufsen `page:cd130d3ce79141bdac3cbb3db10e0e90` · DAIKUHARA `page:97012fcd5ced4f66b8877e8da84ca0da` | Apple `page:2596e89daf8e48ea86693c1596d118bd` · Bragg `page:39ad18c1639240e39fa1cff07c4c0cb5` |
| **`studio`** | RXK Studio `page:20aff10239e144e5a99bf985431b409e` · The New Company `page:e7f553e76b144454b8566600772ed945` | Metalab `page:a3ccfe1cf04347b399b596abda70494d` · Mosby's Files `design:0adb973f45fc4551b347901e250585a2` |
| **`docs`** | Tailscale `page:2c2774963adb498baca77008c3516c2b` · Are.na `page:9ca5af3f63c8463ebfdbd3e4b3708b0b` | Mintlify `page:d0bbbcd9fcca406fae109003564e1e6d` · Fly.io `page:0badd2875ec549e192e91162a3282c13` |
| **`mobile-app`** | Atoms. `design:26d99337e4f60e77c3586ea8339a0836` · ChatGPT `design:08673395e0d8ec34849ec4a8f16b720b` | Airbnb `design:2c0a67a4f0d950e40fa7cb62bc244acc` · Opal `design:78de10da3c5768f9ae8a9b6fb4e1016f` |

## Fast Detection & Inspection

1. Run `node scripts/start.mjs "<brief>"` (or `--json`) to auto-detect the archetype, calibrated dials, and matching style grammar.
2. Call Seenry MCP `design_direction(q, surface, archetype)` and inspect 2–3 verified anchors above via `get_reference_context` or `get_page` + `get_screenshot`.
3. Tag the document `<html data-seenry-archetype="<id>" data-seenry-richness="<1-5>">` so `detect.mjs`, `measure.mjs`, `execution_bar.mjs`, and `review_board.mjs` apply the exact ergonomic floors for this surface.
4. Before shipping, run `node scripts/detect.mjs <src> --archetype <id>` and `node scripts/measure.mjs <url> --archetype <id> --probe` to verify interactive mechanics live.
