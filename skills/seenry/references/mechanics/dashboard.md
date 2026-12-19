# Operational Dashboard & Data-Viz Mechanics (`dashboard`)

> **Primary [Studio Lineages](../studio-lineages.md):** `sculptural-gallery` (calm light fintech, treasury, AI workspaces — ElevenLabs / Mercury / Family lineage) · `precision-obsidian-tool` (dark ops, devtools, SRE, issue trackers — Linear / Midday) · `swiss-architectural-grid` (industrial telemetry, scientific, customs ledgers).

## 1. Job & Mental Model
Help a signed-in operator inspect live state, spot exceptions immediately, slice records at `0ms`, and authorize high-stakes actions with zero visual fatigue. Open on a **unified monolithic workspace sheet (`36–52%` whitespace)** — NEVER a marketing hero and NEVER a Shadcn/Tremor card-soup template (4-up tinted icon-in-square KPI cards + fat lilac ECharts bars + 4-color Tremor donut + card-inside-card approval boxes with bright green `✓ Approve` slabs).

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Density & Chrome | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Quiet Sculptural / Obsidian** *(Default)* | `#fafafa` rail + unified `#ffffff` sheet (or `#0a0a0b` / `#0f0f11` dark), `0` resting card shadows, `1px` whisper hairlines (`0.065–0.075α`), `400/500` weights | High density (`D4`, `38–48%` ws), `0ms` keyboard-first nav, bespoke `<canvas>` hairline curves | Linear (`page:51936621b48340b3af54ddd41d9496c7`), Midday (`page:4758c441259e4b2d86e7d49174c766bf`), Mercury (`page:959fef28230b4a05a8112ae66730c9ea`) |
| **`R3` Precision Ops Workbench** | Crisp monochrome shell, hairline-divided panes (`nestedCardDepth <= 1`), tactile micro-ring triggers & popovers | Structured (`D4`), inline facet strip + slide-over detail inspector | Ramp (`page:afc880a278ed422c858395a9785d583b`), Attio (`page:f73e4f74639e472a8eb81c1757d74891`), Dub (`page:0c8a59f3c9b947d095e335036557ff79`) |
| **`R4–5` Dense Telemetry / Observability** | High-contrast architectural hairline grid, sharp `0–4px` cells, surgical semantic breach indicators | Compact (`D4–5`, `34–46%` ws), multi-channel `<canvas>` trace & ledger | Spiral (`page:aaa89096b73645088c5cfaf0fd6e258`), PostHog (`page:075293b02c6e4f57a4f931d3825e507a`), Sentry (`page:8eca28b7dc144fd490ab7dfc4feedecb`), Datadog (`page:5fcaf837fed24874a944c2f852b0e5ed`) |

## 3. Level-3 Structural & UX Mechanics (Kill Card Soup)
1. **Compact Sculptural Decision Header (No Marketing Hero):** Quiet `20–32px` view title (or `44–48px` weight-`400/500` `-0.035em` primary balance with `tabular-nums`, NEVER `> 48px` marketing H1!), tonal segmented range switcher, `⌘K` search trigger, and 1 calm obsidian/ink primary action (NEVER a screaming neon emerald pill!).
2. **Monolithic Edge-to-Edge Bespoke `<canvas>` Instrument (Kills 4-Card Row + Default BI Charts):** Render the primary time-series on a **high-DPI `<canvas>`** directly on the workspace sheet (`1.5px` crisp obsidian/titanium curve + `2px–4px` monochrome architectural ticks + `1px` vertical scrub crosshair live-updating the headline balance above!).
3. **Flat Architectural Strip + `4px` Hairline Allocation Track (Kills Icon-Box KPI Cards & 4-Color Donuts):** Place accounts/metrics in an open `1px`-hairline horizontal strip (`0` rounded card boxes, `0` tinted icon-in-squares, `0` drop shadows!) paired with a single `4px`-tall segmented monochrome allocation track + right-aligned `tabular-nums` figures.
4. **Ghost-First Ledger & Tactile Authorization Rail (`nestedCardDepth <= 1`):** Separate ledger and approval rail with a single `1px` hairline (`0` nested card-in-card boxes!). Keep table rows `40–48px` at `font-weight: 400`, `tabular-nums` amounts, `6px` semantic dot + muted word (no pastel pills!), ghost actions revealed on hover, and tactile **hold-to-authorize** or quiet micro-ring controls instead of bright 50%-width solid `✓ Approve` slabs.
5. **Complete Operational States & Tactile Materiality:** Structural `loading` skeletons, calm `empty` & `filtered-empty` reset states, `error` retry, `⌘K` command palette, slide-over detail drawer, and anodized matte card surfaces (zero glossy purple-gradient Visa cards!). Strip `data-seenry-*` before shipping.

