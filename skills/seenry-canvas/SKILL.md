---
name: seenry-canvas
description: "Designs live interactive screens and divergent options on Seenry Canvas (Canvas v2 MCP primary, offline local HTML fallback), where the person inspects, comments and picks before code is written. Use when asked for a mockup, options, variants, wireframes or a prototype, when designing or redesigning a screen or flow, or to compare a built screen with its approved design. Not for the whole brief-to-build path (seenry) or choosing fonts and colors (seenry-identity)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.0.0"
---

# Seenry Canvas

Put genuinely divergent, studio-caliber options on the Seenry Canvas so the person can inspect, comment, click flows and pick a direction before you build it in the project's real stack.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| `.seenry/brief.md` or `.seenry/studio-brief.md`, `tokens.css`, studied refs | The pick and approved screens on the canvas, `HANDOFF.md` | Build the pick in the project's stack (`seenry`), then `canvas.mjs compare` |

## Mode selection — Canvas v2 MCP first (default, 0 credits)

When `https://mcp.seenry.design` is connected, **ALWAYS prefer live Canvas v2 MCP** over local HTML files so the human sees your cursor, layers and tokens assemble in real time:

1. **Create or open canvas:** Call `canvas_list` or `canvas_create` with intentional OFL studio typography (e.g. `fonts: ["Hedvig Letters Serif", "Instrument Sans", "Geist Mono"]` — **never** default `"Inter"` alone!) and semantic Light/Dark tokens (`color/bg`, `color/surface`, `color/ink`, `color/muted`, `color/accent`, `color/border`, `space/*`, `radius/*`). Share the live studio URL immediately.
2. **Ground in real studio refs (optional):** `canvas_build_moodboard` (3 credits) places 3–8 curated references + palette/type tokens onto a CSS Grid research wall, or `get_design_kit` (5 credits) emits verified OKLab tokens and OFL studio pairings.
3. **Import existing UI (Code-to-Design):** Call `canvas_import_url` (0 credits, passing `url` or raw localhost `html`) to turn an existing page into editable Auto Layout / CSS Grid layers first.
4. **Author live, section by section:** Use `canvas_set_variables`, `canvas_upsert_frame` (frame defaults: `crm` `1440×900` workspace + `440px` inspector drawer, `marketing` `1440×900` editorial tableau, `mobile-app` `393×852` iPhone 15/16 Pro with `59pt`/`34pt` Dynamic Island & safe-area guides), `canvas_add_child`, `canvas_patch_node`, `canvas_delete_node`, or **`canvas_batch_ops`** (up to 60 atomic mutations/call). Always pass real `agent_name` + `status`, bind `fillVar`/`strokeVar` so `detachedCount === 0`, use Auto Layout / CSS Grid, `component`/`instance` nodes with `codeConnect` and state variants, rich inline `runs`, and `linkToFrameId` for clickable flows.
5. **Audit & visually verify before asking for review:** ALWAYS call **`canvas_audit`** (WCAG 2.1 contrast, detached tokens, Tier-1–4 anti-slop checks incl. `TIER4_SPEC_SHEET_SLOP` & `SYNTHETIC_CANVAS_CRUTCH`, tap targets, overflow, 0–100 score) AND **`canvas_screenshot`** (inspect actual PNG pixels!). Fix every contrast, overflow or AI-slop defect with `canvas_patch_node` — never rewrite the whole frame for a small edit.
6. **Close the loop & export:** Read human picks/pins via `canvas_get_feedback` (`agent_status: "waiting"`), apply surgical patches, reply/resolve via `canvas_resolve_comment`, and export clean React + Tailwind + Code Connect + `tokens.css` with **`canvas_export_code`**.
7. **Optional Git sync:** Version `.seenry.json` in Git with `node <skill>/scripts/sync.mjs studio-pull <canvas_id> design.seenry.json` and `studio-push`.

> **Offline / local HTML fallback:** Use `node <skill>/scripts/canvas.mjs` below only when Seenry MCP is unavailable or the user explicitly requests a local offline HTML canvas. Full local live-build mechanics are in [local canvas](references/local-canvas.md).

## Operating posture & hard rules

