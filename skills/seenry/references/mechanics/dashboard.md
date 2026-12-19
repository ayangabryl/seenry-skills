# Operational Dashboard & Data-Viz Mechanics (`dashboard`)

## 1. Job & Mental Model
Help a signed-in operator inspect live state, spot exceptions immediately, slice records without friction, and complete 100+/day actions with zero fatigue. An operational workspace opens on **working data at calibrated operational density (`36–52%` whitespace)** — NEVER a 70%-whitespace marketing hero.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Density & Chrome | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Precision Utility** *(Default)* | Matte obsidian or crisp lab light, `1px` hairline cells, `0` shadows, mono numerals | High density (`D4`, `38–48%` ws), `0ms` keyboard-first nav | Linear (`page:51936621b48340b3af54ddd41d9496c7`), Midday (`page:4758c441259e4b2d86e7d49174c766bf`), Mercury (`page:959fef28230b4a05a8112ae66730c9ea`) |
| **`R3` Modern Ops Console** | Crisp light/dark workbench, tonal elevation on active drawers, subtle accent focus | Structured (`D4`), inline facet pills + split detail pane | Ramp (`page:afc880a278ed422c858395a9785d583b`), Attio (`page:f73e4f74639e472a8eb81c1757d74891`), Dub (`page:0c8a59f3c9b947d095e335036557ff79`) |
| **`R4–5` Warm / Telemetry Rich** | Characterful paper or dense dark observability grids with clear semantic state accents | Compact (`D4–5`, `34–46%` ws), multi-panel telemetry | PostHog (`page:075293b02c6e4f57a4f931d3825e507a`), Sentry (`page:8eca28b7dc144fd490ab7dfc4feedecb`), Datadog (`page:5fcaf837fed24874a944c2f852b0e5ed`) |

## 3. Required Structural & UX Mechanics
1. **Compact Decision Header (No Marketing Hero):** View title `20–24px` (NEVER `> 48px`!), live freshness timestamp (`tabular-nums`), global date/scope switcher, `⌘K` command search trigger, and 1 primary action.
2. **Viewport-1 Budget (`1440×900`):** Fit executive KPI strip (3–5 metrics with comparison periods `vs prev 30d`), primary chart/signal, and top working rows above the fold without scroll hunting.
3. **Action-Linked KPIs + Exposed Filter Bar:** Clicking a KPI or inline facet (`Status`, `Currency`, `Owner`, `Saved Views`) filters the ledger live; keyboard navigation and tabs run at `0ms`.
4. **Semantic Working Ledger + Master-Detail:** Left-aligned identifier, right-aligned `tabular-nums` currency/counts, word + mark status pills (never color alone), selection + contextual bulk bar, and slide-over detail inspector preserving list scroll.
5. **Complete Operational States:** Distinct structural `loading` skeletons, calm `empty` starter state, `filtered-empty` (`0 matches` + one-click Reset filters), recoverable `error` retry, and `stale/offline` banner.

## 4. 25-Pattern Chart & Data-Viz Grammar Matrix
Rule: use **1 primary hue + neutral/tonal comparison** (semantic red/amber/green strictly for explicit variance/breach), labeled value axes with units, hover crosshair/tooltip, and **zero rainbow 3D pies**.

