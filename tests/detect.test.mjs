import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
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

test('detect.mjs enforces v4.2 HEAVY_BOLD_SLOP, HARSH_BORDER_SLOP, and DROP_SHADOW_SLOP while sparing micro-rings & floating popovers', () => {
  const heavySlop = scanSource(`<!doctype html><html data-seenry-archetype="dashboard"><style>
    body { background: #fafafa; color: #09090b; font-family: "Geist", sans-serif; }
    h1 { font-size: 24px; font-weight: 800; }
    .kpi { font-weight: 700; }
    button { font-weight: 700; border: 2px solid #141517; }
    .card { border: 1px solid #cbcccc; box-shadow: 0 12px 32px rgba(0,0,0,0.14); }
  </style><body><h1>Treasury</h1><div class="kpi">$1.2M</div><div class="card">Data</div><button>Approve</button></body></html>`, 'v42-slop.html');
  const codes = new Set(heavySlop.map(f => f.code));
  assert.ok(codes.has('HEAVY_BOLD_SLOP'), `missing HEAVY_BOLD_SLOP in ${JSON.stringify([...codes])}`);
  assert.ok(codes.has('HARSH_BORDER_SLOP'), `missing HARSH_BORDER_SLOP in ${JSON.stringify([...codes])}`);
  assert.ok(codes.has('DROP_SHADOW_SLOP'), `missing DROP_SHADOW_SLOP in ${JSON.stringify([...codes])}`);

  // Tailwind utility equivalents
  const twSlop = scanSource(`<div class="border-2 border-zinc-300"><h2 class="font-bold">Revenue</h2><button class="font-extrabold">Save</button></div>`, 'tw.tsx', {archetype: 'dashboard'});
  const twCodes = new Set(twSlop.map(f => f.code));
  assert.ok(twCodes.has('HEAVY_BOLD_SLOP'), JSON.stringify([...twCodes]));
  assert.ok(twCodes.has('HARSH_BORDER_SLOP'), JSON.stringify([...twCodes]));

  // Whisper-clean ElevenLabs / Metalab / Pentagram fixture passes with 0 blockers (sparing 1px micro-ring + floating popover!)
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
