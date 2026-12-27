import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {scanSource, detectPaths} from '../skills/seenry/scripts/detect.mjs';

const script = resolve('skills/seenry/scripts/detect.mjs');

test('detect.mjs catches Tier 1 & Tier 2 AI slop, scam VSL copy, and decorative underlines with exit code 2', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-detect-slop-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const slopFile = join(dir, 'index.html');
  writeFileSync(slopFile, `<!doctype html><html lang="en" data-seenry-archetype="vsl"><head><style>
    body { background: #f6f5f1; color: #111; }
    .hero { background: linear-gradient(135deg, #3b82f6, #6366f1, #8b5cf6); }
    h1 { font-family: Inter, sans-serif; font-size: 34px; }
    .btn { text-decoration: underline; background: #2563eb; color: #fff; }
    .card { backdrop-filter: blur(14px); box-shadow: 0 18px 40px rgba(0,0,0,0.2); border-left: 4px solid #c74025; transition: all 200ms ease; }
    .card:hover { transform: translateY(-6px); }
    .glass-2 { backdrop-filter: blur(12px); box-shadow: 0 14px 30px rgba(0,0,0,0.18); }
  </style></head><body>
    <span class="eyebrow">Next-gen Platform</span>
    <span class="badge-pill">Features</span>
    <h1>Elevate your <em>seamless</em> workflow</h1>
    <div id="countdown">Offer expires in 04:59 — Only 3 spots left! $19,997 VALUE — YOURS FREE</div>
    <div class="icon-circle"></div><div class="icon-circle"></div><div class="icon-circle"></div>
  </body></html>`);

  const run = spawnSync(process.execPath, [script, dir, '--archetype', 'vsl', '--json'], {encoding: 'utf8'});
  assert.equal(run.status, 2, 'must exit code 2 on High blockers');
  const out = JSON.parse(run.stdout);
  assert.ok(out.ms < 2000, `expected <2s scan, got ${out.ms}ms`);
  assert.ok(out.blockers >= 6, JSON.stringify(out.codes));
  for (const code of [
    'AI_PURPLE_GRADIENT',
    'AI_DEFAULT_TAILWIND_BLUE',
    'AI_BUZZWORD_COPY',
    'VSL_SCAM_SLOP',
    'AI_EYEBROW_SPAM',
    'AI_GLASSMORPHISM_SPAM',
    'AI_GENERIC_FONT_DEFAULT',
    'AI_HOVER_LIFT',
    'AI_ICON_CARD_GRID',
    'AI_INSTRUMENT_SERIF_ITALIC',
    'AI_DECORATIVE_UNDERLINE',
    'AI_SIDE_STRIPE_BORDER',
  ]) {
    assert.ok(out.codes.includes(code), `missing ${code} in ${JSON.stringify(out.codes)}`);
  }
});

test('one file is read with the stylesheets beside it, so its still state counts', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-detect-near-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = join(dir, 'index.html'), codes = () => JSON.parse(spawnSync(process.execPath, [script, file, '--json'], {encoding: 'utf8'}).stdout).findings.filter(f => /motion/i.test(f.code + f.message)).map(f => f.code);
  writeFileSync(file, '<!doctype html><html lang="en"><head><title>Board</title><link rel="stylesheet" href="base/base.css"><style>.card { transition: transform 200ms ease; } @keyframes rise { from { transform: translateY(8px); } } .in { animation: rise 200ms; }</style></head><body><h1>On the stands</h1></body></html>');
  const alone = codes(); assert.ok(alone.length, 'a page with no still state is reported');
  mkdirSync(join(dir, 'base')); writeFileSync(join(dir, 'base/base.css'), '@media (prefers-reduced-motion: reduce) { * { animation: none; transition: none; } }');
  assert.deepEqual(codes(), []);
});