| # | Pattern | Analytical Job | Anti-Slop Rule |
| :-: | --- | --- | --- |
| 1 | **Line chart** | Continuous trend over uniform time | Direct end-label or quiet legend; never smooth splines that invent peaks |
| 2 | **Multi-series line** | Compare `<= 4` series on one unit axis | Highlight 1 focus series; keep peers muted neutral |
| 3 | **Stepped line** | Discrete rate, quota, or pricing tier changes | Never interpolate diagonals between step changes |
| 4 | **Area / range band** | Confidence interval, forecast band, min–max | Translucent `12–18%` fill under crisp stroke; no neon gradients |
| 5 | **Sparkline** | Inline trend inside KPI or table cell | Omit axes, mark min/max or latest dot, align baselines |
| 6 | **Small multiples** | Compare `5–16` cohorts/regions cleanly | Shared Y-scale across every tile; beats spaghetti lines |
| 7 | **Vertical bar / column** | Discrete period totals or counts | Start Y-axis at `0`; `tabular-nums` tooltips |
| 8 | **Horizontal bar** | Ranked categories with long labels | Sort descending; place labels left, values right-aligned |
| 9 | **Grouped bar** | `2–3` sub-series per category (Actual vs Plan) | Max 3 bars per group; clear inter-group whitespace |
| 10 | **Stacked bar** | Part-to-whole total across periods (`<= 4` slices) | Put most stable baseline series on bottom |
| 11 | **100% normalized bar** | Share shift over time regardless of volume | Pair with total count readout so scale isn't hidden |
| 12 | **Diverging / variance bar** | Net cashflow, over/under budget, +/- delta | Anchor explicit `0` spine; 2 semantic poles only |
| 13 | **Bullet chart** | Actual vs target + qualitative range bands | Compact replacement for bloated radial gauges |
| 14 | **Waterfall chart** | Additive bridge (Opening → Inflows/Outflows → Closing) | Connector hairlines between steps; distinct total bar |
| 15 | **Lollipop / dot plot** | High-ink-ratio ranked comparison | Thin `1px` stem + crisp endpoint dot reduces bar clutter |
| 16 | **Scatter / bubble plot** | Correlation across 2–3 quantitative variables | Label outliers directly; cap bubble opacity at `0.7` |
| 17 | **Matrix heatmap** | Intensity across 2 dimensions (day × hour, FX risk) | Single perceptual OKLCH lightness ramp + numeric legend |
| 18 | **Calendar grid** | Daily cadence, uptime, or commit density | 5 quantized tonal steps; exact date tooltip on focus/hover |
| 19 | **Histogram** | Latency/amount distribution & tail skew | Contiguous bins; mark p50 / p95 / p99 callout rules |
| 20 | **Box / whisker plot** | Median, IQR, and outlier spread across groups | Show sample size `n=` alongside each group |
| 21 | **Funnel / stage bar** | Sequential drop-off conversion rates | Horizontal proportional bars + step-to-step `%` delta |
| 22 | **Cohort retention table** | Longitudinal retention (`M0..M12`) | Tonal single-hue cell fill + readable `>= 4.5:1` tabular `%` |
| 23 | **Sankey / flow diagram** | Multi-stage budget, traffic, or fund routing | Keep `<= 4` columns; highlight linked path on hover |
| 24 | **Treemap** | Hierarchical share of `>= 8` weighted parts | `1px` crisp cell seams; show value + label only when legible |
| 25 | **Slopegraph / bounded radial** | Before→After rank shift (slope) or single `%` KPI (thin arc) | Ban multi-slice rainbow pies & 3D donuts unconditionally |

## 5. Ergonomic Floors & Anti-Slop Traps (`DASHBOARD_MARKETING_SLOP`)
- **Floors:** Whitespace `36–52%` (`D4–5`), H1 `20–32px` (`1.35×–2.5×` body `13–14px`), table rows `40–48px` (compact `32–36px` dense), `0ms` transitions on keyboard/filter ops, phone (`390px`) reflows tables into scannable stacked rows or horizontal-scroll wrappers with `0px` page overflow.
- **Kill:** `> 48px` marketing hero inside an app shell, 4 puffy shadowed KPI cards with fake `+24.8%` badges, bare chart boxes with no drilldown ledger, nested card-in-card wrappers, hover-lift rows, and rainbow status pills.

## 5b. Quiet Luxury Product UI Floor (`ELEVENLABS_CLASS_SPEC`)
Verified against `elevenlabs/ui` source tokens and whisper-clean peers (Linear, Attio, Polar, Dub, Midday, Mercury, Ramp, Resend, Raycast). Enforced by `detect.mjs`, `measure.mjs`, and `review_board.mjs` (NEVER skipped in `--app` mode).

