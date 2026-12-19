# Developer Docs & Interactive Workbench Mechanics (`docs`)

## 1. Job & Mental Model
Help a technical reader orient in 5 seconds, run a real quickstart to first working output, inspect API parameters/error codes cleanly, and jump to any symbol via `⌘K`. Clarity, scannable typographic rhythm (`60–72ch`), and runnable artifacts outrank decorative marketing chrome every time.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Reading & Interactive Pattern | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Swiss Architectural DX** *(Default)* | Crisp lab light ↔ matte obsidian (`#0a0a0b–#141414`), `1px` grid seams, `Geist + Geist Mono` | 3-column reading shell, copyable quickstart, zero chrome distraction, book-index restraint | Vercel (`page:157690cfadcb49e5be01e6b2e5402966`), Tailscale (`page:2c2774963adb498baca77008c3516c2b`), Are.na (`page:9ca5af3f63c8463ebfdbd3e4b3708b0b`), Spiral (`page:aaa89096b73645088c5cfaf0fd6e258`) |
| **`R3` 2-Pane API & SDK Portal** | Synchronized dark/light code panes, crisp parameter type tables, runnable curl/SDK tabs | Left prose + right live request/response inspector, instant `⌘K` symbol jump | Stripe Dev (`page:c03df0a3a7c242578f79c25cf3e70f80`), Resend (`page:0108e1dd4a3e456baa3e802c31135ac1`), Supabase (`page:e35f2cbb90fa4fd880308fac11bcabbc`), PlanetScale (`page:607d23285bcd431eb673a3653e606f99`) |
| **`R4–5` Warm / Interactive Workbench** | Editorial warmth or live scrubbable parameter essays proving technical docs can have voice | Interactive live playgrounds, scrubbable inline CSS/API sliders, distinct display voice | Mintlify (`page:d0bbbcd9fcca406fae109003564e1e6d`), Fly.io Docs (`page:0badd2875ec549e192e91162a3282c13`), Rauno Freiberg (`design:55ccd30567286d84b610c2c791a04fdc`) |

## 3. Required Structural & UX Mechanics
1. **Three-Column Reading Geometry:** Sticky collapsible left nav tree (`240–260px`) + `60–72ch` primary prose column (`15–16px / 1.6` leading, `>= 7:1` ink contrast) + sticky right *"On this page"* scroll-spy outline (collapsing cleanly into a top disclosure on mobile).
2. **Runnable Quickstart on Screen One:** Prerequisites, package-manager tabbed install (`npm / pnpm / bun / brew / curl`), 1-click Copy button with crisp confirmation state, and exact expected terminal/JSON output directly beneath.
3. **Synchronized Multi-Language Code + Parameter Workbench:** Synchronized SDK tabs (`TypeScript / Python / Go / cURL`) that genuinely switch code blocks, selectable text (never fake canvas terminals), exact HTTP status/error payloads, and 2-pane endpoint prose + live inspector for API references.
4. **Instant `⌘K` Command Search:** Visible search button + `⌘K` / `/` shortcut opening grouped pages, endpoints, and symbols with `0ms` keyboard arrow navigation.
5. **Structured Callouts & Error Recovery Tables:** Restrained `1px`-left-bordered callouts (`Note`, `Warning`, `Deprecated`) + concrete error-code → cause → exact-fix tables.
6. **Versioning & Provenance Colophon:** SDK/API version switcher, last-updated date, `Prev / Next` sequential guide links, and *"Copy as Markdown"* utility.

## 4. Numeric Ergonomic Floors
- **Whitespace:** `48–62%` (`D3`). **Display:Body:** `2.0×–3.4×` (`32–48px` H1 over `15–16px` body; `13–14px` code blocks).
- **Line measure:** Strictly `60–72ch` on prose; code blocks scroll horizontally inside their own container (`overflow-x: auto`) with `0px` page overflow at `390px`.
- **Motion:** `0ms` on nav/tabs/search (`M1`); subtle copy-check confirmation only.

## 5. Domain Anti-Slop Traps to Kill
- Giant marketing gradient hero blocking the quickstart, centered documentation prose, or `> 80ch` wide walls of text.
- Card grids wrapping every navigation link, code blocks missing a Copy button or language tab, rainbow syntax colors bleeding into UI chrome, or unselectable animated fake terminals.

## 6. Verified Live Seenry Reference Anchors
- **Stripe Dev / Mintlify / Fly.io Docs:** `page:c03df0a3a7c242578f79c25cf3e70f80` · `page:d0bbbcd9fcca406fae109003564e1e6d` · `page:0badd2875ec549e192e91162a3282c13` (`page:762cc36e2cbd4a268cdeddeb424359f9`).
- **Vercel / Tailscale / Resend / Supabase / PlanetScale:** `page:157690cfadcb49e5be01e6b2e5402966` · `page:2c2774963adb498baca77008c3516c2b` · `page:0108e1dd4a3e456baa3e802c31135ac1` · `page:e35f2cbb90fa4fd880308fac11bcabbc` · `page:607d23285bcd431eb673a3653e606f99`.
- **Interactive & Archival:** Rauno Freiberg `design:55ccd30567286d84b610c2c791a04fdc` · Are.na `page:9ca5af3f63c8463ebfdbd3e4b3708b0b` · Spiral `page:aaa89096b73645088c5cfaf0fd6e258`.
- **Verify:** `node scripts/detect.mjs <src> --archetype docs` + `node scripts/measure.mjs <url> --archetype docs --probe`.
