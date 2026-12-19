# VSL Funnel & High-Trust Conversion Mechanics (`vsl`)

## 1. Job & Mental Model
Convert a cold or warm visitor into one high-conviction action (purchase, enroll, book a technical call, or claim an offer) by letting a focal video briefing and verifiable proof earn trust before asking for commitment. Execute direct-response conversion psychology at **independent design-studio craft level** — calm authority beats red-flash urgency every time.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Surface & Media Strategy | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Restrained Offer** | Editorial paper (`light`), sharp `1px` rules, crisp sans/serif, zero hype chrome | Single clean 16:9 product/demo frame, ruled deliverables table, calm signed guarantee | Screen Studio (`page:5692c8e100ea4c8a9d5e618783c28125`), Voy (`design:78126c3637e6fd2b9a3e5c769268df31`) |
| **`R3` Balanced Studio** *(Default)* | Warm paper or matte dark stage, strong display contrast (`3.5×–5×`), chapter rail | Art-directed poster frame, interactive chapters + collapsible transcript, concrete case rows | Loom (`page:94e7043b2dc64e67bfdc5ab6b505e80f`), Whop Sell (`page:9fbcf08f6ad742e2bcc44b0eb2702702`), Hims (`design:20831edf518c0b38b5fe5e9cd26199af`) |
| **`R4–5` Cinematic Flagship** | Matte dark theater (`#121212–#181818`) or rich editorial campaign, subtle elevation on video & offer card | Full theater video stage, documentary stills, curriculum specimens, kinetic pacing | MasterClass (`design:91961a2fcc8b40c8a95265f9e54f1e4a`), Shift Nudge (`page:d66b5e95cee44d8e8f2a8dc5a8f8331e`), Stripe Sessions (`page:9147a86980204c35bb49125e2506f332`) |

## 2b. Hero Architecture Diversity Matrix (Never Default to Full-Bleed Stock Photo + Bottom-Left Text)

| Hero Architecture | When to Use | Layout & Media Grammar |
| --- | --- | --- |
| **Split Briefing Stage** *(Default B2B/Advisory)* | Executive advisory, SaaS diagnostics, technical briefings | Matte charcoal or crisp neutral canvas: thesis headline + duration/speaker meta + CTA left; crisp 16:9 framed video player + audio-wave preview right |
| **Centered Theater Frame** *(Shift Nudge / Screen Studio)* | Product demos, courses, launch keynotes | Centered concise promise + 1 CTA over a wide 16:9 art-directed video stage with subtle layered depth (`0 12px 32px rgba(0,0,0,0.08)`) |
| **Letter / Artifact Opening** *(Fey / Stripe Sessions)* | High-trust institutional offers, founder briefings | Narrow `52–60ch` concrete claim + speaker provenance + inline framed media artifact |
| **Campaign Full-Bleed** *(Earned Documentary Film Only)* | Real art-directed documentary/product film with natural negative space | Whisper scrim (`<= 0.35α`) only — never stacked `0.64–0.72` dark gradients rescuing generic stock photos |

## 3. Required Production Artifacts & All 7 Required Studio VSL Beats

> **v5.0 Fold Calibration (`1440×900`):** Keep marketing thesis crisp (`12–55` words, `4–9` word headline), with real loaded 16:9 `<img>`/`<video>` poster + 1 quiet play button. Zero fake text-inside-SVG posters (`FAKE_TEXT_MEDIA`). Interactive chapter rail, transcript, proof ledger, offer breakdown, guarantee, FAQ, and booking rotate cleanly across **distinct section grammars and polarity cuts** below the fold.

**Required Production Artifacts:** geometric SVG brand mark in header, unified icon library (`lucide`/`phosphor`, uniform `1.5px` stroke), real data visualization (`echarts`/`chart.js`/`recharts`) for outcome evidence, authentic speaker portrait & partner SVG marks, varied section grammar (`split stage → horizontal chapter rail → light 5/7 tension breakdown → 2-col transcript reader → 3-col evidence strip → dark booking card`), interactive chapter/speed/transcript/FAQ state, cohesive art-directed media grade. Strip all `data-seenry-*` attributes from final HTML.

