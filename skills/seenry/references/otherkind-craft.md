# Otherkind Concept, Soul & Bespoke Artifact Playbook (Seenry v10.0 / v11.0 Engine)

Breaks the repetitive single-spine agency brochure (`Hero + 2 CTAs → Obsidian interactive widget → About → 2-col Contact Form → Obsidian giant colophon`) by giving every brand, landing, and editorial build **1 of 6 radically distinct Cultural Concepts**, **>= 1 genuine interactive Signature Craft Toy**, **1 of 6 varied Closing Grammars**, and **0→1 human founder copy** — modeled directly on *Otherkind* (`otherkind.design` + Cloudflare Workers case study), *Teenage Engineering*, *Stripe Press*, *Cargo*, and *Pentagram*.

## 1. Archetype Scope Law (Zero Collateral Damage to Product UI)

| Surface Class | Archetypes | Rule |
| --- | --- | --- |
| **Brand, Landing & Editorial Surfaces** | `landing`, `marketing`, `studio`, `ecommerce`, `vsl` | Commit to **1 of 6 `CULTURAL_CONCEPTS`**, ship **`>= 1` genuine interactive `SIGNATURE_CRAFT_TOYS`**, end with **1 of 6 `CLOSING_GRAMMARS`**, and obey `COPY_VOICE_PROTOCOL`. |
| **Exempt Product UI & Native Mobile** | `crm`, `dashboard`, `docs`, `mobile-app`, `pricing`, `component` | **EXEMPT (`null`).** Keep Linear / Attio / ElevenLabs / iOS 26 HIG workspace ergonomics (`18–28px` headers, calm density, `0` resting card shadows). Never force editorial concepts, custom reticle cursors, or brochure checks onto software tools. |

## 2. The 6 Radically Distinct Cultural Concept Architectures (`CULTURAL_CONCEPTS`)

These sit cleanly above the 5 [Iconic Hero Blueprints](iconic-direction.md) so no two unrelated briefs collapse into the same 5-section brochure template.

| # | Concept ID (`CULTURAL_CONCEPT_IDS`) | `hero.conceptMode` | Cultural Reference | Core Architectural Anatomy | Required Craft Toy (`>= 1`) | Default Closing Grammars |
| :-: | --- | --- | --- | --- | --- | --- |
| 1 | **`quiet-monograph-column`** | `'quiet-monograph'` | Otherkind homepage / archival studio | Centered `452–540px` single column on quiet paper (`#f7f7f7`/`#f5f4f0`); **0 top navbar**, **0 hero CTA buttons**, **0 dark bands**, **0 contact form**, **0 giant colophon**; deliberate `1.0×–1.4×` monoscale (`14px`, `500` vs `400`, `#262626` vs `#737373`) + 1 colossal interactive inline SVG wordmark; dotted-underline inline links; `20px` shadowless cards; `50–120` total body words; fixed `48px` bottom utility/clock dock. | `bezier-wordmark-inspector`, `live-timezone-dock` *(opt. `dithered-portrait-grid`, `coordinate-reticle-cursor`)* | `fixed-bottom-timezone-dock`, `direct-mailto-whisper` |
| 2 | **`radiant-pigment-showcase`** | `'radiant-pigment'` | Otherkind Cloudflare Workers / Stripe Press / Daybreak | Single committed radiant brand pigment stage (`OKLCH C >= 0.08`, `L 0.22–0.80`; burnt signal orange `#f05a1a`, Klein blue `#0038d1`, botanical emerald `#0e6b4e`, deep amaranth `#8f1d41` — never `#f5f4f0` warm-stone spec-sheet); live 60fps interactive Canvas2D 4×4 Bayer-halftone 3D object or atmospheric field; shadowless tactile frame; 1-line founder statements (`<= 12w`); single-action dispatch strip. | `procedural-halftone-canvas` *(opt. `coordinate-reticle-cursor`)* | `single-command-dispatch-strip`, `minimal-colophon-line` |
| 3 | **`horizontal-gallery-reel`** | `'horizontal-reel'` | Otherkind Case Studies / Cargo / Active Theory | Minimal corner-pinned chrome (`BACK` top-left, `01 / 06` counter top-right, fixed bottom bar; **0 multi-link navbar**); `clamp(420px, 68svh, 640px)` tall variable-width `24px`-radius shadowless horizontal exhibition strip (`overflow-x: auto` on track so body `overflow === 0`); wheel + drag + arrow-key nav; live coordinate reticle & 1-line captions. | `horizontal-exhibition-strip` *(opt. `coordinate-reticle-cursor`, `live-timezone-dock`)* | `horizontal-reel-loop`, `fixed-bottom-timezone-dock` |
| 4 | **`tactile-editorial-object`** | `'tactile-object'` | Otherkind Team / Teenage Engineering / Family | Bespoke Floyd-Steinberg / ordered Bayer dithered visual language inside `20px` shadowless cards; physical hardware/object staging with tactile micro-controls; playful human detail (`Bean — Design Dog`, `(join <brand>)` silhouette card); accent crosshair reticle cursor + sharp `#111` `data-label` pill; `<= 2` structural radii. | `dithered-portrait-grid`, `coordinate-reticle-cursor` | `direct-mailto-whisper`, `minimal-colophon-line`, `fixed-bottom-timezone-dock` |
| 5 | **`fullbleed-horizon-cinema`** | `'iconic-cinema'` | Evolved v10 (Apple / Polestar / Cosmos) | `100vw × 100svh` edge-bleed plate (`0px` seams), transparent floating rail, `>= 5.0×` scale (`96–140px`), `>= 2` high-contrast tonal chapters — upgraded in v10/v11 with **1 mandatory `signatureCraftToy`** (reticle plate inspector, live Zulu/city dock, or Bayer route globe) AND varied closing grammars (no auto-stamped form + colophon). | `coordinate-reticle-cursor`, `live-timezone-dock`, or `procedural-halftone-canvas` | `single-command-dispatch-strip`, `fixed-bottom-timezone-dock`, `minimal-colophon-line`, `monumental-wordmark-colophon` |
| 6 | **`monumental-poster-zero-photo`** | `'zero-photo-poster'` | Evolved v10 (Pentagram / Collins / Studio Dumbar) | Exposed `1px` Swiss grid, `>= 5.5×` colossal display type (`104–164px`), `0` photos, `>= 2` tonal chapters — upgraded in v10/v11 with **1 mandatory `signatureCraftToy`** (interactive Bezier wordmark inspector, reticle cursor, or halftone field) AND varied closing grammars. | `bezier-wordmark-inspector`, `coordinate-reticle-cursor`, or `procedural-halftone-canvas` | `direct-mailto-whisper`, `minimal-colophon-line`, `single-command-dispatch-strip`, `monumental-wordmark-colophon` |

