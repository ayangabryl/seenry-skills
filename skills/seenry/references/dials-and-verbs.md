# Creative Calibration Dials & 14 Surgical Steering Verbs

Seenry v4.1 ends single-aesthetic monoculture. Before writing code, resolve **5 brief-calibrated dials** (simple OR rich depending on the project), and use **14 surgical steering verbs** for precise single-axis direction backed by real Seenry references, static detection, and live Playwright measurement.

## The 5 Brief-Calibrated Creative Dials

| Dial | Scale | Anchors (Simple ↔ Rich) | Concrete Code & Review Effect |
| --- | :---: | --- | --- |
| **`RICHNESS`** | `1–5` | `1` Ascetic (RXK, Are.na) · `2` Calm Editorial (Midday, Linear) · `3` Balanced Studio (Clerk, Voy, Polestar) · `4` Rich Tactile (Stripe, Apple, MasterClass) · `5` Expressive Maximal (Figma, PostHog, Bragg, Memphis) | `1–2`: `0` shadows, `0–1` accent, `<= 2` radii. `3`: `<= 2` elevated interactive stages, `1–2` accents. `4–5`: up to `4` subtle layered surfaces, `2` disciplined brand hues or pigment ground — **never** AI slop at any level! |
| **`DENSITY`** | `1–5` | `1` Gallery Void (`66–85%` ws) · `2` Airy Editorial (`54–70%` ws) · `3` Structured Product (`48–62%` ws) · `4` Operator Dense (`38–52%` ws) · `5` Telemetry Compact (`32–44%` ws) | Sets whitespace floor, table row height (`32–44px` at `4–5`), and viewport-1 data budget in `execution_bar.mjs`, `measure.mjs`, and MCP `craft-review.js`. |
| **`VARIANCE`** | `1–5` | `1` Strict symmetric grid (Pricing, Checkout) · `2` Disciplined columnar (Dashboard, Docs) · `3` Balanced cadence (Landing, VSL, E-Com) · `4–5` Asymmetric plate walls & radical scale breaks (Studio) | Controls section skeleton diversity and grid tension. Adjacent sections never repeat identical column counts when `VARIANCE >= 3`. |
| **`MOTION`** | `0–4` | `0` Still (`0ms`, high-freq keyboard) · `1` Tactile Micro (`80–160ms` press/tabs) · `2` Measured Studio (1 signature reveal) · `3` Choreographed (shared-element/scroll-paced) · `4` Kinetic Signature | Sets `seenry-motion` frequency gate and `MOTION.md` scope. `100+/day` actions stay `0ms` and `prefers-reduced-motion` is mandatory at every level. |
| **`POLARITY`** | enum | `light` (`crisp-white #fff`, `cool-stone #f1f2f4`, `lab-white #fbfcfd`, or earned `warm-paper #f5f4f0`) · `dark` (matte obsidian `#0a0a0b–#181818`) · `dual-adaptive` (verified L+D parity) · `pigment-ground` (mineral/brand field: DAIKUHARA, Bragg, Wise) | Drives OKLCH token synthesis and kills cream+terracotta monoculture (`0/25` real studios). |

### Outer Chrome & Separation Discipline
- **Rotate outer chrome across 8 real studio patterns** — never clone `[wordmark | center nav | Darkroom + CTA]` + `[3-col footer + lowercase wordmark + coords]` across unrelated prompts: (1) Floating center pill bar, (2) Floating bottom dock, (3) 3-point utility edge (`Menu | Brand | Action`), (4) Exposed inline filter/index strip, (5) Left vertical spine/margin rail, (6) Minimal off-center text nav (no CTA button), (7) App-shell split sidebar, (8) Monumental masthead header.
- **Separation ladder (strict order):** Whitespace (`80–144px`) → Scale/Alignment → Borderless tonal shift → Earned `1px` hairline (max `2–4` seams on expressive pages). Zero standalone underlines on hero CTAs, buttons, headings, or nav links.

### Precedence Order
1. Explicit brief & user dial instructions (*"dense ops console"*, *"dark cinematic VSL"*, *"vibrant DTC store"*)
2. Existing project tokens & saved project corrections
3. User Taste Profile (`sync.mjs taste` / Seenry MCP)
4. Archetype defaults ([mechanics/index.md](mechanics/index.md))
5. Measured CSS from matched Seenry catalog anchors

### Tagging the Build
Declare the resolved contract directly on `<html>`:
```html
<html lang="en" data-seenry-archetype="dashboard" data-seenry-richness="2" data-seenry-density="4" data-seenry-variance="2" data-seenry-motion="1">
```
`detect.mjs`, `measure.mjs`, `execution_bar.mjs`, and `review_board.mjs` read these attributes automatically so dashboards are never penalized for gallery rules and rich DTC stores are never flattened into plain monochrome.

---

## The 14 Surgical Studio Steering Verbs

Every verb maps to a deterministic execution path — ground changes in real Seenry references and scripts, never vague adjectives.