1. **Zero-Leakage Top Strip + Qualified Hook:** Geometric SVG brand mark + tracked wordmark + optional single *"Jump to offer ↓"* or login link (zero multi-link top nav leakage). Promise headline names exact audience + concrete outcome.
2. **Focal 16:9 Real-Media Video Stage:** Real photographic/cinematic 16:9 poster `<img>` or `<video>` with 1 quiet play button, optional subtle layered elevation (`0 1px 2px` + `0 12px 32px rgba(0,0,0,0.08–0.10)`). Interactive **chapter timeline**, speed pill, and **collapsible full transcript** sit directly beneath the player stage.
3. **Honest Time / Scroll-Paced Offer Reveal:** Primary CTA beneath the player with explicit *"Skip to offer details ↓"* anchor for returning buyers.
4. **Concrete Proof & Mechanism Breakdown:** Real customer case rows, before/after artifacts, real library chart/histograms with methodology footnotes, or visual mechanism steps.
5. **Ruled Offer Stack & Transparent Pricing:** Clean deliverables breakdown naming exact outputs, timeline, and honest total price (`tabular-nums`, zero fake `$29,997 VALUE — FREE` stacks).
6. **Risk-Reversal Guarantee & Objection-Clearing FAQ:** Plain-spoken refund/waiver policy on calm tonal paper + accessible accordion addressing real buyer objections.
7. **Frictionless Checkout / Booking Continuity:** Inline application/booking form carrying chosen plan, total price, guarantee reminder, inline validation, and confirmation state.

## 4. Numeric Ergonomic Floors
- **Fold budget (`1440×900`):** `12–55` marketing words (`h1` `4–9` words, blocker `> 14`), real `<img>`/`<video>` frame (`< 15` overlaid words without real media, `< 25` even with real media).
- **Whitespace:** `52–68%` outer canvas breathing room. **Display:Body:** `2.8×–6.5×` (`48–88px` desktop, `32–42px` phone).
- **Type, Color & Elevation:** `400–700` weight scale (`500–600` UI labels/buttons allowed); crisp `12–14px` sans UI labels (`>= 4.5:1` AA), `15–16px` prose (`56–68ch`); domain-authentic palette + semantic tokens (never reflexive warm-beige/charcoal/serif/mono clone); tasteful layered elevation on video stage & booking card.
- **Nav budget:** `0–2` links max. **Tap targets:** `>= 44px` on chapters, FAQ triggers, and CTA.
- **Mobile (`390px`):** Video stage stays 16:9 full-width with horizontally scrollable chapter pills and `0px` overflow.

## 5. Anti-Scam & Domain Anti-Slop Traps to Kill (`VSL_SCAM_SLOP`)
- Fake looping evergreen countdown timers (`04:59 left!`), flashing red/yellow urgency banners, or `"Only 3 spots left!"` fabricated scarcity.
- `"WAIT! DON'T LEAVE!"` exit-intent hostage modals or fake live-purchase toast popups (`"Sarah from Ohio just enrolled 3s ago!"`).
- Inflated fake `$19,487 VALUE — YOURS FREE` stacked 3D ebook/bonus mockups or walls of centered bold red-italic hype copy.
- Unmuted autoplay audio or hiding price/CTA completely until a forced timer expires.

## 6. Verified Live Seenry Reference Anchors
- **Shift Nudge:** `page:d66b5e95cee44d8e8f2a8dc5a8f8331e` (rich studio course/offer persuasion & proof).
- **MasterClass:** `design:91961a2fcc8b40c8a95265f9e54f1e4a` (429 screens — cinematic dark video stage & offer continuity).
- **Voy 5★ Curated Funnel:** Hero `design:78126c3637e6fd2b9a3e5c769268df31` · Outcomes `design:d1a76fdfac3d2385d12d8219ee3ab4bc` · Trust `design:1f07637c8a44b564feb8598a71387f97` · Highlight `design:a65ec0db77236d766c7d47055f4b56c1` · CTA `design:03ed0cc8040e9f22b9e8ac032340f5fb`.
- **Loom / Descript / Hims:** `page:94e7043b2dc64e67bfdc5ab6b505e80f` · `design:cc98e51f11470035fca497a9542f80a1` · `design:20831edf518c0b38b5fe5e9cd26199af`.
- **Launch Video Motion:** Ramp × Stripe `design:3e460a40b19a08ed5b34ff147384b705` · Launchvideo `design:f5c8f47c5ad343cc9cb7ad540e31e827` · Benji Taylor `design:7662b0444e6a5321c34db761516b678e`.
- **MCP check:** `get_reference_context(id)` + `search_motion_analysis(q="launch video")`; validate locally with `node scripts/detect.mjs <src> --archetype vsl` and `node scripts/measure.mjs <url> --archetype vsl --probe`.