## 4. 25-Pattern Chart & Data-Viz Grammar Matrix
Rule: build **bespoke hairline `<canvas>` / `<svg>` instruments** with **1 monochrome/brand ink + subtle tonal steps** (semantic red/amber/green strictly for breach/variance), `1–1.5px` curves, `2–4px` sharp vertical ticks, `4px` segmented allocation tracks, scrubbable crosshairs, and **zero chunky rounded-top BI bars (`>= 14px`) or multi-hue Tremor donuts**.

| # | Pattern | Analytical Job | Anti-Slop Rule |
| :-: | --- | --- | --- |
| 1 | **Hairline curve** | Continuous trend over uniform time | `1.25–1.5px` crisp `<canvas>`/`<svg>` path + pointer scrub crosshair; no blurry neon fills |
| 2 | **Multi-series line** | Compare `<= 4` series on one unit axis | Highlight 1 focus series; keep peers muted neutral hairlines |
| 3 | **Stepped line** | Discrete rate, quota, or tariff step changes | Never smooth-interpolate diagonals between discrete steps |
| 4 | **Area / range band** | Confidence interval, forecast band, min–max | Ultra-subtle `6–12%` monochrome fade under `1.5px` stroke; no neon gradients |
| 5 | **Sparkline** | Inline trend inside strip or table cell | `1.25px` stroke, omit axes, mark latest dot, align baselines |
| 6 | **Small multiples** | Compare `5–16` cohorts/regions cleanly | Shared Y-scale across every tile; beats spaghetti lines |
| 7 | **Architectural tick bar** | Discrete period totals or daily yield | `2–4px` sharp `0px`-radius monochrome vertical stems; ban `>= 14px` rounded-top BI bars |
| 8 | **Horizontal hairline bar** | Ranked categories with long labels | Sort descending; `3–6px` sharp stems, values right-aligned `tabular-nums` |
| 9 | **Grouped stem bar** | `2–3` sub-series per category (Actual vs Plan) | Max 3 stems per group; clear inter-group whitespace |
| 10 | **Segmented allocation track** | Part-to-whole composition (`<= 4` slices) | Single `4px`-tall horizontal hairline bar (`gap: 2px`) + tabular legend; replaces clunky donuts |
| 11 | **100% normalized bar** | Share shift over time regardless of volume | Pair with exact total readout so magnitude stays visible |
| 12 | **Diverging / variance bar** | Net cashflow, over/under budget, +/- delta | Anchor explicit `0` hairline spine; 2 quiet poles only |
| 13 | **Bullet chart** | Actual vs target + qualitative range bands | Compact hairline replacement for bloated radial gauges |
| 14 | **Waterfall / span trace** | Additive bridge or request latency breakdown | `2px` monochrome baseline spans + 1 surgical fault accent |
| 15 | **Lollipop / dot plot** | High-ink-ratio ranked comparison | `1px` stem + `4px` crisp endpoint dot reduces bar ink clutter |
| 16 | **Scatter / latency field** | Distribution & tail correlation across samples | High-DPI `<canvas>` particle/trajectory field; cap alpha at `0.7` |
| 17 | **Matrix heatmap** | Intensity across 2 dimensions (day × hour, FX) | Single perceptual OKLCH lightness ramp + numeric legend |
| 18 | **Calendar grid** | Daily cadence, uptime, or commit density | 5 quantized tonal steps; exact date scrub readout |
| 19 | **Histogram** | Latency/amount distribution & tail skew | Contiguous `0px`-radius bins; mark p50 / p95 / p99 hairline rules |
| 20 | **Box / whisker plot** | Median, IQR, and outlier spread across groups | Show sample size `n=` alongside each group |
| 21 | **Funnel / stage track** | Sequential drop-off conversion rates | Hairline proportional bars + step-to-step `%` delta |
| 22 | **Cohort retention table** | Longitudinal retention (`M0..M12`) | Tonal single-hue cell fill + `>= 4.5:1` tabular `%` |
| 23 | **Sankey / flow diagram** | Multi-stage budget, traffic, or fund routing | Keep `<= 4` columns; highlight linked path on hover |
| 24 | **Treemap** | Hierarchical share of `>= 8` weighted parts | `1px` crisp cell seams; show value + label only when legible |
| 25 | **Slopegraph / bounded arc** | Before→After rank shift or single `%` metric | Ban multi-slice rainbow pies & 4-color Tremor donuts unconditionally |

## 2b. Workspace Shell Architecture Matrix

| Shell Architecture | When to Use | Spatial Grammar |
| --- | --- | --- |
| **Slim Quiet Rail + Monolithic Sheet** *(ElevenLabs / Linear / Midday)* | Corporate treasury, fintech, multi-view workspaces | `216–232px` `#fafafa`/`#0a0a0b` rail + single unified `#ffffff`/`#0f0f11` sheet (`0` outer card wrapper!) + edge-to-edge `<canvas>` curve + flat hairline strip + split ledger |
| **Top-Tab Analytical Workbench** *(Dub / PostHog / Vercel)* | Analytics, observability, attribution, usage billing | Single-row horizontal tab bar + date/filter toolbar + hairline signal grid + sortable drilldown table |
| **Master-Detail Split Canvas** *(Attio / Clay / Linear)* | CRM, triage queues, inbox, approval workflows | Persistent filterable queue left + `1px` hairline divider + full contextual inspector right (`nestedCardDepth <= 1`) |

