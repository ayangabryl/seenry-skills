---
name: seenry
description: "Designs and builds studio-grade web pages, sites, dashboards and product screens from brief to checked build, held to real studied studio references with zero AI slop. Use whenever the person mentions Seenry, and for any new design or redesign, 'make it look better', 'this looks generic or AI-made', 'make it like <site>' or 'at <designer>'s level', and when unsure which Seenry skill fits: it routes to the others. Not for native mobile (seenry-apps), a product film (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "5.0.0"
---

# Seenry

Build directly in the project's stack (React, Astro, Next.js, Vite, Tailwind, SwiftUI), held to real studio craft with zero AI slop. Use Canvas only when alternatives are asked, rules require it, or preferences opt in. Run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its studio discipline, never the page.

## The 5-Stage Studio Creative Direction Loop

1. **Diagnose archetype, dials & pixels.** Run `node scripts/start.mjs "<brief>"`, load an [archetype playbook](references/mechanics/index.md), call MCP (`design_direction`, `search_curated_references`, `get_reference_context`, `get_tokens` — [routing](references/mcp-routing.md)), open **3 full-size refs**. Write `.seenry/studio-brief.md`: Archetype, Hero Pattern (10 choices), Dials (`RICHNESS·DENSITY·VARIANCE·MOTION·POLARITY`, [verbs](references/dials-and-verbs.md)), Cliché Cut, Palette/Type.
2. **Design system first.** Pick 16+ synced OFL/foundry fonts (`seenry-identity`, no untuned `Inter`/italic tropes). Calibrate **domain-true color** (brand hue + semantic tokens, no warm-beige/charcoal clone), **`400–700` weights** (`500–600` UI labels/`th` legal), **layered elevation** (`0 1px 2px` + `0 8px 24–32px rgba(0,0,0,<=0.10)`), SVG brand mark, icon library (`lucide`/`phosphor`), chart library (`echarts`/`chart.js`/`recharts`).
3. **Composition & anti-cloning.** Build in code (or Canvas v2). Rotate **10 hero architectures** (never default to full-bleed photo + bottom-left text). Budget `12–55w` marketing copy (`40–110w` with live staged UI). **Vary section skeletons** — no consecutive clones. Allow `12–14px` sans UI labels (`>=4.5:1` AA); `15–16px` prose. Strip `data-seenry-*` attributes from final HTML.
4. **Motion & states.** Apply `seenry-motion`'s frequency gate (`0ms` frequent actions), one signature moment, `prefers-reduced-motion`, focus rings, hover tint, press `0.97`, loading/empty/error.
5. **Dual-track CI + visual + probe loop (<= 3 rounds).** Run `detect.mjs <src> --archetype <id>`, inspect `1440`/`1024`/`390` (L+D) beside refs, run `measure.mjs <url> --archetype <id> --probe` / `check.mjs` + MCP `design_review`, check `DESIGN.md` (`design_md.mjs`). Verify zero blockers AND positive production craft.

## Route & 14 Surgical Steering Verbs

| Request / verb | Do |
| --- | --- |
| **`direct`** · **`options`** | Run the 5-Stage Studio Loop in code · Run Options Mode (`start.mjs --options`) |
| **`bolder`** · **`quieter`** · **`distill`** | Shift `RICHNESS`/`VARIANCE` via real anchors, or cut noise via `seenry-subtract` ([dials & verbs](references/dials-and-verbs.md)) |
| **`unslop`** ("generic / AI-made") | Run `detect.mjs` + [unslop](references/unslop.md), then rebuild via Studio Loop |
| **`typeset`** · **`arrange`** · **`colorize`** | Single-axis tuning via `seenry-identity` + `seenry-craft` |
| **`clarify`** · **`animate`** | Concrete domain/CRO copy · `seenry-motion` frequency gate + `MOTION.md` |
| **`critique`** · **`harden`** · **`polish`** | `seenry-review` · `seenry-break` · optical + `measure.mjs --probe` + `design_md.mjs --check` |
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

1. **Kill the cliché first.** Name the default LLM layout, palette and font; refuse it.
2. **One bold idea, hero to footer.** Carry one organizing principle through type, grid, media and motion.
3. **References give principles; product gives design.** Never copy one source wholesale unless replicating.
4. **Real material at real scale.** Stage flat UI or art-directed media — never tilted mockups or icon circles.
5. **Restraint amplifies real craft.** Use whitespace + tonal steps + crisp `<=0.24α` control rims and tasteful layered elevation on stages/overlays; zero muddy spam, row washes, or leaked `data-seenry-*` attributes.
6. **True proof, concrete copy.** Zero AI buzzwords, fake scarcity or invented proof unless fictional (`Assumed`).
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
Archetype:   <id> · Dials: R/D/V/M/Polarity · Cliché cut
Tokens:      font pairing, scale ratio, palette origin
Checked:     detect.mjs / measure.mjs --probe / design_review (1440, 1024, 390 L+D)
Not checked: anything unverified
Assumed:     fictional copy, stand-in media or facts to replace
```

## Read only when needed

| Need | Read |
| --- | --- |
| Archetype playbooks & chart matrix | [Mechanics router](references/mechanics/index.md), [Dials & verbs](references/dials-and-verbs.md) |
| Studio laws & voices | [Top 10 Studios](references/top10-studios.md), [Studio DNA](references/studio-dna.md) |
| MCP routing & research | [MCP routing](references/mcp-routing.md), [research](references/research.md) |
| Style grammars | `start.mjs --style <slug>`, [styles](references/styles/index.json) |
| Anti-slop bans & practices | [bans](references/bans.md), [design practices](references/design-practices.md) |
| Type, color & benchmarks | [look](references/look.md), [benchmarks](references/benchmarks.md) |
| Inventories, imagery & stack | [screens](references/screens.md), [execution bar](references/execution-bar.md), [imagery](references/imagery.md), [image composition](references/image-composition.md), [stack](references/stack.md), [building](references/building.md), [replication](references/replication.md), [surfaces](references/surfaces.md), [sheet](references/sheet.md) |
