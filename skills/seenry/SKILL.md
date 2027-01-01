---
name: seenry
description: "Builds pages, apps, dashboards and campaigns around real content, saved preferences and verified behavior. Use when the person mentions Seenry or asks for a design, redesign, 'make it look better' or 'generic/AI-made' fix, including named site or designer references; routes to Seenry skills. Not for native mobile (seenry-apps), product films (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.20.1"
---

# Seenry

Use project components and tokens. Use Canvas only when alternatives are requested. Skip setup questions.

**Read little, build early.** `node scripts/start.mjs "<brief>"` scopes the job. Override a mismatch with `--scope edit|component|page|project`. Follow a named [playbook](references/mechanics/index.md) only where it fits. Discard any suggested feature or effect the brief cannot support.

**Repair or single control?** Reproduce the issue first. Use [seenry-components](../seenry-components/SKILL.md) in place. [Compare shared parts](references/existing-project.md#compare-shared-parts) before and after, including [hover and focus](references/component-states.md). [Measure stability](references/stability.md) in both scroll owners and the visual viewport. Skip page planning.

## The loop for pages and projects

1. **Understand the job.** Read the brief, project and content. Call `design_direction` with [public terms](references/mcp-routing.md). The brief wins.
2. **Study the evidence.** Follow the [visual study](references/level-bar.md). Prefer a supplied example or approved sibling. Name one visible relationship and its purpose.
3. **Compose from the material.** Choose the exact passage, object or measurement that answers the question. Let its proportions set the layout. Compare two reading orders privately. For a real interaction, trace the [change](references/moments.md) and return. Let still work stay still.
4. **Reuse parts.** Prefer the project’s components. If missing, `node scripts/base.mjs --mode app|phone|site` supplies [parts](references/base.md). Choose only what the work needs.
5. **Build the requested scope.** Wire every promised view. Pair busy and quiet states. Apply the component pass to the main action.
6. **Compare and refine.** Compare that relationship at each width. Inspect 2× crops. [Recheck](references/outcome-checks.md#second-pass) competing type, buttons and charts. Audit with `--shots DIR` to compare repeated dividers with spacing alone. Keep guides that prevent misreading. Fix and retest.
7. **Verify delivery.** Render 320px, 390px and 1440px in each theme. `node scripts/audit_page.mjs <file>` names faults, then scale differences. Merge equivalent roles. Check keyboard use and supported recovery paths. Run [local checks](references/outcome-checks.md), and `design_review` when connected. Open it in WebKit. Report gaps.

**Optional.** [Lineages](references/studio-lineages.md), [concepts](references/otherkind-craft.md), [composition](references/iconic-direction.md) and `start.mjs --studio` are for exploration.

**Thin brief?** State assumptions, [avoid generated-sounding brands](references/brief-expansion.md) (`AI_SLOP_BRAND_NAME`) and never fabricate proof.

## Practical checks ([UX Science](references/ux-science.md))

- **Type.** Preserve project styles. Otherwise try one family and two weights. Set new names alone first. Test long labels, figures and selection without colour.
- **Every state.** Empty, loading, error, selected, reduced motion. [Check clipping](references/clipping.md). [Check the transition](references/continuity.md) with real input. [Test the decision](references/ux-science.md#test-the-decision-before-styling).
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

First sketches are on the canvas within 5 minutes; no step loops more than twice. Prefer Canvas v2 MCP (`seenry-canvas`). Else `<canvas>` is `node ../seenry-canvas/scripts/canvas.mjs`, `<image>` is `node scripts/image.mjs`.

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
4. **Show the real thing.** The working product or media that belongs to it, never filler canvas, mockups or fake window buttons.
5. **Show relationships.** Use layers for parent, child and selection. Align nested curves and preserve contrast. Remove wrappers without a job. Zero `data-seenry-*`.
6. **Human voice, true proof.** No buzzwords, fake scarcity or invented endorsements. Write the screen as if it shipped. List what you invented in the report.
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
| Build or repair a control | `seenry-components` → `seenry-review` |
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
| Example | [Waterline](assets/examples/waterline/README.md). Never copy the page |
| Optional study | [Studios](references/top10-studios.md), [DNA](references/studio-dna.md), [practices](references/design-practices.md) |
| MCP, research & styles | [MCP routing](references/mcp-routing.md), [research](references/research.md), `start.mjs --style <slug>`, [styles](references/styles/index.json) |
| Type, color & benchmarks | [look](references/look.md), [benchmarks](references/benchmarks.md) |
| Specs, imagery & stack | [screens](references/screens.md), [execution bar](references/execution-bar.md), [imagery](references/imagery.md), [image composition](references/image-composition.md), [stack](references/stack.md), [building](references/building.md), [replication](references/replication.md), [surfaces](references/surfaces.md), [sheet](references/sheet.md) |