test('detect.mjs protects authentic studio idioms (11px tabular mono indices, >80px mastheads, 1px hairline ledgers, rich ecommerce)', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-detect-studio-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));

  const studioFile = join(dir, 'studio.html');
  writeFileSync(studioFile, `<!doctype html><html lang="en" data-seenry-archetype="studio"><head><style>
    :root { --paper: #ffffff; --ink: #0d0d0d; --rule: rgba(13,13,13,0.12); }
    body { margin: 0; background: var(--paper); color: var(--ink); font-family: "Schibsted Grotesk", sans-serif; }
    h1 { font-size: 148px; line-height: 0.96; letter-spacing: -0.04em; font-weight: 500; }
    .ledger { box-shadow: inset 0 0 0 1px var(--rule); }
    .idx { font-family: "Geist Mono", monospace; font-size: 11px; font-variant-numeric: tabular-nums; }
    a { text-decoration: none; transition: opacity 150ms ease; }
    p a { text-decoration: underline; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>Atelier Kova</h1>
    <section class="ledger" data-seenry-ledger="true">
      <div class="row"><span class="idx" data-seenry-index>A002 SANDISK</span><span>Antwerp Museum Wayfinding</span></div>
      <div class="row"><span class="idx" data-seenry-index>S001</span><span>Zurich Monograph</span></div>
    </section>
    <p>Read the <a href="#colophon">workshop provenance</a> before commissioning.</p>
  </body></html>`);

  const runStudio = spawnSync(process.execPath, [script, studioFile, '--json'], {encoding: 'utf8'});
  assert.equal(runStudio.status, 0, runStudio.stdout + runStudio.stderr);
  const studioOut = JSON.parse(runStudio.stdout);
  assert.equal(studioOut.blockers, 0, JSON.stringify(studioOut.findings));

  // Dense operational dashboard with compact H1 passes cleanly, whereas >48px H1 triggers DASHBOARD_MARKETING_SLOP
  const dashGood = scanSource(`<!doctype html><html data-seenry-archetype="dashboard"><style>
    h1 { font-family: Inter, sans-serif; font-size: 22px; }
    table { border-collapse: collapse; }
    td { border-bottom: 1px solid rgba(0,0,0,0.08); font-variant-numeric: tabular-nums; }
  </style><body><h1>Treasury Ledger</h1><table><tr><td>USD</td><td>1,420,000</td></tr></table></body></html>`, 'dash.html');
  assert.equal(dashGood.filter(f => f.severity === 'high').length, 0, JSON.stringify(dashGood));

  const dashSlop = scanSource(`<!doctype html><html data-seenry-archetype="dashboard"><style>
    h1 { font-size: 64px; }
  </style><body><h1>Treasury</h1></body></html>`, 'dash-bad.html');
  assert.ok(dashSlop.some(f => f.code === 'DASHBOARD_MARKETING_SLOP'), JSON.stringify(dashSlop));

  // Rich ecommerce PDP (R4) permits up to 4 subtle elevation surfaces cleanly
  const ecomRich = scanSource(`<!doctype html><html data-seenry-archetype="ecommerce" data-seenry-richness="4"><style>
    body { background: #fbfcfd; color: #0e1116; font-family: "Plus Jakarta Sans", sans-serif; }
    h1 { font-size: 56px; letter-spacing: -0.03em; }
    .buy-box { box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
    .drawer { box-shadow: 0 12px 32px rgba(0,0,0,0.09); }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style><body><h1>Kanso M2 Monitors</h1><div class="buy-box">$1,280</div></body></html>`, 'pdp.html');
  assert.equal(ecomRich.filter(f => f.severity === 'high').length, 0, JSON.stringify(ecomRich));
  assert.equal(detectPaths([studioFile]).blockers, 0);
});

