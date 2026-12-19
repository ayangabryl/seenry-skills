// Browser regression tests for Seenry v6.0 Studio Lineage & Tier-3 Anti-Template Overhaul:
// 1. Proves real Playwright execution against scratch/head-to-head-v5/{kestrel-v5,meridian-v5,sable-v5}
//    CATCHES their Tier-3 v0/Tailwind/Tremor tells: TIER3_ANNOUNCEMENT_PILL, TIER3_FAKE_WINDOW_CHROME,
//    TIER3_ICON_BOX_BENTO, TIER3_SAAS_PRICING_CLONE, TIER3_BADGE_SOUP, CARD_SOUP_NESTING,
//    TIMID_DISPLAY_TENSION, RADIUS_SPRAWL, CHUNKY_BI_CHART, REPEATED_ROW_ACTION_SLAB, LLM_PERSONA_CLICHE.
// 2. Proves all 4 v5.0 Track A / Track B contradictions are resolved in measure.mjs:
//    - surfaces.layeredElevationCount, surfaces.restingCardShadowCount, surfaces.distinctStructuralRadii
//    - typography.heavyBoldElementRatio (>=700 only) + typography.pctWeightLe500
//    - surfaces.harshBorderCount aligned (0.24α controls / 0.18α passive — no 0.14α false positives)
//    - richness.distinctUiKindsCount excludes card & badge; SPA dashboard sections.list > 0
// 3. Proves a true 0-shadow Level-3 Top-10 Studio fixture (bespoke high-DPI <canvas> hairline instrument,
//    0 resting card shadows, 0–1 card nesting, <=2 radii, 96px weight-400 display, 0 UI icon spam)
//    passes with ZERO Tier-3 or false-positive blockers.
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
const v5Root = '/Users/ayangabryl/.gemini/antigravity/brain/a2cfc9b1-4a2e-4bbd-af98-2a2213a118bc/scratch/head-to-head-v5';
const kestrelV5 = join(v5Root, 'kestrel-v5/index.html');
const meridianV5 = join(v5Root, 'meridian-v5/index.html');
const sableV5 = join(v5Root, 'sable-v5/index.html');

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
const skipV5 = skip || (!(existsSync(kestrelV5) && existsSync(meridianV5) && existsSync(sableV5)) ? 'v5.0 head-to-head fixtures not present' : false);

function runBoard(pagePath, extraArgs = []) {
  const out = mkdtempSync(join(tmpdir(), 'seenry-v60-'));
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
  const browser = await chromium.launch({headless: true, args: ['--allow-file-access-from-files']});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    await page.goto(pathToFileURL(pagePath).href, {waitUntil: 'networkidle'});
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(450);
    return await page.evaluate(collectStudioTelemetry, {darkScheme: false, app: archetype === 'dashboard', archetype});
  } finally {
    await browser.close();
  }
}

