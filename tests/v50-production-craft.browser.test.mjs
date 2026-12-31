// Browser regression tests for v5.0 Production Craft Overhaul:
// 1. Verifies v5.0 catches real prototype / hero-clone / brand-thin / richness defects on old v4.3 sable-vsl & kestrel-customs.
// 2. Verifies a synthetic empty wireframe FAILS with VISUAL_RICHNESS_DEFICIT + BRAND_IDENTITY_THIN.
// 3. Verifies a realistic shipped-style production SaaS page (SVG logo mark, 8 uniform icons, chart, varied sections,
//    600 UI labels, <=0.24α control rims, tasteful layered shadow, semantic status dots, 12-14px sans labels, >700 words)
//    passes with ZERO v5.0 false-positive blockers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {collectStudioTelemetry} from '../skills/seenry/scripts/measure.mjs';

const boardScript = resolve('skills/seenry/scripts/review_board.mjs');
const detectScript = resolve('skills/seenry/scripts/detect.mjs');
const seaPhoto = resolve('skills/seenry/assets/examples/waterline/sea.jpg');
const v43Sable = '/Users/ayangabryl/.gemini/antigravity/brain/a2cfc9b1-4a2e-4bbd-af98-2a2213a118bc/scratch/head-to-head-v43/sable-vsl/index.html';
const v43Kestrel = '/Users/ayangabryl/.gemini/antigravity/brain/a2cfc9b1-4a2e-4bbd-af98-2a2213a118bc/scratch/head-to-head-v43/kestrel-customs/index.html';

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) {
  for (const cand of [
    '/Users/ayangabryl/.cache/seenry-pw/node_modules/playwright/index.js',
  ]) {
    if (existsSync(cand)) { playwright = cand; break; }
  }
}
if (!playwright) {
  try { playwright = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {}
}
const skip = playwright ? false : 'Playwright is not installed';
const skipV43 = skip || (!(existsSync(v43Sable) && existsSync(v43Kestrel)) ? 'v4.3 head-to-head fixtures not present' : false);

function runBoard(pagePath, extraArgs = []) {
  const out = mkdtempSync(join(tmpdir(), 'seenry-v50-'));
  try {
    const r = spawnSync(
      process.execPath,
      [boardScript, pagePath, '--out', out, '--widths', '1440', '--playwright', playwright, ...extraArgs],
      {encoding: 'utf8', timeout: 180000},
    );
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const report = JSON.parse(readFileSync(join(out, 'board.json'), 'utf8'));
    return {report, log: r.stdout};
  } finally {
    rmSync(out, {recursive: true, force: true});
  }
}

async function probeTelemetry(pagePath, archetype) {
  const req = createRequire(import.meta.url);
  const {chromium} = req(playwright);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    await page.goto(pathToFileURL(pagePath).href, {waitUntil: 'networkidle'});
    await page.evaluate(() => document.fonts && document.fonts.ready);
    return await page.evaluate(collectStudioTelemetry, {darkScheme: false, app: archetype === 'dashboard', archetype});
  } finally {
    await browser.close();
  }
}

