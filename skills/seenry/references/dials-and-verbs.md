# 5 Explicit Taste Dials & 14 Surgical Steering Verbs (Seenry v7.0)

Seenry v7.0 ends both generic SaaS templates AND single-aesthetic monochrome/vermilion monoculture. Before writing code, resolve **5 explicit Taste Dials** calibrated to the brief, archetype, and [12 Studio Lineages](studio-lineages.md), and use **14 surgical steering verbs** for precise single-axis direction backed by live Seenry MCP references, static CI detection, and Playwright probing.

## The 5 Explicit Taste Dials

| Taste Dial | Scale | Anchors (`1` ↔ `5`) | Concrete Code, Palette & Review Effect |
| --- | :---: | --- | --- |
| **`VARIANCE`** | `1–5` | `1` Strict symmetric ledger (`Pricing`, `Docs`) · `2` Disciplined columnar (`CRM`, `Dashboard`) · `3` Balanced asymmetric cadence (`Landing`, `VSL`, `Mobile`) · `4` Editorial spread contrast (`Marketing`) · `5` Radical plate wall & scale breaks (`Studio`) | Controls `minSectionGrammarVariance`, column ratio diversity, and hero architecture rotation. Adjacent sections never repeat identical column counts when `VARIANCE >= 3`. |
| **`WARMTH`** | `1–5` | `1` Cool clinical lab / matte obsidian (`Linear`, `Vercel`) · `2` Crisp neutral paper (`Stripe`, `Attio`) · `3` Sunlit linen & natural tones (`Folk`, `Granola`, `Amie`) · `4` Rich editorial pigments & human warmth (`Otherkind`, `Daylight`, `Airbnb`) · `5` Lush tactile atelier / bold cultural pigment (`Aesop`, `Bragg`, `Bang & Olufsen`) | Replaces the monochrome/vermilion reflex! Sets chromatic temperature, surface tint, human portrait/entity presence floor, and warm spoken copy (blocks cold telemetry prose when `WARMTH >= 3`). |
| **`ART_DIRECTION`** *(alias: `RICHNESS`)* | `1–5` | `1` Pure typographic / monoscale (`Are.na`, `Docs`) · `2` Clean product UI + hairline instruments (`Dashboard`, `Pricing`) · `3` Product UI + curated avatars/spot art (`CRM`, `SaaS Landing`) · `4` Editorial photography / tactile 3D / cinema stage (`VSL`, `Mobile`, `E-Com`) · `5` Campaign-grade sculptural art direction (`Marketing`, `Otherkind`, `Apple`) | Controls `minRealMediaPlates`, unlocks `ART_DIRECTION_DEFICIT` at `>= 4`, and forbids procedural `<canvas>` crutches from substituting for real commissioned photography/3D/editorial art. |
| **`DENSITY`** | `1–5` | `1` Gallery void (`66–82%` ws) · `2` Airy editorial (`54–68%` ws) · `3` Structured product (`46–60%` ws) · `4` Operator / CRM workspace (`36–48%` ws, `36–44px` rows) · `5` Telemetry dense (`30–42%` ws) | Sets whitespace floor, table/kanban row height, and viewport-1 word/data budget in `execution_bar.mjs`, `measure.mjs`, and MCP `design_review`. |
| **`MOTION`** | `0–4` | `0` Still (`0ms`, 100+/day actions) · `1` Tactile micro (`80–160ms` press/tabs/drawer) · `2` Measured studio (1 signature reveal) · `3` Choreographed (spring sheets, kanban drag, scroll story) · `4` Kinetic signature (campaign film/poster motion) | Drives `seenry-motion` frequency gate, `MOTION.md` scope, composite-only GPU enforcement, and native `expo-haptics` / spring-sheet physics. `prefers-reduced-motion` is mandatory at every level. |