| Group | Verb | Trigger Phrases | Exact Execution Path |
| --- | --- | --- | --- |
| **Direction** | **`direct`** | *"design a…"*, *"build a VSL / dashboard / store"* | Run `node scripts/start.mjs "<brief>"`, load 1 matching `references/mechanics/<archetype>.md`, call MCP `design_direction`, write `.seenry/studio-brief.md` (Archetype, Dials, Cliché Cut, Concept, Palette/Type Origin), build in stack, verify via `detect.mjs` + `measure.mjs --probe`. |
| **Explore** | **`options`** | *"show options"*, *"compare 2–3 directions"* | Run `node scripts/start.mjs --options "<brief>"`, create 2–3 structurally divergent sketches on **Canvas v2 MCP** (`seenry-canvas`) or local canvas, wait for human pick, extend winner in project code. |
| **Amplitude** | **`bolder`** | *"bolder"*, *"too bland"*, *"more presence"*, *"richer"* | Raise `RICHNESS`/`VARIANCE` +1–2 steps using verified `R4–5` Seenry anchors (`borrow_references` / `get_level_bar`): monumental type contrast, art-directed imagery, live specimen, or committed pigment ground — never gradient/badge slop. |
| **Amplitude** | **`quieter`** | *"quieter"*, *"calmer"*, *"tone it down"*, *"more restraint"* | Lower `RICHNESS` −1–2 steps toward `R1–2` anchors (RXK, Midday, Linear): mute secondary accents, flatten elevation to `1px` rules and space, reduce motion to `M1`. |
| **Amplitude** | **`distill`** | *"simplify"*, *"too busy"*, *"declutter"*, *"clean it up"* | Load `seenry-subtract`; delete decorative wrappers, redundant badges, repeated microcopy, hover lifts, and low-value animations while keeping 100% of working utility and archetype conversion beats. |
| **Amplitude** | **`unslop`** | *"looks AI-made"*, *"remove the slop"*, *"generic"* | Run `node scripts/detect.mjs <src> --archetype <id>` + [unslop.md](unslop.md) 5-step teardown; strip all 6 slop layers (skeleton, type, surface, imagery, copy, motion) and rebuild around 1 archetype-authentic concept + 3 live Seenry refs. |
| **Craft** | **`typeset`** | *"fix the type"*, *"typography"*, *"fonts feel weak"* | Load `seenry-identity` + `seenry-craft` typography rules; swap untuned `Inter`/system-ui for self-hosted OFL/foundry pairing, tune bimodal scale (or `1.0×` monoscale), negative display tracking, leading, `<= 72ch` measure, and `tabular-nums`. |
| **Craft** | **`arrange`** | *"layout"*, *"spacing"*, *"rhythm"*, *"feels cramped"* | Load `seenry-craft` layout rules; strip redundant `border-top`/`border-bottom` section rules, `nestedBorderDepth >= 2`, and standalone CTA underlines; replace with `80–144px` vertical rhythm, borderless tonal bands, CSS subgrid baselines, and verified `1440 / 1024 / 390` reflow. |
| **Craft** | **`colorize`** | *"palette"*, *"colors"*, *"dark mode"*, *"contrast"* | Load `seenry-identity` OKLCH ramp rules; eliminate Tailwind default blue/purple gradients, lock `POLARITY` (light paper, matte `#121212–#181818` dark, or pigment ground), verify WCAG AA+ contrast in both modes via `measure.mjs --themes light,dark`. |
| **Craft** | **`clarify`** | *"copy"*, *"messaging"*, *"fix the funnel/UX words"* | Replace every AI buzzword (*Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one*) and fake urgency phrase with concrete audience, mechanism, provenance, and clear next-step labels. |
| **Craft** | **`animate`** | *"animate"*, *"motion"*, *"transitions"*, *"feels flat"* | Load `seenry-motion` + MCP `search_motion_analysis`; apply frequency gate (`0ms` for 100+/day), match `MOTION` dial with 1 signature moment, composite-only properties, `prefers-reduced-motion`, emit `MOTION.md`, score via `motion_score.mjs`. |
| **Ship** | **`critique`** | *"critique"*, *"review this"*, *"what's wrong?"* | Load `seenry-review` + matching `mechanics/<archetype>.md`; run `detect.mjs` + `measure.mjs --probe` + `design_review`; inspect screenshots against 2 live Seenry category leaders; return ranked High/Med/Low table with smallest fixes. |
| **Ship** | **`harden`** | *"stress test"*, *"edge cases"*, *"break it"*, *"a11y"* | Load `seenry-break`; test worst-case data (long names, unbroken URLs, 0/1/1000 rows, missing media, RTL, `320px`, `200%` zoom, keyboard-only Tab probe) and verify loading/empty/filtered-empty/error/offline recovery states. |
| **Ship** | **`polish`** | *"polish"*, *"final pass"*, *"ready to ship"* | Load `seenry-craft`; enforce concentric radii, optical alignment, focus-visible rings, `:active` `0.97` press, zero raw hexes, zero `transition: all`; run `detect.mjs`, `measure.mjs --probe`, and `design_md.mjs --check` to confirm zero drift. |
