# Seenry skills

Design skills for coding agents (**v10.19.1**). Seenry starts from your project, finds relevant examples and checks the result in code. You can use it without rating the library or requesting a model critique.

| Skill | Use it for |
| --- | --- |
| [seenry](skills/seenry/SKILL.md) | Start here. Connect the brief, existing design, references and verification. |
| [seenry-identity](skills/seenry-identity/SKILL.md) | Establish typography, color and accessible states with real copy. |
| [seenry-canvas](skills/seenry-canvas/SKILL.md) | Compare options, review a direction and build the selected design in code. |
| [seenry-components](skills/seenry-components/SKILL.md) | Build or repair one interaction in its real parent. Reuse project components and verify focus, recovery and layout stability. |
| [seenry-craft](skills/seenry-craft/SKILL.md) | Tune hierarchy, spacing, alignment, controls and states in context. |
| [seenry-motion](skills/seenry-motion/SKILL.md) | Whether something should move, then how: frequency gate, measured curves, studio motion signatures (page-load sequencing, optical clip/blur reveals, pointer-intent previews, View Transitions), recipes, choreography, gestures, `MOTION.md` and scoring |
| [seenry-review](skills/seenry-review/SKILL.md) | Design critique, UI diff review, accessibility check and motion audit — treats generic AI-slop templates as a High-on-sight blocker while honoring real studio idioms |
| [seenry-break](skills/seenry-break/SKILL.md) | Stress-testing a component or screen with realistic worst-case data behind a Demo / Worst case toggle, with a fix for every break |
| [seenry-subtract](skills/seenry-subtract/SKILL.md) | Removing motion, cards, badges and decoration that do not earn their place; only deletes or reduces |
| [seenry-audit](skills/seenry-audit/SKILL.md) | Whole-app survey into ranked findings and self-contained implementation plans another agent or cheaper model can execute |
| [seenry-libraries](skills/seenry-libraries/SKILL.md) | The right maintained library for a UI job before building by hand (~115 packages by job: primitives, toasts, NumberFlow, motion, drag, tables, charts, editors, media, AI chat, React Native), checked on npm |
| [seenry-assets](skills/seenry-assets/SKILL.md) | Art-directed photos, icons, textures and self-hosted fonts with license provenance for every file |
| [seenry-apps](skills/seenry-apps/SKILL.md) | Native-feeling mobile screens and flows (SwiftUI, UIKit, React Native, Expo, Flutter), Reanimated motion and modern Swift |
| [seenry-video](skills/seenry-video/SKILL.md) | Product films as code, from studied references to a mastered MP4 |

## How a build works

1. **Read the project.** Check nearby screens, styles and constraints. Apply saved preferences where there is still a choice.
2. **Inspect the evidence.** Open relevant references at full size. Match the actual subject, task and state. Drop mismatches, partial frames that hide the decision and broken media. Ratings are optional opinions.
3. **Choose an approach.** Use the project's material. Explain what the first screen needs to show and why this arrangement works for the task.
4. **Build in place.** Reuse working components and the existing visual language. Handle narrow layouts, keyboard input, empty results and recovery.
5. **Verify the result.** Inspect the rendered states and try a meaningful action. [Local outcome checks](skills/seenry/references/outcome-checks.md) can verify the destination or saved value in a fixture. Report failures and anything still unchecked.

The default checks run without a model critic, even unattended. Use `--studio` for an optional [style study](skills/seenry/references/otherkind-craft.md). The visitor task, composition and checks stay the same. Read industry examples only when they fit. Prior scores cannot certify this build.

### Starting a new interface

Keep the project's components and typography. For a new project, the [parts guide](skills/seenry/references/base.md) covers app, phone and public page layouts. Try the [interactive kiln example](skills/seenry/assets/examples/spyhole.html) in a local browser. Drag through the firing to see the temperature, chart, view and available action change together.

```sh
node skills/seenry/scripts/start.mjs "Job board for a bike repair workshop"
node skills/seenry/scripts/base.mjs --mode app --theme dark --out base
```

Choose the accent and typeface from the product. Use [the interaction guide](skills/seenry/references/moments.md) to plan what changes, how to undo it and what the person sees next.

### Editing a control or a whole project