test('v6.0 catches ALL Tier-3 Tailwind/v0 template tells on kestrel-v5 via real Playwright + review_board + detect', {skip: skipV5}, async () => {
  const t = await probeTelemetry(kestrelV5, 'landing');
  assert.ok(t.tier3.heroAnnouncementPillCount >= 1, `expected heroAnnouncementPillCount >= 1, got ${t.tier3.heroAnnouncementPillCount}`);
  assert.ok(t.tier3.fakeMacOsChromeCount >= 1, `expected fakeMacOsChromeCount >= 1, got ${t.tier3.fakeMacOsChromeCount}`);
  assert.ok(t.tier3.tintedIconBoxCount >= 2, `expected tintedIconBoxCount >= 2, got ${t.tier3.tintedIconBoxCount}`);
  assert.equal(t.tier3.saasPricingClone, true, 'expected saasPricingClone === true');
  assert.ok(t.tier3.pricingCheckmarkCount >= 8, `expected pricingCheckmarkCount >= 8, got ${t.tier3.pricingCheckmarkCount}`);
  assert.ok(t.tier3.badgeSoupCount >= 8, `expected badgeSoupCount >= 8, got ${t.tier3.badgeSoupCount}`);
  assert.ok(t.surfaces.nestedCardDepth >= 2, `expected nestedCardDepth >= 2, got ${t.surfaces.nestedCardDepth}`);
  assert.ok(t.surfaces.distinctStructuralRadii > 4, `expected distinctStructuralRadii > 4, got ${t.surfaces.distinctStructuralRadii}`);
  assert.equal(t.typography.timidDisplayTension, true, `expected timidDisplayTension on 44px H1, got h1=${t.typography.h1Size} ratio=${t.typography.displayToBodyRatio}`);
  assert.ok(t.tier3.llmPersonaClicheHits.includes('Maya Chen'), `expected Maya Chen in ${JSON.stringify(t.tier3.llmPersonaClicheHits)}`);
  assert.ok(typeof t.surfaces.layeredElevationCount === 'number');
  assert.ok(typeof t.surfaces.restingCardShadowCount === 'number');
  assert.ok(typeof t.typography.pctWeightLe500 === 'number');
  assert.ok(!t.richness.functionalUiKinds.includes('card') && !t.richness.functionalUiKinds.includes('badge'));

  const {report, log} = runBoard(kestrelV5, ['--archetype', 'landing']);
  for (const code of [
    'TIER3_ANNOUNCEMENT_PILL',
    'TIER3_FAKE_WINDOW_CHROME',
    'TIER3_ICON_BOX_BENTO',
    'TIER3_SAAS_PRICING_CLONE',
    'TIER3_BADGE_SOUP',
    'CARD_SOUP_NESTING',
    'TIMID_DISPLAY_TENSION',
    'RADIUS_SPRAWL',
    'LLM_PERSONA_CLICHE',
  ]) {
    assert.ok(report.antiSlopCodes.includes(code), `kestrel-v5 missing ${code} in ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }

  const det = spawnSync(process.execPath, [detectScript, join(v5Root, 'kestrel-v5'), '--archetype', 'landing', '--json'], {encoding: 'utf8'});
  const detJson = JSON.parse(det.stdout);
  for (const code of ['TIER3_ANNOUNCEMENT_PILL', 'TIER3_FAKE_WINDOW_CHROME', 'TIER3_ICON_BOX_BENTO', 'TIER3_SAAS_PRICING_CLONE', 'LLM_PERSONA_CLICHE']) {
    assert.ok(detJson.codes.includes(code), `detect.mjs on kestrel-v5 missing ${code}: ${JSON.stringify(detJson.codes)}`);
  }
});

test('v6.0 catches Tier-3 Tremor/Shadcn tells on meridian-v5 while fixing SPA sections.list & heavyBoldElementRatio', {skip: skipV5}, async () => {
  const t = await probeTelemetry(meridianV5, 'dashboard');
  // Contradiction fixes verified on real SPA dashboard:
  assert.ok(t.sections.list.length >= 2, `SPA dashboard must emit sections.list >= 2 (not 0), got ${t.sections.list.length}`);
  assert.ok(t.richness.workspacePaneCount >= 3, `expected workspacePaneCount >= 3, got ${t.richness.workspacePaneCount}`);
  assert.ok(t.typography.heavyBoldElementRatio < 0.20, `heavyBoldElementRatio must count >=700 (not >=600), got ${t.typography.heavyBoldElementRatio}`);
  assert.ok(!t.richness.functionalUiKinds.includes('card') && !t.richness.functionalUiKinds.includes('badge'));

  // Tier-3 catches on meridian-v5:
  assert.ok(t.tier3.tintedIconBoxCount >= 4, `expected >= 4 .account-icon tinted boxes, got ${t.tier3.tintedIconBoxCount}`);
  assert.ok(t.surfaces.nestedCardDepth >= 2, `expected nestedCardDepth >= 2, got ${t.surfaces.nestedCardDepth}`);
  assert.ok(t.surfaces.distinctStructuralRadii > 4, `expected distinctStructuralRadii > 4, got ${t.surfaces.distinctStructuralRadii}`);
  assert.ok(t.tier3.repeatedSolidRowActionCount >= 2, `expected repeatedSolidRowActionCount >= 2 (.btn-approve), got ${t.tier3.repeatedSolidRowActionCount}`);
  assert.ok(t.tier3.chunkyBiChartCount >= 1, `expected chunkyBiChartCount >= 1 (ECharts donut/bars), got ${t.tier3.chunkyBiChartCount}`);
  assert.ok(t.tier3.llmPersonaClicheHits.includes('Maya Chen'), `expected Maya Chen in ${JSON.stringify(t.tier3.llmPersonaClicheHits)}`);

  const {report, log} = runBoard(meridianV5, ['--archetype', 'dashboard', '--app']);
  for (const code of [
    'TIER3_ICON_BOX_BENTO',
    'CARD_SOUP_NESTING',
    'RADIUS_SPRAWL',
    'CHUNKY_BI_CHART',
    'REPEATED_ROW_ACTION_SLAB',
    'LLM_PERSONA_CLICHE',
  ]) {
    assert.ok(report.antiSlopCodes.includes(code), `meridian-v5 missing ${code} in ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }
});

test('v6.0 catches Tier-3 Framer/v0 dark-template tells on sable-v5 via real Playwright + review_board', {skip: skipV5}, async () => {
  const t = await probeTelemetry(sableV5, 'vsl');
  assert.ok(t.tier3.heroAnnouncementPillCount >= 1, `expected heroAnnouncementPillCount >= 1 (.release-pill), got ${t.tier3.heroAnnouncementPillCount}`);
  assert.ok(t.tier3.tintedIconBoxCount >= 2, `expected tintedIconBoxCount >= 2 (.tile-icon), got ${t.tier3.tintedIconBoxCount}`);
  assert.ok(t.surfaces.maxBadgesInSingleCard >= 3 || t.tier3.badgeSoupCount >= 8, `expected badge soup caught (maxCard=${t.surfaces.maxBadgesInSingleCard}, total=${t.tier3.badgeSoupCount})`);
  assert.ok(t.surfaces.nestedCardDepth >= 2, `expected nestedCardDepth >= 2, got ${t.surfaces.nestedCardDepth}`);
  assert.ok(t.surfaces.distinctStructuralRadii > 4, `expected distinctStructuralRadii > 4, got ${t.surfaces.distinctStructuralRadii}`);
  assert.equal(t.typography.timidDisplayTension, true, `expected timidDisplayTension on 53.6px H1, got h1=${t.typography.h1Size} ratio=${t.typography.displayToBodyRatio}`);
  assert.ok(t.tier3.llmPersonaClicheHits.includes('David Okafor'), `expected David Okafor in ${JSON.stringify(t.tier3.llmPersonaClicheHits)}`);
  assert.ok(t.tier3.llmPersonaClicheHits.includes('Kitepay'), `expected Kitepay in ${JSON.stringify(t.tier3.llmPersonaClicheHits)}`);
  assert.ok(t.tier3.llmPersonaClicheHits.includes('Vektor'), `expected Vektor in ${JSON.stringify(t.tier3.llmPersonaClicheHits)}`);

  const {report, log} = runBoard(sableV5, ['--archetype', 'vsl']);
  for (const code of [
    'TIER3_ANNOUNCEMENT_PILL',
    'TIER3_ICON_BOX_BENTO',
    'TIER3_BADGE_SOUP',
    'CARD_SOUP_NESTING',
    'TIMID_DISPLAY_TENSION',
    'RADIUS_SPRAWL',
    'LLM_PERSONA_CLICHE',
  ]) {
    assert.ok(report.antiSlopCodes.includes(code), `sable-v5 missing ${code} in ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }
});

test('Level-3 0-shadow Swiss Architectural Grid build with bespoke hairline <canvas> passes v6.0 with ZERO Tier-3 or false-positive blockers', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v60-level3-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const level3Html = join(dir, 'index.html');
  writeFileSync(level3Html, `<!doctype html>
<html lang="en" data-seenry-archetype="landing" data-seenry-lineage="swiss-architectural-grid" data-seenry-hardware="true">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>TARE — Trade &amp; Tariff Engineering</title>
<style>
  :root {
    --paper: #f5f4f0; --recessed: #eceae3; --ink: #111110; --muted: #57554f;
    --accent: #e8491d; --rule: rgba(17, 17, 16, 0.09);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--paper); color: var(--ink); font-family: "Switzer", system-ui, sans-serif; font-size: 16px; line-height: 1.5; font-weight: 400; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 16px 48px; border-bottom: 1px solid var(--rule); }
  .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 500; letter-spacing: 0.04em; color: var(--ink); text-decoration: none; }
  nav { display: flex; gap: 28px; align-items: center; }
  nav a { color: var(--muted); text-decoration: none; font-size: 14px; font-weight: 400; transition: color 150ms ease; }
  nav a:hover { color: var(--ink); }
  .btn { display: inline-flex; align-items: center; height: 44px; padding: 0 20px; background: var(--ink); color: var(--paper); font-size: 14px; font-weight: 500; text-decoration: none; border-radius: 2px; border: 1px solid var(--ink); cursor: pointer; transition: opacity 150ms ease; }
  .btn:active { transform: scale(0.97); }
  .ribbon-band { border-bottom: 1px solid var(--rule); background: var(--paper); }
  #corridorCanvas { display: block; width: 100%; height: 96px; cursor: ew-resize; }
  .hero { display: grid; grid-template-columns: 7fr 5fr; gap: 48px; padding: 64px 48px 72px; align-items: end; }
  h1 { font-size: 88px; font-weight: 400; line-height: 0.94; letter-spacing: -0.04em; max-width: 12ch; }
  .lead { color: var(--muted); font-size: 17px; max-width: 44ch; margin-bottom: 24px; }
  .spec-grid { display: grid; grid-template-columns: 7fr 5fr; gap: 0; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); background: var(--recessed); }
  .spec-cell { padding: 48px; border-right: 1px solid var(--rule); }
  .spec-cell:last-child { border-right: 0; }
  h2 { font-size: 36px; font-weight: 400; line-height: 1.05; letter-spacing: -0.03em; margin-bottom: 16px; }
  .tabs { display: flex; gap: 16px; margin-bottom: 24px; }
  .tab { background: transparent; border: 0; padding: 6px 0; font-size: 14px; font-weight: 500; color: var(--muted); cursor: pointer; transition: color 150ms ease; }
  .tab[aria-selected="true"] { color: var(--accent); }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th { text-align: left; font-size: 12px; font-weight: 500; color: var(--muted); padding: 10px 4px; border-bottom: 1px solid var(--rule); }
  td { font-size: 14px; font-weight: 400; padding: 12px 4px; border-bottom: 1px solid var(--rule); font-variant-numeric: tabular-nums; }
  .monograph { padding: 80px 48px; display: grid; grid-template-columns: 5fr 7fr; gap: 48px; background: #ffffff; }
  .fees { padding: 72px 48px; background: var(--paper); display: grid; grid-template-columns: 1fr 1fr; gap: 0; border-top: 1px solid var(--rule); }
  .fee-col { padding: 32px; border-right: 1px solid var(--rule); }
  .fee-col:last-child { border-right: 0; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <header>
    <a class="brand" href="#top" data-wordmark>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2" y="4" width="20" height="3" fill="#111110"/>
        <rect x="2" y="10" width="14" height="3" fill="#e8491d"/>
        <rect x="2" y="16" width="18" height="3" fill="#111110"/>
      </svg>
      <span>TARE</span>
    </a>
    <nav>
      <a href="#workbench">Manifest</a>
      <a href="#monograph">Record</a>
      <a href="#fees">Fee Schedule</a>
      <a class="btn" href="#fees">Blind Audit</a>
    </nav>
  </header>
  <main id="top">
    <section class="ribbon-band">
      <canvas id="corridorCanvas" width="1440" height="96" aria-label="Maritime tariff rate differential ribbon"></canvas>
    </section>
    <section class="hero">
      <h1>Recover overpaid duty before liquidation closes.</h1>
      <div>
        <p class="lead">Form 7501 classification auditing against 230,418 CBP CROSS rulings, with verifiable GRI 3(b) citations and drawback filings.</p>
        <a class="btn" href="#workbench">Inspect Form 7501 Ledger</a>
      </div>
    </section>
    <section class="spec-grid" id="workbench" data-seenry-grid>
      <div class="spec-cell">
        <h2>HTS Differential Ledger</h2>
        <div class="tabs" role="tablist">
          <button class="tab" role="tab" aria-selected="true" type="button">HQ H328412</button>
          <button class="tab" role="tab" aria-selected="false" type="button">N319044</button>
        </div>
        <table>
          <thead><tr><th>Entry</th><th>Declared</th><th>Verified</th><th>Delta</th></tr></thead>
          <tbody>
            <tr><td>7501-8841209</td><td>8507.60.0020 (27.5%)</td><td>8507.60.0010 (3.4%)</td><td>$142,800</td></tr>
            <tr><td>7501-8841914</td><td>8504.40.9540 (15.0%)</td><td>8504.40.7018 (0.0%)</td><td>$89,400</td></tr>
          </tbody>
        </table>
      </div>
      <div class="spec-cell">
        <h2>Ruling Citation Dossier</h2>
        <p class="lead">Reviewed by Tomoko Hayashi, Head of Calibration at Kansei Acoustic Instruments, Kyoto.</p>
      </div>
    </section>
    <section class="monograph" id="monograph">
      <h2>Empirical Recovery Record</h2>
      <p class="lead">Every post-summary correction ships with the exact harmonized tariff subheading, entry number, and statutory liquidation deadline verified against ACE ABI records.</p>
    </section>
    <section class="fees" id="fees" data-seenry-grid>
      <div class="fee-col">
        <h2>Mid-Market Importer</h2>
        <p>$1,850/mo + 22% verified refund only. Unlimited reviewer seats.</p>
      </div>
      <div class="fee-col">
        <h2>Multi-Entity Fleet</h2>
        <p>$4,900/mo + 12% capped refund fee. Direct ACE ABI and SAP reconciliation.</p>
      </div>
    </section>
  </main>
  <script>
    const c = document.getElementById('corridorCanvas');
    const ctx = c.getContext('2d');
    ctx.strokeStyle = '#111110'; ctx.lineWidth = 1.25; ctx.beginPath();
    for (let x = 0; x <= 1440; x += 24) { const y = 48 + Math.sin(x / 70) * 24; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  </script>
</body></html>`);

  const tel = await probeTelemetry(level3Html, 'landing');
  assert.equal(tel.tier3.heroAnnouncementPillCount, 0);
  assert.equal(tel.tier3.fakeMacOsChromeCount, 0);
  assert.equal(tel.tier3.tintedIconBoxCount, 0);
  assert.equal(tel.tier3.saasPricingClone, false);
  assert.equal(tel.tier3.badgeSoupCount, 0);
  assert.equal(tel.tier3.repeatedSolidRowActionCount, 0);
  assert.equal(tel.tier3.chunkyBiChartCount, 0);
  assert.equal(tel.tier3.hasBespokeCanvasOrSvgViz, true);
  assert.deepEqual(tel.tier3.llmPersonaClicheHits, []);
  assert.equal(tel.surfaces.restingCardShadowCount, 0);
  assert.ok(tel.surfaces.nestedCardDepth <= 1, `expected nestedCardDepth <= 1, got ${tel.surfaces.nestedCardDepth}`);
  assert.ok(tel.surfaces.distinctStructuralRadii <= 2, `expected distinctStructuralRadii <= 2, got ${tel.surfaces.distinctStructuralRadii}`);
  assert.equal(tel.typography.timidDisplayTension, false);
  assert.equal(tel.typography.heavyBoldElementRatio, 0);
  assert.ok(tel.typography.pctWeightLe500 >= 0.95, `expected pctWeightLe500 >= 0.95, got ${tel.typography.pctWeightLe500}`);

  const {report, log} = runBoard(level3Html, ['--archetype', 'landing']);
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
    'REPEATED_ROW_ACTION_SLAB',
    'LLM_PERSONA_CLICHE',
    'BRAND_IDENTITY_THIN',
    'VISUAL_RICHNESS_DEFICIT',
    'DROP_SHADOW_SLOP',
    'HEAVY_BOLD_SLOP',
    'HARSH_BORDER_SLOP',
  ]) {
    assert.ok(!report.antiSlopCodes.includes(code), `Level-3 Swiss build must NOT trigger ${code}: ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }
});