test('v4.3 sable-vsl triggers v5.0 telemetry & blockers for cloned hero / thin brand / prototype deficits', {skip: skipV43}, async () => {
  const t = await probeTelemetry(v43Sable, 'vsl');
  assert.ok(t.brand && typeof t.brand.hasSvgLogoMark === 'boolean');
  assert.ok(t.sections && typeof t.sections.sectionRhythmUniqueRatio === 'number');
  assert.ok(t.hero && typeof t.hero.architectureGuess === 'string');
  assert.ok(t.richness && typeof t.richness.mediaPlateCount === 'number');
  assert.ok(t.color?.canvasOklch && typeof t.color.accentChroma === 'number');

  const {report, log} = runBoard(v43Sable, ['--archetype', 'vsl']);
  const v5Codes = (report.antiSlopCodes || []).filter((c) => [
    'HERO_TEMPLATE_CLICHE',
    'BRAND_IDENTITY_THIN',
    'SECTION_RHYTHM_MONOTONY',
    'VISUAL_RICHNESS_DEFICIT',
    'AI_BEIGE_SLOP',
  ].includes(c));
  assert.ok(v5Codes.length >= 1, `expected v5.0 defects caught on v4.3 sable-vsl, got codes=${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  assert.match(log, /■ production craft /);
});

test('v4.3 kestrel-customs triggers v5.0 telemetry & blockers for cloned hero / thin brand / product deficits', {skip: skipV43}, async () => {
  const t = await probeTelemetry(v43Kestrel, 'landing');
  assert.ok(t.brand && typeof t.brand.iconCount === 'number');
  assert.ok(t.hero && typeof t.hero.isFullBleedBottomLeftClone === 'boolean');

  const {report, log} = runBoard(v43Kestrel, ['--archetype', 'landing']);
  const v5Codes = (report.antiSlopCodes || []).filter((c) => [
    'HERO_TEMPLATE_CLICHE',
    'BRAND_IDENTITY_THIN',
    'SECTION_RHYTHM_MONOTONY',
    'VISUAL_RICHNESS_DEFICIT',
    'PRODUCT_DEPTH_MISSING',
    'AI_BEIGE_SLOP',
  ].includes(c));
  assert.ok(v5Codes.length >= 1, `expected v5.0 defects caught on v4.3 kestrel-customs, got codes=${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  assert.match(log, /■ production craft /);
  const det = spawnSync(process.execPath, [detectScript, v43Kestrel, '--archetype', 'landing', '--json'], {encoding: 'utf8'});
  const detJson = JSON.parse(det.stdout);
  assert.ok(Array.isArray(detJson.codes));
});

test('production notes distinguish data disclosures from unfinished copy and invented proof', {skip}, (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-disclosures-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const page = join(dir, 'index.html');
  writeFileSync(page, `<!doctype html><main>
    <figcaption>Illustrative returns only. Past performance is not a guarantee.</figcaption>
    <small>Demo data</small>
    <p>These are sample data for demonstration. Accounts are fictional.</p>
    <p>Example data saved locally. These are not real trades.</p>
    <p>Lorem ipsum dolor sit amet.</p>
    <p>Sample data. Replace <strong>this copy</strong> before launch.</p>
    <p>Placeholder text</p>
    <p>Missing content</p>
    <blockquote>Invented customer quote</blockquote>
    <p>These testimonials are fictional.</p>
  </main>`);
  const {report, log} = runBoard(page, ['--studio']);
  assert.deepEqual(report.widths[1440].findings.processNote, [
    '"Lorem ipsum dolor sit amet."',
    '"Sample data. Replace this copy before launch."',
    '"Placeholder text"',
    '"Missing content"',
    '"Invented customer quote"',
    '"These testimonials are fictional."',
  ]);
  assert.match(log, /unfinished copy or invented social proof/);
});

test('synthetic empty wireframe FAILS with VISUAL_RICHNESS_DEFICIT and BRAND_IDENTITY_THIN', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v50-wire-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const wireHtml = join(dir, 'index.html');
  writeFileSync(wireHtml, `<!doctype html>
<html lang="en" data-seenry-archetype="landing">
<head><meta charset="utf-8"><style>
  body { margin: 0; background: #f5f3ee; color: #161614; font-family: Georgia, serif; }
  header { padding: 20px 32px; }
  main { padding: 80px 32px; max-width: 960px; }
  h1 { font-size: 56px; font-weight: 400; margin: 0 0 16px; }
  .meta { font-family: "Geist Mono", monospace; font-size: 11px; }
  a.cta { display: inline-block; margin-top: 24px; padding: 12px 24px; background: #161614; color: #fff; text-decoration: none; }
</style></head>
<body>
  <header><a href="/">Wireframe</a></header>
  <main>
    <section>
      <span class="meta">01 — PLATFORM</span>
      <h1>Workflow analytics platform</h1>
      <p>Simple dashboard automation for modern revenue operations teams.</p>
      <a class="cta" href="#start">Get started</a>
    </section>
  </main>
</body></html>`);
  const {report, log} = runBoard(wireHtml, ['--archetype', 'landing']);
  assert.ok(report.antiSlopCodes.includes('VISUAL_RICHNESS_DEFICIT'), `expected VISUAL_RICHNESS_DEFICIT: ${log}`);
  assert.ok(report.antiSlopCodes.includes('BRAND_IDENTITY_THIN'), `expected BRAND_IDENTITY_THIN: ${log}`);
});

test('shipped-style production SaaS page passes v5.0 calibration without false positives', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v50-prod-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const prodHtml = join(dir, 'index.html');
  const seaUrl = pathToFileURL(seaPhoto).href;
  const icon = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const para = 'Every settlement clears against verified bank rails with automated reconciliation rules, multi-currency FX hedging, and immutable audit trails calibrated for global finance teams.';
  const proseBlock = Array.from({length: 12}, () => `<p style="margin-bottom:12px">${para}</p>`).join('\n');
  writeFileSync(prodHtml, `<!doctype html>
<html lang="en" data-seenry-archetype="landing">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Harborline — Production Treasury</title>
<style>
  :root {
    --bg: #ffffff; --surface: #f8fafc; --ink: #0f172a; --muted: #475569;
    --accent: #0f766e; --accent-ink: #ffffff; --rim: rgba(15,23,42,0.18);
    --shadow-stage: 0 1px 2px rgba(15,23,42,0.05), 0 12px 32px rgba(15,23,42,0.08);
    --ok: #047857; --warn: #b45309; --err: #b91c1c;
    --r-card: 12px; --r-ctl: 8px;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--ink); font-family: "Schibsted Grotesk", system-ui, sans-serif; font-size: 16px; line-height: 1.5; }
  header { max-width: 1280px; margin: 0 auto; padding: 16px 32px; display: flex; align-items: center; justify-content: space-between; }
  .brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 16px; color: var(--ink); text-decoration: none; }
  nav { display: flex; align-items: center; gap: 20px; }
  nav a { color: var(--muted); text-decoration: none; font-size: 14px; font-weight: 500; transition: color 150ms ease; }
  nav a:hover { color: var(--ink); }
  .btn { display: inline-flex; align-items: center; gap: 6px; height: 44px; padding: 0 18px; border-radius: var(--r-ctl); border: 1px solid var(--rim); background: var(--accent); color: var(--accent-ink); font-size: 14px; font-weight: 600; text-decoration: none; cursor: pointer; transition: opacity 150ms ease; }
  .btn:active { transform: scale(0.98); }
  .btn-ghost { background: #fff; color: var(--ink); }
  .hero { max-width: 1280px; margin: 0 auto; padding: 48px 32px 64px; display: grid; grid-template-columns: 5fr 7fr; gap: 40px; align-items: center; }
  h1 { font-size: 56px; font-weight: 600; line-height: 1.04; letter-spacing: -0.03em; margin-bottom: 16px; }
  .lead { font-size: 17px; color: var(--muted); max-width: 46ch; margin-bottom: 24px; }
  .meta-label { font-size: 13px; color: var(--muted); font-weight: 500; }
  .stage { background: #ffffff; border: 1px solid var(--rim); border-radius: var(--r-card); box-shadow: var(--shadow-stage); padding: 20px; }
  .tabs { display: flex; gap: 8px; margin-bottom: 16px; }
  .tab { height: 32px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--rim); background: var(--surface); color: var(--ink); font-size: 13px; font-weight: 600; cursor: pointer; transition: background-color 150ms ease; }
  .tab[aria-selected="true"] { border: 1.5px solid var(--accent); background: #f0fdfa; }
  .status-cell { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: var(--ok); }
  .dot { width: 6px; height: 6px; border-radius: 999px; background: var(--ok); display: inline-block; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th { text-align: left; font-size: 12px; font-weight: 600; color: var(--muted); padding: 8px 4px; border-bottom: 1px solid var(--rim); }
  td { font-size: 13px; padding: 8px 4px; border-bottom: 1px solid rgba(15,23,42,0.06); font-variant-numeric: tabular-nums; }
  .proof { max-width: 1280px; margin: 0 auto; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; background: var(--surface); }
  .dark-band { background: #0f172a; color: #f8fafc; padding: 72px 32px; }
  .dark-inner { max-width: 1280px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
  .bento { max-width: 1280px; margin: 0 auto; padding: 72px 32px; display: grid; grid-template-columns: 2fr 1fr; gap: 24px; }
  .bento img { width: 100%; height: 280px; object-fit: cover; border-radius: 12px; display: block; }
  .story { max-width: 1280px; margin: 0 auto; padding: 64px 32px; background: #f0fdfa; display: grid; grid-template-columns: 1fr; gap: 16px; }
  .story p { max-width: 68ch; font-size: 16px; color: var(--ink); }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <header>
    <a class="brand" href="#top" data-wordmark>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="8" height="18" rx="2" fill="#0f766e"/>
        <circle cx="17" cy="9" r="4" fill="#0f172a"/>
        <path d="M13 17h8" stroke="#0f766e" stroke-width="2" stroke-linecap="round"/>
      </svg>
      <span>Harborline</span>
    </a>
    <nav>
      <a href="#features">Features</a>
      <a href="#api">API</a>
      <a href="#customers">Customers</a>
      <a class="btn" href="#start">${icon('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>')}Start free</a>
    </nav>
  </header>
  <main id="top">
    <section class="hero">
      <div>
        <h1>Multi-currency treasury built for velocity.</h1>
        <p class="lead">Monitor cash positions, automate sweeps, and route high-value approvals across every subsidiary in real time.</p>
        <div style="display:flex;gap:12px;align-items:center;">
          <a class="btn" href="#start">Open workspace</a>
          <a class="btn btn-ghost" href="#api">Read API docs</a>
        </div>
      </div>
      <div class="stage" data-seenry-product>
        <div class="tabs" role="tablist">
          <button class="tab" role="tab" aria-selected="true">${icon('<path d="M3 12h18"/>')}Cash</button>
          <button class="tab" role="tab" aria-selected="false">${icon('<circle cx="12" cy="12" r="8"/>')}FX</button>
          <button class="tab" role="tab" aria-selected="false">${icon('<rect x="4" y="4" width="16" height="16" rx="2"/>')}Approvals</button>
        </div>
        <svg width="480" height="160" viewBox="0 0 480 160" aria-label="Cashflow trend">
          <line x1="40" y1="20" x2="460" y2="20" stroke="rgba(15,23,42,0.08)"/>
          <line x1="40" y1="80" x2="460" y2="80" stroke="rgba(15,23,42,0.08)"/>
          <line x1="40" y1="140" x2="460" y2="140" stroke="rgba(15,23,42,0.12)"/>
          <polyline fill="none" stroke="#0f766e" stroke-width="2" points="40,118 120,96 200,104 280,68 360,52 460,34"/>
          <text x="4" y="24" font-size="11" fill="#475569">$18M</text>
          <text x="4" y="84" font-size="11" fill="#475569">$12M</text>
          <text x="4" y="144" font-size="11" fill="#475569">$6M</text>
        </svg>
        <table>
          <thead><tr><th>Account</th><th>Balance</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td>USD Operating</td><td>$14,820,410.22</td><td><span class="status-cell"><span class="dot"></span>Active</span></td></tr>
            <tr><td>EUR Settlement</td><td>€6,412,085.10</td><td><span class="status-cell"><span class="dot"></span>Synced</span></td></tr>
            <tr><td>GBP Reserve</td><td>£2,190,440.00</td><td><span class="status-cell" style="color:var(--warn)"><span class="dot" style="background:var(--warn)"></span>Pending</span></td></tr>
          </tbody>
        </table>
      </div>
    </section>
    <section class="proof" data-proof>
      <span class="meta-label">Trusted by finance engineering teams</span>
      <div style="display:flex;gap:24px;align-items:center;">
        ${icon('<path d="M4 18V6l8 6 8-6v12"/>')}
        ${icon('<circle cx="12" cy="12" r="9"/><path d="M12 3v18"/>')}
        ${icon('<rect x="3" y="5" width="18" height="14" rx="2"/>')}
        ${icon('<polygon points="12,3 21,20 3,20"/>')}
        ${icon('<path d="M5 12h14"/><circle cx="12" cy="12" r="9"/>')}
      </div>
    </section>
    <section class="dark-band" id="api">
      <div class="dark-inner">
        <div>
          <h2 style="font-size:32px;font-weight:600;letter-spacing:-0.02em;margin-bottom:12px;">Programmable settlement API</h2>
          <p style="color:#cbd5e1;max-width:46ch;">Dispatch batch wires, query FX quotes, and verify webhook signatures with typed SDKs.</p>
        </div>
        <pre style="background:#1e293b;padding:20px;border-radius:10px;color:#e2e8f0;font-size:13px;">await harbor.transfers.create({ amount: 425000, currency: "USD" });</pre>
      </div>
    </section>
    <section class="bento" id="features">
      <img src="${seaUrl}" alt="Global shipping lanes representing cross-border treasury liquidity">
      <div style="background:var(--surface);padding:24px;border-radius:12px;display:flex;flex-direction:column;justify-content:space-between;">
        <h3 style="font-size:22px;font-weight:600;">Real-time liquidity</h3>
        <p class="lead" style="margin:0;">Instant reconciliation across 42 global banking corridors.</p>
      </div>
    </section>
    <section class="story" id="customers">
      <h2 style="font-size:28px;font-weight:600;">Detailed operational overview</h2>
      ${proseBlock}
    </section>
  </main>
</body></html>`);

  const {report, log} = runBoard(prodHtml, ['--archetype', 'landing']);
  const f = report.widths[1440].findings;
  for (const key of [
    'aiBeigeSlop',
    'brandIdentityThin',
    'heroTemplateCliche',
    'sectionRhythmMonotony',
    'visualRichnessDeficit',
    'heavyBoldSlop',
    'harshBorderSlop',
    'dropShadowSlop',
    'dotText',
    'tooMuchCopy',
    'small',
    'desktopSmall',
  ]) {
    assert.deepEqual(f[key], [], `unexpected false positive on ${key}: ${JSON.stringify(f[key])}\n${log}`);
  }
  assert.match(log, /■ production craft /);
});
