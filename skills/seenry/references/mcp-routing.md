# Seenry MCP Studio Routing

Use `https://mcp.seenry.design` for all 55 tools or `?mode=build` for 10 tools. Authenticate with OAuth or a private key. Follow live schemas. The [research guide](research.md) covers deeper study. The bundled `mcp-tools.json` is an offline snapshot.

## 4 Workflow Stages

### 1. Director (taste, components, full page, verification)
| Goal | Tool | Notes |
| --- | --- | --- |
| Plan a new page, screen or redesign | `design_direction` | Pass `surface` and a short public task in `q`. Start with the person's `taste` and relevant `references`. Try the change in `moment` when it fits. Use project components first. Without them, `implementation.parts` offers files to download. Compare one `finish.pages` crop with the first render at the same size. |
| Study a capture | `get_screenshot` for pages, `get_reference_asset` for screens | Follow the exact `inspect` arguments, with their `section`. On a tall page, `readable.shown` identifies the first picture when the server included a section. Use `sections` to open a different crop or cut the full link with `scripts/crop.mjs`. Check subject, state and missing media. |
| Verify the render | `design_review` | Report measurements, `task`, `recovery` and `media` per width. Leave unverified results unchecked. [Local checks](outcome-checks.md) |
| Save an explicit user correction | `design_feedback` | Only when `allowFeedback: true` and the human explicitly corrected a design choice. Never infer from silence. |

When supported, set `studySource` to `supplied`, `project` or `trial` if known. Use `studyFocus` for the specific concern (`type`, `grouping`, `crop`, `control`, `data` or `hierarchy`). Follow [visualStudy](level-bar.md) locally. Report the actual source and focus per render, for example `"comparison":{"source":"supplied","focus":"grouping","result":"lost"}`. Use `held` only after inspection, `lost` if the relationship failed, `unchecked` otherwise. Check `visualReview` separately from functional status. Retest a fix in the same state. On older servers omit unsupported fields and perform the comparison locally.

Keep `q` within 160 characters. Name the actual deliverable first, then the material and what the user needs to compare or do. Keep constraints that affect the layout or interaction. “Photo essay with transcripts, no motion” gives more direction than “modern portfolio”. “Dashboard comparing readings with a threshold” says more than “analytics”. If the job crosses views, include the destination and the return. Keep private details, personal data, identifiers, client copy, raw prompts and code local.

Check the returned job against the full brief and the local plan. A short query or an older server can lose important context. Keep relevant preferences and captures. Discard suggestions for an unsupported demo, booking, app shell or transition. Report an inapplicable check honestly instead of building a feature to pass it.

| Scope | Surface | Example public terms |
| --- | --- | --- |
| Repair | `component` | Fix filter menu layout shift |
| Component | `component` | Filter menu with removable selections |
| Report | `dashboard` | Compare monthly revenue against budget by region |
| Project | `dashboard` | Ticket inbox, reassign a ticket and return to the filtered queue |
| Campaign | `landing` | Glass lighting launch, compare shades and request a sample |

On a repair, follow `implementation.checks` to read the component checks in either MCP mode. If the project only has the standalone skill, compare the affected control and a sibling with the project’s browser tests. For a new control, use `component.build`, `component.check` and `component.resource` when present. Look up references only when they help the requested change.

### 2. Research & Craft Synthesis (10 tools)
| Goal | Tool | Notes |
| --- | --- | --- |
| Find more examples of a task | `get_level_bar` | Use `element` for the screen and `q` for the subject. `include_opinions` adds optional reviews. Keep fewer if needed. Check the actual screen. |
| Compare angles | `research_design_brief` | Supply up to three focused public queries. Check coverage and the original captures. |
| Compare ratings on request | `get_craft_contrast` | Reviewer comments are hypotheses. Inspect each claim on the actual screen. |
| Generate ready-to-apply W3C/CSS tokens from refs | `get_design_kit` | Pass 1–5 inspected reference IDs (or query + optional `brand_hex`) for calibrated OKLab paper/ink/accent tokens, OFL studio font pairings and scale rules. |
| Measure shared ranges across 2–8 live pages | `compare_measurements` | Compares H1/body ratio, tracking, radii, padding and surface styles across captured pages. |
| Deep-inspect one selected reference | `get_reference_context` | Bundles full-size screenshots, surrounding sections/flow steps, motion data and bounded `DESIGN.md` excerpts. |
| Find the same job in another field | `borrow_references` | Inspect the task, state and recovery before adapting an idea. |

### 3. Library Inspection (26 tools — Pixels Over Metadata)
- **Search details.** `search_reference_assets`, `search_app_screens` and `get_reference_asset` give compact evidence by default. Pass `detail: "full"` for extended source metadata and ratings when needed. Keep the same query and snapshot while paging.
- **Editorial opinions on request.** Use `search_curated_references` when the person wants rated picks. A missing review tells you nothing about fit.
- **Websites & sections:** `search_references`, `list_sites`, `search_sections`, then `get_page`, `get_screenshot`, `get_tokens`, `get_design` (use `focus` to avoid huge dumps).
- **Motion & interaction:** `get_page_motion`, `search_designs(family: "motion")`, `get_design_video` (static screenshots never prove timing or easing).
- **Mobile apps & flows:** `search_app_flows` → `get_app_flow` (page to completion), `search_app_screens` for specific states (empty, error, paywall).
- **Visual similarity & discovery:** `discover_references` (broad catalog), `find_similar_references` (visual neighbors), `get_reference_asset` (actual full-resolution PNG/WebP/video pixels).

### 4. Canvas Studio (Options and live co-design)
- **Setup & tokens:** `canvas_list` / `canvas_create` → `canvas_set_variables` (Light + Dark semantic tokens, zero detached fills).
- **Moodboard and import.** `canvas_build_moodboard` uses relevant captures. `canvas_import_url` imports a page or localhost HTML.
- **Author fast:** `canvas_upsert_frame`, `canvas_add_child`, `canvas_patch_node`, `canvas_batch_ops` (up to 60 atomic ops/call, pass `agent_name` + `status`).
- **Verify & hand off:** ALWAYS run `canvas_audit` + `canvas_screenshot` before showing the user → read human picks via `canvas_get_feedback` / `canvas_resolve_comment` → export code via `canvas_export_code`.

## Hard Research Hygiene
- **Inspect real pixels** before citing a reference; retrieval rank is not visual quality.
- **Never ship reference media** — temporary signed URLs are for study only; produce original/licensed assets via `seenry-assets`.
- **Keep private data local** — never send raw user prompts, file paths, proprietary code or secrets to MCP.
- **Fallback cleanly** — if MCP is disconnected or quota is reached, use [Studio DNA](studio-dna.md), [benchmarks](benchmarks.md) and live captures via `scripts/render_page.mjs` without stalling.
