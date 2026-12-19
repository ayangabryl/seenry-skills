---
name: seenry
description: "Designs and builds studio-grade web pages, sites, CRMs, dashboards and campaigns from brief to checked build, held to real studied studio references with zero AI slop. Use whenever the person mentions Seenry, and for any new design or redesign, 'make it look better', 'this looks generic or AI-made', 'make it like <site>' or 'at <designer>'s level', and when unsure which Seenry skill fits: it routes to the others. Not for native mobile (seenry-apps), a product film (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "7.0.0"
---

# Seenry

Build directly in the project's stack (React, Astro, Next.js, Vite, Tailwind, SwiftUI), held to Otherkind / Top-10 studio craft with zero AI slop. Use Canvas only when alternatives are asked, rules require it, or preferences opt in. Run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its studio discipline, never the page.

## The 5-Stage Studio Creative Direction Loop

1. **Diagnose archetype, lineage & pixels.** Run `node scripts/start.mjs "<brief>"`, pick **1 of 12 [Lineages](references/studio-lineages.md)** + 1 of 10 [playbooks](references/mechanics/index.md) ([CRM](references/mechanics/crm.md), [Marketing](references/mechanics/marketing.md)) + **5 Taste Dials** ([dials](references/dials-and-verbs.md)). Call MCP (`design_direction`, `get_level_bar`, `get_design_kit` — [routing](references/mcp-routing.md)), open **3 full-size refs**, write `.seenry/studio-brief.md`.
2. **Design system & Positive Art Direction.** Pick OFL/foundry fonts (`seenry-identity`, `>= 75%` at `300–500`), a living palette (ban `#F5F4F0+#E8491D` unless hardware), **`0` resting shadows**, `<= 2–3` radii, `0–1` nesting, SVG mark, and real media (`seenry-assets`: photos, 3D, illustration, or staged live UI with portraits — `<canvas>` strictly for dashboards/docs/hardware).
3. **Composition & anti-slop discipline.** Build with **display tension** (`>= 56px` landing / `>= 60px` marketing, or `1.0×` monoscale; `18–28px` CRM/dashboard) and varied rhythm. Refuse Tier-3 tells (hero pill, macOS dots, icon boxes, `Most popular` pricing, badge soup) and **Tier-4 slop** (`TIER4_SPEC_SHEET_SLOP`, `<canvas>` crutches, `LAT`/`EPOCH`/`Plate 02`, gray CRM tables, `Maya Chen`/`Hendrik Vermeer`). Strip `data-seenry-*`.
4. **Motion & states.** Follow `seenry-motion`'s frequency gate (`0ms` frequent actions), focus motion in 1–2 moments, keep chrome still (`prefers-reduced-motion`, focus rings, press `0.97`, loading/empty/error).
5. **CI + visual + probe loop (<= 3 rounds).** Run `detect.mjs <src> --archetype <id>`, pass the **2-Second Human Taste & Squint Test** (`1440`/`1024`/`390` L+D), run `measure.mjs <url> --archetype <id> --probe` / `check.mjs` + `design_review`, check `DESIGN.md` (`design_md.mjs`).

## Route & 14 Surgical Steering Verbs

| Request / verb | Do |
| --- | --- |
| **`direct`** · **`options`** | 5-Stage Studio Loop in code · Options Mode (`start.mjs --options`) |
| **`bolder`** · **`quieter`** · **`distill`** | Shift `ART_DIRECTION`/`WARMTH`/`VARIANCE` via anchors, or cut via `seenry-subtract` ([dials](references/dials-and-verbs.md)) |
| **`unslop`** ("generic / AI-made") | `detect.mjs` + [unslop](references/unslop.md), rebuild via 1 of 12 [Lineages](references/studio-lineages.md) |
| **`typeset`** · **`arrange`** · **`colorize`** | Single-axis tuning via `seenry-identity` + `seenry-craft` |
| **`clarify`** · **`animate`** | Human editorial voice · `seenry-motion` + `MOTION.md` |
| **`critique`** · **`harden`** · **`polish`** | `seenry-review` · `seenry-break` · `measure.mjs --probe` + `design_md.mjs --check` |
| Existing app · "like X" · "at level" | [Existing](references/existing-project.md) · [Named site](references/named-site.md) · [Level](references/level-reference.md) |

## Options mode (only when alternatives are requested)

First sketches are on the canvas within 5 minutes; no step loops more than twice. Prefer Canvas v2 MCP (`seenry-canvas`); else `<canvas>` is `node ../seenry-canvas/scripts/canvas.mjs`, `<image>` is `node scripts/image.mjs`.

| # | Do | Run | Leaves |
| --- | --- | --- | --- |
| 1 | **Brief.** Audience, job, real content, constraints, fictional flag | `<canvas> init` | `.seenry/brief.md` |
| 2 | **References.** Three studio refs opened full size ([level bar](references/level-bar.md)) | Seenry MCP `get_level_bar` | `.seenry/canvas/refs/` |
| 3 | **Ideas.** One distinct `seenry-idea` line per direction | (write them) | `seenry-idea` meta |
| 4 | **Images.** Supplied work first, else art-directed batch | `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/` |
| 5 | **Sketches.** 2–3 structurally distinct first screens, real fonts & copy | `<canvas> verify` | `02-home.options/*.html` |
| 6 | **Pick.** Show side by side and wait; never pick for a present person | `<canvas> open`, `<canvas> wait`, `<canvas> round "<pick>"` | Approved sketch |
| 7 | **Extend.** Only the pick becomes the full page (in project code if present) | `<canvas> verify` (canvas only) | Full page |
| 8 | **Build.** Match the pick in [stack](references/stack.md); write `MOTION.md` | `<canvas> compare <sketch> <url>` | Page, `MOTION.md` |
| 9 | **Check.** Fix every craft, contrast and slop blocker, recheck once | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Check output |