### Core CSS Skeletons for the 4 New Otherkind Concepts

```css
/* 1. quiet-monograph-column (0 navbar, 0 hero CTAs, 0 dark bands, 0 contact form, 0 giant colophon) */
.monograph { max-width: 452px; margin: 0 auto; padding: 72px 20px 120px; font-size: 14px; line-height: 1.62; color: #262626; }
.monograph h1 { font-size: 14px; font-weight: 500; line-height: 1.55; letter-spacing: -0.01em; margin: 28px 0 14px; }
.monograph p { color: #525252; margin-bottom: 14px; }
.monograph a { color: #262626; text-decoration: underline dotted 1px rgba(38, 38, 38, 0.55); text-underline-offset: 3px; }
.monograph .dither-card { border-radius: 20px; box-shadow: none; background: #ececec; overflow: hidden; }

/* 2. radiant-pigment-showcase (committed OKLCH C >= 0.08 pigment ground + Bayer halftone stage) */
.pigment-stage { min-height: 100svh; background: #f05a1a; color: #16100c; display: grid; grid-template-rows: auto 1fr auto; padding: 24px clamp(20px, 4vw, 56px); }
.pigment-stage__frame { border: 1px solid rgba(22, 16, 12, 0.22); border-radius: 20px; box-shadow: none; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(260px, 0.85fr); align-items: center; gap: 32px; padding: clamp(20px, 3vw, 44px); }
@media (max-width: 900px) { .pigment-stage__frame { grid-template-columns: 1fr; } }

/* 3. horizontal-gallery-reel (0 body overflow; scrolling lives strictly on the track) */
html, body { overflow-x: clip; }
.reel-chrome { position: fixed; inset: 0 0 auto 0; z-index: 40; display: flex; justify-content: space-between; padding: 20px 28px; pointer-events: none; }
.reel-chrome > * { pointer-events: auto; }
.reel-track { display: flex; gap: 20px; padding: 88px 28px 80px; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none; }
.reel-track::-webkit-scrollbar { display: none; }
.reel-plate { flex: 0 0 auto; width: clamp(280px, 46vw, 680px); height: clamp(420px, 68svh, 640px); border-radius: 24px; box-shadow: none; overflow: hidden; scroll-snap-align: start; background: #ececec; }

/* 4. tactile-editorial-object (20px shadowless dither cards + <= 2 structural radii) */
.tactile-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.tactile-card { border-radius: 20px; box-shadow: none; background: #ededeb; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
.tactile-card canvas, .tactile-card img { width: 100%; aspect-ratio: 4 / 3; image-rendering: pixelated; border-radius: 12px; display: block; }
```