> **Polarity (`POLARITY`):** Alongside the 5 Taste Dials, commit to one surface polarity: `light` (sunlit plaster, alabaster, chalk linen, crisp white), `dark` (true matte obsidian `#0A0A0C–#141416`, warm cinema charcoal `#111010`), `dual-adaptive` (verified L+D parity), or `pigment-ground` (celadon-moss `#929482`, Wise green, Bragg sunburst, lacquered forest — `0` gradients). Legacy `RICHNESS` maps 1:1 to `ART_DIRECTION`.

### Outer Chrome & Separation Discipline
- **Rotate outer chrome across 8 real studio patterns** — never clone `[wordmark | center nav | Darkroom + CTA]` + `[3-col footer + font colophon + coords]` across unrelated prompts: (1) Floating center pill bar, (2) Floating bottom dock / iOS 26 capsule bar, (3) 3-point utility edge (`Menu | Brand | Action`), (4) Exposed inline filter/index strip, (5) Left vertical spine/margin rail, (6) Minimal off-center text nav (no CTA button), (7) App-shell split workspace rail, (8) Monumental masthead header.
- **Separation ladder (strict order):** Whitespace (`80–144px`) → Scale/Alignment → Borderless tonal shift → Earned `1px` hairline (`<= 0.10α`). Zero standalone underlines on hero CTAs, buttons, headings, or nav links.

### Precedence Order
1. Explicit brief & user dial instructions (*"warm sunlit Otherkind campaign"*, *"Attio-style CRM"*, *"dark FinOps console"*)
2. Existing project tokens & saved project corrections
3. User Taste Profile (`sync.mjs taste` / Seenry MCP)
4. Archetype defaults ([mechanics/index.md](mechanics/index.md))
5. Measured CSS from matched Seenry catalog anchors

### Recording the Contract (Zero `data-seenry-*` Leaks in Production HTML)
Record the resolved archetype, studio lineage, art-direction mode, and 5 Taste Dials in **`.seenry/studio-brief.md`** — **NEVER** leave `data-seenry-*` attributes in shipped production HTML (banned in [bans.md](bans.md)). Pass the resolved contract directly via CLI flags during verification:

```sh
node scripts/detect.mjs <src> --archetype <id> --lineage <studioLineage>
node scripts/measure.mjs <url> --archetype <id> --probe
```

---

## The 14 Surgical Studio Steering Verbs

Every verb maps to a deterministic execution path — ground changes in real Seenry references and scripts, never vague adjectives.

