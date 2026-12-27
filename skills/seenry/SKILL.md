---
name: seenry
description: "Builds pages, apps, dashboards and campaigns around real content, saved preferences and verified behavior. Use when the person mentions Seenry or asks for a design, redesign, 'make it look better' or 'generic/AI-made' fix, including named site or designer references; routes to Seenry skills. Not for native mobile (seenry-apps), product films (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.4.0"
---

# Seenry

Build directly in the project's own stack, components and tokens. Use Canvas only when alternatives are requested or rules require it. Run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its discipline, never the page.

## The loop

1. **Understand the job.** Read the brief, project, tokens and real content. Call `design_direction` with [public terms](references/mcp-routing.md). Follow what the person says now, then their saved preferences. Offline, run `node scripts/start.mjs "<brief>"`.
2. **Study the evidence.** Open up to three relevant captures at full size, loved ones first. [Keep one decision](references/level-bar.md) you can see in each. Skip weak matches. Ratings and AI notes prove nothing.
3. **Choose the moment.** Name what the person changes, where it matters next, what they do after and how they take it back ([moments](references/moments.md)). Only this product has it.
4. **Start from finished parts.** Project components win. With none, `node scripts/base.mjs` writes tuned tokens, parts and moves ([base](references/base.md)). Decide its settings from the product. Never rebuild an ordinary button, menu, table or chart.
5. **Build the whole product.** Give it its real frame, a view behind every link and a believable day of data. Spend your effort on the moment and its [key components](references/components.md). A page that sells software shows it working, never drawn.
6. **Compare and refine.** Put 2× crops beside the reference. Fix the weakest thing first and retest, at most three times. Keep the better version.
7. **Verify delivery.** Render 320px, 390px and 1440px in each theme. `node scripts/audit_page.mjs <file>` names faults, then values that left the scale: merge those. Try the keyboard, a second press halfway, undo and reload. Run [local checks](references/outcome-checks.md) and `design_review`, and open it in WebKit. Report gaps.

A small edit needs steps 1, 6 and 7 on the affected part only.

**Optional.** [Lineages](references/studio-lineages.md), [concepts](references/otherkind-craft.md), [composition](references/iconic-direction.md), [playbooks](references/mechanics/index.md) and `start.mjs --studio` are for exploration.

**Thin brief?** State assumptions, [avoid generated-sounding brands](references/brief-expansion.md) (`AI_SLOP_BRAND_NAME`) and never fabricate proof.

## Practical checks ([UX Science](references/ux-science.md))

- **One family, two weights, one short scale.** Preserve brand tokens. Test long labels and numbers. Quiet every accent but the one that matters.
- **Every state.** Empty, loading, error, selected, reduced motion. [Test the decision](references/ux-science.md#test-the-decision-before-styling).
- **Act in place.** [Choose controls by task and space](../seenry-craft/references/components.md#choose-the-surface): edit in the row before opening a dialog, and never open a dialog from a dialog. Check Back, focus and reload. Keep private values out of links.
- **Reachable.** Visible labels, contrast, hit areas and one focus indicator, also after arrow keys. SVG icons from one set, never emoji or typed symbols.
- **Plain words.** Read new subtitles aloud. Skip em dashes and lines beside labels. Preserve supplied wording. Check [type and separators](references/outcome-checks.md#type-and-separators).

## Routing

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
| 2 | **References.** Up to 3 relevant captures ([level bar](references/level-bar.md)) | Seenry MCP `get_level_bar` | `.seenry/canvas/refs/` |
| 3 | **Ideas.** 1 distinct `seenry-idea` per direction | (write them) | `seenry-idea` meta |
| 4 | **Images.** Supplied media or art-directed batch | `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/` |
| 5 | **Sketches.** 2–3 distinct first screens, real type & copy | `<canvas> verify` | `02-home.options/*.html` |
| 6 | **Pick.** Show side by side; never pick for a present person | `<canvas> open`, `<canvas> wait`, `<canvas> round "<pick>"` | Approved sketch |
| 7 | **Extend.** Extend pick only (in project code if present) | `<canvas> verify` (canvas only) | Full page |
| 8 | **Build.** Match pick in [stack](references/stack.md); write `MOTION.md` | `<canvas> compare <sketch> <url>` | Page, `MOTION.md` |
| 9 | **Check.** Recheck affected states | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Check output |

Only for an explicit critique, pass `--studio` on `verify`/`check.mjs` for teardown, pair judge & critic ([execution bar](references/execution-bar.md)). Unattended: `verify`, `round --unattended`.

## Hard rules

1. **Order of say.** Current request, accessibility and the existing project; then this person's taste; then references.
2. **Carry the same hierarchy and visual decisions through all states.**
3. **The product determines the design.** Copy a layout only when asked.
4. **Show the real thing.** The working product or media that belongs to it, never filler canvas, drawn mockups or fake window buttons.
5. **Show relationships.** Use layers for parent, child and selection. Align nested curves and preserve contrast. Remove wrappers without a job. Zero `data-seenry-*`.
6. **Human voice, true proof.** No buzzwords, fake scarcity or invented endorsements. Write the screen as if it shipped. Admit what is made up in the report, not on the page.
7. **Everything works.** Wire or delete every control, link and state. No dead rail items.
8. **Patch, never regenerate** approved screens.
9. Check [common mistakes](references/bans.md) against the brief and project.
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
Idea:        what only this product could show and how to inspect it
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
