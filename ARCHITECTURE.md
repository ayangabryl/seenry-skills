# Seenry architecture

## Studio creative direction in real code

AI-generated interfaces converge on the same statistical average: purple-indigo hero gradients, untuned `Inter` at timid `1.6×` scale, three centered icon-in-circle feature cards, decorative eyebrow pills, floating shadows and buzzword copy. A flat list of banned clichés merely nudges a model toward its second-favorite template, and a preset compiler traps strong models in toy standalone HTML skeletons instead of idiomatic framework code.

Real independent design studios escape generic averages through three habits that **Seenry v4.0.0** builds directly into the agent loop:

1. **Study real pixels and measurements before touching layout.** Every build opens full-size studio references via Seenry MCP (2 in-category + 1 independent studio or cultural craft anchor, prioritizing human 4–5★ editorial picks so expressive studios are never missed by automated scoring) and distills a razor 20-line `.seenry/studio-brief.md` naming **The Cliché to Kill**, **Measured DNA**, **Singular Creative Concept**, **Palette Origin**, and **Type Pairing**.
2. **Design system first, architectural composition second.** Commit to self-hosted OFL or foundry typography, bimodal optical scale (`3.4×–12×` expressive OR explicit `1.0×` Swiss monoscale), `1 paper + 1 ink + 0–1 razor accent` in OKLCH, and `0` default shadows (`1px` hairlines and tonal steps) directly inside the real project stack (React, Next.js, Astro, Vite, Tailwind, SwiftUI). Sections vary structurally — no two adjacent bands share a grid, alignment or column count — with ~70% breathing room.
3. **Closed visual + DOM + anti-slop verification loop.** Render live builds at `1440×900`, `1024×768` and `390×844` (light and dark), inspect rendered screenshots visually beside the studied studio anchors, run deterministic telemetry & anti-slop gates (`measure.mjs`, `review_board.mjs`, `check.mjs`, MCP `design_review`), and fix every real flaw across up to three rounds.

When a person asks for options or live co-design, `seenry-canvas` places 2–3 distinct structural hero directions side by side on **Canvas v2 MCP** (primary, 0 credits) or the zero-dependency offline Node HTML canvas (`canvas.mjs`) before building the chosen direction in the project's code.

## Canonical skills (13, uniform v4.0.0)

Each skill does one focused job so the agent's context stays sharp:

- `seenry` owns the 5-stage Studio Creative Direction Loop, hard studio laws, anti-slop bans, Studio DNA canon, style compositional grammars, and routing.
- `seenry-identity` owns brand direction, cliché-kill, OFL/Fontshare/foundry type pairings, OKLCH color systems, direct-build fast-path tokens, and font-file provenance (`identity.mjs`).
- `seenry-canvas` owns collaborative visual exploration: Canvas v2 MCP primary (`canvas_*` variables, moodboards, batch authoring, `canvas_audit`, feedback, code export) plus offline local HTML canvas fallback (`canvas.mjs`).
- `seenry-craft` owns exact interface polish: asymmetric studio grids, negative-space ratios, type scale, concentric radius, `1px` architectural hairlines, tonal elevation, icons, hit areas and component states. Adapted in part from Jakub Krehel's and Emil Kowalski's MIT-licensed skills.
- `seenry-motion` owns behavior over time: frequency gate, measured curves, studio motion signatures (page-load sequencing, optical clip/blur reveals, pointer-intent row previews, View Transitions), recipes, gestures, `MOTION.md` and scoring. Adapts Emil Kowalski's MIT-licensed motion principles.
- `seenry-review` owns ranked design critique, UI diff review, accessibility checks and strict motion review — elevating generic AI-slop templates to a High-on-sight blocker while protecting legitimate studio idioms.
- `seenry-break` owns realistic worst-case stress testing behind a Demo / Worst case toggle.
- `seenry-subtract` owns disciplined removal of unneeded motion, cards, badges and decoration; never adds.
- `seenry-audit` owns whole-app surveys and self-contained implementation plans executable by another agent or smaller model.
- `seenry-libraries` owns choosing maintained UI libraries checked live on npm (`check.mjs`) before hand-rolling complex primitives.
- `seenry-assets` owns art-directed imagery, icons, textures and font files with provenance.
- `seenry-apps` owns native mobile screens, flows, HIG semantics, Reanimated motion and modern Swift.
- `seenry-video` directs and renders product films as code.

## Empirical foundation & token discipline

- **Single source of truth per rule.** `seenry/SKILL.md` stays compact (~105 lines) and links on-demand references only at the stage that needs them (`studio-dna.md`, `bans.md`, `mcp-routing.md`, `look.md`, `execution-bar.md`, `unslop.md`, and 16 `styles/*.md` compositional grammars).
- **Calibrated on real studio data.** Guardrails are derived from 36,643 scored Seenry assets and 25 verified 5★ studios, explicitly distinguishing real studio idioms (`11–12.5px` tabular mono archival indices, `>80px` editorial mastheads, `1px` hairline grids, deliberate `1.0×` Swiss monoscale, flat grid-locked pigments) from template AI slop.
- **Graceful MCP fallback.** Connected agents use the 55-tool Seenry MCP server (`https://mcp.seenry.design`, OAuth 2.1 or Bearer key, or `?mode=build` 9-tool slice). Without MCP, agents fall back seamlessly to `studio-dna.md`, `benchmarks.md`, and live browser captures without blocking.