test('detect.mjs enforces v5.0 calibrated HEAVY_BOLD_SLOP, HARSH_BORDER_SLOP, and DROP_SHADOW_SLOP while permitting production 600 UI, <=0.24α rims & layered elevation', () => {
  const heavySlop = scanSource(`<!doctype html><html data-seenry-archetype="dashboard"><style>
    body { background: #fafafa; color: #09090b; font-family: "Geist", sans-serif; }
    td { font-weight: 800; }
    button { font-weight: 900; border: 2px solid #000000; }
    .card { border: 2px solid #141517; box-shadow: 0 24px 48px rgba(0,0,0,0.28); }
    .glow { box-shadow: 0 0 32px rgba(99,102,241,0.45); }
  </style><body><h1>Treasury</h1><table><tr><td>$1.2M</td></tr></table><div class="card glow">Data</div><button>Approve</button></body></html>`, 'v50-slop.html');
  const codes = new Set(heavySlop.map(f => f.code));
  assert.ok(codes.has('HEAVY_BOLD_SLOP'), `missing HEAVY_BOLD_SLOP in ${JSON.stringify([...codes])}`);
  assert.ok(codes.has('HARSH_BORDER_SLOP'), `missing HARSH_BORDER_SLOP in ${JSON.stringify([...codes])}`);
  assert.ok(codes.has('DROP_SHADOW_SLOP'), `missing DROP_SHADOW_SLOP in ${JSON.stringify([...codes])}`);

  // Production Stripe/Linear/Ramp fixture: 600 UI labels, 700 KPI, crisp border-zinc-300 / 1.5px active border, tasteful layered shadow
  const prodClean = scanSource(`<!doctype html><html data-seenry-archetype="landing"><style>
    :root { --accent: #0f766e; }
    body { background: #ffffff; color: #09090b; font-family: "Schibsted Grotesk", sans-serif; }
    h1 { font-size: 56px; font-weight: 600; letter-spacing: -0.03em; }
    .kpi { font-weight: 700; }
    .card { background: #fff; border: 1px solid #d1d5db; border-radius: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.08); }
    .tab.active { border: 1.5px solid rgba(0,0,0,0.20); }
    button { font-weight: 600; border: 1px solid rgba(0,0,0,0.18); }
    th { font-weight: 600; color: #52525b; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style><body><h1>Treasury engine</h1><div class="kpi">$1.2M</div><div class="card">Data</div><button>Launch</button></body></html>`, 'prod-clean.html');
  assert.equal(prodClean.filter(f => f.severity === 'high').length, 0, JSON.stringify(prodClean));

  // v5.0 static checks: AI_BEIGE_SLOP, BRAND_IDENTITY_THIN, SECTION_RHYTHM_MONOTONY
  const beigeClone = scanSource(`<!doctype html><html data-seenry-archetype="landing"><style>
    :root { --bg: #f5f3ee; --accent: #161614; }
    body { background: var(--bg); color: #161614; font-family: "Hanken Grotesk", sans-serif; }
    h1 { font-family: "Newsreader", serif; font-size: 56px; }
    .meta { font-family: "Geist Mono", monospace; font-size: 11px; }
  </style><body>
    <header><a href="/">Kestrel</a></header>
    <main>
      <section class="split"><h1>Customs cleared</h1></section>
      <section class="split"><h2>Lane A</h2></section>
      <section class="split"><h2>Lane B</h2></section>
      <section class="split"><h2>Lane C</h2></section>
    </main>
  </body></html>`, 'beige-clone.html');
  const beigeCodes = new Set(beigeClone.map(f => f.code));
  assert.ok(beigeCodes.has('AI_BEIGE_SLOP'), `missing AI_BEIGE_SLOP in ${JSON.stringify([...beigeCodes])}`);
  assert.ok(beigeCodes.has('BRAND_IDENTITY_THIN'), `missing BRAND_IDENTITY_THIN in ${JSON.stringify([...beigeCodes])}`);
  assert.ok(beigeCodes.has('SECTION_RHYTHM_MONOTONY'), `missing SECTION_RHYTHM_MONOTONY in ${JSON.stringify([...beigeCodes])}`);

  // Synced hasDistinctFont check: Schibsted Grotesk / Geist / Archivo / Bricolage / DM Sans / Plus Jakarta Sans / Source Serif 4 / Libre Baskerville
  for (const font of ['Schibsted Grotesk', 'Geist', 'Archivo', 'Bricolage Grotesque', 'DM Sans', 'Plus Jakarta Sans', 'Source Serif 4', 'Libre Baskerville']) {
    const res = scanSource(`<!doctype html><html data-seenry-archetype="landing"><style>h1 { font-family: Inter, sans-serif; } body { font-family: "${font}", sans-serif; }</style><body><h1>Hello</h1></body></html>`, 'font.html');
    assert.ok(!res.some(f => f.code === 'AI_GENERIC_FONT_DEFAULT'), `font ${font} should be recognized by hasDistinctFont`);
  }

  // Tailwind utility equivalents for weight obesity & heavy border
  const twSlop = scanSource(`<div class="border-4 border-black"><td class="font-extrabold">Row</td><p class="font-black">Heavy</p></div>`, 'tw.tsx', {archetype: 'dashboard'});
  const twCodes = new Set(twSlop.map(f => f.code));
  assert.ok(twCodes.has('HEAVY_BOLD_SLOP'), JSON.stringify([...twCodes]));
  assert.ok(twCodes.has('HARSH_BORDER_SLOP'), JSON.stringify([...twCodes]));

  // Whisper-clean ElevenLabs / Metalab / Pentagram fixture passes with 0 blockers
  const elevenClean = scanSource(`<!doctype html><html data-seenry-archetype="dashboard"><style>
    body { background: #fafafa; color: #09090b; font-family: "Geist", sans-serif; }
    h1 { font-size: 24px; font-weight: 500; letter-spacing: -0.02em; }
    .card { background: #fff; border: 1px solid rgba(0,0,0,0.07); border-radius: 12px; }
    .btn { font-weight: 500; border: 1px solid transparent; box-shadow: 0 0 0 1px rgba(0,0,0,0.06), 0 1px 1px rgba(0,0,0,0.03); }
    .popover { box-shadow: 0 0 0 1px rgba(0,0,0,0.06), 0 12px 32px -8px rgba(0,0,0,0.10); }
    th { font-weight: 400; color: #6b7280; }
    td { font-weight: 400; border-bottom: 1px solid rgba(0,0,0,0.05); }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style><body><h1>Voice Studio</h1><div class="card"><table><thead><tr><th>Name</th></tr></thead><tbody><tr><td>Aria</td></tr></tbody></table></div><button class="btn">Generate</button></body></html>`, 'eleven.html');
  assert.equal(elevenClean.filter(f => f.severity === 'high').length, 0, JSON.stringify(elevenClean));

  const pentagramClean = scanSource(`<!doctype html><html data-seenry-archetype="studio"><style>
    body { background: #ffffff; color: #121212; font-family: "Switzer", sans-serif; }
    h1 { font-size: 96px; font-weight: 400; line-height: 1.02; letter-spacing: -0.03em; }
    .rule { border-top: 1px solid #f2f2f2; }
    .plate { box-shadow: 0 0 0 1px rgba(0,0,0,0.06); }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style><body><h1>Monographs</h1><div class="rule plate">Exhibition</div></body></html>`, 'pentagram.html');
  assert.equal(pentagramClean.filter(f => f.severity === 'high').length, 0, JSON.stringify(pentagramClean));
});