## 5. Ergonomic Floors & Zero Tier-3 Template Clichés (`DASHBOARD_MARKETING_SLOP`)
- **Floors:** Whitespace `36–52%` (`D4–5`), H1 `20–36px` (`<= 48px` balance figure; NEVER a marketing hero!), `>= 75%` of UI text at `400–500` (`0` weight-600/700 obesity across labels/tables/KPIs!), `<= 2–3` structural radii, `0` resting card drop shadows, `nestedCardDepth <= 1`, `>= 6` functional interactive instruments (nav, tabs, search/filter, table, scrubbable canvas/chart, overlay/drawer, command palette — NEVER pad with cards or badges!), `0ms` keyboard/filter transitions, `0px` phone overflow.
- **Kill:** 4-up tinted icon-in-square KPI cards (`TIER3_ICON_BOX_BENTO`), card-inside-card approval boxes (`CARD_SOUP_NESTING`), repeated solid green `✓ Approve` slabs (`REPEATED_ROW_ACTION_SLAB`), 4-color Tremor donuts & fat rounded ECharts bars (`CHUNKY_BI_CHART`), glossy purple-gradient Visa cards, `> 4` radii (`RADIUS_SPRAWL`), and recycled personas (`Maya Chen`, `David Okafor` — `LLM_PERSONA_CLICHE`).

## 5b. Quiet Utility Specification (`ELEVENLABS_CLASS_SPEC` — Default Light/Dark Reference)

```css
/* ELEVENLABS_CLASS_SPEC — Zero Resting Card Shadows, 0.065α Hairlines, 400/500 Weight Ceiling */
:root {
  --ui-bg: #fafafa; --ui-surface: #ffffff; --ui-surface-subtle: #f5f5f5;
  --ui-surface-hover: rgba(0, 0, 0, 0.03); --ui-surface-active: rgba(0, 0, 0, 0.055);
  --ui-ink: #09090b; --ui-ink-secondary: #52525b; --ui-ink-muted: #6e6e76;
  --ui-border-subtle: rgba(9, 9, 11, 0.05); --ui-border: rgba(9, 9, 11, 0.065); --ui-border-strong: rgba(9, 9, 11, 0.12);
  --ui-ring-control: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 1px rgba(0, 0, 0, 0.03);
  --ui-ring-popover: 0 0 0 1px rgba(0, 0, 0, 0.06), 0 8px 24px -8px rgba(0, 0, 0, 0.08);
  --ui-radius-panel: 10px; --ui-radius-control: 8px; --ui-radius-item: 6px;
}
[data-theme="dark"], .dark {
  --ui-bg: #0a0a0b; --ui-surface: #0f0f11; --ui-surface-subtle: #18181b;
  --ui-surface-hover: rgba(255, 255, 255, 0.04); --ui-surface-active: rgba(255, 255, 255, 0.07);
  --ui-ink: #fafafa; --ui-ink-secondary: #a1a1aa; --ui-ink-muted: #8b8b93;
  --ui-border-subtle: rgba(255, 255, 255, 0.055); --ui-border: rgba(255, 255, 255, 0.075); --ui-border-strong: rgba(255, 255, 255, 0.12);
  --ui-ring-control: 0 0 0 1px rgba(255, 255, 255, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  --ui-ring-popover: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 12px 32px -12px rgba(0, 0, 0, 0.65);
}
```

## 6. Verified Live Seenry Reference Anchors
- **ElevenLabs / Linear / Midday / Mercury:** `ELEVENLABS_CLASS_SPEC` · `page:51936621b48340b3af54ddd41d9496c7` (`design:5166c2848788fda700f09eba3451c1f6`) · `page:4758c441259e4b2d86e7d49174c766bf` · `page:959fef28230b4a05a8112ae66730c9ea`.
- **Ramp / Attio / Dub / Spiral:** `page:afc880a278ed422c858395a9785d583b` · `page:f73e4f74639e472a8eb81c1757d74891` (`design:7cb9f930cf272947583c79bc1df60ad1`) · `page:0c8a59f3c9b947d095e335036557ff79` · `page:aaa89096b73645088c5cfaf0fd6e258`.
- **PostHog / Visitors / Sentry / Datadog:** `page:075293b02c6e4f57a4f931d3825e507a` · `page:d66dde9668d34a2b81fb8e201aa12bf0` · `page:8eca28b7dc144fd490ab7dfc4feedecb` · `page:5fcaf837fed24874a944c2f852b0e5ed`.
- **Verify:** `node scripts/detect.mjs <src> --archetype dashboard` + `node scripts/measure.mjs <url> --archetype dashboard --app --probe`.
