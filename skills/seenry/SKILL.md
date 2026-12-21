---
name: seenry
description: "Designs and builds studio-grade pages, sites, CRMs, dashboards and campaigns from brief to checked build, held to studio references with zero AI slop. Use when the person mentions Seenry or asks for a design, redesign, 'make it look better', 'generic/AI-made', 'like <site>' or 'at <designer>'s level'; routes to Seenry skills. Not for native mobile (seenry-apps), product films (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.0.0"
---

# Seenry

Build directly in the project's stack (React, Astro, Next.js, Vite, Tailwind, SwiftUI), held to Top-10 studio craft with zero AI slop. Use Canvas only when alternatives are requested or rules require it. Run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its discipline, never the page.

## The 5-Stage Studio Creative Direction Loop

1. **Diagnose archetype, lineage & pixels.** Run `node scripts/start.mjs "<brief>"`, pick **1 of 12 [Lineages](references/studio-lineages.md)** + 1 of 10 [playbooks](references/mechanics/index.md) ([CRM](references/mechanics/crm.md), [Marketing](references/mechanics/marketing.md)) + **5 Taste Dials** ([dials](references/dials-and-verbs.md)). Call MCP (`design_direction`, `get_level_bar`, `get_design_kit` — [routing](references/mcp-routing.md)), open **3 full-size refs**, write `.seenry/studio-brief.md`.
2. **Design system & Positive Art Direction.** Pick OFL/foundry fonts (`seenry-identity`, `>=75%` at `300–500`), living palette (ban `#F5F4F0+#E8491D` unless hardware), **`0` resting shadows**, `<=2–3` radii, `0–1` nesting, bespoke wordmark/SVG, real media (`seenry-assets`, zero-photo poster in [Iconic Direction](references/iconic-direction.md), or Bayer/dither `<canvas>` toy in [Otherkind Craft](references/otherkind-craft.md)).
3. **Concept, toy & anti-slop.** On brand/landing/editorial surfaces, pick 1 of 6 Cultural Concepts + 1 `signatureCraftToy` + 1 of 6 Closing Grammars + founder copy ([Otherkind Craft](references/otherkind-craft.md), [Iconic Direction](references/iconic-direction.md))—never clone one form+colophon spine (`18–28px` CRM/dashboard). Refuse Tier-3/Tier-4 tells (hero pill, macOS dots, icon boxes, badge soup, `TIER4_SPEC_SHEET_SLOP`, `LAT`/`EPOCH`, gray CRM tables, `Maya Chen`/`Hendrik Vermeer`). Strip `data-seenry-*`.
4. **Motion & states.** Follow `seenry-motion`'s frequency gate (`0ms` frequent actions), focus motion in 1–2 moments, keep chrome still (`prefers-reduced-motion`, focus rings, press `0.97`, loading/empty/error).
5. **CI + visual + probe loop (<=3 rounds).** Run `detect.mjs <src> --archetype <id>`, pass the **2-Second Human Taste & Squint Test** (`1440`/`1024`/`390` L+D), run `measure.mjs <url> --archetype <id> --probe` / `check.mjs` + `design_review`, check `DESIGN.md` (`design_md.mjs`).

**Lazy-Prompt Expansion Law ([Brief Expansion](references/brief-expansion.md)):** Under-specified prompt (`< 25` words)? Expand into a grounded studio identity without setup questions: ban cliché brand names (`Nova/Apex/Aura/SkyJet/AeroFlow`, `AI_SLOP_BRAND_NAME`), commit to 1 of 18 industry worlds, invent 1 domain-native interactive centerpiece, commission 2 photo plates, and hold Shot-1 UX-Science laws.

## Shot-1 UX-Science Laws ([UX Science](references/ux-science.md))