| Group | Verb | Trigger Phrases | Exact Execution Path |
| --- | --- | --- | --- |
| **Direction** | **`direct`** | *"design a…"*, *"build a CRM / campaign / VSL / app"* | Run `node scripts/start.mjs "<brief>"`, load 1 matching `references/mechanics/<archetype>.md` + 1 of 12 lineages, call MCP `design_direction` with 5 Taste Dials, write `.seenry/studio-brief.md`, build in stack, verify via `detect.mjs` + `measure.mjs --probe`. |
| **Explore** | **`options`** | *"show options"*, *"compare 2–3 directions"* | Run `node scripts/start.mjs --options "<brief>"`, create 2–3 structurally divergent directions on **Canvas v2 MCP** (`seenry-canvas`) or local canvas, wait for human pick, extend winner in project code. |
| **Amplitude** | **`bolder`** | *"bolder"*, *"too bland"*, *"more presence"*, *"richer"* | Raise `ART_DIRECTION`/`WARMTH`/`VARIANCE` +1–2 steps using verified `4–5` Seenry anchors (`borrow_references` / `get_level_bar`): commissioned photography/3D, chromatic courage, monumental type tension — never gradient/badge slop or procedural `<canvas>` waves. |
| **Amplitude** | **`quieter`** | *"quieter"*, *"calmer"*, *"tone it down"*, *"more restraint"* | Lower `ART_DIRECTION`/`VARIANCE` −1–2 steps toward `1–2` anchors (RXK, Midday, Linear): mute secondary accents, flatten elevation to `1px` rules and space, reduce motion to `M1`. |
| **Amplitude** | **`distill`** | *"simplify"*, *"too busy"*, *"declutter"*, *"clean it up"* | Load `seenry-subtract`; delete decorative wrappers, redundant badges, telemetry/coordinate garnish, hover lifts, and low-value animations while keeping 100% of working utility and archetype conversion beats. |
| **Amplitude** | **`unslop`** | *"looks AI-made"*, *"remove the slop"*, *"generic"* | Run `node scripts/detect.mjs <src> --archetype <id>` + [unslop.md](unslop.md) 5-step teardown; strip Tier-1/2/3/4 slop (including bone+vermilion spec-sheet cosplay and `<canvas>` crutches) and rebuild via 1 of 12 [Studio Lineages](studio-lineages.md). |
| **Craft** | **`typeset`** | *"fix the type"*, *"typography"*, *"fonts feel weak"* | Load `seenry-identity` + `seenry-craft` typography rules; swap untuned `Inter`/system-ui for self-hosted OFL/foundry pairing, tune bimodal scale (or `1.0×` monoscale), negative display tracking, leading, `<= 72ch` measure, and `tabular-nums`. |
| **Craft** | **`arrange`** | *"layout"*, *"spacing"*, *"rhythm"*, *"feels cramped"* | Load `seenry-craft` layout rules; strip redundant `border-top`/`border-bottom` section rules, `nestedBorderDepth >= 2`, and standalone CTA underlines; replace with `80–144px` vertical rhythm, borderless tonal bands, asymmetric spreads, and verified `1440 / 1024 / 390` reflow. |
| **Craft** | **`colorize`** | *"palette"*, *"colors"*, *"dark mode"*, *"contrast"* | Load `seenry-identity` OKLCH ramp rules; calibrate `WARMTH (1–5)` and `POLARITY`, ban `#F5F4F0 + #E8491D` autopilot & default Tailwind blue/purple gradients, verify WCAG AA+ contrast in both modes via `measure.mjs --themes light,dark`. |
| **Craft** | **`clarify`** | *"copy"*, *"messaging"*, *"fix the funnel/UX words"* | Replace every AI buzzword (*Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one*), regulatory/telemetry cosplay (`LAT`, `EPOCH`, `Plate 02`), DACH persona cliché, and fake urgency phrase with warm human brand voice and verifiable proof. |
| **Craft** | **`animate`** | *"animate"*, *"motion"*, *"transitions"*, *"feels flat"* | Load `seenry-motion` + MCP `search_motion_analysis`; apply frequency gate (`0ms` for 100+/day), match `MOTION` dial with 1 signature moment, composite-only properties, `prefers-reduced-motion`, emit `MOTION.md`, score via `motion_score.mjs`. |
| **Ship** | **`critique`** | *"critique"*, *"review this"*, *"what's wrong?"* | Load `seenry-review` + matching `mechanics/<archetype>.md`; run `detect.mjs` + `measure.mjs --probe` + `design_review`; run the 2-Second First-Glance Human Taste Test against 2 live Seenry leaders; return ranked High/Med/Low table with smallest fixes. |
| **Ship** | **`harden`** | *"stress test"*, *"edge cases"*, *"break it"*, *"a11y"* | Load `seenry-break`; test worst-case data (1,000 CRM deals, long names, unbroken URLs, missing media, RTL, `320px`, Dynamic Type XXL, keyboard-only Tab probe) and verify loading/empty/filtered-empty/error/offline recovery states. |
| **Ship** | **`polish`** | *"polish"*, *"final pass"*, *"ready to ship"* | Load `seenry-craft`; enforce concentric radii, optical alignment, focus-visible rings, `:active` `0.97` press, zero raw hexes, zero `data-seenry-*` leaks, zero `transition: all`; run `detect.mjs`, `measure.mjs --probe`, and `design_md.mjs --check`. |