test('detect.mjs v6.0 catches Tier-3 v0/Tailwind/Tremor template tells while passing 0-shadow Level-3 Studio builds with 0 blockers', () => {
  const tier3Template = scanSource(`<!doctype html><html lang="en" data-seenry-archetype="landing"><head><style>
    body { background: #ffffff; color: #0f172a; font-family: "Schibsted Grotesk", sans-serif; }
    .hero-title { font-size: clamp(2.15rem, 3.05vw, 2.75rem); font-weight: 700; }
    .r1 { border-radius: 3px; } .r2 { border-radius: 6px; } .r3 { border-radius: 9px; } .r4 { border-radius: 14px; } .r5 { border-radius: 20px; }
  </style></head><body>
    <header><a href="/"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="2" width="8" height="20"/><circle cx="17" cy="12" r="5"/></svg>Kestrel</a></header>
    <main>
      <section class="hero">
        <a class="status-pill" href="#sync"><span class="pulse-dot"></span>Q4 rulings synced</a>
        <h1 class="hero-title">Recover overpaid duty</h1>
        <div class="product-stage">
          <div class="stage-chrome"><div class="chrome-dots"><span></span><span></span><span></span></div></div>
          <div class="hts-card">Declared HTS</div>
        </div>
      </section>
      <section class="bento">
        <div class="bento-tile"><span class="bento-icon-wrap"><svg width="16" height="16"></svg></span><div class="tile-badges"><span>A</span><span>B</span><span>C</span></div></div>
        <div class="bento-tile"><span class="bento-icon-wrap"><svg width="16" height="16"></svg></span></div>
      </section>
      <section id="pricing">
        <article class="plan-card"><h3>Growth</h3></article>
        <article class="plan-card featured"><span class="plan-pill">Most popular</span><ul><li><i data-lucide="check"></i>Item</li></ul></article>
      </section>
      <section><p>Verified by Maya Chen at Atlas Hardware Supply and David Okafor at Kitepay.</p></section>
      <script>const cfg = { type: 'bar', barMaxWidth: 28 };</script>
    </main>
  </body></html>`, 'tier3-v5.html');
  const t3Codes = new Set(tier3Template.map(f => f.code));
  for (const code of [
    'TIER3_ANNOUNCEMENT_PILL',
    'TIER3_FAKE_WINDOW_CHROME',
    'TIER3_ICON_BOX_BENTO',
    'TIER3_SAAS_PRICING_CLONE',
    'TIER3_BADGE_SOUP',
    'CARD_SOUP_NESTING',
    'TIMID_DISPLAY_TENSION',
    'RADIUS_SPRAWL',
    'CHUNKY_BI_CHART',
    'LLM_PERSONA_CLICHE',
  ]) {
    assert.ok(t3Codes.has(code), `missing ${code} in ${JSON.stringify([...t3Codes])}`);
  }

  // Zero-shadow Level-3 Swiss Architectural Grid hardware build with 0 UI icons passes with 0 high blockers!
  const swissLevel3 = scanSource(`<!doctype html><html lang="en" data-seenry-archetype="landing" data-seenry-lineage="swiss-architectural-grid" data-seenry-hardware="true"><head><style>
    :root { --paper: #f5f4f0; --ink: #111110; --accent: #e8491d; --rule: rgba(17,17,16,0.09); }
    body { margin: 0; background: var(--paper); color: var(--ink); font-family: "Switzer", sans-serif; }
    h1 { font-size: 96px; font-weight: 400; line-height: 0.94; letter-spacing: -0.04em; }
    .btn { border-radius: 2px; border: 1px solid var(--rule); font-weight: 500; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <header><a href="/"><svg width="22" height="22" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="3"/><rect x="2" y="14" width="12" height="3"/></svg>KANSEI</a></header>
    <main>
      <section class="hero"><h1>Precision acoustic field monitor calibration.</h1><canvas width="1440" height="96"></canvas><p>Reviewed by Tomoko Hayashi at Kansei Acoustic Instruments, Kyoto.</p><a class="btn" href="#spec">Inspect Spec</a></section>
    </main>
  </body></html>`, 'kansei-level3.html');
  assert.equal(swissLevel3.filter(f => f.severity === 'high').length, 0, JSON.stringify(swissLevel3));
});