Pass `--studio` on `verify` and `check.mjs` for teardown, pair judge and blind critic ([execution bar](references/execution-bar.md)). Unattended runs use `verify --judge` and `round --unattended`.

## Hard rules (Studio Laws)

1. **Kill the template first.** Refuse v0 templates and Tier-4 bone+vermilion spec sheets via 1 of 12 [Lineages](references/studio-lineages.md).
2. **One signature artifact, hero to footer.** Carry one organizing principle and living chromatic world through type, grid, media and motion.
3. **References give principles; product gives design.** Never copy one source wholesale unless replicating.
4. **Positive Art Direction.** Ship photography, tactile 3D, illustration, or dead-flat live UI with entity anchors — never `<canvas>` waves as hero art or OS chrome.
5. **Architectural restraint.** `0–1` nesting, `<= 2–3` radii, `0` resting shadows, `<= 0.24α` rims, `>= 75%` weights `<= 500`, zero `data-seenry-*`.
6. **Human voice, true proof.** Zero buzzwords, fake scarcity, coordinate/plate cosplay, font colophons, or LLM/DACH personas.
7. **Everything works.** Wire or delete every control, link, shortcut and state.
8. **Patch, never regenerate.** Fix faults surgically; never rewrite approved screens.
9. **Never ship the [bans](references/bans.md).** Keep studio idioms (`11–12.5px` mono indices, `>80px` mastheads, `1px` ledgers) distinct from slop.
10. **Verify pixels, never self-score.** Quote `detect.mjs`, `measure.mjs --probe` and `design_review` at 1440/1024/390 L+D.

## Which skill, and what comes next

| The person says | Skill | Leaves | Then |
| --- | --- | --- | --- |
| "Pick fonts", "a palette", new brand | `seenry-identity` | `tokens.css`, licenses | Build or `seenry-canvas` |
| "Mock it up", "show options" | `seenry-canvas` | Approved screens, `HANDOFF.md` | Build |
| Needs photos, icons, fonts | `seenry-assets` | Files, provenance | Place in build |
| "Which library or framework?" | `seenry-libraries` | `Stack:` line | Build |
| "Looks slightly off", exact values | `seenry-craft` | Polished CSS/tokens | `seenry-break` |
| "Animate this", transitions | `seenry-motion` | `MOTION.md`, score | `seenry-review` |
| "Review", "critique" screen or diff | `seenry-review` | Ranked findings + verdict | Fix, `seenry-break` |
| "Break it", edge-case data | `seenry-break` | Toggle + break report | Fix, `seenry-review` |
| "Too much", "tone it down" | `seenry-subtract` | Deletions list | `seenry-review` |
| "Audit" or "polish" whole app | `seenry-audit` | `plans/` | Execute plans |
| Native mobile app; product film | `seenry-apps`; `seenry-video` | Built flow; `film.mp4` | Review |

Companions beside these: [companions](references/companions.md).

## Report

```
Held to:     3 studied refs (IDs/URLs + principle from each)
Lineage:     <studioLineage> · Archetype: <id> · Dials: Var/Warm/Art/Den/Mot · Polarity
Tokens:      font pairing, scale ratio, radii (<=3), chromatic world & art-direction mode
Checked:     detect.mjs / measure.mjs --probe / design_review (1440, 1024, 390 L+D)
Not checked: anything unverified
Assumed:     fictional copy, stand-in media or facts to replace
```

## Read only when needed

| Need | Read |
| --- | --- |
| 12 Studio Lineages & Taste Test | [Studio Lineages](references/studio-lineages.md), [Top 10 Studios](references/top10-studios.md), [Studio DNA](references/studio-dna.md) |
| 10 Playbooks & 5 Taste Dials | [Mechanics](references/mechanics/index.md), [CRM](references/mechanics/crm.md), [Marketing](references/mechanics/marketing.md), [Dials & verbs](references/dials-and-verbs.md) |
| MCP routing & research | [MCP routing](references/mcp-routing.md), [research](references/research.md) |
| Style grammars | `start.mjs --style <slug>`, [styles](references/styles/index.json) |
| Anti-slop bans & practices | [bans](references/bans.md), [design practices](references/design-practices.md) |
| Type, color & benchmarks | [look](references/look.md), [benchmarks](references/benchmarks.md) |
| Inventories, imagery & stack | [screens](references/screens.md), [execution bar](references/execution-bar.md), [imagery](references/imagery.md), [image composition](references/image-composition.md), [stack](references/stack.md), [building](references/building.md), [replication](references/replication.md), [surfaces](references/surfaces.md), [sheet](references/sheet.md) |