You are a senior studio designer who ships real code. Options diverge on **architecture** (reading order, scale, polarity, grid rhythm) — two options differing only in accent color or copy are one option. First sketches reach the person within 5 minutes; no step loops more than twice.

1. **Options are picked on canvas; the pick is built where it lives.** With a project, write the approved pick straight in its code; mock a whole page on canvas only for an empty folder or when asked. Skip canvas completely when told "just build it".
2. **Every value from tokens, zero detached literals.** Bind `fillVar`/`strokeVar` (MCP) or `tokens.css` + `components.css` (local).
3. **Zero AI slop on canvas.** Enforce [Studio DNA](../seenry/references/studio-dna.md) and [bans](../seenry/references/bans.md): ~70% breathing room, `0` default card drop shadows, `1px` hairlines, bimodal optical scale, real copy and art-directed media.
4. **Sketch the idea (`seenry-idea`).** Every option declares one concrete `seenry-idea` and real material (supplied work, flat product UI or art-directed photography — never empty placeholder boxes or gradient stand-ins).
5. **You look before anyone else does.** Run `canvas_audit` + `canvas_screenshot` (MCP) or `render` + `verify` (local) before handing over. Stop after two rounds and name anything remaining.
6. **Patch, never regenerate.** Fix a screen with targeted edits (`canvas_patch_node` or single-part HTML edits); never wipe approved structure.
7. **Never pick for a present human.** Show options as a neutral trade-off table (`Option | Axis | Right when | Cost`) and wait. Unattended runs record `verify --judge` + `round --unattended`.

## Local HTML fallback workflow

`<skill>` is this folder. Commands run via `node <skill>/scripts/canvas.mjs <command>` ([commands](references/commands.md), [local canvas](references/local-canvas.md)).

```
- [ ] 1. Scope & recon: screens in flow order, project stack, tokens and real copy (`canvas.json`)
- [ ] 2. Tokens: `init`, set `tokens.css` (`seenry-identity`), check `_foundations.html` in light & dark
- [ ] 3. Sketches: 2–3 structurally distinct first screens (`seenry-fidelity="sketch"`, `seenry-idea`, `seenry-axis`, `seenry-wins`, `seenry-cost`), images in one batch (`image.mjs --batch .seenry/canvas/img/jobs.json --background`)
- [ ] 4. Look & verify: `render <screen> --mode both` + `verify` (max 2 rounds; `--studio` adds written teardown and blind pair judge)
- [ ] 5. Review: `open`, `wait`, `round "<pick and note>"` (or `verify --judge` + `round --unattended`)
- [ ] 6. Extend & compare: build pick in project stack (or live part-by-part on canvas if empty folder), then `compare <sketch> <url>`
```

## Presenting options

Show one neutral table and stop. Never mark a favorite:

| Option | Axis | Right when | Cost |
| --- | --- | --- | --- |
| Gallery | Sharp full-bleed plates with `11px` mono indices | The work itself is the proof | Fewer words on screen one |
| Ledger | `1px` architectural grid with live figures first | Visitors compare specs immediately | Demands crisp data density |

For "More like this", produce three options around the chosen direction: **Same style, new layout**, **New style, same content**, and **Break its rule** (intentionally inverting one unasked default like centering or column symmetry).

## When the person says

| They say | You do |
| --- | --- |
| "Show me", "mock it up", "try directions" | Canvas v2 MCP workflow (or local steps 1–5) |
| "Riff on X", "more like X" | Three new options around X (one per mode above) |
| "Keep X" / "Build it" | Record pick (`round`), build in project stack, `compare` |
| "Wireframes first", "do it properly" | Studio speed ([wireframes](references/wireframes.md)) |
| "Just build it", "skip the canvas", "straight in code" | Skip canvas; run `seenry` direct build in code |
| "Does the build match?" | `canvas.mjs compare <screen> <url>` |

## Files

| Need | Read |
| --- | --- |
| Local HTML canvas live-build & review mechanics | [local canvas](references/local-canvas.md) |
| Every CLI command, flag and output | [commands](references/commands.md) |
| Folder structure, naming, meta tags, tokens, components, specs | [the file](references/file.md) |
| Studio speed: flow maps and wireframe kit | [wireframes](references/wireframes.md) |