test('brand identity is advisory and text wordmarks need no SVG', () => {
  const scan = mark => scanSource('<html data-seenry-archetype="landing"><header>' + mark + '</header></html>', 'brand.html')
    .filter(f => f.code === 'BRAND_IDENTITY_THIN');
  assert.deepEqual(scan('<a data-wordmark href="/">Tandem</a>'), []);
  assert.deepEqual(scan('<div class="brand"><svg><path d="M0 0h20"/></svg></div>'), []);
  assert.equal(scan('<button><svg><path/><path/></svg></button>').length, 1);
  assert.equal(scan('<span data-mark="Visitor"></span>').length, 1);
  assert.deepEqual(scan('<img class="logo" src="mark.svg" alt="Tandem">'), []);
  assert.deepEqual(scan('<a href="/">Tandem</a>').map(f=>f.severity), ['warn']);
});

test('an embedded font costs no time, and findings point at the line they are on', () => {
  const font = 'A'.repeat(420000), page = `<!doctype html><html lang="en" data-seenry-archetype="landing"><head><!-- one
    two --><style>
    /* three
       four */
    @font-face { font-family: Test; src: url(data:font/woff2;base64,${font}) format('woff2'); }
    .panel { border: 3px solid #cccccc; width: 400px; }
    .faces i { inline-size: var(--space-6); border-radius: var(--radius-full); border: 2px solid white; }
  </style></head><body><h1>Tide times for Porthleven</h1></body></html>`;
  const started = Date.now(), found = scanSource(page, 'big.html');
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started}ms`);
  assert.deepEqual(found.filter(f => f.code === 'HARSH_BORDER_SLOP').map(f => f.line), [6]);
});

test('a headline is judged by the kind of page', () => {
  const at = (kind, size) => scanSource(`<html data-seenry-archetype="${kind}"><style>h1 { font-size: ${size}px; }</style><h1>Rooms by the harbour</h1></html>`, 'h.html').filter(f => f.code === 'TIMID_DISPLAY_TENSION').map(f => f.severity);
  assert.deepEqual([at('landing', 34), at('landing', 48), at('landing', 64), at('pricing', 40), at('pricing', 24)], [['high'], ['warn'], [], [], ['high']]);
});