| Dimension | Target Floor / Ceiling | Blocker Trigger |
| --- | --- | --- |
| **Weight Ceiling** | `400` body, cells, labels, nav; **`500`** page/card titles, KPIs (`tabular-nums`), buttons | Any heading/KPI `≥ 700`, any UI label/nav/button/`th` `≥ 600`, or bold ratio `> 8%` (`HEAVY_BOLD_SLOP`) |
| **Whisper Hairlines** | `1px` max: `rgba(0,0,0,0.06–0.08)` light · `rgba(255,255,255,0.07–0.09)` dark | `border-width ≥ 1.5px` or perceived alpha `≥ 0.14` (`#ccc`, `#999`, `#000`, `#cbd5e1`, `#c5c7c8`, `#cbcccc`) (`HARSH_BORDER_SLOP`) |
| **Flat Tonal Ladder & Zero Muddy Shadows** | Light `#fafafa` / `#fff` / `#f5f5f5` · Dark `#09090b` / `#111113` / `#18181b`; **0 card drop shadows**. Micro-ring `0 0 0 1px rgba(0,0,0,0.06), 0 1px 1px rgba(0,0,0,0.03)` on interactive triggers/popovers only | In-flow card shadows (`blur ≥ 6px`) `≥ 2` or in-flow blur sum `> 24px` (`DROP_SHADOW_SLOP`) |
| **Concentric Radii & Rhythm** | Panels `8–12px` · Controls/inputs `6–8px` · Nav/thumbs `6px` · Quiet chips `9999px`; card pad `20–24px`, row height `40–48px`, Lucide icon stroke `1.5px` | Mixing `9999px` pill chrome directly over sharp `0px` boxy controls |
| **Ghost-First Table Actions** | Resting row buttons `border: 1px solid transparent`; reveal surface + whisper border + micro-ring on row hover only | `≥ 5` resting 4-sided bordered row action buttons stacked in a table (`BORDERED_ACTION_SPAM`) |
| **Status Indicators** | `6px` dot + muted AA semantic word on clean transparent row ground | `≥ 2` full-width pastel alert row washes (`#fbecec`) or mint KPI slabs (`#e6f2ee`) (`ROW_WASH_SLOP`) |
| **Secondary Ink Contrast** | `≥ 4.5:1` AA (e.g., `#6b7280` `4.83:1` on `#fff`; `#8b8b93` `5.4:1` on `#111113`) | `< 4.5:1` normal / `< 3.0:1` large |

```css
/* ELEVENLABS_CLASS_SPEC — Quiet Luxury Product UI Tokens */
:root {
  --ui-bg: #fafafa; --ui-surface: #ffffff; --ui-surface-subtle: #f5f5f5;
  --ui-surface-hover: rgba(0, 0, 0, 0.035); --ui-surface-active: rgba(0, 0, 0, 0.055);
  --ui-ink: #09090b; --ui-ink-secondary: #52525b; --ui-ink-muted: #6b7280;
  --ui-border-subtle: rgba(0, 0, 0, 0.05); --ui-border: rgba(0, 0, 0, 0.07); --ui-border-strong: rgba(0, 0, 0, 0.11);
  --ui-ring-control: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 1px rgba(0, 0, 0, 0.03);
  --ui-ring-popover: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 8px 24px -8px rgba(0, 0, 0, 0.08);
  --ui-radius-panel: 12px; --ui-radius-control: 8px; --ui-radius-item: 6px;
}
[data-theme="dark"], .dark {
  --ui-bg: #09090b; --ui-surface: #111113; --ui-surface-subtle: #18181b;
  --ui-surface-hover: rgba(255, 255, 255, 0.04); --ui-surface-active: rgba(255, 255, 255, 0.07);
  --ui-ink: #fafafa; --ui-ink-secondary: #a1a1aa; --ui-ink-muted: #8b8b93;
  --ui-border-subtle: rgba(255, 255, 255, 0.055); --ui-border: rgba(255, 255, 255, 0.075); --ui-border-strong: rgba(255, 255, 255, 0.12);
  --ui-ring-control: 0 0 0 1px rgba(255, 255, 255, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  --ui-ring-popover: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 12px 32px -12px rgba(0, 0, 0, 0.65);
}
```

## 6. Verified Live Seenry Reference Anchors
- **ElevenLabs / Linear / Midday / Mercury:** `ui.elevenlabs.io` (`ELEVENLABS_CLASS_SPEC`) · `page:51936621b48340b3af54ddd41d9496c7` (`design:5166c2848788fda700f09eba3451c1f6`) · `page:4758c441259e4b2d86e7d49174c766bf` · `page:959fef28230b4a05a8112ae66730c9ea`.
- **Ramp / Attio / Dub / Spiral:** `page:afc880a278ed422c858395a9785d583b` · `page:f73e4f74639e472a8eb81c1757d74891` (`design:7cb9f930cf272947583c79bc1df60ad1`) · `page:0c8a59f3c9b947d095e335036557ff79` · `page:aaa89096b73645088c5cfaf0fd6e258`.
- **PostHog / Visitors / Sentry / Datadog:** `page:075293b02c6e4f57a4f931d3825e507a` · `page:d66dde9668d34a2b81fb8e201aa12bf0` · `page:8eca28b7dc144fd490ab7dfc4feedecb` · `page:5fcaf837fed24874a944c2f852b0e5ed`.
- **Verify:** `node scripts/detect.mjs <src> --archetype dashboard` + `node scripts/measure.mjs <url> --archetype dashboard --app --probe`.
