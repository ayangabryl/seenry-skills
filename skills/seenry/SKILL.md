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

## Design the important parts first

1. **Understand the job.** Read the brief, tokens, real content and states. Call `design_direction` with [public terms](references/mcp-routing.md). Use saved preferences in open choices. Offline, run `node scripts/start.mjs "<brief>"`.
2. **Study the evidence.** Open up to three relevant captures at full size, loved ones first. Check the subject, crop, task and state. [Keep one decision](references/level-bar.md) you can see. Skip weak matches. Ratings and AI notes prove nothing.
3. **Build the key components.** Follow the returned `study` and [component pass](references/components.md). Try two arrangements with real data. Build 3–5 decisive pieces in isolation for a full screen. For a small edit, stay with the affected component.
4. **Give the work an identity.** Make one visual explanation specific to the product. Change a real input. Its effect should be visible where someone decides. Hide the brand and compare unrelated briefs. Replace recycled structures.
5. **Inspect and refine.** Compare 2× crops beside a suitable reference. Name up to three concrete weaknesses, correct the shared cause and retest. Use up to three focused passes while the evidence improves. Keep the better version. Assemble and inspect the entire scroll at real size.
6. **Verify delivery.** Render at 320px, 390px and 1440px in supported themes. Check actual fonts, keyboard, selection, interruption, destination and recovery. Compare short and long pages with classic scrollbars. Use [local checks](references/outcome-checks.md) and `design_review`. Audit portable HTML in Chromium and WebKit. Fix demonstrated faults and report gaps.

**Optional.** [Lineages](references/studio-lineages.md), [concepts](references/otherkind-craft.md), [composition](references/iconic-direction.md), [playbooks](references/mechanics/index.md) and `start.mjs --studio` are for exploration. Inspect `detect.mjs` suggestions.

**Thin brief?** State useful assumptions. Label provisional copy and [avoid invented brands](references/brief-expansion.md) (`AI_SLOP_BRAND_NAME`). Never fabricate proof or claims.

## Practical checks ([UX Science](references/ux-science.md))

- Use consistent SVG icons. Avoid emoji and typed symbol controls.
- Enlarge long labels. Check contrast, hit areas and persistent labels. Tab through fields and errors. Keep one focus indicator, including after arrow keys. Test clearing.
- Check empty, loading, error and reduced-motion states. [Test the decision](references/ux-science.md#test-the-decision-before-styling). Never infer conversion from a mockup.
- [Choose controls by task and space](../seenry-craft/references/components.md#choose-the-surface). Try inline editing before a dialog. Avoid detail-to-edit dialog chains. Compare an anchored menu on desktop with a bottom sheet for grouped phone filters. Check Back, focus, stable targets and reload. Keep private values out of links.
- Preserve brand tokens. Start with one family, regular and emphasis. Test real copy and numbers. Compare accents against quieter controls. Check dialogs too.
- Read new subtitles aloud. Use a direct sentence. Skip em dashes and lines beside labels. Preserve supplied wording. Use boundaries for scanning or state. Check [type and separators](references/outcome-checks.md#type-and-separators) before handoff.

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
4. **Show the real thing.** Media that belongs to this product, never filler canvas, fake OS chrome or icon boxes.
5. **Show relationships.** Use layers for parent, child and selection. Align nested curves and preserve contrast. Remove wrappers without a job. Zero `data-seenry-*`.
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