### Deterministic Concept Routing (`resolveCulturalConcept`)

On `ICONIC_SURFACE_ARCHETYPES`, route by explicit cue → zero-photo fallback → domain-world diversity:
1. **Explicit cues:** `monoscale` / `otherkind` / `monograph` / `quiet studio` / `design studio` / `founder note` → `quiet-monograph-column`; `case study` / `horizontal` / `reel` / `exhibition` / `lookbook` / `selected works` → `horizontal-gallery-reel`; `pigment` / `cloudflare` / `workers` / `halftone` / `dithered globe` / `stripe press` / `daybreak` → `radiant-pigment-showcase`; `team page` / `dithered` / `pixel-art` / `hardware` / `synth` / `tactile` / `teenage engineering` → `tactile-editorial-object`; `zero-photo` / `poster` / `typeface` / `foundry` / `manifesto` → `monumental-poster-zero-photo`.
2. **Zero-photo fallback:** `developer`/`ai-voice`/`fintech`/`saas-ops` → `radiant-pigment-showcase`; `education`/`consumer`/`studio` → `quiet-monograph-column`; others → `monumental-poster-zero-photo`.
3. **Domain diversification:** `media` → `horizontal-gallery-reel`; `developer`/`ai-voice`/`fintech` → `radiant-pigment-showcase`; `industrial`/`luxury-fashion`/`food-bev` → `tactile-editorial-object`; `education`/`legal` → `quiet-monograph-column`; `aviation`/`hospitality`/`fitness`/`editorial-brand` → `fullbleed-horizon-cinema`; `healthcare`/`real-estate`/`consumer`/`saas-ops` → deterministic brand-hash rotation across 4 concepts.

## 3. All 6 Copy-Pasteable Signature Craft Toys (`SIGNATURE_CRAFT_TOYS`)

Every brand/landing/editorial build MUST ship **`>= 1` genuine interactive craft toy**. Zero decorative dead shells: every toy mutates real DOM/canvas state, animates strictly GPU-composited properties (`transform`, `opacity`, `clip-path`), obeys `prefers-reduced-motion`, and degrades cleanly on `390px` touch viewports.

### Toy 1: `bezier-wordmark-inspector`
Colossal inline SVG wordmark (`>= 140×36px`) exposing Illustrator/Figma Bezier anchor squares, tangent handles, and live `X:XXX Y:YYY` readout on hover, focus, or tap.

```html
<figure class="wordmark-toy" data-craft-toy="bezier-wordmark-inspector" data-label="Inspect Bezier nodes">
  <svg data-bezier-wordmark viewBox="0 0 452 110" width="452" height="110" role="img" aria-label="Studio wordmark with interactive Bezier anchors">
    <path d="M18 84 C18 32, 92 32, 92 84 C92 98, 76 102, 55 102 C34 102, 18 98, 18 84 Z" fill="none" stroke="currentColor" stroke-width="10"/>
    <path d="M116 26 V96 M116 58 C134 38, 174 38, 174 68 V96 M202 26 V96 M202 64 L244 34 M218 53 L252 96" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>
    <path d="M276 84 C276 32, 344 32, 344 64 H276 M372 34 V96 M372 58 C386 38, 418 38, 432 46" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>
    <g class="bezier-overlay" data-bezier-overlay aria-hidden="true">
      <line class="handle" x1="18" y1="32" x2="92" y2="32" stroke="#ff9500" stroke-width="1"/>
      <circle class="handle" cx="18" cy="32" r="3.5" fill="#f7f7f7" stroke="#ff9500" stroke-width="1.2"/>
      <circle class="handle" cx="92" cy="32" r="3.5" fill="#f7f7f7" stroke="#ff9500" stroke-width="1.2"/>
      <rect class="anchor" data-anchor data-x="55" data-y="32" x="52.5" y="29.5" width="5" height="5" fill="#ffffff" stroke="#ff9500" stroke-width="1.2"/>
      <rect class="anchor" data-anchor data-x="174" data-y="68" x="171.5" y="65.5" width="5" height="5" fill="#ffffff" stroke="#ff9500" stroke-width="1.2"/>
      <rect class="anchor" data-anchor data-x="344" data-y="64" x="341.5" y="61.5" width="5" height="5" fill="#ffffff" stroke="#ff9500" stroke-width="1.2"/>
    </g>
  </svg>
  <div class="wordmark-toy__bar">
    <button type="button" data-bezier-cycle>Cycle anchor</button>
    <output data-bezier-readout aria-live="polite">ANCHOR 01 · X:055 Y:032</output>
  </div>
</figure>
<style>
  .wordmark-toy svg { width: 100%; height: auto; display: block; color: #191919; cursor: crosshair; }
  .bezier-overlay { opacity: 0.24; transition: opacity 180ms cubic-bezier(0.16, 1, 0.3, 1); }
  .wordmark-toy:hover .bezier-overlay, .wordmark-toy[data-active="true"] .bezier-overlay { opacity: 1; }
  .wordmark-toy__bar { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; font: 400 12px/1.2 ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .wordmark-toy__bar button { min-height: 44px; padding: 0 10px; border: 0; background: transparent; color: inherit; cursor: pointer; text-decoration: underline dotted 1px; text-underline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) { .bezier-overlay { transition: none; } }
</style>
<script>
  (() => {
    const toy = document.querySelector('[data-craft-toy="bezier-wordmark-inspector"]');
    if (!toy) return;
    const anchors = [...toy.querySelectorAll('[data-anchor]')];
    const out = toy.querySelector('[data-bezier-readout]');
    let idx = 0;
    const select = (i) => {
      idx = (i + anchors.length) % anchors.length;
      const a = anchors[idx];
      toy.dataset.active = 'true';
      anchors.forEach((n, j) => n.setAttribute('fill', j === idx ? '#ff9500' : '#ffffff'));
      out.textContent = `ANCHOR 0${idx + 1} · X:${String(a.dataset.x).padStart(3, '0')} Y:${String(a.dataset.y).padStart(3, '0')}`;
    };
    toy.querySelector('[data-bezier-cycle]')?.addEventListener('click', () => select(idx + 1));
    toy.querySelector('svg')?.addEventListener('pointermove', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const x = Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * 452);
      const y = Math.round(((e.clientY - r.top) / Math.max(1, r.height)) * 110);
      toy.dataset.active = 'true';
      out.textContent = `BEZIER · X:${String(x).padStart(3, '0')} Y:${String(y).padStart(3, '0')}`;
    });
  })();
</script>
```