- **Hick & Von Restorff:** `<=6` nav links (`<=3` VSL, `3–5` mobile tabs); `1` solid primary CTA + `<=1` quiet secondary above fold; `<=3` pricing tiers; `3–5` points/card. On phones (`<=640px`), fold `>=3` nav links into `Menu` drawer (`<=3` top-bar items); `0` numbered `01 · / 01 /` eyebrows.
- **Fitts & WCAG 2.2:** `>=44×44px` mobile targets (`>=8px` gap) at `<=480px` on all archetypes; desktop CTA `>=44px`, controls `>=24×24px`; `3:1` rims & `:focus-visible`.
- **Baymard Forms:** Top-aligned `<label for>` per input (never placeholder-only), single-column, `<=8` fields, on-blur errors, upfront pricing & risk-reversal near CTA.
- **Bringhurst, Gestalt & Doherty:** `<p>` `max-width: 65ch`, `1.45–1.65` leading; section gap `>=2×` card padding; explicit `<img>` size/`aspect-ratio` (CLS≈0); composite motion + `prefers-reduced-motion`.

## Route & 14 Surgical Steering Verbs

| Request / verb | Do |
| --- | --- |
| **`direct`** · **`options`** | 5-Stage Loop in code · Options Mode (`start.mjs --options`) |
| **`bolder`** · **`quieter`** · **`distill`** | Shift dials via anchors, or cut via `seenry-subtract` ([dials](references/dials-and-verbs.md)) |
| **`unslop`** ("generic/AI") | `detect.mjs` + [unslop](references/unslop.md), rebuild via 1 of 12 [Lineages](references/studio-lineages.md) |
| **`typeset`** · **`arrange`** · **`colorize`** | Single-axis tuning via `seenry-identity` + `seenry-craft` |
| **`clarify`** · **`animate`** | Human editorial voice · `seenry-motion` + `MOTION.md` |
| **`critique`** · **`harden`** · **`polish`** | `seenry-review` · `seenry-break` · `measure.mjs --probe` + `design_md.mjs --check` |
| Existing · "like X" · "at level" | [Existing](references/existing-project.md) · [Named site](references/named-site.md) · [Level](references/level-reference.md) |

## Options mode (only when alternatives are requested)

First sketches are on the canvas within 5 minutes; no step loops more than twice. Prefer Canvas v2 MCP (`seenry-canvas`); else `<canvas>` is `node ../seenry-canvas/scripts/canvas.mjs`, `<image>` is `node scripts/image.mjs`.

| # | Do | Run | Leaves |
| --- | --- | --- | --- |
| 1 | **Brief.** Audience, job, content, constraints, fictional flag | `<canvas> init` | `.seenry/brief.md` |
| 2 | **References.** 3 studio refs full size ([level bar](references/level-bar.md)) | Seenry MCP `get_level_bar` | `.seenry/canvas/refs/` |
| 3 | **Ideas.** 1 distinct `seenry-idea` per direction | (write them) | `seenry-idea` meta |
| 4 | **Images.** Supplied media or art-directed batch | `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/` |
| 5 | **Sketches.** 2–3 distinct first screens, real type & copy | `<canvas> verify` | `02-home.options/*.html` |
| 6 | **Pick.** Show side by side; never pick for a present person | `<canvas> open`, `<canvas> wait`, `<canvas> round "<pick>"` | Approved sketch |
| 7 | **Extend.** Extend pick only (in project code if present) | `<canvas> verify` (canvas only) | Full page |
| 8 | **Build.** Match pick in [stack](references/stack.md); write `MOTION.md` | `<canvas> compare <sketch> <url>` | Page, `MOTION.md` |
| 9 | **Check.** Fix blockers, recheck once | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Check output |

Pass `--studio` on `verify`/`check.mjs` for teardown, pair judge & critic ([execution bar](references/execution-bar.md)). Unattended: `verify --judge`, `round --unattended`.

## Hard rules (Studio Laws)

