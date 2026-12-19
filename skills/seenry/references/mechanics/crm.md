# Relationship-First CRM Workspace Mechanics (`crm`)

> **Primary [Studio Lineages](../studio-lineages.md):** `spatial-crm-workspace` (Attio × Folk × Clay × Linear Workspace — default) · `spatial-craft-product` (fintech/enterprise account workspaces) · `precision-obsidian-tool` (dark developer/RevOps CRM).

## 1. Job & Mental Model
Open directly into a **warm, tactile, multiplayer relationship workspace** where deals, people, companies, and conversations are alive in 1 click — NEVER a marketing landing page, NEVER a dead gray `#E5E7EB` spreadsheet wall, and NEVER a bloated 4-up KPI icon-card dashboard with zero relational warmth.

## 2. Taste Dial Calibration (`Var 2 · Warm 3 · Art 3 · Den 4 · Mot 1`)

| Register | Visual Character | Interaction & Entity Density | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`Warm 2` Crisp Alabaster Ledger** | `#FFFFFF` workspace + `#F8F7F4` left rail, `1px rgba(20,20,18,0.07)` hairlines, Signature Cobalt (`#2653E5`) focus, `0` resting card shadows | `36–44px` sortable rows, frozen entity column, `⌘K` omnibar, slide-over dossier drawer | Attio (`page:f73e4f74639e472a8eb81c1757d74891`, `design:7cb9f930cf272947583c79bc1df60ad1`), Linear (`page:51936621b48340b3af54ddd41d9496c7`) |
| **`Warm 3–4` Warm Relationship Workspace** *(Default)* | Crisp Alabaster `#FCFCFA` + Soft Porcelain `#F6F5F2` rail + soft pastel semantic chips (*Sage Mint*, *Periwinkle*, *Buttercup*, *Warm Apricot*) | Switchable **Board ↔ Table ↔ Timeline**, draggable deal cards with real portraits, 4-bar Connection Strength meters, inline note composer | Attio (`page:f73e4f74639e472a8eb81c1757d74891`), Dub (`page:0c8a59f3c9b947d095e335036557ff79`), Folk / Clay |
| **`Dark` Calm Obsidian RevOps** | Matte `#0E0F12` canvas + `#16181D` rail + `1px rgba(255,255,255,0.08)` hairlines + Electric Mint/Ice Cobalt signals | Keyboard-first stage moves, live enrichment badges (`<= 2`/row), instant slide-over deal inspector | Linear (`page:51936621b48340b3af54ddd41d9496c7`), Raycast (`page:f303204a97564b5ebacbb6c483693be8`) |

## 3. All 6 Required Structural Beats

1. **Calm Workspace Rail + Instant `⌘K` Omnibar:** Slim `220–248px` left rail (Workspace switcher with crisp geometric SVG mark, core views: *All Deals*, *Active Pipeline*, *People*, *Companies*, *Intro Paths*; Saved Smart Lists with `tabular-nums` counts; collapses cleanly `< 1024px`). Top bar stays compact (`48–52px`) with view title (`18–24px`, weight `500`), **View Mode Switcher (`Board | Table | Timeline`)**, inline filter pills, `⌘K` / instant search input, and a single primary `+ New Deal` action.
2. **Multi-View Workspace Switcher (Live DOM Switching):** Working tabs/segmented control that switch the live canvas between:
   - **Pipeline Kanban Board:** Stage columns (*Warm Intro → Discovery → Proposal Sent → Closing*) with stage rollups (`tabular-nums` deal count + weighted sum), `1px` `<= 0.08α` hairlines, and clean flat deal cards (`0` resting drop shadow; company SVG mark, deal title, real portrait owner avatar, amount, momentum dot, and `<= 2` semantic relation chips). Drag-and-drop (`@dnd-kit`) or keyboard stage-move controls MUST mutate state and recompute stage totals live!
   - **Sortable Tabular Records View:** High-craft Attio/Linear relational ledger (`36–44px` rows, sticky primary column with geometric company mark + photographic human portrait, `tabular-nums` currency & natural timestamps like *"Replied 2h ago"*, 4-bar **Connection Strength** meter, inline clickable stage/owner/warmth editors, multi-row checkbox selection with floating contextual action bar).
   - **Relationship Graph / Activity Timeline View:** Shared warm-intro paths (*"Introduced via Sofia Chen · 14 emails exchanged"*) OR chronological team activity stream linking synced emails, calls, notes, and stage changes.
