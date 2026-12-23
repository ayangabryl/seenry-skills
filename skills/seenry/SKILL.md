---
name: seenry
description: "Designs and builds studio-grade pages, sites, CRMs, dashboards and campaigns from brief to checked build, held to studio references with zero AI slop. Use when the person mentions Seenry or asks for a design, redesign, 'make it look better', 'generic/AI-made', 'like <site>' or 'at <designer>'s level'; routes to Seenry skills. Not for native mobile (seenry-apps), product films (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.0.0"
---

# Seenry

Build directly in the project's own stack, components and tokens. Use Canvas only when alternatives are requested or rules require it. Run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its discipline, never the page.

## The loop: taste, idea, one build, one check, one repair

1. **Taste first.** Read the project. Call `design_direction` once ([routing](references/mcp-routing.md)). Its `taste` block is what this person chose, loves, corrected and never wants. It leads wherever the brief and project leave a choice open. None saved? Do not guess it.
2. **Open up to 3 references full size.** Loved ones first. Take one decision from each and name it. Skip any whose pixels do not fit. Without MCP, use [benchmarks](references/benchmarks.md) and live captures.
3. **One idea only this product could have.** Before layout, write one sentence: what can it show that a competitor could not? A real object, place, record, person, number or line of copy. Build the first screen around it; let it decide type, colour and composition. **Swap test:** put a competitor's name on the page. If it still works, fix the idea, not the decoration.
4. **Build once.** One direction, real copy, real media (`seenry-assets`), every state working. Motion only where it earns its place (`seenry-motion`).
5. **Check once.** Render at 390 and 1440px (light and dark if supported). Look at the screenshots beside the references. Run `node scripts/detect.mjs <src>` and `design_review`.
6. **Repair once, then stop.** Fix real faults in one pass, look again, deliver, list what is left. Never rebuild for a score: checks cannot see taste.

**Your default look** is a cream page, a high-contrast serif headline with one word in coloured italics, tiny uppercase or mono labels, and a thin-ruled row of facts. Use these only when asked.

**No recipes.** [Lineages](references/studio-lineages.md), [concepts and toys](references/otherkind-craft.md), [Iconic Direction](references/iconic-direction.md) and [playbooks](references/mechanics/index.md) are optional study, never a menu to pick from. Ignore check findings that only say a lineage, concept, craft toy or closing grammar is missing.

**Thin brief?** Do not interview. Assume a specific audience, place and offer, say what you assumed, and avoid stock names (`AI_SLOP_BRAND_NAME`). Ideas: [Brief Expansion](references/brief-expansion.md).

## Shot-1 UX-Science Laws ([UX Science](references/ux-science.md))

- **Hick & Von Restorff:** `<=6` nav links (`<=3` VSL, `3–5` mobile tabs); `1` solid primary CTA + `<=1` quiet secondary above fold; `<=3` pricing tiers; `3–5` points/card. On phones (`<=640px`), fold `>=3` nav links into `Menu` drawer (`<=3` top-bar items); `0` numbered `01 · / 01 /` eyebrows.
- **Fitts & WCAG 2.2:** `>=44×44px` mobile targets (`>=8px` gap) at `<=480px` on all archetypes; desktop CTA `>=44px`, controls `>=24×24px`; `3:1` rims & `:focus-visible`.
- **Baymard Forms:** Top-aligned `<label for>` per input (never placeholder-only), single-column, `<=8` fields, on-blur errors, upfront pricing & risk-reversal near CTA.
- **Bringhurst, Gestalt & Doherty:** `<p>` `max-width: 65ch`, `1.45–1.65` leading; section gap `>=2×` card padding; explicit `<img>` size/`aspect-ratio` (CLS≈0); composite motion + `prefers-reduced-motion`.

## Route & 14 Surgical Steering Verbs

| Request / verb | Do |
| --- | --- |
| **`direct`** · **`options`** | The loop, in code · Options Mode (`start.mjs --options`) |
| **`bolder`** · **`quieter`** · **`distill`** | Shift dials via anchors, or cut via `seenry-subtract` ([dials](references/dials-and-verbs.md)) |
| **`unslop`** ("generic/AI") | `detect.mjs` + [unslop](references/unslop.md), then find the idea (step 3) |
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

## Hard rules

1. **Order of say.** Current request, accessibility and the existing project; then this person's taste; then references.
2. **One idea, hero to footer.**
3. **References set the level; the product gives the design.** Copy a layout only when asked.
4. **Show the real thing.** Media that belongs to this product, never filler canvas, fake OS chrome or icon boxes.
5. **Restraint.** Shallow nesting, few radii, shadows only when something floats, zero `data-seenry-*`.
6. **Human voice, true proof.** No buzzwords, fake scarcity, invented customers or decorative coordinates. Mark fiction.
7. **Everything works.** Wire or delete every control, link and state.
8. **Patch, never regenerate** approved screens.
9. **Never ship the [bans](references/bans.md)** unless the person asked for that look.
10. **Trust pixels, never self-score.**
11. **Learn only when told.** Save a correction with `design_feedback` only if the person said it and `allowFeedback` is true.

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
Idea:        the one sentence only this product could claim
Taste used:  which saved choices or loves led, or "none saved"
Held to:     references opened + the decision taken from each
Checked:     what was rendered and run
Left:        faults not fixed, anything unverified
Assumed:     invented facts, copy or media to replace
```

## Read only when needed

| Need | Read |
| --- | --- |
| Optional study | [Top 10 Studios](references/top10-studios.md), [Studio DNA](references/studio-dna.md) |
| Playbooks & Dials | [CRM](references/mechanics/crm.md), [Marketing](references/mechanics/marketing.md), [Dials & verbs](references/dials-and-verbs.md) |
| UX Science & Bans | [UX Science](references/ux-science.md), [bans](references/bans.md), [design practices](references/design-practices.md) |
| MCP, research & styles | [MCP routing](references/mcp-routing.md), [research](references/research.md), `start.mjs --style <slug>`, [styles](references/styles/index.json) |
| Type, color & benchmarks | [look](references/look.md), [benchmarks](references/benchmarks.md) |
| Specs, imagery & stack | [screens](references/screens.md), [execution bar](references/execution-bar.md), [imagery](references/imagery.md), [image composition](references/image-composition.md), [stack](references/stack.md), [building](references/building.md), [replication](references/replication.md), [surfaces](references/surfaces.md), [sheet](references/sheet.md) |