1. **Kill templates first.** Refuse v0 templates & Tier-4 spec sheets via 1 of 12 [Lineages](references/studio-lineages.md).
2. **One artifact, hero to footer.** Carry one organizing principle & chromatic world across type, grid, media and motion.
3. **References give principles; product gives design.** Never copy one source wholesale unless replicating.
4. **Positive Art Direction.** Ship photography, 3D, illustration, flat UI, or a Bayer/dither craft toy—never wave `<canvas>` crutches or OS chrome.
5. **Architectural restraint.** `0–1` nesting, `<=2–3` radii, `0` resting shadows, `<=0.24α` rims, `>=75%` weights `<=500`, zero `data-seenry-*`.
6. **Human voice, true proof.** Zero buzzwords, fake scarcity, coordinate/plate cosplay, colophons, `AI_SLOP_BRAND_NAME`, or LLM/DACH personas.
7. **Everything works.** Wire or delete every control, link, shortcut and state.
8. **Patch, never regenerate.** Fix faults surgically; never rewrite approved screens.
9. **Never ship the [bans](references/bans.md).** Keep studio idioms (`11–12.5px` mono indices, `>80px` mastheads, `1px` ledgers) distinct from slop.
10. **Verify pixels, never self-score.** Quote `detect.mjs`, `measure.mjs --probe` & `design_review` at 1440/1024/390 L+D.

## Which skill, and what comes next

| Need | Skill → Next |
| --- | --- |
| Fonts, palette, brand; mockups | `seenry-identity` (`tokens.css`); `seenry-canvas` (`HANDOFF.md`) → Build |
| Photos/icons/fonts; libraries | `seenry-assets`; `seenry-libraries` (`Stack:` line) → Build |
| Polish, spacing, states | `seenry-craft` (tokens) → `seenry-break` |
| Motion, gestures, transitions | `seenry-motion` (`MOTION.md`, score) → `seenry-review` |
| Critique/a11y; edge data; simplify | `seenry-review`; `seenry-break`; `seenry-subtract` → Fix / Review |
| Whole-app audit; mobile; film | `seenry-audit` (`plans/`); `seenry-apps`; `seenry-video` → Review |

Companions: [companions](references/companions.md).

## Report

```
Held to:     3 studied refs (IDs/URLs + principle from each)
Lineage:     <studioLineage> · Archetype: <id> · Dials: Var/Warm/Art/Den/Mot · Polarity
Tokens:      font pairing, scale ratio, radii (<=3), chromatic world & art-direction mode
Checked:     detect.mjs / measure.mjs --probe / design_review (1440, 1024, 390 L+D)
Not checked: anything unverified
Assumed:     invented brand, fictional copy, stand-in media or facts to replace
```

## Read only when needed

| Need | Read |
| --- | --- |
| Concepts & Lineages | [Otherkind Craft](references/otherkind-craft.md), [Iconic Direction](references/iconic-direction.md), [Studio Lineages](references/studio-lineages.md), [Top 10 Studios](references/top10-studios.md), [Studio DNA](references/studio-dna.md) |
| Brief, Playbooks & Dials | [Brief Expansion](references/brief-expansion.md), [Mechanics](references/mechanics/index.md), [CRM](references/mechanics/crm.md), [Marketing](references/mechanics/marketing.md), [Dials & verbs](references/dials-and-verbs.md) |
| UX Science & Bans | [UX Science](references/ux-science.md), [bans](references/bans.md), [design practices](references/design-practices.md) |
| MCP, research & styles | [MCP routing](references/mcp-routing.md), [research](references/research.md), `start.mjs --style <slug>`, [styles](references/styles/index.json) |
| Type, color & benchmarks | [look](references/look.md), [benchmarks](references/benchmarks.md) |
| Specs, imagery & stack | [screens](references/screens.md), [execution bar](references/execution-bar.md), [imagery](references/imagery.md), [image composition](references/image-composition.md), [stack](references/stack.md), [building](references/building.md), [replication](references/replication.md), [surfaces](references/surfaces.md), [sheet](references/sheet.md) |
