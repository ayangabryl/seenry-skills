---
name: seenry
description: "Builds pages, apps, dashboards and campaigns around real content, saved preferences and verified behavior. Use when the person mentions Seenry or asks for a design, redesign, 'make it look better', 'generic/AI-made', 'like <site>' or 'at <designer>'s level'; routes to Seenry skills. Not for native mobile (seenry-apps), product films (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.2.0"
---

# Seenry

Build directly in the project's own stack, components and tokens. Use Canvas only when alternatives are requested or rules require it. Run without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its discipline, never the page.

## The loop: taste, idea, one build, one check, one repair

1. **Taste first.** Read the brief, nearby components, tokens and states. Call `design_direction` once with public terms ([routing](references/mcp-routing.md)). Use saved preferences where the request and project leave a choice. Continue if none exist.
2. **Inspect before choosing.** Open up to three relevant captures full size, loved ones first. Check subject, task, state, missing media and crop. Keep one useful decision from each. A rating or AI note proves nothing. Skip weak matches, even if none remain. [Reference guide](references/level-bar.md).
3. **Decide before styling.** Use the returned task or local `node scripts/start.mjs "<brief>"`. Compare two arrangements using the real object or record, longest label and primary action. Choose what stays visible and what reflows on phones. Discard generic filler.
4. **Build once.** Keep the project's language, components and behaviors. Use real material (`seenry-assets`). Let content set hierarchy, spacing, type and crop. Use motion for feedback or continuity (`seenry-motion`).
5. **Check once.** Inspect 320px, 390px and 1440px renders in supported themes. Try keyboard, a non-default selection and an error. Verify what reaches the destination. Use [local checks](references/outcome-checks.md) and `design_review`. Leave untested outcomes unchecked.
6. **Repair once.** Fix demonstrated faults, rerun affected checks, disclose gaps. Never rebuild to improve a grade.

**Optional study.** [Lineages](references/studio-lineages.md), [concepts](references/otherkind-craft.md), [composition](references/iconic-direction.md) and [playbooks](references/mechanics/index.md) are examples. Use `start.mjs --studio` only when exploring styles. Treat `detect.mjs` findings as prompts to inspect.

**Thin brief?** State useful assumptions. Label provisional copy and [avoid invented brands](references/brief-expansion.md) (`AI_SLOP_BRAND_NAME`). Never fabricate proof or claims.

## Practical checks ([UX Science](references/ux-science.md))

- Use consistent SVG icons on web controls. Avoid emoji and typed symbols.
- Test long labels at larger text sizes. Check contrast, tap areas and persistent labels. Tab into valid and invalid fields. Give the field or its wrapper one clear focus indicator. Test the clear button separately.
- Follow the content past the first screen. Check missing data, empty results, waiting, errors, recovery and reduced motion where relevant.
- [Choose controls by task and space](../seenry-craft/references/components.md#choose-the-surface). Try inline editing before a dialog. Avoid detail-to-edit dialog chains. Compare an anchored menu on desktop with a bottom sheet for grouped phone filters. Check Back, focus, stable targets and reload. Keep private values out of links.
- Compare like elements across screens and states. Reuse the project's type roles. For new work, start with regular and emphasis. Give any additional weight a distinct job. Check the weights actually rendered, including controls and dialogs.
- Read new subtitles aloud. Use a direct sentence. Skip em dashes and lines beside labels. Preserve supplied wording. Hide section dividers and keep only those needed to scan, group or show state. Check [type and separators](references/outcome-checks.md#type-and-separators) before handoff.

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
| 2 | **References.** Up to 3 relevant captures ([level bar](references/level-bar.md)) | Seenry MCP `get_level_bar` | `.seenry/canvas/refs/` |
| 3 | **Ideas.** 1 distinct `seenry-idea` per direction | (write them) | `seenry-idea` meta |
| 4 | **Images.** Supplied media or art-directed batch | `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/` |
| 5 | **Sketches.** 2–3 distinct first screens, real type & copy | `<canvas> verify` | `02-home.options/*.html` |
| 6 | **Pick.** Show side by side; never pick for a present person | `<canvas> open`, `<canvas> wait`, `<canvas> round "<pick>"` | Approved sketch |
| 7 | **Extend.** Extend pick only (in project code if present) | `<canvas> verify` (canvas only) | Full page |
| 8 | **Build.** Match pick in [stack](references/stack.md); write `MOTION.md` | `<canvas> compare <sketch> <url>` | Page, `MOTION.md` |
| 9 | **Check.** Fix blockers, recheck once | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Check output |

Only for an explicit critique, pass `--studio` on `verify`/`check.mjs` for teardown, pair judge & critic ([execution bar](references/execution-bar.md)). Unattended: `verify`, `round --unattended`.

## Hard rules

1. **Order of say.** Current request, accessibility and the existing project; then this person's taste; then references.
2. **Carry the same hierarchy and visual decisions through all states.**
3. **The product determines the design.** Copy a layout only when asked.
4. **Show the real thing.** Media that belongs to this product, never filler canvas, fake OS chrome or icon boxes.
5. **Restraint.** Shallow nesting, few radii, shadows only when something floats, zero `data-seenry-*`.
6. **Human voice, true proof.** No buzzwords, fake scarcity, invented customers or decorative coordinates. Mark fiction.
7. **Everything works.** Wire or delete every control, link and state.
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
Idea:        the task and the decision that shaped the result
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
