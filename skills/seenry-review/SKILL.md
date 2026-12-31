---
name: seenry-review
description: "Reviews one screen, component or UI diff and returns ranked findings with a fix for each. Use for a design critique, an accessibility check, reviewing a branch or PR for interface impact, or explaining how an interface or animation is built. Read-only. Not for a whole app (seenry-audit), worst-case data (seenry-break) or doing the redesign (seenry)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.19.1"
---

# Seenry Review

Judge what renders, not what the code intends. Every finding is visible, specific, ranked and comes with the smallest fix. Use [seenry-craft](../seenry-craft/SKILL.md) and [Studio DNA](../seenry/references/studio-dna.md) as the standard: optical scale, negative space, surface restraint, grid rhythm, color roles and real states. A screen built as a generic AI/SaaS template ([bans](../seenry/references/bans.md)) is a **High-severity hierarchy and craft blocker**, never "just preference".

If you built the surface yourself, say so and treat the verdict as self-review. A fresh agent context is better.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| One screen, component or diff | A ranked findings report, each finding with a fix | Fix the findings, then `seenry-break`; a whole app goes to `seenry-audit` |

## Evidence for each finding

Compare [component crops](../seenry/references/components.md) and real-size screens. Identify up to three consequential details to refine. Report all functional blockers. Separate missing product evidence from mechanical faults. Show a measurement, screenshot or failing check. Respect deliberate project choices. A short review with no actionable findings is valid.

**High on sight** (never averaged down because the surface is minor):
- an interactive control with no accessible name, no visible focus, or no keyboard path
- content or a control clipped, overlapped or unreachable at 320px, at 200% zoom or behind the keyboard
- text or control contrast below its required ratio on the surface it actually renders on
- state or meaning carried by color alone, or by motion alone
- motion that ignores `prefers-reduced-motion`, or animation on a 100+/day or keyboard-driven action
- a destructive action with no confirmation, undo or distinct treatment
- truncated content with no way to reach the full value; an error with no way to recover
- a semantic color used against its meaning (danger color on a safe action)
- placeholder material shipped as final (gradient standing in for an image, lorem ipsum, fake testimonials)
- **generic / Tier-1–4 AI-slop template shipped as finished** (purple/indigo gradient meshes, 3-col centered icon-in-circle cards, hero pills, macOS `•••` dots, `Most popular` pricing clones, AI buzzwords, **OR** Tier-4 spec-sheet slop: `TIER4_SPEC_SHEET_SLOP` unprompted `#F5F4F0 + #E8491D` bone+vermilion + cold telemetry `LAT`/`EPOCH`/`Plate 02`, `SYNTHETIC_CANVAS_CRUTCH` procedural `<canvas>` waves standing in for hero art, `ART_DIRECTION_DEFICIT`, `CRM_TABLE_SLOP` bare gray static tables with initials circles, and `MOBILE_WEB_SHRINK` shrunk desktop web layouts on phone frames). A clean-but-bland template or Tier-4 spec sheet NEVER gets a **Ship** verdict — block it and cite the studio structural fix!

**Never false-flag real studio idioms:** intentional `11–12.5px` tabular monospace archival indices/colophons (`A002`, `01 · IST 22:09`), monumental `>80px` editorial mastheads (`88–284px`), `1px` zero-shadow architectural grids, and deliberate `1.0×` Swiss monoscale are verified studio craft ([Studio DNA](../seenry/references/studio-dna.md)), not defects.