### Toy 2: `procedural-halftone-canvas`
Live 60fps Canvas2D using an explicit **4×4 Bayer ordered-dither threshold matrix** projecting a rotating 3D globe or field in crisp 1-bit/2-tone pigment, with pointer tilt, clickable reticle nodes (`aria-live="polite"`), and 1 crisp static frame under `prefers-reduced-motion`.

```html
<div class="halftone-stage" data-craft-toy="procedural-halftone-canvas" data-halftone-stage>
  <canvas id="bayer-globe" width="360" height="360" aria-label="Interactive Bayer-dithered global network"></canvas>
  <div class="halftone-nodes" role="group" aria-label="Network nodes">
    <button type="button" data-reticle-node data-lat="37.7" data-lon="-122.4" data-info="SFO · 4.2ms edge cold start">SFO</button>
    <button type="button" data-reticle-node data-lat="51.5" data-lon="-0.1" data-info="LHR · 3.8ms edge cold start">LHR</button>
    <button type="button" data-reticle-node data-lat="37.5" data-lon="127.0" data-info="ICN · 4.6ms edge cold start">ICN</button>
    <button type="button" data-reticle-node data-lat="47.3" data-lon="8.5" data-info="ZRH · 3.4ms edge cold start">ZRH</button>
  </div>
  <p class="halftone-status" aria-live="polite">SFO · 4.2ms edge cold start</p>
</div>
<style>
  .halftone-stage { display: grid; gap: 16px; justify-items: center; }
  .halftone-stage canvas { width: min(100%, 360px); height: auto; aspect-ratio: 1; image-rendering: pixelated; cursor: grab; display: block; }
  .halftone-nodes { display: flex; flex-wrap: wrap; gap: 8px; }
  .halftone-nodes button { min-width: 48px; min-height: 44px; padding: 0 14px; border: 1px solid rgba(22, 16, 12, 0.24); border-radius: 999px; background: transparent; color: inherit; font: 500 12px/1 ui-monospace, monospace; cursor: pointer; }
  .halftone-nodes button[aria-pressed="true"] { background: #16100c; color: #fff5ee; }
</style>
<script>
  (() => {
    const canvas = document.getElementById('bayer-globe');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rotY = 0.6, rotX = 0.25, targetY = 0.6, targetX = 0.25;
    const step = 4;
    const draw = () => {
      const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, rad = w * 0.41;
      ctx.fillStyle = '#f05a1a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff3e8';
      for (let py = 0; py < h; py += step) {
        for (let px = 0; px < w; px += step) {
          const dx = (px - cx) / rad, dy = (py - cy) / rad, d2 = dx * dx + dy * dy;
          if (d2 > 1) continue;
          const dz = Math.sqrt(1 - d2);
          const nx = dx * Math.cos(rotY) + dz * Math.sin(rotY);
          const ny = dy * Math.cos(rotX) - (dz * Math.cos(rotY) - dx * Math.sin(rotY)) * Math.sin(rotX);
          const nz = dy * Math.sin(rotX) + (dz * Math.cos(rotY) - dx * Math.sin(rotY)) * Math.cos(rotX);
          const meridian = Math.abs(Math.sin(Math.atan2(nx, nz) * 6)) < 0.08 || Math.abs(Math.sin(Math.asin(Math.max(-1, Math.min(1, ny))) * 6)) < 0.08 ? 0.35 : 0;
          const light = Math.max(0, Math.min(1, dx * -0.45 + dy * -0.45 + dz * 0.78 + meridian));
          const thresh = (BAYER4[((py / step) & 3) * 4 + ((px / step) & 3)] + 0.5) / 16;
          if (light > thresh) ctx.fillRect(px, py, step - 1, step - 1);
        }
      }
    };
    draw();
    if (!reduced) {
      const tick = () => { targetY += 0.004; rotY += (targetY - rotY) * 0.1; rotX += (targetX - rotX) * 0.1; draw(); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      targetY = ((e.clientX - r.left) / r.width - 0.5) * 2.4;
      targetX = ((e.clientY - r.top) / r.height - 0.5) * 1.4;
      if (reduced) { rotY = targetY; rotX = targetX; draw(); }
    });
    const status = canvas.parentElement.querySelector('.halftone-status');
    const btns = [...canvas.parentElement.querySelectorAll('[data-reticle-node]')];
    btns.forEach((b) => b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      targetY = Number(b.dataset.lon) * Math.PI / 180;
      targetX = Number(b.dataset.lat) * Math.PI / 180 * 0.5;
      if (reduced) { rotY = targetY; rotX = targetX; draw(); }
      if (status) status.textContent = b.dataset.info;
    }));
  })();
</script>
```