The starter distinguishes an edit, a component, a page and a project. Use `--scope` to override it. Compare the [same control across views](skills/seenry/references/existing-project.md#compare-shared-parts) at matching widths. For an overlay, [measure visible movement and scroll return](skills/seenry/references/stability.md) through the whole interaction.

```sh
node skills/seenry/scripts/start.mjs --scope edit "Fix the shift when opening the filters"
node skills/seenry/scripts/component_compare.mjs settings.html --against profile.html --match 'save=footer .primary' --widths 390,1440
```

Use trusted local pages and Playwright. Add [`--states rest,hover,focus`](skills/seenry/references/component-states.md) to compare a control with real pointer and keyboard input. Repeat `--also billing.html` for more views. With fixture data, [save a local comparison board](skills/seenry/references/existing-project.md#side-by-side) with `--board .seenry/review`. This writes screenshots, so keep the folder private.

Inspect [cut-off text](skills/seenry/references/clipping.md) on narrow screens. Verify the actual action separately. Matching measurements can still describe two unusable controls.

For a release trial, [keep the first build and check what changes](evals/continuity/README.md) before and after a revision.

### When you request options (Canvas)

Ask for options ("show options", "mock up directions", "canvas") or enable them in your preferences to explore 2–3 distinct structural hero directions side by side before building the pick in code:

- **Cloud Canvas v2:** `seenry-canvas` drives the live collaborative canvas directly over Seenry MCP (`canvas_create`, `canvas_set_variables`, `canvas_build_moodboard`, `canvas_batch_ops`, `canvas_audit`, `canvas_screenshot`, `canvas_get_feedback`, `canvas_export_code`).
- **Offline local canvas (fallback):** `node skills/seenry-canvas/scripts/canvas.mjs open` serves a zero-dependency pan-and-zoom HTML canvas on `127.0.0.1` with live `tokens.css` foundations, `render`, `verify`, `pair`, and `compare`.

## Measured results

These results measured Seenry 0.1, before the v4.0.0 studio overhaul and Canvas v2. Treat the numbers below as historical baseline, not a claim about v4.0.0. A blind benchmark on October 7, 2026 compared Seenry with Seenry MCP against two public design skills ([Emil Kowalski](https://github.com/emilkowalski/skills), [Jakub Krehel](https://github.com/jakubkrehel/skills)) and no skill. Each condition ran Codex (Sol 6.1) on 10 edits inside two existing apps and 8 new sites from a one-line prompt (7 held out). Claude Opus judged shuffled screenshots blind (80 judgments per condition, 10-point scale).

| | Seenry + MCP | Emil | Jakub | No skill |
| --- | --- | --- | --- | --- |
| All 18 tasks | **7.99** | 6.84 | 6.53 | 6.61 |
| Edits, tuned tasks (7) | **7.69** | 7.19 | 6.78 | 6.69 |
| New sites, tuned tasks (4) | **8.25** | 5.88 | 6.62 | 6.56 |
| Held-out tasks (3 edits, 4 new sites) | **8.21** | 6.93 | 6.14 | 6.54 |

Against Emil's skill, Seenry won 59 judgments, tied 15 and lost 6, leading 15 of 18 tasks. A later timing rerun at `e650259` took 11–13 minutes per new site and 2–3 minutes per edit (blind Opus preference 5/8, 7.75 vs 7.38; earlier run measured at `ed2a30f`).

## Install

```sh
npx skills add ayangabryl/seenry-skills -g -y
```

With no `--agent`, the installer detects installed agents (Claude Code, Codex, Cursor, Antigravity, Gemini CLI, GitHub Copilot, Kimi Code and more) and installs for all of them. [SETUP.md](SETUP.md) has the one-paste setup prompt.

To update later, from any agent:

```sh
node ~/.agents/skills/seenry-canvas/scripts/canvas.mjs update
```

It runs `npx skills update` on the skills installed on disk (preserving removed skills), prints version changes, refreshes the always-on Seenry block in each agent's instruction file, and restarts any running local canvas.

Upgrading a full installation from before 10.12? Add the new component skill once. Skip this step if you chose to leave it out.

```sh
npx skills add ayangabryl/seenry-skills -g -y --skill seenry-components
```

Or clone and install locally (previews by default):

```sh
python3 scripts/install.py --apply
```

Replacing an older Seenry install: run with `--replace --apply`. Retired skill folders are archived, and the printed manifest works with `--rollback`.

Agents often skip an installed skill they were not told about. `--project <dir>` writes a short Seenry router block (between `<!-- seenry:start -->` and `<!-- seenry:end -->`) into the project's `AGENTS.md` (and `CLAUDE.md` when it does not import `@AGENTS.md`):

```sh
python3 scripts/install.py --project . --apply                      # skills and index; asks first when interactive
python3 scripts/install.py --project . --instructions-only --apply  # index only, e.g. after npx skills add
python3 scripts/install.py --project . --remove-instructions --apply
```

`--no-instructions` skips the index. Global files (`~/.codex/AGENTS.md`, `~/.claude/CLAUDE.md`) change only with `--global-instructions`. [evals/always-on](evals/always-on) measures skill activation with and without the index.

## Companion skills

Seenry works alone and alongside specialist skills by other authors. Install them from their own repositories; Seenry never bundles them. [Companions](skills/seenry/references/companions.md) defines lead ownership when both are installed; a missing companion never blocks.

```sh
npx skills add emilkowalski/skills --skill animate animate-expo animation-performance animation-vocabulary apple-design ask-emil ask-sonner break-ui choreograph emil-design-eng find-animation-opportunities gestures improve-animations learn-taste mobile-native pick-ui-library prototype remove-animations review-animations write-swift
npx skills add Jakubantalik/transitions.dev --skill transitions-dev transitions-polish
npx skills add Jakubantalik/Libraries.dev --skill libraries-dev
npx skills add jakubkrehel/skills --skill better-typography better-colors better-layout better-accessibility better-writing better-ui
```

Each repository keeps its own license and terms.

## Seenry MCP

The Seenry MCP server at `https://mcp.seenry.design` exposes **55 tools across 4 workflow stages** (see [MCP Studio Routing](skills/seenry/references/mcp-routing.md)):

- **Director (3):** `design_direction`, `design_review`, `design_feedback`
- **Research & Craft (10):** `get_level_bar`, `research_design_brief`, `get_craft_contrast`, `get_design_kit`, `compare_measurements`, `get_reference_context`, `borrow_references`, and related craft tools
- **Library (26):** task-specific references, full-page captures, sections, measured CSS tokens, motion recordings, and iOS app screens & flows
- **Canvas Studio (16):** live collaborative boards, semantic variables, moodboards, batch frame authoring, `canvas_audit`, `canvas_screenshot`, human feedback, and code export

Connect via `?mode=build` for a compact 10-tool build slice when minimizing tool schema overhead. The server supports **OAuth 2.1** sign-in in OAuth-capable MCP clients as well as API keys (`Authorization: Bearer <key>`, Free: 50 library credits once; Pro: 2,000/month; Canvas tools cost 0 credits). [.mcp.json](.mcp.json) reads `SEENRY_PRO_KEY` when using Bearer auth. Without MCP, the skills fall back cleanly to [Studio DNA](skills/seenry/references/studio-dna.md), [benchmarks](skills/seenry/references/benchmarks.md), and local captures via `render_page.mjs`.

Scripted offline research uses the same endpoint with `SEENRY_PRO_KEY`:

```sh
node skills/seenry/scripts/research.mjs --brief BRIEF.md --family websites --terms "<focused query>"
```

## Verify and contribute

```sh
python3 scripts/validate.py
python3 -m unittest discover -s tests
node --test tests/suite-orchestration.test.mjs tests/level-flow.test.mjs tests/style-briefs.test.mjs tests/motion-skill.test.mjs tests/start.test.mjs
node --test tests/canvas.test.mjs
node tests/system-audit.browser.mjs --playwright /path/to/node_modules/playwright/index.mjs
```

Automated checks validate package structure, anchor hygiene, uniform versions and reported outcomes and rendered states. They never replace looking at rendered screenshots at `1440×900`, `1024×768` and `390×844` beside real studio work.

Seenry is licensed under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md), including Conventional Commits. Adapted guidance retains its authors' notices in [skill licenses](skills/seenry/licenses/NOTICE.md). External references remain research sources; use their code and media only under their own terms.
