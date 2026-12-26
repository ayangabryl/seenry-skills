# Discover Studio Evidence with Seenry MCP

Use [MCP routing](mcp-routing.md) and the connected tool schemas. For an existing screen, start with neighboring components and states. Look outside the project only for an unresolved decision.

## Start with evidence

Human reviews and AI labels are subjective. Choose by the actual task, audience, state and material. Open a capture to verify what it shows and what is missing. Treat both sparse tags and absent ratings as unknown.

Use `design_direction` with short public product terms. Keep direct matches separate from broader comparisons. Prefer one useful example over a filled quota.

## Research a Concrete Brief

Use `research_design_brief` when you need multiple angles. Send only public terms, a target family and up to three specific queries. Cover the product, the action and its hardest state. Keep private copy and project files local.

Read `selectionBasis`, query match evidence, coverage and gaps. Inspect full-size pixels; choose references whose information hierarchy, density and behavior solve the real user task. For app states, ranked `search_app_screens` discloses aliases and interleaves apps; use `search_mode: "explore"` for multi-concept coverage and never substitute a generic screen for a specific state (such as a wrong-password recovery flow).

For a selected hit, `get_reference_context` bundles full-size pixels, surrounding sections/flow steps, available motion and bounded `DESIGN.md`. Use `document_focus` or `get_design(focus=...)` for targeted excerpts, and `token_query` / `get_tokens` / `compare_measurements` for real CSS evidence across 2–8 pages. Follow explicit continuation cursors before treating a truncated page or flow as complete.

Record in `.seenry/studio-brief.md` (or `DESIGN.md` — never in visitor copy):
- Source ID and inspected pixel evidence
- Adopted structural/typographic/color principle (with measured numbers)
- How it resolves this product's constraint AND where you deliberately depart so it is never a reskin
- Verification state (separate measured values from estimates; static screenshots never prove motion)

## Accept, Narrow or Reject

Judge each inspected candidate explicitly: **use** when the pixels directly support the needed relationship; **partial** when one move transfers with a named gap; **reject** when the task, audience or state differs. Never adopt a whole screen because one detail looks nice. Combine complementary studios rather than treating two pages from one brand as independent directions.

## Route by Evidence Needed

- **Direct build.** Start with `design_direction`. Use `get_level_bar` for a missing example and `get_design_kit` only for requested tokens.
- **Requested opinions.** `search_curated_references` and `get_craft_contrast` expose subjective reviews. Neither is a required step.
- **Websites & sections:** `search_references`, `list_sites`, `search_sections` → `get_page`, `get_screenshot`, `get_tokens`, `compare_measurements`, `get_design(focus)`.
- **Apps & flows:** `search_app_screens`, `search_app_flows` → `get_app_flow` paged to completion.
- **Motion & interaction:** `get_page_motion`, `search_designs(family="motion")`, `get_design_video` (or `seenry-video` for product films).
- **Visual similarity & discovery:** `discover_references`, `find_similar_references`, `get_reference_asset` (temporary signed URLs for inspection only — never ship reference media as production assets).

## Sparse Metadata Is Not Absence

Native captures and imported collections vary in tag density. Search by domain, page role and observed section labels; if a tight facet returns zero, broaden one step and inspect pixels directly. Never invent fonts, ratings or interaction claims to fill metadata gaps, and stop cleanly on auth or quota limits.