### Toy 3: `coordinate-reticle-cursor`
Desktop-only (`@media (hover: hover) and (pointer: fine)`), `pointer-events: none`, `aria-hidden="true"` crosshair moved strictly via GPU `transform: translate3d(x, y, 0)` with live `X:XXXX Y:YYYY` coordinates and sharp `#111111` `data-label` pill. Auto-disabled on touch & reduced-motion; isolated from `copyText` and contrast scans.

```html
<div class="reticle-cursor" data-reticle-cursor data-craft-toy="coordinate-reticle-cursor" aria-hidden="true">
  <span class="reticle-cursor__cross"></span>
  <span class="reticle-cursor__coord" data-reticle-coord>X:0000 Y:0000</span>
  <span class="reticle-cursor__pill" data-reticle-pill hidden></span>
</div>
<style>
  .reticle-cursor { position: fixed; top: 0; left: 0; z-index: 90; pointer-events: none; display: none; align-items: center; gap: 6px; transform: translate3d(-120px, -120px, 0); will-change: transform; }
  @media (hover: hover) and (pointer: fine) { .reticle-cursor { display: inline-flex; } }
  @media (prefers-reduced-motion: reduce) { .reticle-cursor { display: none; } }
  .reticle-cursor__cross { width: 18px; height: 18px; position: relative; }
  .reticle-cursor__cross::before, .reticle-cursor__cross::after { content: ""; position: absolute; background: #ff9500; }
  .reticle-cursor__cross::before { left: 8px; top: 0; width: 1px; height: 18px; }
  .reticle-cursor__cross::after { top: 8px; left: 0; height: 1px; width: 18px; }
  .reticle-cursor__coord { font: 400 11px/1 ui-monospace, monospace; font-variant-numeric: tabular-nums; color: #ff9500; }
  .reticle-cursor__pill { background: #111111; color: #ffffff; font: 500 11px/1.2 system-ui, sans-serif; padding: 3px 7px; border-radius: 4px; }
</style>
<script>
  (() => {
    const el = document.querySelector('[data-reticle-cursor]');
    if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const coord = el.querySelector('[data-reticle-coord]');
    const pill = el.querySelector('[data-reticle-pill]');
    addEventListener('pointermove', (e) => {
      el.style.transform = `translate3d(${Math.round(e.clientX)}px, ${Math.round(e.clientY)}px, 0)`;
      coord.textContent = `X:${String(Math.round(e.clientX)).padStart(4, '0')} Y:${String(Math.round(e.clientY)).padStart(4, '0')}`;
      const lbl = e.target?.closest?.('[data-label]')?.dataset.label || '';
      pill.hidden = !lbl;
      if (lbl) pill.textContent = lbl;
    }, {passive: true});
  })();
</script>
```