**Prefer the cheaper fix.** Propose the earliest that works: delete (a line space already carries, an animation that shouldn't exist), use the platform (native element, native focus ring), reuse a project token or component, correct a value, and only then add something new.

**Consolidate.** One root cause is one row with every location. Report at most 15 findings; triggers first. If the cap cuts findings, say how many.

## Choose the mode

| The user asks | Mode |
| --- | --- |
| "Review / critique / audit this page, screen or site" | **Screen review** |
| "Review this branch / PR / commit / my changes" | **Change review**: run `git diff` against the base, list changed UI surfaces, render them before and after, review only those |
| "Stress test / break this component" | **Stress test**, with `seenry-break` |
| "Is this accessible / WCAG" | **Screen review**, accessibility pass only, with [the checklist](../seenry-craft/references/accessibility.md); `better-accessibility`, when installed, deepens it ([companions](../seenry/references/companions.md)) |
| "Review / improve the animations", "where should this animate" | **Motion review** |
| "How was this built / explain this interaction" | **Explain** |

## Screen review

1. **Render.** Open the page at 1440 and 390 (plus 320 for overflow). Screenshot each. Exercise the main action with pointer and keyboard.
   - **Review the complete flow before its motion.** State the component's purpose, how people enter, each meaningful action and its visible outcome. Check discoverability, appropriate Back/Cancel/dismissal behavior, focus return, relevant empty/error/disabled states, repeated or interrupted actions, and phone fit. Mark a state not applicable only with a reason; untested states remain unverified.
   - **Use flow-appropriate dismissal.** A confirmation dialog can use Cancel and Escape with native modal behavior; a navigation flow can use Back. Do not require an extra Close or X button on every dialog. A source-point return control is a spatial criterion for a directly expanding card or toggle flow, not a universal dialog requirement. Existing controls still need clear names, usable targets, visible focus and correct outcomes.
2. **Measure.** Run `node ../seenry/scripts/audit_page.mjs <url or file> --widths 1440,390,320 --shots <dir>` ([page audit](../seenry/scripts/audit_page.mjs)); it combines the [system audit](../seenry/scripts/system_audit.mjs) and the [optical audit](../seenry/scripts/optical_audit.mjs) and works on any project. Record totals: font sizes, weights, families, radii, shadows, off-grid values, nested radius violations, components over limit, horizontal overflow, and per component the alignment anchors, near-miss edges and optical insets ([alignment](../seenry-craft/references/alignment.md)). Toggle the [grid overlay](../seenry/assets/layout-guides/README.md) to check shared edges.
   - **Trace every surface.** Open filters, change a value and return at both widths. Look for a second dialog even when the first closes. Check the [control choice](../seenry-craft/references/components.md#choose-the-surface), dismissal, focus, scroll position and the result after reload.
3. **Look in this order**, because earlier failures make later ones moot:
   - **Job and hierarchy.** Within 5 seconds, is it clear what this is, for whom, and what to do next? Is the primary action the most prominent control?
   - **Material and anchors.** Real images, icons and data, or placeholders? Does every element align to an edge or center line of another, or do some float? Is there one dominant element and one detail layer?
   - **Layout.** Shared content edges, section rhythm, grouping (2x rule), reading order, phone reflow.
   - **Type.** Compare actual weights, sizes and families across matching labels and controls, including changed states. Look at display tracking, line length and wrapping. Inspect [type and separators](../seenry/references/outcome-checks.md#type-and-separators). Flag a redundant distinction only when you can show it. Keep necessary boundaries, state cues and supplied words.
   - **Continuity.** Check [scrollbar changes](../seenry/references/outcome-checks.md#scrollbar-changes) between unequal page heights, during filtering and when locking scroll. Compare the same controls at the same width.
   - **Attention.** Remove each optional illustration in a local comparison. State what it helped the visitor see or do. Keep an image that carries the identity or clarifies the decision. Cut filler even if a score prefers it.
   - **Identity.** Preserve supplied marks. Compare new lettering with and without the symbol in the actual header. Could a competitor use it unchanged? Check small and in one colour.
   - **Color and surface.** Compare the same content on a neutral ground. Find the selection without hue. Verify contrast, elevation and concentric radii.
   - **Components and states.** Hover, focus, active, disabled, loading, empty, error, overflow. Hover changes colour only and press is a small scale on real controls; a hover lift, scale or new shadow, or a heavy pressed style, is a finding unless the person asked for it ([design practices](../seenry/references/design-practices.md#hover-and-press)).
   - **Content.** Specific or generic copy, realistic data, claims with proof.
   - **Accessibility.** Try browser Back and arrow selection. Check focus return, visible names, contrast under text on photos, targets, zoom and a [motion reversal](../seenry/references/outcome-checks.md#optional-checks-on-a-local-fixture).
   - **[Second pass](../seenry/references/outcome-checks.md#second-pass).** Compare the whole page with quieter titles and buttons. Hide dividers and charts. Restore what helps someone scan, choose or recover. Check the answer and the next useful action at phone and short laptop heights.
4. **Compare** against a reference when useful: with Seenry MCP, pull the same page type from 2–3 strong sites (`search_references` with `page_type`, or `list_sites` + `get_design`) and name the specific relationship that differs. See [benchmarks](../seenry/references/benchmarks.md).

## Report format

One table, ranked by severity, one row per root cause, every location listed:

| Sev | Where | Now | Change to | Why |
| --- | --- | --- | --- | --- |
| High | `Hero.tsx:14` | h1 72px / 800 / 0 tracking / 1.2 | 56px / 500 / −0.03em / 1.05 | Heavy default display reads as template; see benchmarks |
| High | pricing, 390px | tiers overflow, horizontal scroll | stack tiers, CTA full-width | content hidden at supported width |
| Med | `Card.tsx:8` | radius 16 with 12 inset, image radius 16 | image radius 4 | non-concentric corners |

- **High**: blocks the task or hides content/actions at a supported size, fails contrast or keyboard, or reads immediately as generated.
- **Med**: harms hierarchy, consistency or clarity.
- **Low**: polish.

Then: system audit totals at both widths, what was verified, what was not verified (motion, screen reader, device), and a one-line verdict: **Ship**, **Fix then ship** (Med only) or **Block** (any High). Do not rewrite the page unasked; offer to apply the fixes.

## Change review

The question is "did this change make the interface worse?", not "what is wrong with this codebase?".

1. **Resolve the scope.** With a named PR, branch or commit range, use it. Otherwise: commits ahead of the merge base with the default branch plus uncommitted changes; else uncommitted changes only; else stop and ask what to review.
2. **Expand files to surfaces.** A changed token, shared component or stylesheet affects every screen that uses it; list those screens. Render the affected states at both widths before (a worktree or `git stash`) and after, and run the page audit on both.
3. **Read the removed lines.** Deleted focus styles, `aria-*` attributes, `alt` text, reduced-motion blocks, `min-width: 0`, labels and error handling are regressions even when the added code looks fine.
4. **Hold the change to its stated intent** (PR description, commit message): a half-finished rollout is a finding.
5. **Classify every finding:** **Introduced** (new problem), **Regression** (something that worked now doesn't; a regression against a high-on-sight trigger is High), **Pre-existing** (report at most three, in their own section, outside the verdict).
6. Flag hard-coded values that bypass tokens, by file and line. Leave correctness, security and performance to the regular code review.

## Motion review

Inventory every transition, animation and gesture in scope: frequency tier, purpose, tool, properties, duration, curve or spring, interruption, reduced-motion and hover gating. Watch each at normal speed and at 10% in the DevTools Animations panel. Judge against the [motion standards](references/motion-standards.md): ten standards, the flag-on-sight list, the fix order, the Before / After / Why table and a Block or Approve verdict. List missed opportunities and rejected candidates as well. To remove motion, hand over to `seenry-subtract`; to plan fixes across a whole app, `seenry-audit`. When `review-animations` is installed, run it as a second reviewer and merge its findings into this report ([companions](../seenry/references/companions.md)).

## Stress test

Use `seenry-break`: it maps every value a component renders, builds a realistic worst-case dataset, puts it behind a Demo / Worst case toggle, and reports what broke with the fix for each. For a quick pass without a toggle, render the component on a scratch page with empty, one-character, long, unbroken (email, URL), emoji, CJK and RTL content, 0, 1 and 1,000,000 counts, every state, and widths 240, 320, 390, 768 and 1200 at 200% zoom, then report failures in the table format.

## Explain

Describe what is observed, then how it is likely built, then why it works for the task. Separate observed from inferred. For a live site, read the DOM and computed styles; for motion, record or step through frames at normal speed (a screenshot never proves timing). With Seenry MCP, `get_page_motion` and `get_design` give recordings and measured styles. End with how to adapt the mechanism to the user's product without copying brand assets.
