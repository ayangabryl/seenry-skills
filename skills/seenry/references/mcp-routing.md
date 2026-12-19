# Seenry MCP Studio Routing

Compact workflow map for `https://mcp.seenry.design` (55 tools across 4 stages, plus `?mode=build` for a compact 9-tool build slice; authenticates via OAuth 2.1 or `Authorization: Bearer <key>`). Always read `get_library_guide` and live tool schemas on a connected server; treat [research](research.md) for deep evidence rules and `mcp-tools.json` strictly as an offline schema snapshot.

## 4 Workflow Stages

### 1. Director (3 tools — Mandatory 4-Call v7.0 Grounding Loop)
| Goal | Tool | Notes |
| --- | --- | --- |
| Plan a new page, screen or redesign | `design_direction` | Pass 1–2 short public terms + `surface` + `archetype` (10 archetypes incl. `crm`, `marketing`, `mobile-app`) + `studioLineage` (1 of 12) + **5 Taste Dials** (`variance`, `warmth`, `artDirection`, `density`, `motion`). Returns grounded `studioDna`, art-direction plan, chromatic world, and anti-slop guardrails. |
| Study 3 real studio pixels + tokens | `get_level_bar` / `search_curated_references` / `compare_app_flows` → `get_design_kit` | Inspect 3 full-size real studio screenshots matched to `(archetype, lineage, warmth)`, then pull lineage-true OKLab/OFL tokens via `get_design_kit` (never vermilion autopilot!). |
| Verify finished local render | `design_review` | Send real observed measurements from `measure.mjs --probe` at 390/1024/1440px L+D (incl. `tier4`, `crm`, and `mobile` ergonomics bags). Fix and re-check up to twice. |
| Save an explicit user correction | `design_feedback` | Only when `allowFeedback: true` and the human explicitly corrected a design choice. Never infer from silence. |

### 2. Research & Craft Synthesis (10 tools)
| Goal | Tool | Notes |
| --- | --- | --- |
| Pull 3 craft-bar references fast | `get_level_bar` | Pass `section` (e.g. `Hero`) + single-word category query `q`. Prioritizes curated 4–5★ studio work. |
| Multi-angle studio research for a concrete brief | `research_design_brief` | Pass up to 3 short structural queries (`"editorial portfolio"`, `"pricing table"`, named studio) + constraints. Reuses context cleanly. |
| Compare good vs bad craft in a domain | `get_craft_contrast` | Surfaces high-craft studio patterns beside recurring low-craft slop flaws to avoid. |
| Generate ready-to-apply W3C/CSS tokens from refs | `get_design_kit` | Pass 1–5 inspected reference IDs (or query + optional `brand_hex`) for calibrated OKLab paper/ink/accent tokens, OFL studio font pairings and scale rules. |
| Measure shared ranges across 2–8 live pages | `compare_measurements` | Compares H1/body ratio, tracking, radii, padding and surface styles across captured pages. |
| Deep-inspect one selected reference | `get_reference_context` | Bundles full-size screenshots, surrounding sections/flow steps, motion data and bounded `DESIGN.md` excerpts. |
| Borrow a cross-category studio move | `borrow_references` | Finds high-craft structural ideas outside the product's own cliché category. |

### 3. Library Inspection (26 tools — Pixels Over Metadata)
- **Curated studio picks first:** `search_curated_references` (`min_rating: 4`) — human editorial reviews catch expressive/kinetic studios that automated scores miss.
- **Websites & sections:** `search_references`, `list_sites`, `search_sections`, then `get_page`, `get_screenshot`, `get_tokens`, `get_design` (use `focus` to avoid huge dumps).
- **Motion & interaction:** `get_page_motion`, `search_designs(family: "motion")`, `get_design_video` (static screenshots never prove timing or easing).
- **Mobile apps & flows:** `search_app_flows` → `get_app_flow` (page to completion), `search_app_screens` for specific states (empty, error, paywall).
- **Visual similarity & discovery:** `discover_references` (broad catalog), `find_similar_references` (visual neighbors), `get_reference_asset` (actual full-resolution PNG/WebP/video pixels).

### 4. Canvas Studio (16 tools, 0 Credits — Options & Live Co-Design)
- **Setup & tokens:** `canvas_list` / `canvas_create` → `canvas_set_variables` (Light + Dark semantic tokens, zero detached fills).
- **Moodboard & import:** `canvas_build_moodboard` (3–8 curated refs on a grid wall) · `canvas_import_url` (Code-to-Design from live URL or localhost HTML).
- **Author fast:** `canvas_upsert_frame`, `canvas_add_child`, `canvas_patch_node`, `canvas_batch_ops` (up to 60 atomic ops/call, pass `agent_name` + `status`).
- **Verify & hand off:** ALWAYS run `canvas_audit` + `canvas_screenshot` before showing the user → read human picks via `canvas_get_feedback` / `canvas_resolve_comment` → export code via `canvas_export_code`.

## Hard Research Hygiene
- **Inspect real pixels** before citing a reference; retrieval rank is not visual quality.
- **Never ship reference media** — temporary signed URLs are for study only; produce original/licensed assets via `seenry-assets`.
- **Keep private data local** — never send raw user prompts, file paths, proprietary code or secrets to MCP.
- **Fallback cleanly** — if MCP is disconnected or quota is reached, use [Studio DNA](studio-dna.md), [benchmarks](benchmarks.md) and live captures via `scripts/render_page.mjs` without stalling.