### Toy 4: `live-timezone-dock`
Fixed `48px` bottom utility bar (`data-timezone-dock`) running 2 live `Intl.DateTimeFormat` city `<time>` clocks (`tabular-nums`) + 2–3 dotted-underline inline links. Reserves `padding-bottom: 72px` on `<main>` and `env(safe-area-inset-bottom)` on mobile; collapses cleanly at `390px` to 1 clock + 2 links (`>= 44px` tap height, `0` overflow).

```html
<div class="timezone-dock" data-timezone-dock data-craft-toy="live-timezone-dock" role="contentinfo">
  <div class="timezone-dock__clocks">
    <span>SEOUL <time data-clock="Asia/Seoul">00:00:00</time></span>
    <span class="timezone-dock__secondary">NYC <time data-clock="America/New_York">00:00:00</time></span>
  </div>
  <div class="timezone-dock__links">
    <a href="mailto:hello@brand.co" data-label="Direct inquiry">Email</a>
    <a href="#work" data-label="Selected index">Index</a>
  </div>
</div>
<style>
  main { padding-bottom: calc(72px + env(safe-area-inset-bottom, 0px)); }
  .timezone-dock { position: fixed; inset: auto 0 0 0; height: 48px; z-index: 50; display: flex; align-items: center; justify-content: space-between; padding: 0 20px env(safe-area-inset-bottom, 0px); background: rgba(247, 247, 247, 0.94); border-top: 1px solid rgba(38, 38, 38, 0.10); font: 400 12px/1 ui-monospace, monospace; font-variant-numeric: tabular-nums; color: #262626; }
  .timezone-dock__clocks, .timezone-dock__links { display: flex; align-items: center; gap: 16px; }
  .timezone-dock a { display: inline-flex; align-items: center; min-height: 44px; color: inherit; text-decoration: underline dotted 1px rgba(38, 38, 38, 0.55); text-underline-offset: 3px; }
  @media (max-width: 520px) { .timezone-dock__secondary { display: none; } }
</style>
<script>
  (() => {
    const clocks = [...document.querySelectorAll('[data-clock]')];
    const render = () => {
      const now = new Date();
      clocks.forEach((t) => {
        t.textContent = new Intl.DateTimeFormat('en-GB', {timeZone: t.dataset.clock, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false}).format(now);
      });
    };
    render();
    setInterval(render, 1000);
  })();
</script>
```

### Toy 5: `dithered-portrait-grid`
`20px`-rounded shadowless cards rendering supplied photos or procedural portraits through a Canvas2D Floyd-Steinberg / 4×4 Bayer dither pass (`image-rendering: pixelated`), including 1 playful human detail (studio dog/object) + 1 interactive `(join <brand>)` silhouette card toggling an inline role note.

```html
<div class="tactile-grid" data-craft-toy="dithered-portrait-grid">
  <article class="tactile-card" data-label="Mina — Founding Partner">
    <canvas data-dither-seed="11" width="160" height="120" aria-label="Dithered portrait of Mina"></canvas>
    <p><strong>Mina</strong> — Design</p>
  </article>
  <article class="tactile-card" data-label="Bean — Design Dog">
    <canvas data-dither-seed="29" width="160" height="120" aria-label="Dithered portrait of Bean the studio dog"></canvas>
    <p><strong>Bean</strong> — Design Dog</p>
  </article>
  <article class="tactile-card" data-label="Open studio seat">
    <canvas data-dither-seed="43" width="160" height="120" aria-label="Open seat silhouette"></canvas>
    <button type="button" data-join-toggle aria-expanded="false">(join studio)</button>
    <p data-join-note hidden>Send 2 shipped links to hello@brand.co.</p>
  </article>
</div>
<script>
  (() => {
    const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    document.querySelectorAll('[data-dither-seed]').forEach((c) => {
      const ctx = c.getContext('2d');
      const seed = Number(c.dataset.ditherSeed) || 1;
      const w = c.width, h = c.height;
      ctx.fillStyle = '#ececec'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#262626';
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const hx = (x - w * 0.5) / 28, hy = (y - h * 0.36) / 28;
          const bx = (x - w * 0.5) / 50, by = (y - h * 0.92) / 46;
          const shape = Math.min(hx * hx + hy * hy, bx * bx + by * by);
          const shade = shape < 1 ? 0.25 + 0.55 * shape + 0.1 * Math.sin(x * 0.15 + seed) : 0.96;
          const thr = (BAYER4[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] + 0.5) / 16;
          if (shade < thr) ctx.fillRect(x, y, 2, 2);
        }
      }
    });
    const btn = document.querySelector('[data-join-toggle]');
    const note = document.querySelector('[data-join-note]');
    btn?.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      if (note) note.hidden = open;
    });
  })();
</script>
```

