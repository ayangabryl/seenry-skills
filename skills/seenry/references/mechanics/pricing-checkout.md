# Pricing & Checkout Architecture Mechanics (`pricing`)

## 1. Job & Mental Model
Eliminate every shred of buyer doubt about *what you pay, what you get, how usage scales, and how cancellation works* so visitors select the right tier and complete payment cleanly without dark patterns, surprise fees, or visual math friction.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Tier & Estimator Treatment | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Hairline Clarity** *(Default)* | Calm light/dark paper, shared `1px` architectural grid, crisp tabular figures | 2–4 optically aligned columns, inline dotted capability explainers, quiet enterprise band | Mobbin (`page:ed7391db1f844735b1ef2131e3e1cb65`), Linear (`page:dfe0b0ffd2d24bc0b2c46cf91e4f2c16`), Vercel (`page:7b276a772730449eb2d0e9c608782775`) |
| **`R3` Metered Interactive** | Crisp product light or dark with tactile volume slider / seat estimator | Live usage calculator updating per-unit & total price in `tabular-nums`, segmented mode tabs | Stripe (`page:f6372a6a3b824ced859b18c1c8db857d`), Clerk (`page:a859d9b766df48048f0434408c561859`), Resend (`page:79eb63e467e0431780045f16c642e778`), Framer (`page:c0bb75d889f4429fa283b2f45aee8254`) |
| **`R4–5` Editorial / Expressive** | Confident editorial serif or tactile calculator with distinctive brand character | Transparent multi-product estimator, honest anti-BS microcopy, calm luxury pacing | PostHog (`page:83f8b57c769d4e19878c6a9f08f16b74`), Superhuman (`page:362065951b674a4cbfc9839119001895`) |

## 3. Required Structural & Conversion Mechanics
1. **Billing Interval Toggle Above Tiers:** Monthly ↔ Annual segmented control showing exact honest savings (`Save 20%`), updating every `tabular-nums` price smoothly with zero layout shift while printing the alternate cadence quietly underneath (`billed $480/yr`).
2. **Aligned Multi-Tier Grid (CSS Subgrid Baselines):** `2–4` distinct tiers (never 6+; use a top mode switcher like `Personal / Team` if needed). Share horizontal baselines so tier names, prices, billing units (`/seat/mo`), and CTA buttons align across columns. Only the **one** recommended tier gets the filled primary CTA.
3. **Transparent Inheritance + Scannable Matrix:** Higher tiers open with `"Everything in Pro, plus:"` followed by the `4–6` differentiating items; the full quota/feature ledger sits below with plain values (`Unlimited`, `2,000 credits/mo`, `SSO + SAML`) instead of checkmark wallpaper.
4. **Interactive Usage Estimator (When Metered):** Keyboard-accessible slider/stepper for seats, MAUs, or API volume recalculating line-item and total cost live.
5. **Procurement FAQ & Enterprise Escape Hatch:** Concise answers to real billing worries (proration, refunds, downgrade data export, SOC 2 / invoicing) + single calm enterprise row.
6. **Checkout Continuity (`checkout` sub-mode):** Single linear flow keeping itemized order summary, tax/total, persistent visible labels (never placeholder-only inputs), inline field validation beside the field, native wallet/card ergonomics, and zero distracting header nav.

## 4. Numeric Ergonomic Floors
- **Whitespace:** `48–64%` (`D3`). **Display:Body:** `2.4×–5.5×` (`40–72px` title, `32–48px` price figures in `font-variant-numeric: tabular-nums`).
- **Tiers:** `2–4` columns desktop, clean stacked full-width tiers on `390px` phone with toggle reachable at top.
- **Contrast:** Every price, billing unit, footnote, and muted comparison value passes WCAG AA (`>= 4.5:1` body, `>= 3.0:1` large).

## 5. Domain Anti-Slop & Dark-Pattern Traps to Kill
- Three identical shadowed cards with the middle card artificially scaled `scale(1.05)` and slapped with a glowing `"MOST POPULAR"` ribbon.
- Competing filled primary buttons on every tier, mismatched CTA vertical baselines, or green check / red X icon spam.
- Hidden billing traps (giant `$9/mo` that only exists on a 3-year commit), fake seat scarcity (`"98 of 100 spots left"`), or hiding every tier behind `"Contact sales"`.

## 6. Verified Live Seenry Reference Anchors
- **Pricing:** Mobbin `page:ed7391db1f844735b1ef2131e3e1cb65` · Linear `page:dfe0b0ffd2d24bc0b2c46cf91e4f2c16` · Vercel `page:7b276a772730449eb2d0e9c608782775` · Stripe `page:f6372a6a3b824ced859b18c1c8db857d` · Clerk `page:a859d9b766df48048f0434408c561859` · Resend `page:79eb63e467e0431780045f16c642e778` · PostHog `page:83f8b57c769d4e19878c6a9f08f16b74` · Framer `page:c0bb75d889f4429fa283b2f45aee8254` · Superhuman `page:362065951b674a4cbfc9839119001895` · Supabase `page:5cc1b2d25ebb439a8c298e2376cca564`.
- **Checkout Continuity:** Lemon Squeezy `page:8ce555877b4b433d97ddfb243df7c2c4` · Checkout.com `page:13867408669c4a93b8e45228de5b5ac6` · Cal.com `design:42d805f0568b8546e06ec51da5b18f7a`.
- **Verify:** `node scripts/detect.mjs <src> --archetype pricing` + `node scripts/measure.mjs <url> --archetype pricing --probe`.
