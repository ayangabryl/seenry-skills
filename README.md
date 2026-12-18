# Seenry skills

Studio-caliber design skills for AI coding agents (**v4.0.0**). Build directly in your real project stack (React, Next.js, Astro, Vite, Tailwind, SwiftUI, Expo) from studied independent-studio references, measured CSS evidence, and rendered visual verification — zero generic AI slop. Ask for options when you want side-by-side directions on the Seenry Canvas before building.

| Skill | Use it for |
| --- | --- |
| [seenry](skills/seenry/SKILL.md) | Start here for any design task. The 5-stage Studio Creative Direction Loop from studied pixels to verified code, plus routing to every specialist skill |
| [seenry-identity](skills/seenry-identity/SKILL.md) | Type and color before any screen: cliché-kill, intentional OFL/Fontshare/foundry studio pairings (`Instrument Sans`, `Newsreader`, `Hedvig Letters Serif`, `Geist`, `Plus Jakarta Sans`, `Geist Mono`), bimodal optical scale, OKLCH palettes, direct-build fast path or canvas specimens, and self-hosted font licenses |
| [seenry-canvas](skills/seenry-canvas/SKILL.md) | Live collaborative design canvas for AI agents: Canvas v2 MCP (`canvas_*` tools, 0 credits) primary for co-design, moodboards, variables, `canvas_audit` and feedback, plus a zero-dependency local Node HTML canvas fallback (`canvas.mjs`) |
| [seenry-craft](skills/seenry-craft/SKILL.md) | Exact values for type, spacing, asymmetric studio grids, negative-space ratios, concentric radius, `1px` architectural hairlines, tonal elevation, contrast, icons, hit areas and component states |
| [seenry-motion](skills/seenry-motion/SKILL.md) | Whether something should move, then how: frequency gate, measured curves, studio motion signatures (page-load sequencing, optical clip/blur reveals, pointer-intent previews, View Transitions), recipes, choreography, gestures, `MOTION.md` and scoring |
| [seenry-review](skills/seenry-review/SKILL.md) | Design critique, UI diff review, accessibility check and motion audit — treats generic AI-slop templates as a High-on-sight blocker while honoring real studio idioms |
| [seenry-break](skills/seenry-break/SKILL.md) | Stress-testing a component or screen with realistic worst-case data behind a Demo / Worst case toggle, with a fix for every break |
| [seenry-subtract](skills/seenry-subtract/SKILL.md) | Removing motion, cards, badges and decoration that do not earn their place; only deletes or reduces |
| [seenry-audit](skills/seenry-audit/SKILL.md) | Whole-app survey into ranked findings and self-contained implementation plans another agent or cheaper model can execute |
| [seenry-libraries](skills/seenry-libraries/SKILL.md) | The right maintained library for a UI job before building by hand (~115 packages by job: primitives, toasts, NumberFlow, motion, drag, tables, charts, editors, media, AI chat, React Native), checked on npm |
| [seenry-assets](skills/seenry-assets/SKILL.md) | Art-directed photos, icons, textures and self-hosted fonts with license provenance for every file |
| [seenry-apps](skills/seenry-apps/SKILL.md) | Native-feeling mobile screens and flows (SwiftUI, UIKit, React Native, Expo, Flutter), Reanimated motion and modern Swift |
| [seenry-video](skills/seenry-video/SKILL.md) | Product films as code, from studied references to a mastered MP4 |

## The 5-Stage Studio Creative Direction Loop

Grounded in empirical measurements across **36,643 scored Seenry assets** and **25 verified 5★ independent studios and product leaders** (RXK Studio, Aino, The New Company, Bürocratik, Metalab, Lué Studio, Cosmos, Are.na, Midday, Spiral, Vercel, Linear, Bang & Olufsen, Memphis Milano, Fey, Rauno Freiberg, Studio Dumbar, Emil Kowalski — codified in [Studio DNA](skills/seenry/references/studio-dna.md)):

1. **Study real studio pixels.** Open three full-size references via Seenry MCP (`design_direction`, `search_curated_references`, `get_level_bar`, `get_reference_context`, `get_tokens`): two in-category plus one independent studio or cultural craft anchor. Write a 20-line `.seenry/studio-brief.md` naming **The Cliché to Kill**, **Measured DNA**, **Singular Creative Concept**, **Palette Origin**, and **Type Pairing**.
2. **Design system first.** Self-host intentional OFL or foundry typography (never untuned `Inter` default), commit to bimodal optical scale (`3.4×–12×` expressive display OR explicit `1.0×` Swiss monoscale — never timid `1.5×–2.0×`), enforce `1 paper + 1 ink + 0–1 razor accent` in OKLCH, and default to `0` drop shadows (`1px` hairlines and tonal steps).
3. **Architectural composition in real code.** Build directly in the project's framework with varied section skeletons (no two adjacent sections share a grid, alignment or column count), ~70% breathing room, space and `1px` hairlines before boxed cards, full-bleed or clean-inset media plates, and authentic domain copy free of AI buzzwords or invented metrics.
4. **Purposeful motion and complete states.** Pass every movement through the `seenry-motion` frequency gate, earn one signature studio moment, honor `prefers-reduced-motion`, and ship every interactive, focus, loading, empty and error state.
5. **Visual, DOM and anti-slop loop.** Render at `1440×900`, `1024×768` and `390×844` (light and dark), inspect screenshots visually beside studied studio references, run `measure.mjs` / `check.mjs` + MCP `design_review`, and eliminate every slop tell across up to three rounds.

### When you request options (Canvas)

Ask for options ("show options", "mock up directions", "canvas") or enable them in your preferences to explore 2–3 distinct structural hero directions side by side before building the pick in code:

- **Cloud Canvas v2 (primary, 0 credits):** `seenry-canvas` drives the live collaborative canvas directly over Seenry MCP (`canvas_create`, `canvas_set_variables`, `canvas_build_moodboard`, `canvas_batch_ops`, `canvas_audit`, `canvas_screenshot`, `canvas_get_feedback`, `canvas_export_code`).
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
- **Library (26):** curated 4–5★ studio references, full-page captures, sections, measured CSS tokens, motion recordings, and iOS app screens & flows
- **Canvas Studio (16, 0 credits):** live collaborative boards, semantic variables, moodboards, batch frame authoring, `canvas_audit`, `canvas_screenshot`, human feedback, and code export

Connect via `?mode=build` for a compact 9-tool build slice when minimizing tool schema overhead. The server supports **OAuth 2.1** sign-in in OAuth-capable MCP clients as well as API keys (`Authorization: Bearer <key>`, Free: 50 library credits once; Pro: 2,000/month; Canvas tools cost 0 credits). [.mcp.json](.mcp.json) reads `SEENRY_PRO_KEY` when using Bearer auth. Without MCP, the skills fall back cleanly to [Studio DNA](skills/seenry/references/studio-dna.md), [benchmarks](skills/seenry/references/benchmarks.md), and local captures via `render_page.mjs`.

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

Automated checks validate package structure, anchor hygiene, uniform versions and deterministic anti-slop gates. They never replace looking at rendered screenshots at `1440×900`, `1024×768` and `390×844` beside real studio work.

Seenry is licensed under the [Apache License 2.0](LICENSE); see [NOTICE](NOTICE). Contributions follow [CONTRIBUTING.md](CONTRIBUTING.md), including Conventional Commits. Adapted guidance retains its authors' notices in [skill licenses](skills/seenry/licenses/NOTICE.md). External references remain research sources; use their code and media only under their own terms.