### Toy 6: `horizontal-exhibition-strip`
Full-bleed horizontal exhibition track (`data-horizontal-reel`, `overflow-x: auto; scroll-snap-type: x proximity;` — **zero body overflow**) with `>= 3` variable-width `clamp(420px, 68svh, 640px)` tall `24px`-rounded shadowless plates, wheel-to-horizontal mapping, pointer drag, `ArrowLeft`/`ArrowRight` navigation, live `01 / 06` counter, and `>= 44×44px` `Prev`/`Next` controls.

```html
<section class="reel-shell" data-craft-toy="horizontal-exhibition-strip">
  <div class="reel-bar">
    <output data-reel-counter aria-live="polite">01 / 04</output>
    <div>
      <button type="button" data-reel-prev aria-label="Previous plate">Prev</button>
      <button type="button" data-reel-next aria-label="Next plate">Next</button>
    </div>
  </div>
  <div class="reel-track" data-horizontal-reel tabindex="0" aria-label="Exhibition plates">
    <figure class="reel-plate" data-label="01 · Edge Network"><figcaption>Cloudflare Workers — 2026</figcaption></figure>
    <figure class="reel-plate" data-label="02 · Acoustic Object"><figcaption>Field Monitor — 2026</figcaption></figure>
    <figure class="reel-plate" data-label="03 · Archival System"><figcaption>Monograph Index — 2025</figcaption></figure>
    <figure class="reel-plate" data-label="04 · End of Reel"><button type="button" data-reel-restart>Back to start ↺</button></figure>
  </div>
</section>
<script>
  (() => {
    const track = document.querySelector('[data-horizontal-reel]');
    if (!track) return;
    const plates = [...track.querySelectorAll('.reel-plate')];
    const counter = document.querySelector('[data-reel-counter]');
    const update = () => {
      const idx = Math.max(0, Math.min(plates.length - 1, Math.round(track.scrollLeft / Math.max(1, plates[0]?.offsetWidth || 400))));
      if (counter) counter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(plates.length).padStart(2, '0')}`;
    };
    const stepBy = (dir) => track.scrollBy({left: dir * Math.round(track.clientWidth * 0.72), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
    track.addEventListener('scroll', update, {passive: true});
    track.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { track.scrollLeft += e.deltaY; e.preventDefault(); } }, {passive: false});
    track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') stepBy(1); if (e.key === 'ArrowLeft') stepBy(-1); });
    document.querySelector('[data-reel-prev]')?.addEventListener('click', () => stepBy(-1));
    document.querySelector('[data-reel-next]')?.addEventListener('click', () => stepBy(1));
    document.querySelector('[data-reel-restart]')?.addEventListener('click', () => track.scrollTo({left: 0, behavior: 'auto'}));
  })();
