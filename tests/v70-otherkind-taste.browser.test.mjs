// Browser & CI regression tests for Seenry v7.0.0:
// Otherkind Studio Taste, 10 First-Class Archetypes (+crm, +marketing), iOS 26 Native Mobile,
// 12 Diverse Studio Lineages, 5 Taste Dials, Positive Art-Direction Law, and Tier-4 Anti-Spec-Sheet Gates.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {deflateSync} from 'node:zlib';
import {collectStudioTelemetry, measureUrl, loadPlaywright} from '../skills/seenry/scripts/measure.mjs';
import {scanSource} from '../skills/seenry/scripts/detect.mjs';
import {buildCriticSchema, applyStudioCaps} from '../skills/seenry/scripts/critic.mjs';
import {STUDIO_LINEAGES, bans} from '../skills/seenry/scripts/start.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const boardScript = resolve(repoRoot, 'skills/seenry/scripts/review_board.mjs');
const detectScript = resolve(repoRoot, 'skills/seenry/scripts/detect.mjs');
const appPreflightScript = resolve(repoRoot, 'skills/seenry-apps/scripts/app_preflight.mjs');

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) {
  for (const cand of ['/Users/ayangabryl/.cache/seenry-pw/node_modules/playwright/index.js']) {
    if (existsSync(cand)) { playwright = cand; break; }
  }
}
if (!playwright) {
  try { playwright = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {}
}
const skip = playwright ? false : 'Playwright is not installed';

// Pure-Node textured PNG builder so fixtures have genuine non-flat raster images (naturalWidth >= 640).
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function makeTexturedPng(w, h, baseRgb, accentRgb, seed = 1) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const rowStart = y * (w * 3 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < w; x++) {
      const t = (x / Math.max(1, w - 1)) * 0.65 + (y / Math.max(1, h - 1)) * 0.35;
      const wave = Math.sin((x + seed * 17) * 0.08) * Math.cos((y + seed * 13) * 0.09);
      const grain = (((x * 37 + y * 91 + seed * 53) & 31) - 16) * 0.9;
      const mix = Math.max(0, Math.min(1, t + wave * 0.22));
      const idx = rowStart + 1 + x * 3;
      raw[idx] = Math.max(0, Math.min(255, Math.round(baseRgb[0] * (1 - mix) + accentRgb[0] * mix + grain)));
      raw[idx + 1] = Math.max(0, Math.min(255, Math.round(baseRgb[1] * (1 - mix) + accentRgb[1] * mix + grain)));
      raw[idx + 2] = Math.max(0, Math.min(255, Math.round(baseRgb[2] * (1 - mix) + accentRgb[2] * mix + grain)));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function runBoard(pagePath, extraArgs = []) {
  const out = mkdtempSync(join(tmpdir(), 'seenry-v70-board-'));
  try {
    const r = spawnSync(
      process.execPath,
      [boardScript, pagePath, '--out', out, '--playwright', playwright, ...extraArgs],
      {encoding: 'utf8', timeout: 180000},
    );
    assert.equal(r.status, 0, r.stderr || r.stdout);
    const report = JSON.parse(readFileSync(join(out, 'board.json'), 'utf8'));
    return {report, log: r.stdout};
  } finally {
    rmSync(out, {recursive: true, force: true});
  }
}

async function probeTelemetry(pagePath, {width = 1440, height = 900, archetype = '', lineage = '', app = false} = {}) {
  const mod = await loadPlaywright(playwright);
  const browser = await (mod.chromium || mod.default?.chromium).launch({headless: true, args: ['--allow-file-access-from-files'], ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  try {
    const page = await browser.newPage({viewport: {width, height}});
    await page.goto(pathToFileURL(pagePath).href, {waitUntil: 'networkidle'});
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.waitForTimeout(350);
    return await page.evaluate(collectStudioTelemetry, {darkScheme: false, app, archetype, lineage});
  } finally {
    await browser.close();
  }
}

test('v7.0 catches unprompted bone+vermilion+synthetic-canvas+cold-telemetry Tier-4 slop across measure.mjs, review_board.mjs, and detect.mjs', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v70-tier4-slop-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = join(dir, 'index.html');
  writeFileSync(file, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SOLSTICE — Botanical Brand Campaign</title>
<style>
  :root { --paper: #f5f4f0; --ink: #111110; --accent: #e8491d; --rule: rgba(17,17,16,0.09); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--paper); color: var(--ink); font-family: "Switzer", system-ui, sans-serif; font-size: 16px; line-height: 1.5; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 16px 48px; border-bottom: 1px solid var(--rule); }
  .hero { padding: 48px; display: grid; grid-template-columns: 7fr 5fr; gap: 32px; }
  h1 { font-size: 84px; font-weight: 400; line-height: 0.96; letter-spacing: -0.04em; }
  .cta { display: inline-flex; align-items: center; height: 48px; padding: 0 24px; background: var(--accent); color: #fff; text-decoration: none; border-radius: 2px; }
  #wave { width: 100%; height: 220px; display: block; border: 1px solid var(--rule); }
  .meta { font-family: "Geist Mono", monospace; font-size: 12px; color: #57554f; margin-top: 12px; }
  footer { padding: 40px 48px; border-top: 1px solid var(--rule); font-size: 13px; color: #57554f; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <header>
    <a href="#top"><svg width="22" height="22" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="3" fill="#111110"/><rect x="2" y="14" width="14" height="3" fill="#e8491d"/></svg>SOLSTICE</a>
    <nav><a href="#spec">Spec</a></nav>
  </header>
  <main>
    <section class="hero">
      <div>
        <h1>Botanical rituals calibrated to morning light.</h1>
        <p class="meta">LAT 47.3769°N · LON 8.5417°E · EPOCH 01 · Plate 02 · Telemetry Corridor</p>
        <p>Principal briefing led by Martin Lindqvist and Hendrik Vermeer at Nordhavn Clearing.</p>
        <a class="cta" href="#spec">Reserve Edition</a>
      </div>
      <canvas id="wave" width="600" height="220"></canvas>
    </section>
  </main>
  <footer>Set in Newsreader &amp; Geist Mono · Monograph Rev. 6 · Zurich</footer>
  <script>
    const c = document.getElementById('wave'), ctx = c.getContext('2d');
    ctx.strokeStyle = '#e8491d'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let x = 0; x <= 600; x += 12) { const y = 110 + Math.sin(x / 35) * 48; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  </script>
</body></html>`);

  const tel = await probeTelemetry(file, {archetype: 'marketing'});
  assert.equal(tel.tier4.isBoneVermilionSpecSheet, true, 'must catch #F5F4F0 + #E8491D bone/vermilion pair');
  assert.equal(tel.tier4.hasSyntheticCanvasWithoutRealMedia, true, 'must catch synthetic <canvas> without real media');
  assert.ok(tel.tier4.coldSpecJargonCount >= 3, `expected >= 3 cold telemetry hits, got ${JSON.stringify(tel.tier4.coldSpecJargonHits)}`);
  assert.equal(tel.tier4.tier4SpecSheetSlop, true, 'must flag tier4SpecSheetSlop');
  assert.equal(tel.tier4.syntheticCanvasCrutch, true, 'must flag syntheticCanvasCrutch on marketing');
  assert.equal(tel.tier4.artDirectionDeficit, true, 'must flag artDirectionDeficit when 0 commissioned plates');
  assert.equal(tel.heroHasCommissionedMedia, false);
  assert.equal(tel.heroHasProceduralCanvas, true);
  assert.ok(tel.tier3.llmPersonaClicheHits.includes('Martin Lindqvist'));
  assert.ok(tel.tier3.llmPersonaClicheHits.includes('Hendrik Vermeer'));

  const {report, log} = runBoard(file, ['--archetype', 'marketing', '--widths', '1440']);
  for (const code of ['TIER4_SPEC_SHEET_SLOP', 'SYNTHETIC_CANVAS_CRUTCH', 'ART_DIRECTION_DEFICIT', 'LLM_PERSONA_CLICHE']) {
    assert.ok(report.antiSlopCodes.includes(code), `review_board missing ${code} in ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }

  const det = spawnSync(process.execPath, [detectScript, file, '--archetype', 'marketing', '--json'], {encoding: 'utf8'});
  assert.equal(det.status, 2, 'detect.mjs must exit code 2 on Tier-4 slop');
  const detJson = JSON.parse(det.stdout);
  for (const code of ['TIER4_SPEC_SHEET_SLOP', 'SYNTHETIC_CANVAS_CRUTCH', 'LLM_PERSONA_CLICHE']) {
    assert.ok(detJson.codes.includes(code), `detect.mjs missing ${code}: ${JSON.stringify(detJson.codes)}`);
  }
});

test('v7.0 passes rich human Otherkind Marketing fixture (SUNROOM) with commissioned media plates & live interactive probe', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v70-otherkind-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  writeFileSync(join(dir, 'hero-sunroom.png'), makeTexturedPng(640, 420, [250, 246, 238], [180, 138, 72], 1));
  writeFileSync(join(dir, 'brass-detail.png'), makeTexturedPng(640, 420, [27, 50, 38], [233, 196, 106], 2));

  const htmlPath = join(dir, 'index.html');
  writeFileSync(htmlPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SUNROOM — Circadian Architectural Objects</title>
<style>
  :root {
    --plaster: #faf6ee; --travertine: #f1e9dc; --forest: #1b3226; --ink: #191714;
    --muted: #5a534a; --ochre: #e9c46a; --rule: rgba(25,23,20,0.08);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--plaster); color: var(--ink); font-family: "Plus Jakarta Sans", system-ui, sans-serif; font-size: 16px; line-height: 1.55; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 20px 56px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 500; color: var(--ink); text-decoration: none; }
  nav { display: flex; gap: 28px; align-items: center; }
  nav a { color: var(--muted); text-decoration: none; font-size: 14px; transition: color 150ms ease; }
  .btn { display: inline-flex; align-items: center; height: 48px; padding: 0 24px; background: var(--forest); color: var(--plaster); border: 0; border-radius: 999px; font-size: 15px; font-weight: 500; cursor: pointer; text-decoration: none; transition: opacity 150ms ease, transform 120ms ease; }
  .btn:active { transform: scale(0.97); }
  .btn:focus-visible, button:focus-visible { outline: 2px solid var(--forest); outline-offset: 2px; }
  .hero { display: grid; grid-template-columns: 5fr 7fr; gap: 48px; padding: 48px 56px 72px; align-items: end; }
  h1 { font-family: "Cormorant Garamond", Georgia, serif; font-size: 84px; font-weight: 400; line-height: 0.96; letter-spacing: -0.035em; max-width: 11ch; }
  .lead { color: var(--muted); font-size: 17px; margin: 20px 0 28px; max-width: 40ch; }
  .hero-plate img, .spread img { width: 100%; height: auto; display: block; border-radius: 6px; object-fit: cover; }
  .solar-bar { display: flex; gap: 10px; margin-top: 16px; }
  .solar-btn { height: 40px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--rule); background: #fff; color: var(--ink); font-size: 14px; cursor: pointer; transition: background-color 150ms ease; }
  .solar-btn[aria-pressed="true"] { background: var(--forest); color: var(--plaster); }
  .spread { display: grid; grid-template-columns: 7fr 5fr; gap: 56px; padding: 88px 56px; background: var(--travertine); align-items: center; }
  h2 { font-family: "Cormorant Garamond", Georgia, serif; font-size: 46px; font-weight: 400; line-height: 1.04; letter-spacing: -0.03em; margin-bottom: 16px; }
  .closing { padding: 88px 56px; background: var(--forest); color: var(--plaster); display: flex; justify-content: space-between; align-items: center; }
  .closing .btn { background: var(--ochre); color: var(--ink); }
  #bag[hidden] { display: none; }
  #bag { position: fixed; right: 24px; bottom: 24px; background: #fff; color: var(--ink); padding: 20px 24px; border-radius: 8px; border: 1px solid var(--rule); }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <header>
    <a class="brand" href="#top" data-wordmark>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="#1b3226" stroke-width="1.5"/>
        <circle cx="12" cy="12" r="3.5" fill="#e9c46a"/>
      </svg>
      <span>SUNROOM</span>
    </a>
    <nav>
      <a href="#objects">Objects</a>
      <a href="#study">Light Study</a>
      <button class="btn" type="button" data-reserve onclick="document.getElementById('bag').hidden=false">Reserve No. 01</button>
    </nav>
  </header>
  <main id="top">
    <section class="hero">
      <div>
        <h1>Light that remembers the time of day.</h1>
        <p class="lead">Solid anodized brass and hand-blown opal glass tuned to solar rhythm, shaped by Mateo Ortiz and Clara Lindberg.</p>
        <button class="btn" type="button" data-reserve onclick="document.getElementById('bag').hidden=false">Reserve Edition — $480</button>
        <div class="solar-bar" role="group" aria-label="Solar cycle mood">
          <button class="solar-btn" type="button" data-solar="dawn" aria-pressed="true" onclick="setSolar('06:30 Dawn · 2200K Warm Amber', this)">06:30 Dawn</button>
          <button class="solar-btn" type="button" data-solar="golden" aria-pressed="false" onclick="setSolar('18:15 Golden Hour · 2700K Honey', this)">18:15 Golden Hour</button>
        </div>
        <p id="solarReadout" style="margin-top:12px;font-size:14px;color:var(--muted)">06:30 Dawn · 2200K Warm Amber</p>
      </div>
      <figure class="hero-plate">
        <img src="hero-sunroom.png" width="640" height="420" alt="Sunroom No. 01 lamp glowing on sunlit travertine beside palm shadows">
      </figure>
    </section>
    <section class="spread" id="objects">
      <figure><img src="brass-detail.png" width="640" height="420" alt="Macro detail of hand-blown opal glass and champagne brass dimmer"></figure>
      <div>
        <h2>Crafted to soften evening rooms.</h2>
        <p class="lead">Zero blue spike after dusk, silent solid-brass dimming, and warm travertine poise built for calm domestic tables.</p>
      </div>
    </section>
    <section class="closing" id="study">
      <div>
        <h2>First casting ships October.</h2>
        <p style="margin-top:8px;opacity:0.85">Los Angeles &amp; Copenhagen listening rooms open by appointment.</p>
      </div>
      <button class="btn" type="button" data-reserve onclick="document.getElementById('bag').hidden=false">Reserve No. 01</button>
    </section>
  </main>
  <aside id="bag" hidden role="dialog" aria-label="Reservation bag">
    <p><strong>Sunroom No. 01 Table Lamp</strong> — Champagne Brass · $480</p>
  </aside>
  <script>
    function setSolar(label, btn) {
      document.getElementById('solarReadout').textContent = label;
      document.querySelectorAll('.solar-btn').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    }
  </script>
</body></html>`);

  // Serve over local HTTP so measureUrl(--probe) exercises real marketing interactions
  const server = createServer((req, res) => {
    if (req.url === '/hero-sunroom.png') { res.writeHead(200, {'content-type': 'image/png'}); res.end(readFileSync(join(dir, 'hero-sunroom.png'))); return; }
    if (req.url === '/brass-detail.png') { res.writeHead(200, {'content-type': 'image/png'}); res.end(readFileSync(join(dir, 'brass-detail.png'))); return; }
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'}); res.end(readFileSync(htmlPath));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    const [m] = await measureUrl({url, widths: [1440], themes: ['light'], screenshots: false, playwright, archetype: 'marketing', probe: true});
    assert.equal(m.tier4.isBoneVermilionSpecSheet, false);
    assert.equal(m.tier4.hasSyntheticCanvasWithoutRealMedia, false);
    assert.equal(m.tier4.tier4SpecSheetSlop, false);
    assert.equal(m.tier4.syntheticCanvasCrutch, false);
    assert.equal(m.tier4.artDirectionDeficit, false);
    assert.equal(m.heroHasCommissionedMedia, true);
    assert.ok(m.tier4.artDirectionRichness >= 6, `expected artDirectionRichness >= 6, got ${m.tier4.artDirectionRichness}`);
    assert.equal(m.interactivity.archetype, 'marketing');
    assert.equal(m.interactivity.passRate, 100, JSON.stringify(m.interactivity));
    assert.ok(m.interactivity.testedCount >= 3);
  } finally {
    await new Promise(r => server.close(r));
  }

  const det = scanSource(readFileSync(htmlPath, 'utf8'), 'index.html', {archetype: 'marketing'});
  assert.equal(det.filter(f => f.severity === 'high').length, 0, JSON.stringify(det));

  const {report, log} = runBoard(htmlPath, ['--archetype', 'marketing', '--widths', '1440']);
  for (const code of ['TIER4_SPEC_SHEET_SLOP', 'SYNTHETIC_CANVAS_CRUTCH', 'ART_DIRECTION_DEFICIT', 'TIER3_ANNOUNCEMENT_PILL', 'LLM_PERSONA_CLICHE']) {
    assert.ok(!report.antiSlopCodes.includes(code), `Otherkind SUNROOM should NOT flag ${code}: ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }
});

test('v7.0 passes Attio×Folk Spatial CRM fixture (RALLY) with live probe AND catches bare gray CRM_TABLE_SLOP', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v70-crm-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  writeFileSync(join(dir, 'av1.png'), makeTexturedPng(64, 64, [196, 152, 128], [72, 54, 48], 3));
  writeFileSync(join(dir, 'av2.png'), makeTexturedPng(64, 64, [142, 166, 152], [44, 62, 58], 4));

  const goodCrm = join(dir, 'good-crm.html');
  writeFileSync(goodCrm, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RALLY — Relationship CRM</title>
<style>
  :root { --canvas: #fcfcfa; --rail: #f6f5f2; --ink: #17171a; --muted: #5a5a62; --cobalt: #2653e5; --rule: rgba(20,20,18,0.08); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--canvas); color: var(--ink); font-family: "Geist", system-ui, sans-serif; font-size: 14px; display: grid; grid-template-columns: 232px 1fr; min-height: 100vh; }
  aside.rail { background: var(--rail); border-right: 1px solid var(--rule); padding: 18px 16px; }
  main { padding: 20px 28px; position: relative; }
  .topbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding-bottom: 16px; border-bottom: 1px solid var(--rule); }
  h1 { font-size: 20px; font-weight: 500; letter-spacing: -0.02em; }
  .views { display: inline-flex; gap: 6px; }
  .views button, .primary { height: 34px; padding: 0 12px; border-radius: 6px; border: 1px solid var(--rule); background: #fff; color: var(--ink); cursor: pointer; font-weight: 500; transition: background-color 120ms ease; }
  .views button[aria-selected="true"] { background: #edf1ff; color: var(--cobalt); border-color: rgba(38,83,229,0.22); }
  .primary { background: var(--cobalt); color: #fff; border-color: var(--cobalt); }
  input[type="search"] { height: 34px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--rule); background: #fff; color: var(--ink); }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th { text-align: left; font-size: 12px; font-weight: 500; color: var(--muted); padding: 8px 10px; border-bottom: 1px solid var(--rule); }
  td { height: 42px; padding: 6px 10px; border-bottom: 1px solid var(--rule); font-variant-numeric: tabular-nums; }
  .entity { display: inline-flex; align-items: center; gap: 8px; }
  img.avatar { width: 26px; height: 26px; border-radius: 999px; object-fit: cover; }
  .chip { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; font-size: 12px; background: #e8f6ee; color: #15693e; }
  #boardView[hidden], #drawer[hidden] { display: none; }
  .board { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 16px; }
  .col { background: var(--rail); border: 1px solid var(--rule); border-radius: 10px; padding: 12px; }
  .deal-card { background: #fff; border: 1px solid var(--rule); border-radius: 6px; padding: 12px; margin-top: 10px; cursor: pointer; }
  aside.drawer { position: fixed; top: 0; right: 0; width: 440px; height: 100vh; background: #fff; border-left: 1px solid var(--rule); padding: 24px; overflow: auto; }
  button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid var(--cobalt); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <aside class="rail">
    <a href="#top" style="display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:var(--ink);font-weight:500">
      <svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" fill="#2653e5"/><rect x="13" y="13" width="8" height="8" rx="2" fill="#17171a"/></svg>
      <span>Rally Studio</span>
    </a>
    <nav style="margin-top:20px;display:flex;flex-direction:column;gap:8px">
      <a href="#deals" style="color:var(--ink);text-decoration:none">Active Pipeline</a>
      <a href="#people" style="color:var(--muted);text-decoration:none">People</a>
    </nav>
  </aside>
  <main>
    <div class="topbar">
      <h1>Active Partnerships</h1>
      <div class="views" role="tablist">
        <button role="tab" data-view="table" aria-selected="true" onclick="switchView('table', this)">Table</button>
        <button role="tab" data-view="board" aria-selected="false" onclick="switchView('board', this)">Board</button>
      </div>
      <input type="search" id="q" aria-label="Search deals" placeholder="Search deals or people" oninput="filterRows(this.value)">
      <button class="primary" type="button">+ New Deal</button>
    </div>
    <div id="tableView">
      <table>
        <thead><tr><th>Contact &amp; Company</th><th>Stage</th><th>Value</th><th>Last Touch</th></tr></thead>
        <tbody id="rows">
          <tr tabindex="0" data-row-select onclick="openDrawer('Camille Laurent · Maison Verve', '$185,000')">
            <td><span class="entity"><img class="avatar" src="av1.png" width="26" height="26" alt="Camille Laurent"><svg class="company-mark" width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="12" fill="#2653e5"/><rect x="9" y="5" width="5" height="9" fill="#17171a"/></svg>Camille Laurent · Maison Verve</span></td>
            <td><span class="chip">Warm Intro</span></td>
            <td>$185,000</td>
            <td>Replied 2h ago</td>
          </tr>
          <tr tabindex="0" data-row-select onclick="openDrawer('Priya Nair · Looma Health', '$94,000')">
            <td><span class="entity"><img class="avatar" src="av2.png" width="26" height="26" alt="Priya Nair"><svg class="company-mark" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#0f766e"/><circle cx="8" cy="8" r="2.5" fill="#fff"/></svg>Priya Nair · Looma Health</span></td>
            <td><span class="chip">Proposal Sent</span></td>
            <td>$94,000</td>
            <td>Call yesterday</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div id="boardView" hidden>
      <div class="board">
        <div class="col"><strong>Warm Intro · $185k</strong><div class="deal-card" data-deal-card onclick="openDrawer('Camille Laurent · Maison Verve', '$185,000')">Camille Laurent — $185,000</div></div>
        <div class="col"><strong>Proposal Sent · $94k</strong><div class="deal-card" data-deal-card onclick="openDrawer('Priya Nair · Looma Health', '$94,000')">Priya Nair — $94,000</div></div>
        <div class="col"><strong>Closing · $0</strong></div>
      </div>
    </div>
    <aside id="drawer" class="drawer" data-drawer role="dialog" aria-label="Contact dossier" hidden>
      <h2 id="drawerTitle" style="font-size:18px;font-weight:500">Camille Laurent · Maison Verve</h2>
      <p id="drawerVal" style="color:var(--muted);margin:6px 0 16px">$185,000</p>
      <label for="stageSel">Stage</label>
      <select id="stageSel" data-inline-edit onchange="document.getElementById('stageStatus').textContent='Moved to '+this.value">
        <option value="Warm Intro">Warm Intro</option>
        <option value="Discovery">Discovery</option>
        <option value="Closing">Closing</option>
      </select>
      <p id="stageStatus" style="margin:8px 0;font-size:13px;color:var(--cobalt)">Stage: Warm Intro</p>
      <div id="notes" style="margin:14px 0"><p>Introduced via Sofia Chen · 14 emails exchanged.</p></div>
      <textarea data-note-input placeholder="Write a follow-up note" rows="2" style="width:100%;padding:8px;border:1px solid var(--rule);border-radius:6px"></textarea>
      <button type="button" data-note-submit class="primary" style="margin-top:8px" onclick="addNote()">Log note</button>
    </aside>
  </main>
  <script>
    function switchView(v, btn) {
      document.getElementById('tableView').hidden = v !== 'table';
      document.getElementById('boardView').hidden = v !== 'board';
      document.querySelectorAll('.views button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
    }
    function filterRows(q) {
      const s = q.toLowerCase();
      document.querySelectorAll('#rows tr, .deal-card').forEach(el => { el.hidden = !!(s && !el.textContent.toLowerCase().includes(s)); });
    }
    function openDrawer(name, val) {
      document.getElementById('drawerTitle').textContent = name;
      document.getElementById('drawerVal').textContent = val;
      document.getElementById('drawer').hidden = false;
    }
    function addNote() {
      const inp = document.querySelector('[data-note-input]');
      if (!inp.value.trim()) return;
      const p = document.createElement('p'); p.textContent = inp.value.trim();
      document.getElementById('notes').appendChild(p); inp.value = '';
    }
  </script>
</body></html>`);

  const server = createServer((req, res) => {
    if (req.url === '/av1.png' || req.url === '/av2.png') { res.writeHead(200, {'content-type': 'image/png'}); res.end(readFileSync(join(dir, req.url.slice(1)))); return; }
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'}); res.end(readFileSync(goodCrm));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    const [m] = await measureUrl({url, widths: [1440], themes: ['light'], screenshots: false, playwright, app: true, archetype: 'crm', probe: true});
    assert.equal(m.crm.hasViewSwitcher, true);
    assert.equal(m.crm.hasContactDrawer, true);
    assert.ok(m.crm.avatarPhotoCount >= 2);
    assert.ok(m.crm.entityAnchorCount >= 4);
    assert.ok(m.crm.maxRelationChipsPerRow <= 2);
    assert.equal(m.crm.crmTableSlop, false);
    assert.equal(m.tier4.tier4SpecSheetSlop, false);
    assert.equal(m.interactivity.archetype, 'crm');
    assert.equal(m.interactivity.passRate, 100, JSON.stringify(m.interactivity));
    assert.ok(m.interactivity.testedCount >= 4, JSON.stringify(m.interactivity));
  } finally {
    await new Promise(r => server.close(r));
  }

  const goodDet = scanSource(readFileSync(goodCrm, 'utf8'), 'good-crm.html', {archetype: 'crm'});
  assert.equal(goodDet.filter(f => f.severity === 'high').length, 0, JSON.stringify(goodDet));

  // Bad bare gray CRM table with initials circles, 0 view switcher, 0 drawer, 4 chips in one row
  const badCrm = join(dir, 'bad-crm.html');
  writeFileSync(badCrm, `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
    body { background: #e5e7eb; color: #111; font-family: Inter, sans-serif; }
    .avatar { display: inline-flex; width: 28px; height: 28px; border-radius: 50%; background: #9ca3af; align-items: center; justify-content: center; }
    .chip { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #dbeafe; margin-right: 4px; }
  </style></head><body>
    <h1>Deals</h1>
    <table><tbody>
      <tr><td><span class="avatar">LB</span>Lukas Brenner</td><td><span class="chip">Enterprise</span><span class="chip">Warm</span><span class="chip">Q2</span><span class="chip">VIP</span></td></tr>
      <tr><td><span class="avatar">HW</span>Hannah Weber</td><td><span class="chip">Lead</span></td></tr>
      <tr><td><span class="avatar">TK</span>Tobias Klein</td><td><span class="chip">Lead</span></td></tr>
      <tr><td><span class="avatar">ML</span>Martin Lindqvist</td><td><span class="chip">Lead</span></td></tr>
    </tbody></table>
  </body></html>`);

  const badTel = await probeTelemetry(badCrm, {archetype: 'crm', app: true});
  assert.equal(badTel.crm.crmTableSlop, true, JSON.stringify(badTel.crm));
  const {report: badBoard} = runBoard(badCrm, ['--archetype', 'crm', '--widths', '1440']);
  assert.ok(badBoard.antiSlopCodes.includes('CRM_TABLE_SLOP'), JSON.stringify(badBoard.antiSlopCodes));
  const badDet = scanSource(readFileSync(badCrm, 'utf8'), 'bad-crm.html', {archetype: 'crm'});
  assert.ok(badDet.some(f => f.code === 'CRM_TABLE_SLOP'), JSON.stringify(badDet));
});

test('v7.0 passes iOS 26 Native Mobile fixture (JETTY at 390×844) with live probe AND catches MOBILE_WEB_SHRINK', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v70-mobile-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  writeFileSync(join(dir, 'tokyo.png'), makeTexturedPng(360, 220, [30, 56, 94], [255, 134, 92], 5));

  const goodMobile = join(dir, 'jetty-ios26.html');
  writeFileSync(goodMobile, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>JETTY — iOS 26 Travel Companion</title>
<style>
  :root { --bg: #f7f7f5; --ink: #111624; --cobalt: #1e5eff; --rule: rgba(17,22,36,0.08); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif; font-size: 17px; min-height: 844px; padding: max(59px, env(safe-area-inset-top)) 16px max(112px, calc(83px + env(safe-area-inset-bottom))); overflow-x: hidden; }
  h1 { font-size: 34px; font-weight: 700; letter-spacing: -0.03em; margin-bottom: 16px; }
  .hero-card { border-radius: 24px; overflow: hidden; background: #fff; margin-bottom: 16px; border: 1px solid var(--rule); }
  .hero-card img { width: 100%; height: 180px; object-fit: cover; display: block; }
  .hero-meta { padding: 14px 16px; }
  .radar-card { background: #111624; color: #f7f7f5; border-radius: 24px; padding: 18px; margin-bottom: 16px; font-variant-numeric: tabular-nums; }
  .thumb-cta { position: fixed; left: 16px; right: 16px; bottom: 108px; height: 52px; border-radius: 16px; background: var(--cobalt); color: #fff; border: 0; font-size: 16px; font-weight: 600; cursor: pointer; }
  .tab-bar { position: fixed; left: 16px; right: 16px; bottom: max(34px, env(safe-area-inset-bottom)); height: 54px; border-radius: 999px; background: rgba(255,255,255,0.86); border: 1px solid rgba(255,255,255,0.65); display: grid; grid-template-columns: repeat(4, 1fr); align-items: center; padding: 0 6px; }
  .tab-bar button { height: 44px; border: 0; background: transparent; color: var(--ink); font-size: 13px; font-weight: 500; border-radius: 999px; cursor: pointer; }
  .tab-bar button[aria-selected="true"] { background: rgba(30,94,255,0.10); color: #1644bf; }
  .sheet[hidden] { display: none; }
  .sheet { position: fixed; left: 0; right: 0; bottom: 0; background: #fff; border-radius: 24px 24px 0 0; padding: 16px 20px 44px; border-top: 1px solid var(--rule); z-index: 20; }
  .grabber { width: 36px; height: 5px; border-radius: 999px; background: rgba(17,22,36,0.2); margin: 0 auto 14px; }
  button:focus, button:focus-visible { outline: 2px solid #1644bf; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <main class="phone-screen" data-mobile-shell>
    <h1 id="screenTitle">Trips</h1>
    <article class="hero-card">
      <img src="tokyo.png" width="360" height="180" alt="Autumn dusk in Tokyo">
      <div class="hero-meta"><strong>Tokyo · Oct 14–22</strong><p style="font-size:15px;color:#525866">With Hana &amp; Leo</p></div>
    </article>
    <section class="radar-card">
      <p style="font-size:14px;opacity:0.8">NH 105 · LAX → HND</p>
      <p style="font-size:24px;font-weight:600;margin-top:4px">Boarding in 42m · Gate B14</p>
    </section>
    <button type="button" class="thumb-cta" data-primary-cta data-sheet-open onclick="document.getElementById('sheet').hidden=false">Open Boarding Pass</button>
  </main>
  <nav class="tab-bar" data-tab-bar role="tablist" aria-label="Main navigation">
    <button role="tab" aria-selected="true" onclick="pickTab('Trips', this)">Trips</button>
    <button role="tab" aria-selected="false" onclick="pickTab('Explore', this)">Explore</button>
    <button role="tab" aria-selected="false" onclick="pickTab('Passes', this)">Passes</button>
    <button role="tab" aria-selected="false" onclick="pickTab('Profile', this)">Profile</button>
  </nav>
  <section id="sheet" class="sheet" data-sheet role="dialog" aria-label="Boarding pass sheet" hidden>
    <div class="grabber"></div>
    <p><strong>Seat 4A · Terminal B</strong></p>
    <button type="button" style="margin-top:12px;height:48px;width:100%;border-radius:16px;border:0;background:#111624;color:#fff;font-size:15px" onclick="document.getElementById('sheet').hidden=true">Done</button>
  </section>
  <script>
    function pickTab(name, btn) {
      document.getElementById('screenTitle').textContent = name;
      document.querySelectorAll('.tab-bar button').forEach(b => b.setAttribute('aria-selected', String(b === btn)));
    }
  </script>
</body></html>`);

  const server = createServer((req, res) => {
    if (req.url === '/tokyo.png') { res.writeHead(200, {'content-type': 'image/png'}); res.end(readFileSync(join(dir, 'tokyo.png'))); return; }
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'}); res.end(readFileSync(goodMobile));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    const [m] = await measureUrl({url, widths: [390], themes: ['light'], screenshots: false, playwright, archetype: 'mobile-app', probe: true});
    assert.equal(m.mobile.mobileBottomTabCount, 4);
    assert.equal(m.mobile.bottomTabBarPresent, true);
    assert.equal(m.mobile.touchTargetFailures, 0, JSON.stringify(m.mobile));
    assert.equal(m.mobile.thumbZonePrimaryCta, true);
    assert.equal(m.mobile.safeAreaRespected, true);
    assert.equal(m.mobile.hasHorizontalOverflow390, false);
    assert.equal(m.mobile.mobileWebShrink, false);
    assert.equal(m.interactivity.archetype, 'mobile-app');
    assert.equal(m.interactivity.passRate, 100, JSON.stringify(m.interactivity));
    assert.ok(m.interactivity.testedCount >= 3);
  } finally {
    await new Promise(r => server.close(r));
  }

  const goodPreflight = spawnSync(process.execPath, [appPreflightScript, goodMobile, '--json'], {encoding: 'utf8'});
  assert.equal(goodPreflight.status, 0, goodPreflight.stdout + goodPreflight.stderr);
  assert.equal(scanSource(readFileSync(goodMobile, 'utf8'), 'jetty-ios26.html', {archetype: 'mobile-app'}).filter(f => f.severity === 'high').length, 0);

  // Shrunk desktop web page rendered on 390×844 mobile frame
  const badMobile = join(dir, 'shrunk-web.html');
  writeFileSync(badMobile, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
    body { margin: 0; font-family: Inter, sans-serif; width: 640px; }
    header { display: flex; gap: 12px; padding: 4px 8px; }
    button { height: 26px; padding: 0 8px; font-size: 12px; }
    footer { display: grid; grid-template-columns: repeat(3, 1fr); padding: 16px; }
  </style></head><body>
    <header><a href="#a">Product</a><a href="#b">Pricing</a><a href="#c">Docs</a><a href="#d">Blog</a><button class="hamburger">Menu</button></header>
    <main><h1>Welcome</h1><button>One</button><button>Two</button><button>Three</button></main>
    <footer><div class="footer-col"><a href="#1">About</a><a href="#2">Jobs</a></div><div class="footer-col"><a href="#3">Terms</a><a href="#4">Privacy</a></div></footer>
  </body></html>`);

  const badMobTel = await probeTelemetry(badMobile, {width: 390, height: 844, archetype: 'mobile-app'});
  assert.equal(badMobTel.mobile.mobileWebShrink, true, JSON.stringify(badMobTel.mobile));
  assert.ok(badMobTel.mobile.desktopWebLeakageCount >= 1);
  assert.ok(badMobTel.mobile.touchTargetFailures >= 3);
  assert.equal(badMobTel.mobile.hasHorizontalOverflow390, true);

  const {report: badMobBoard} = runBoard(badMobile, ['--archetype', 'mobile-app', '--widths', '390']);
  assert.ok(badMobBoard.antiSlopCodes.includes('MOBILE_WEB_SHRINK'), JSON.stringify(badMobBoard.antiSlopCodes));

  const badMobDet = scanSource(readFileSync(badMobile, 'utf8'), 'shrunk-web.html', {archetype: 'mobile-app'});
  assert.ok(badMobDet.some(f => f.code === 'MOBILE_WEB_SHRINK'), JSON.stringify(badMobDet));

  const badPreflight = spawnSync(process.execPath, [appPreflightScript, badMobile, '--json'], {encoding: 'utf8'});
  assert.equal(badPreflight.status, 1, 'app_preflight.mjs must fail on MOBILE_WEB_SHRINK');
});

test('v7.0 critic.mjs enforces First-Glance Human Taste Test & Tier-4 cap while packaging budgets & 7.0.0 uniformity hold', () => {
  const schema = buildCriticSchema({refs: ['ref.png'], beyond: true});
  assert.ok(schema.required.includes('passes_first_glance_human_test'));
  assert.ok(schema.required.includes('tier4_spec_sheet_smell'));

  const baseScores = {
    concept_originality: 9, typographic_craft: 9, grid_negative_space: 9, color_surface_restraint: 9,
    media_integration: 9, domain_mechanics_conversion: 9, copy_authenticity: 9, zero_slop: 9,
    visual_richness_depth: 9, identity_originality: 9, section_rhythm_variety: 9, production_believability: 9,
    studio_lineage_fidelity: 9, execution: 9, impact: 9, human_authorship: 9, looks_ai: 9,
    seniority: 9, clarity: 9, premium: 9, clean: 9, no_slop: 9, idea: 9, identity: 9,
    category_fit: 9, imagery: 9, typography: 9, layout: 9, craft: 9, mobile: 9, overall: 9,
  };
  const tier4Capped = applyStudioCaps({
    generic_template: false, wireframe_prototype: false, passes_squint_test: true,
    passes_first_glance_human_test: false, tier3_template_smell: false, tier3_saas_template: false,
    tier4_spec_sheet_smell: true, scores: {...baseScores}, slop: [], ai_tells: [],
  });
  assert.equal(tier4Capped.tier4_capped, true);
  assert.equal(tier4Capped.capped.by, 'tier4_spec_sheet_cap');
  assert.ok(tier4Capped.scores.impact <= 6 && tier4Capped.scores.overall <= 6);

  const otherkindPass = applyStudioCaps({
    generic_template: false, wireframe_prototype: false, passes_squint_test: true,
    passes_first_glance_human_test: true, tier3_template_smell: false, tier3_saas_template: false,
    tier4_spec_sheet_smell: false, scores: {...baseScores}, slop: [], ai_tells: [],
  });
  assert.equal(otherkindPass.tier4_capped, undefined);
  assert.equal(otherkindPass.scores.overall, 9);

  // Hard v7.0+ invariants
  assert.equal(STUDIO_LINEAGES.length, 12);
  const skill = readFileSync(resolve(repoRoot, 'skills/seenry/SKILL.md'), 'utf8');
  assert.ok(skill.split('\n').length <= 120, `SKILL.md lines=${skill.split('\n').length}`);
  assert.ok(skill.split(/\s+/).length < 1297, `SKILL.md words=${skill.split(/\s+/).length}`);
  const banLines = bans();
  assert.ok(banLines.every(l => l.length < 140), 'all bans.md first sentences must stay < 140 chars');
  const skillDirs = readdirSync(resolve(repoRoot, 'skills')).filter(n => existsSync(resolve(repoRoot, 'skills', n, 'SKILL.md')));
  assert.equal(skillDirs.length, 13);
  const seenVersions = new Set();
  for (const name of skillDirs) {
    const md = readFileSync(resolve(repoRoot, 'skills', name, 'SKILL.md'), 'utf8');
    const vm = md.match(/version:\s*"((?:7|8|9|10)\.\d+\.\d+)"/);
    assert.ok(vm, `${name}/SKILL.md must be uniform version >= 7.0.0`);
    seenVersions.add(vm[1]);
  }
  assert.equal(seenVersions.size, 1, `all 13 skills must share one uniform version, got ${JSON.stringify([...seenVersions])}`);
});