3. **Slide-Over Contact / Deal Dossier Drawer (`420–480px`):** Clicking any table row or kanban card opens a crisp right-hand inspector with zero page reload: human portrait + company header, **inline editable properties** (Stage dropdown, Deal Value, Close Date, Relationship Strength, Owner, Next Step), quick-action strip (*Log note*, *Email*, *Schedule*), and a reverse-chronological **Activity & Notes Feed** where submitting a note appends live to the record.
4. **150ms Visual Entity Anchors (Anti-Gray-Table Law):** Every real-world entity gives humans instant visual recognition:
   - **People:** Warm natural-light photographic portraits (`<img>` with `naturalWidth > 0`) — **NEVER** bare grey two-letter initials circles (`<span>MC</span>`) on primary contact lists or drawers!
   - **Companies:** Crisp custom geometric `<svg>` marks or favicons paired with company names.
   - **Relations & Momentum:** Cap at **`<= 2` soft pastel semantic chips per row** (`Sage Mint`, `Periwinkle`, `Buttercup`, `Warm Apricot`) + subtle `6px` momentum dot (*Warm*, *Active*, *At Risk*).
5. **Zero-Latency Filtering & Empty Recovery (`0ms` Frequency Gate):** Filtering by stage, owner, warmth, or search text updates at `0ms` (100+/day actions never animate!). Filtered-empty states show a calm 1-click *Reset filters* recovery action; `+ New Deal` opens a lightweight modal/drawer that appends a real record into both Table and Kanban views.
6. **Zero Tier-3 / Tier-4 Contamination:** Zero 4-up tinted icon-box KPI banners above the pipeline, zero chunky 4-color BI donut charts, zero fake macOS `•••` dots, zero vermilion/telemetry coordinate garnish (`LAT`/`EPOCH`), and zero recycled personas (`Maya Chen`, `David Okafor`, `Lukas Brenner`, `Acme Corp`). Strip all `data-seenry-*` attributes before shipping.

## 4. Numeric Ergonomic Floors
- **Whitespace:** `36–50%` (`D4`). **Header Scale:** `18–28px` (`1.3×–2.2×` body, weight `500`; never `> 44px` marketing hero inside app shell!).
- **Row Height & Density:** `36–44px` tabular rows, `<= 2` semantic chips per row, `nestedCardDepth <= 1`, `<= 3` concentric radii (`6px`/`10px` + pills), `0` resting card drop shadows, `tabular-nums` on every dollar figure and count.
- **Responsive (`390px`):** Collapsible left rail, horizontally scrollable board or stacked mobile deal cards with `0px` page overflow and `>= 44px` tap targets.

## 5. Domain Anti-Slop Blocker — `CRM_TABLE_SLOP` (Hard Cap <= 72 / C)
Blocked in `detect.mjs`, `measure.mjs`, `review_board.mjs`, and MCP `design_review` whenever:
- Only 1 static bare `<table>` ships with **zero view switcher** (`Board`/`Table`/`Timeline`) AND **zero contact/deal slide-over drawer**.
- Bare initials circles (`>= 4`) stand in for real people with `0` photographic portrait avatars (`avatarPhotoCount === 0`).
- Row badge soup (`>= 4` pills inside one row/card) or dead uneditable rows failing live `probeArchetype('crm')` state checks.

## 6. Verified Live Seenry Reference Anchors
- **Attio:** `page:f73e4f74639e472a8eb81c1757d74891` · Detail & Relations `design:7cb9f930cf272947583c79bc1df60ad1`.
- **Linear & Dub Workspace:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Dub `page:0c8a59f3c9b947d095e335036557ff79` · Midday `page:4758c441259e4b2d86e7d49174c766bf`.
- **Verify:** `node scripts/detect.mjs <src> --archetype crm` + `node scripts/measure.mjs <url> --archetype crm --probe`.
