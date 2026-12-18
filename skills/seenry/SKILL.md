---
name: seenry
description: "Designs and builds studio-grade web pages, sites, dashboards and product screens from brief to checked build, held to real studied studio references with zero AI slop. Use whenever the person mentions Seenry, and for any new design or redesign, 'make it look better', 'this looks generic or AI-made', 'make it like <site>' or 'at <designer>'s level', and when unsure which Seenry skill fits: it routes to the others. Not for native mobile (seenry-apps), a product film (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "4.0.0"
---

# Seenry

Build directly in the project's stack (React, Astro, Next.js, Vite, Tailwind, SwiftUI) by default, held to real design-studio craft with zero AI slop. Use Canvas only when alternatives are asked, project rules require it, or saved preferences opt in. When Seenry is mentioned, run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its studio discipline and principles, never the page.

## The 5-Stage Studio Creative Direction Loop

1. **Study studio pixels.** Inspect the project's stack, tokens and copy. Call Seenry MCP (`design_direction`, `search_curated_references`, `research_design_brief`, `get_reference_context`, `get_tokens` — [MCP routing](references/mcp-routing.md)) and open **three full-size refs** (two in-category + one studio from [Studio DNA](references/studio-dna.md)). Write `.seenry/studio-brief.md` (~20 lines): **Cliché to Kill**, **Measured DNA**, **Singular Concept**, **Palette Origin**, **Type Pairing**.
2. **Design system first.** Pick self-hosted OFL or foundry fonts via `seenry-identity` (never untuned `Inter`). Use bimodal scale: **3.4×–12×** display (`-0.025em` to `-0.045em` tracking, `0.95–1.08` leading) OR deliberate **1.0×** Swiss monoscale — never `1.5×–2.0×`. Lock **1 paper + 1 ink + 0–1 accent**, **0 default shadows** (space, paper tone, `1px` hairlines), `<= 2` radii and explicit polarity.
3. **Architectural composition in code.** Build in the project's stack (or Canvas v2 MCP for options). Vary section skeletons — no adjacent sections share a grid, alignment or column count. Hold **~70% negative space**, stage flat media plates, and write concrete copy with zero buzzwords or fake metrics.
4. **Purposeful motion & states.** Apply `seenry-motion`'s gate, one signature moment, `prefers-reduced-motion`, plus keyboard focus, hover tint only, press `0.97`, loading, empty and error states.
5. **Visual + DOM + anti-slop loop (up to 3 rounds).** Render at `1440×900`, `1024×768` and `390×844` (light & dark). Inspect PNGs beside your three studio refs. Run `node scripts/measure.mjs <url>` / `node scripts/check.mjs <url> --brief .seenry/brief.md` and MCP `design_review`. Fix every contrast, layout, copy or slop tell until studio-grade; disclose gaps.

## Route

| The request | Do |
| --- | --- |
| New page, site, screen or redesign | Run the 5-Stage Studio Loop directly in code |
| Options, variants or mockups | Run Options Mode (`node scripts/start.mjs --options "<brief>"`) |
| Fix inside an existing app | [Existing project](references/existing-project.md) |
| "This looks generic or AI-made" | [Unslop](references/unslop.md), then rebuild via the Studio Loop |
| "Make it like X" | [Named site](references/named-site.md), then build to measured patterns |
| "Design like @someone", "at this level" | [Level reference](references/level-reference.md), then build to measured floors |

## Options mode (only when alternatives are requested)

First sketches are on the canvas within 5 minutes; no step loops more than twice. Prefer Canvas v2 MCP (`seenry-canvas`) when connected; otherwise `<canvas>` is `node ../seenry-canvas/scripts/canvas.mjs` and `<image>` is `node scripts/image.mjs`.

| # | Do | Run | Leaves |
| --- | --- | --- | --- |
| 1 | **Brief.** Audience, job, real content, fixed constraints, fictional flag | `<canvas> init` (starts the clock) | `.seenry/brief.md` |
| 2 | **References.** Three studio refs opened full size ([level bar](references/level-bar.md)) | Seenry MCP `get_level_bar` | `.seenry/canvas/refs/` |
| 3 | **Ideas.** One distinct `seenry-idea` line per direction | (write them) | `seenry-idea` meta |
| 4 | **Images.** Supplied work first, else art-directed batch | `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/` |
| 5 | **Sketches.** 2–3 structurally distinct first screens, real fonts & copy | `<canvas> verify` | `02-home.options/*.html` |
| 6 | **Pick.** Show side by side and wait; never pick for a present person | `<canvas> open`, `<canvas> wait`, `<canvas> round "<pick>"` | Approved sketch |
| 7 | **Extend.** Only the pick becomes the full page (in project code if present) | `<canvas> verify` (canvas only) | Full page |
| 8 | **Build.** Match the pick in [stack](references/stack.md); write `MOTION.md` | `<canvas> compare <sketch> <url>` | Page, `MOTION.md` |
| 9 | **Check.** Fix every craft, contrast and slop blocker, recheck once | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Check output |

Pass `--studio` on `verify` and `check.mjs` for a written teardown, pair judge and blind critic ([execution bar](references/execution-bar.md)). Unattended runs use `verify --judge` and `round --unattended`.

## Hard rules (Studio Laws)

1. **Kill the cliché first.** Name the default LLM layout, palette and font; refuse it.
2. **One bold idea, hero to footer.** Carry one organizing principle through type, grid, media and motion.
3. **References give principles; the product gives the design.** Never copy layout, palette and imagery from one source unless replicating.
4. **Real material at real scale.** Stage flat UI or art-directed photography — never tilted mockups, stock clichés or tinted photo panels.
5. **Space and hairlines before cards.** Hold ~70% breathing room, `0` default shadows and `1px` rules; never box every group.
6. **True proof, concrete copy.** Zero AI buzzwords (*Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one*) or invented proof unless fictional (list under `Assumed`).
7. **Everything works.** Wire or delete every control, link, shortcut and state.
8. **Patch, never regenerate.** Fix faults surgically; never rewrite approved screens.
9. **Never ship the [bans](references/bans.md).** Keep genuine studio idioms (tabular `11–12.5px` mono indices, `>80px` mastheads, `1px` grids) distinct from slop.
10. **Verify pixels, never self-score.** Quote script output and visual checks across 1440, 1024 and 390px in light & dark.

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
Cliché cut:  AI default rejected and concept shipped
Tokens:      font pairing, scale ratio, paper/ink/accent origin
Checked:     measure.mjs / check.mjs / design_review at 1440, 1024, 390
Not checked: anything unverified
Assumed:     fictional copy, stand-in media or facts to replace
```

## Read only when needed

| Need | Read |
| --- | --- |
| Studio laws & 5 archetypes | [Studio DNA](references/studio-dna.md) |
| MCP routing & research | [MCP routing](references/mcp-routing.md), [research](references/research.md) |
| Style grammars | `start.mjs --style <slug>`, [styles](references/styles/index.json) |
| Anti-slop bans & practices | [bans](references/bans.md), [design practices](references/design-practices.md) |
| Type, color & benchmarks | [look](references/look.md), [benchmarks](references/benchmarks.md) |
| Inventories & floors | [screens](references/screens.md), [execution bar](references/execution-bar.md) |
| Imagery & composition | [imagery](references/imagery.md), [image composition](references/image-composition.md) |
| Stack, components, apps, sheets | [stack](references/stack.md), [building](references/building.md), [replication](references/replication.md), [surfaces](references/surfaces.md), [sheet](references/sheet.md) |
