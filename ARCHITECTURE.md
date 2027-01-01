# Seenry architecture

## From request to verified behavior

The router reads the request, existing project and saved preferences. The connected server supplies inspectable examples and measurements. A capture can show a layout, while task completion requires an interaction check. AI tags and editorial notes are fallible search hints.

The default path in `start.mjs` identifies a task and proposes a check. `measure.mjs` collects per-width and per-theme observations. Optional local outcome fixtures assert the difference between a starting value and the expected result. The board keeps style diagnostics separate from measured defects. An unattended run stays unapproved and never opts into a model request.

Use `--studio` to explore the historical style studies or explicitly request a critic. The default build path requires neither. When someone requests alternatives, `seenry-canvas` records the pick and the implementation stays in the target project.

## From a reference to a correction

Previously the starter and hosted planner could suggest unrelated examples independently. A clean functional report said nothing about what the agent had seen. The comparison board could also display an old desktop screenshot during a phone-only run.

The shared `visual-study.mjs` now supplies a source, a single focus and a question. The starter and hosted planner use the same vocabulary. The server can suggest an inspectable screen. This is a candidate until the agent actually opens it. A supplied example or approved sibling takes precedence over optional finish examples. No extra tool calls run automatically.

The agent compares the relevant state locally. Only closed categories go into the optional per-render comparison. A lost relationship yields a repair at the affected width. Missing observations are explicit, including for older clients. The server cannot inspect screenshots through this field or certify design quality.

## Canonical skills (14, uniform v10.20.1)

Each skill does one focused job so the agent's context stays sharp:

- `seenry` owns the default build and verification workflow and routes to the specialist skills.
- `seenry-identity` owns brand direction, cliché-kill, OFL/Fontshare/foundry type pairings, OKLCH color systems, direct-build fast-path tokens, and font-file provenance (`identity.mjs`).
- `seenry-canvas` owns collaborative visual exploration: Canvas v2 MCP primary (`canvas_*` variables, moodboards, batch authoring, `canvas_audit`, feedback, code export) plus offline local HTML canvas fallback (`canvas.mjs`).
- `seenry-components` owns component reuse, state changes, interruption, recovery and checks across container sizes.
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

## Evidence and packaging

- Keep the main skill small. Load topic files for the current decision.
- Keep measured CSS, inferred intent and reported task outcomes distinct. A rated subset of captured studios cannot define a general rule for font choice, spacing or density.
- Verify the 55 tool schemas and all 14 versioned skills during packaging. Use the local project and supplied references if the library is unavailable.