</script>
```

## 4. Six Diverse Closing Grammars (`CLOSING_GRAMMARS`)

Retire the automatic `2-col Contact Form → Obsidian giant colophon` ending. Match the page's closing grammar to its Cultural Concept:

1. **`fixed-bottom-timezone-dock`** — Zero `<footer>` slab; the centered column ends in open paper (`padding-bottom: 120px`) above the fixed `48px` live dual-clock utility dock. *(Default for `quiet-monograph-column`.)*
2. **`direct-mailto-whisper`** — Single quiet 1–2 line founder sign-off on open paper (`For new projects, write hello@brand.co` with dotted-underline `mailto:` + 1-click `Copy address` micro-button updating inline to `Copied`). Zero `<form>`, zero dark wall. *(Default for `tactile-editorial-object`.)*
3. **`horizontal-reel-loop`** — Final exhibition plate inside the horizontal track carrying `Back to start ↺` + direct `Inquire` link + live index count. *(Default for `horizontal-gallery-reel`.)*
4. **`single-command-dispatch-strip`** — Crisp `1px` hairline single-row bar housing 1 live command or direct dispatch action (`npx brand-cli init` / `TEB → LBG dispatch@brand.co` + 1-click copy/trigger). Zero multi-field inquiry form. *(Default for `radiant-pigment-showcase` & technical/aviation brands.)*
5. **`minimal-colophon-line`** — Single `56–72px` top-ruled horizontal line (`© 2026 Brand · City · 2 quiet links`) flush at page bottom — zero multi-column sitemap, zero dark slab.
6. **`monumental-wordmark-colophon`** — Giant full-width footer wordmark (`clamp(4rem, 13.5vw, 14rem)`, `lh: 0.80`), rationed strictly to **at most ~1/6** of flagship builds (`fullbleed-horizon-cinema` / `monumental-poster-zero-photo`).

## 5. Founder Copy Compression Rules (`COPY_VOICE_PROTOCOL`)

- **Anti-Brochure Ban:** Never write 3-paragraph mission statements, `"We partner with ambitious brands..."`, `"Our multidisciplinary team combines strategy and craft..."`, or the 4-step agency conveyor belt (`Services → Process → Testimonials → Contact Form`).
- **0→1 Human Founder Voice:** Short concrete sentences (`8–18` words), active present tense, naming real objects, cities, tools, dates, and outcomes.
- **Dotted-Underline Inline Links:** Use `text-decoration: underline dotted 1px; text-underline-offset: 3px` inside prose and utility docks instead of bulky card grids or CTA clusters when restraint wins.
- **Word Ceilings by Concept:**
  - `quiet-monograph-column`: **`50–90` word intro ceiling** (`50–120` total body words across the page; Otherkind homepage = `54` words).
  - `radiant-pigment-showcase`: **1-line punchy founder statements (`<= 12` words each)** + crisp numeric telemetry.
  - `horizontal-gallery-reel`: **1-line plate captions (`<= 10` words)** + project year/role.
  - `tactile-editorial-object`: concise labels (`Name — Role`, `2–5` words) + `<= 40`-word intro.
- **Restraint Cut Rule:** Delete every filler section that lacks a real artifact, concrete proof, or human action. Never pad an "About Us" block or contact form to hit a section count.

## 6. Clean v11 DOM & Telemetry Conventions (Zero `data-seenry-*` Leakage)

Ship clean semantic HTML hooks — **never** leak authoring `data-seenry-*` attributes into production markup. `measure.mjs` and MCP `design_review` (`craft-review.js`) verify every craft toy and concept from real rendered DOM/canvas geometry:

| Telemetry Bag | Field | Verified From Live DOM (Ungameable) |
| --- | --- | --- |
| `hero` | `conceptMode` | `'quiet-monograph' \| 'radiant-pigment' \| 'horizontal-reel' \| 'tactile-object' \| 'iconic-cinema' \| 'zero-photo-poster' \| null` |
| `hero` | `hasFixedBottomDock` | Visible `position: fixed` non-cookie bar (`28–80px` tall, `>= 45%` vw, `bottom >= vh - 12`) with `<time>`/`[data-clock]`/`[data-timezone-dock]` or `>= 2` utility links |
| `hero` | `hasInteractiveSvgWordmark` | Colossal fold `<svg>` (`>= 140×36px`, `>= 2` primitives, `< 4` `<text>` ticks) with Bezier hooks (`data-bezier-wordmark`, `.anchor`, `.handle`) or inside headerless `narrowEditorialColumn` (wired into `brand.hasCustomWordmark`) |
| `hero` | `narrowEditorialColumn` | Centered single editorial column (`280–620px` wide, `\|center - vw/2\| <= 64px` at `vw >= 1024`) with `0` or `<= 2`-link header |
| `richness` | `hasSignatureCraftToy` | `true` iff `>= 1` genuine interactive craft toy passes geometry + painted pixel / state verification |
| `richness` | `signatureCraftToyKind` | Primary verified toy ID (`bezier-wordmark-inspector`, `procedural-halftone-canvas`, `horizontal-exhibition-strip`, `dithered-portrait-grid`, `live-timezone-dock`, `coordinate-reticle-cursor`, or `null`) |
| `sections` | `hasAgencyFormColophonSpine` | `true` on brand/landing surfaces pairing a `>= 3`-input `<form>` + dark giant colophon `<footer>` (`>= 260px`, `L < 0.25`, display `>= 64px`) with `0` signature craft toys (triggers warn-only `TEMPLATE_SPINE_BROCHURE`) |

**Telemetry Isolation Guarantees:**
- Put `aria-hidden="true"` + `data-reticle-cursor` on coordinate reticle overlays so `X:0742 Y:0318` readouts are excluded from `copyText` and WCAG contrast scans.
- Use `text-decoration: underline dotted` or `border-bottom: 1px dotted` on quiet editorial links and dock links — exempted from `DECORATIVE_UNDERLINE_SLOP` while solid button underlines stay blocked.
- Pair `quiet-monograph-column` with a visible `14–22px` `<h1>` founder statement so `inferredMonoscale` sets `isMonoscale = true` and `hierarchy = 'clear'` even with `0` hairline borders.

See also: [Iconic Direction](iconic-direction.md), [Brief Expansion](brief-expansion.md), [Studio Lineages](studio-lineages.md), and [Bans](bans.md).
