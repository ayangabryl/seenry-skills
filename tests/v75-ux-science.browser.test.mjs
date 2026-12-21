// Browser & CI regression tests for Seenry v7.5.0:
// Empirical UX Science + First-Shot Consistency Engine:
// UX_CHOICE_OVERLOAD, UX_FORM_NO_LABEL, UX_TOUCH_TARGET (universal <=480px),
// UX_READABILITY_MEASURE, UX_MOTION_CLS_SAFETY (project-wide CSS union + layout anims + CLS),
// and UX_GESTALT_PROXIMITY — proven with ZERO false positives on SUNROOM, RALLY, SEASON, JETTY.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {deflateSync} from 'node:zlib';
import {measureUrl} from '../skills/seenry/scripts/measure.mjs';
import {scanSource, detectPaths} from '../skills/seenry/scripts/detect.mjs';
import {bans} from '../skills/seenry/scripts/start.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const boardScript = resolve(repoRoot, 'skills/seenry/scripts/review_board.mjs');
const detectScript = resolve(repoRoot, 'skills/seenry/scripts/detect.mjs');
const UX_CODES = [
  'UX_CHOICE_OVERLOAD',
  'UX_FORM_NO_LABEL',
  'UX_TOUCH_TARGET',
  'UX_READABILITY_MEASURE',
  'UX_MOTION_CLS_SAFETY',
  'UX_GESTALT_PROXIMITY',
];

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

// Pure-Node textured PNG builder so fixtures carry real raster assets (naturalWidth >= 640).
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
  const out = mkdtempSync(join(tmpdir(), 'seenry-v75-board-'));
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

async function serveDir(dir) {
  const server = createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const full = join(dir, rel);
    if (!existsSync(full)) { res.writeHead(404); res.end('not found'); return; }
    const ct = full.endsWith('.png') ? 'image/png' : full.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8';
    res.writeHead(200, {'content-type': ct});
    res.end(readFileSync(full));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    close: () => new Promise((r) => server.close(r)),
  };
}

test('v7.5 bloated UX anti-pattern fixture triggers ALL 6 UX_* gates across measure.mjs, review_board.mjs, and detect.mjs', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v75-bloated-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  writeFileSync(join(dir, 'hero.png'), makeTexturedPng(640, 420, [215, 224, 232], [58, 92, 134], 11));
  writeFileSync(join(dir, 'detail.png'), makeTexturedPng(640, 420, [226, 218, 206], [96, 74, 58], 12));

  const htmlPath = join(dir, 'index.html');
  writeFileSync(htmlPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bloated UX Fixture</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #ffffff; color: #16181d; font-family: "Plus Jakarta Sans", system-ui, sans-serif; font-size: 16px; line-height: 1.12; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 14px 32px; border-bottom: 1px solid rgba(22,24,29,0.08); }
  nav { display: flex; flex-wrap: wrap; gap: 14px; }
  nav a { color: #16181d; text-decoration: none; font-size: 14px; }
  section { padding: 6px 32px; margin: 0; }
  h1 { font-size: 62px; font-weight: 500; line-height: 1.02; letter-spacing: -0.03em; margin: 16px 0 12px; }
  p.prose { font-size: 16px; line-height: 1.12; max-width: none; margin: 10px 0; }
  .hero-actions { display: flex; gap: 12px; margin: 16px 0; flex-wrap: wrap; }
  .solid-btn { display: inline-flex; align-items: center; height: 46px; padding: 0 20px; border: 0; border-radius: 6px; font-size: 15px; font-weight: 500; cursor: pointer; text-decoration: none; transition: width 260ms ease; }
  .solid-a { background: #0f52ba; color: #ffffff; }
  .solid-b { background: #047857; color: #ffffff; }
  .solid-c { background: #9a3412; color: #ffffff; }
  .micro-bar { display: flex; gap: 4px; margin: 10px 0; }
  .micro-btn { width: 16px; height: 16px; border: 1px solid #cbd5e1; background: #fff; color: #16181d; font-size: 10px; }
  .cards { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
  .card { background: #f8fafc; border: 1px solid rgba(22,24,29,0.08); border-radius: 8px; padding: 28px; }
  .unsized { width: 100%; height: auto; display: block; }
  form { display: grid; gap: 10px; max-width: 480px; }
  form input { height: 40px; padding: 0 12px; border: 1px solid rgba(22,24,29,0.2); border-radius: 6px; }
  @media (max-width: 480px) {
    .solid-btn { height: 30px; font-size: 13px; padding: 0 12px; }
    nav a { font-size: 13px; line-height: 22px; }
  }
</style></head>
<body>
  <header>
    <a href="#top" data-wordmark>
      <svg width="22" height="22" viewBox="0 0 24 24"><rect x="2" y="2" width="9" height="9" fill="#0f52ba"/><circle cx="17" cy="17" r="5" fill="#16181d"/></svg>
      <span>Overload</span>
    </a>
    <nav>
      <a href="#a">Overview</a>
      <a href="#b">Platform</a>
      <a href="#c">Workflows</a>
      <a href="#d">Security</a>
      <a href="#e">Customers</a>
      <a href="#f">Pricing</a>
      <a href="#g">Changelog</a>
      <a href="#h">Company</a>
      <a href="#i">Careers</a>
    </nav>
  </header>
  <main>
    <section class="hero">
      <h1>Too many paths compete at once.</h1>
      <p class="prose">This unclamped paragraph runs edge to edge across the entire desktop viewport with tight leading so the reader loses their place on every return sweep while scanning dense technical product details and architecture notes without any measure ceiling at all.</p>
      <div class="hero-actions">
        <a class="solid-btn solid-a" href="#signup">Start Free Trial</a>
        <a class="solid-btn solid-b" href="#demo">Book Live Demo</a>
        <button class="solid-btn solid-c" type="button">Download Report</button>
      </div>
      <div class="micro-bar">
        <button class="micro-btn" type="button">1</button>
        <button class="micro-btn" type="button">2</button>
        <button class="micro-btn" type="button">3</button>
      </div>
    </section>
    <section class="grid-sec">
      <div class="cards">
        <article class="card">
          <h2>Gallery One</h2>
          <p class="prose">Another dense multi-line body paragraph set at tight line-height so the computed median stays crushed well below the Bringhurst reading floor across multiple cards on screen.</p>
          <img class="unsized" src="hero.png" alt="Unsized product frame one">
        </article>
        <article class="card">
          <h2>Gallery Two</h2>
          <p class="prose">A second multi-line body paragraph confirming cramped line spacing and collapsed section padding where outer section separation is far smaller than card internal padding.</p>
          <img class="unsized" src="detail.png" alt="Unsized product frame two">
        </article>
      </div>
    </section>
    <section id="signup">
      <form>
        <input type="text" placeholder="Full name">
        <input type="email" placeholder="Work email">
        <input type="text" placeholder="Company">
        <input type="text" placeholder="Role">
        <input type="tel" placeholder="Phone number">
        <input type="text" placeholder="Team size">
        <input type="text" placeholder="Country">
        <input type="text" placeholder="Budget">
        <input type="text" placeholder="Notes">
        <button class="solid-btn solid-a" type="submit">Submit Request</button>
      </form>
    </section>
  </main>
</body></html>`);

  const srv = await serveDir(dir);
  try {
    const [desktop, mobile] = await measureUrl({
      url: srv.url,
      widths: [1440, 390],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'landing',
    });

    // 1. UX_CHOICE_OVERLOAD telemetry
    assert.equal(desktop.layout.navLinkCount, 9, `expected 9 nav links, got ${desktop.layout.navLinkCount}`);
    assert.equal(desktop.layout.aboveFoldPrimaryCtaVisible, true);
    assert.equal(desktop.ux.heroCompetingPrimaryCtas, 3, `expected 3 competing solid hero CTAs, got ${desktop.ux.heroCompetingPrimaryCtas}`);
    assert.equal(desktop.ux.mobileCrowdedNav, false, 'desktop must never flag mobileCrowdedNav');
    assert.equal(mobile.ux.mobileCrowdedNav, true, '390px header with 9 visible non-brand links must emit ux.mobileCrowdedNav=true');

    // 2. UX_FORM_NO_LABEL telemetry
    assert.ok(desktop.ux.unlabeledInputsCount >= 2, `expected >= 2 unlabeled inputs, got ${desktop.ux.unlabeledInputsCount}`);
    assert.equal(desktop.ux.formMaxVisibleFields, 9, `expected 9 visible form fields, got ${desktop.ux.formMaxVisibleFields}`);

    // 3. UX_TOUCH_TARGET telemetry (universal on 390px landing + desktop WCAG 2.2 SC 2.5.8)
    assert.ok(mobile.mobile.touchTargetFailures >= 3, `expected >= 3 mobile touch failures on 390px landing, got ${JSON.stringify(mobile.mobile)}`);
    assert.ok(mobile.mobile.minTouchTargetPx <= 30, `expected minTouchTargetPx <= 30, got ${mobile.mobile.minTouchTargetPx}`);
    assert.ok(desktop.ux.desktopUndersizedControls >= 3, `expected >= 3 undersized desktop controls, got ${desktop.ux.desktopUndersizedControls}`);

    // 4. UX_READABILITY_MEASURE telemetry
    assert.ok(typeof desktop.typography.bodyLineHeight === 'number' && desktop.typography.bodyLineHeight <= 1.15, `expected tight bodyLineHeight <= 1.15, got ${desktop.typography.bodyLineHeight}`);
    assert.ok(desktop.typography.bodyMeasureCh > 90, `expected unclamped bodyMeasureCh > 90, got ${desktop.typography.bodyMeasureCh}`);

    // 5. UX_MOTION_CLS_SAFETY telemetry
    assert.ok(desktop.motion.layoutPropertyAnimations >= 1, `expected >= 1 layoutPropertyAnimations, got ${desktop.motion.layoutPropertyAnimations}`);
    assert.equal(desktop.motion.respectsReducedMotion, false);
    assert.ok(desktop.ux.unsizedImagesCount >= 2, `expected >= 2 unsized images, got ${desktop.ux.unsizedImagesCount}`);

    // 6. UX_GESTALT_PROXIMITY telemetry
    assert.ok(typeof desktop.ux.proximityRatio === 'number' && desktop.ux.proximityRatio < 1.0, `expected proximityRatio < 1.0, got ${desktop.ux.proximityRatio}`);
  } finally {
    await srv.close();
  }

  // Verify review_board.mjs emits ALL 6 UX_* codes at 1440 + 390!
  const {report, log} = runBoard(htmlPath, ['--archetype', 'landing', '--widths', '1440,390']);
  for (const code of UX_CODES) {
    assert.ok(report.antiSlopCodes.includes(code), `review_board missing ${code} in ${JSON.stringify(report.antiSlopCodes)}\n${log}`);
  }

  // Verify detect.mjs static CI catches UX_FORM_NO_LABEL (blocker, exit 2) and UX_MOTION_CLS_SAFETY
  const det = spawnSync(process.execPath, [detectScript, htmlPath, '--archetype', 'landing', '--json'], {encoding: 'utf8'});
  assert.equal(det.status, 2, 'detect.mjs must exit code 2 on UX_FORM_NO_LABEL');
  const detJson = JSON.parse(det.stdout);
  assert.ok(detJson.codes.includes('UX_FORM_NO_LABEL'), `detect.mjs missing UX_FORM_NO_LABEL: ${JSON.stringify(detJson.codes)}`);
  assert.ok(detJson.codes.includes('UX_MOTION_CLS_SAFETY'), `detect.mjs missing UX_MOTION_CLS_SAFETY: ${JSON.stringify(detJson.codes)}`);
});

test('v7.5 detect.mjs evaluates prefers-reduced-motion across project-wide CSS union (incl. .jsx/.tsx) and guards UX_FORM_NO_LABEL exemptions', (t) => {
  const dirNoRm = mkdtempSync(join(tmpdir(), 'seenry-v75-tsx-norm-'));
  const dirWithRm = mkdtempSync(join(tmpdir(), 'seenry-v75-tsx-rm-'));
  t.after(() => {
    rmSync(dirNoRm, {recursive: true, force: true});
    rmSync(dirWithRm, {recursive: true, force: true});
  });

  const tsxComponent = `export function ActionButton() {
    return (
      <form>
        <input type="search" aria-label="Search workspace" placeholder="Search..." />
        <label htmlFor="work-email">Work email</label>
        <input id="work-email" type="email" placeholder="ada@studio.co" />
        <label>Company <input type="text" placeholder="Studio" /></label>
        <input type="checkbox" />
        <button className="transition-opacity">Save</button>
      </form>
    );
  }`;

  // Project WITHOUT prefers-reduced-motion in globals.css -> TSX motion MUST NOT be silently skipped!
  writeFileSync(join(dirNoRm, 'globals.css'), 'body { margin: 0; font-family: "Geist", sans-serif; }\n');
  writeFileSync(join(dirNoRm, 'ActionButton.tsx'), tsxComponent);
  const resNoRm = detectPaths([dirNoRm]);
  assert.ok(resNoRm.codes.includes('UX_MOTION_CLS_SAFETY'), `TSX project missing reduced-motion must flag UX_MOTION_CLS_SAFETY, got ${JSON.stringify(resNoRm.codes)}`);
  assert.ok(!resNoRm.codes.includes('UX_FORM_NO_LABEL'), `properly labeled inputs + search aria-label must not false-flag UX_FORM_NO_LABEL: ${JSON.stringify(resNoRm.findings)}`);

  // Project WITH prefers-reduced-motion in globals.css -> project-wide union clears TSX cleanly!
  writeFileSync(join(dirWithRm, 'globals.css'), 'body { margin: 0; }\n@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }\n');
  writeFileSync(join(dirWithRm, 'ActionButton.tsx'), tsxComponent);
  const resWithRm = detectPaths([dirWithRm]);
  assert.ok(!resWithRm.codes.includes('UX_MOTION_CLS_SAFETY'), `project-wide globals.css reduced-motion must clear TSX, got ${JSON.stringify(resWithRm.findings)}`);
  assert.equal(resWithRm.blockers, 0, JSON.stringify(resWithRm.findings));

  // Unlabeled placeholder-only input in TSX triggers UX_FORM_NO_LABEL blocker
  const badTsx = scanSource('<form><input type="email" placeholder="Email address" /></form>', 'Signup.tsx');
  assert.ok(badTsx.some((f) => f.code === 'UX_FORM_NO_LABEL' && f.severity === 'high'), JSON.stringify(badTsx));
});

test('v7.5 clean studio fixtures (SUNROOM, RALLY, SEASON, JETTY) pass with ZERO UX_* false positives across desktop & mobile', {skip}, async (t) => {
  const rootDir = mkdtempSync(join(tmpdir(), 'seenry-v75-clean-'));
  t.after(() => rmSync(rootDir, {recursive: true, force: true}));

  // 1. SUNROOM — Otherkind Editorial Brand Craft (marketing, touching alternating full-bleed bands, labeled form, inline <p> link)
  const mk = (sub) => { const p = join(rootDir, sub); mkdirSync(p, {recursive: true}); return p; };
  const dSun = mk('sunroom');
  writeFileSync(join(dSun, 'hero.png'), makeTexturedPng(640, 420, [250, 246, 238], [180, 138, 72], 1));
  writeFileSync(join(dSun, 'detail.png'), makeTexturedPng(640, 420, [27, 50, 38], [233, 196, 106], 2));
  const sunroomPath = join(dSun, 'index.html');
  writeFileSync(sunroomPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SUNROOM — Circadian Architectural Objects</title>
<style>
  :root { --plaster: #faf6ee; --travertine: #f1e9dc; --forest: #1b3226; --ink: #191714; --muted: #5a534a; --ochre: #e9c46a; --rule: rgba(25,23,20,0.08); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--plaster); color: var(--ink); font-family: "Plus Jakarta Sans", system-ui, sans-serif; font-size: 16px; line-height: 1.55; }
  .skip-link { position: absolute; top: -64px; left: 16px; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 20px 56px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; font-weight: 500; color: var(--ink); text-decoration: none; }
  nav { display: flex; gap: 28px; align-items: center; }
  nav a { color: var(--muted); text-decoration: none; font-size: 14px; transition: color 150ms ease; }
  .mobile-menu-btn { display: none; min-width: 44px; min-height: 44px; border: 1px solid var(--rule); border-radius: 999px; background: #fff; color: var(--ink); }
  .btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 24px; background: var(--forest); color: var(--plaster); border: 0; border-radius: 999px; font-size: 15px; font-weight: 500; cursor: pointer; text-decoration: none; transition: opacity 150ms ease, transform 120ms ease; }
  .btn:active { transform: scale(0.97); }
  .link-quiet { display: inline-flex; align-items: center; min-height: 44px; color: var(--ink); text-decoration: none; font-size: 15px; }
  .hero { display: grid; grid-template-columns: 5fr 7fr; gap: 48px; padding: 48px 56px 80px; align-items: end; }
  h1 { font-family: "Cormorant Garamond", Georgia, serif; font-size: 84px; font-weight: 400; line-height: 0.96; letter-spacing: -0.035em; max-width: 11ch; }
  .lead { color: var(--muted); font-size: 17px; line-height: 1.55; margin: 20px 0 28px; max-width: 46ch; }
  .lead a { color: var(--forest); text-decoration: underline; }
  .hero-actions { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
  .hero-plate img, .spread img { width: 100%; height: auto; display: block; border-radius: 6px; object-fit: cover; }
  .spread { display: grid; grid-template-columns: 7fr 5fr; gap: 56px; padding: 96px 56px; background: var(--travertine); align-items: center; }
  .note-card { background: #fff; border: 1px solid var(--rule); border-radius: 8px; padding: 24px; margin-top: 20px; }
  h2 { font-family: "Cormorant Garamond", Georgia, serif; font-size: 46px; font-weight: 400; line-height: 1.04; letter-spacing: -0.03em; margin-bottom: 16px; }
  .dispatch { padding: 96px 56px; background: var(--forest); color: var(--plaster); display: grid; grid-template-columns: 6fr 6fr; gap: 48px; align-items: center; }
  .dispatch form { display: grid; gap: 12px; max-width: 420px; }
  .dispatch label { font-size: 14px; font-weight: 500; }
  .dispatch input { height: 48px; padding: 0 14px; border-radius: 6px; border: 1px solid rgba(250,246,238,0.35); background: rgba(250,246,238,0.08); color: var(--plaster); }
  .dispatch .btn { background: var(--ochre); color: var(--ink); }
  @media (max-width: 768px) {
    header { padding: 14px 20px; }
    nav { display: none; }
    .mobile-menu-btn { display: inline-flex; align-items: center; justify-content: center; }
    .hero, .spread, .dispatch { grid-template-columns: 1fr; padding: 48px 20px; gap: 24px; }
    h1 { font-size: 48px; }
  }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header>
    <a class="brand" href="#main" data-wordmark>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="#1b3226" stroke-width="1.5"/><circle cx="12" cy="12" r="3.5" fill="#e9c46a"/></svg>
      <span>SUNROOM</span>
    </a>
    <nav>
      <a href="#objects">Objects</a>
      <a href="#study">Light Science</a>
      <a href="#journal">Journal</a>
      <a href="#dispatch">Showrooms</a>
    </nav>
    <button class="mobile-menu-btn" type="button" aria-label="Open menu">Menu</button>
  </header>
  <main id="main">
    <section class="hero">
      <div>
        <h1>Light that remembers the day.</h1>
        <p class="lead">Solid anodized brass and hand-blown alabaster optics tuned to coastal sun cycles; read our <a href="#study">photometric notes</a> for room calibration.</p>
        <div class="hero-actions">
          <a class="btn" href="#dispatch">Reserve Edition No. 01</a>
          <a class="link-quiet" href="#objects">View finish study</a>
        </div>
      </div>
      <figure class="hero-plate">
        <img src="hero.png" width="640" height="420" alt="Sunroom No. 01 lamp glowing on sunlit travertine">
      </figure>
    </section>
    <section class="spread" id="objects">
      <figure><img src="detail.png" width="640" height="420" alt="Hand-blown alabaster and champagne brass dimmer detail"></figure>
      <div>
        <h2>Crafted to soften evening rooms.</h2>
        <p class="lead">Zero blue spike after dusk, silent solid-brass dimming, and warm travertine poise built for calm domestic tables and quiet studio libraries.</p>
        <article class="note-card" id="study">
          <p class="lead" style="margin:0">Each casting is serialized in Copenhagen and individually matched across 2200K ember and 4800K morning daylight bands.</p>
        </article>
      </div>
    </section>
    <section class="dispatch" id="dispatch">
      <div>
        <h2>First casting ships October.</h2>
        <p style="margin-top:10px;max-width:44ch;opacity:0.9">Private listening rooms in Los Angeles and Copenhagen. Cancel reservation anytime before casting dispatch.</p>
      </div>
      <form>
        <label for="sunroom-email">Studio email</label>
        <input id="sunroom-email" type="email" placeholder="clara@atelier.dk" required>
        <button class="btn" type="submit">Request Allocation</button>
      </form>
    </section>
  </main>
</body></html>`);

  // 2. RALLY — Attio × Folk Spatial CRM (crm, aria-label search input, real portrait avatars, responsive 44px mobile controls)
  const dRally = mk('rally');
  writeFileSync(join(dRally, 'av1.png'), makeTexturedPng(64, 64, [196, 152, 128], [72, 54, 48], 3));
  writeFileSync(join(dRally, 'av2.png'), makeTexturedPng(64, 64, [142, 166, 152], [44, 62, 58], 4));
  const rallyPath = join(dRally, 'index.html');
  writeFileSync(rallyPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RALLY — Relationship Intelligence</title>
<style>
  :root { --canvas: #fcfcfa; --rail: #f6f5f2; --ink: #17171a; --muted: #5a5a62; --cobalt: #2653e5; --rule: rgba(20,20,18,0.08); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--canvas); color: var(--ink); font-family: "Geist", system-ui, sans-serif; font-size: 14px; line-height: 1.5; display: grid; grid-template-columns: 232px 1fr; min-height: 100vh; }
  aside.rail { background: var(--rail); border-right: 1px solid var(--rule); padding: 18px 16px; }
  main { padding: 20px 28px; }
  .topbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--rule); flex-wrap: wrap; }
  h1 { font-size: 20px; font-weight: 500; letter-spacing: -0.02em; }
  .views { display: inline-flex; gap: 6px; }
  .views button, .primary { min-height: 36px; padding: 0 14px; border-radius: 6px; border: 1px solid var(--rule); background: #fff; color: var(--ink); cursor: pointer; font-weight: 500; transition: background-color 120ms ease; }
  .views button[aria-selected="true"] { background: #edf1ff; color: var(--cobalt); border-color: rgba(38,83,229,0.22); }
  .primary { background: var(--cobalt); color: #fff; border-color: var(--cobalt); }
  input[type="search"] { min-height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid rgba(20,20,18,0.22); background: #fff; color: var(--ink); }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th { text-align: left; font-size: 12px; font-weight: 500; color: var(--muted); padding: 8px 10px; border-bottom: 1px solid var(--rule); }
  td { height: 44px; padding: 6px 10px; border-bottom: 1px solid var(--rule); font-variant-numeric: tabular-nums; }
  .entity { display: inline-flex; align-items: center; gap: 8px; }
  img.avatar { width: 26px; height: 26px; border-radius: 999px; object-fit: cover; }
  .chip { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px; font-size: 12px; background: #e8f6ee; color: #15693e; }
  .rail-link { display: inline-flex; align-items: center; min-height: 36px; color: var(--ink); text-decoration: none; }
  @media (max-width: 768px) {
    body { grid-template-columns: 1fr; }
    aside.rail { display: none; }
    main { padding: 16px; }
    .views button, .primary, input[type="search"] { min-height: 44px; min-width: 44px; }
  }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <aside class="rail">
    <a class="rail-link" href="#deals"><svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2" fill="#2653e5"/><rect x="13" y="13" width="8" height="8" rx="2" fill="#17171a"/></svg>&nbsp;Rally</a>
    <nav style="margin-top:16px;display:flex;flex-direction:column;gap:4px">
      <a class="rail-link" href="#deals">Deals</a>
      <a class="rail-link" href="#people">People</a>
    </nav>
  </aside>
  <main id="deals">
    <div class="topbar">
      <h1>Active Partnerships</h1>
      <div class="views" role="tablist">
        <button role="tab" aria-selected="true">Table</button>
        <button role="tab" aria-selected="false">Board</button>
      </div>
      <input type="search" aria-label="Search deals" placeholder="Search deals or people">
      <button class="primary" type="button">+ New Deal</button>
    </div>
    <table>
      <thead><tr><th>Contact &amp; Company</th><th>Stage</th><th>Value</th></tr></thead>
      <tbody>
        <tr><td><span class="entity"><img class="avatar" src="av1.png" width="26" height="26" alt="Camille Laurent"><svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="5" height="12" fill="#2653e5"/><rect x="9" y="5" width="5" height="9" fill="#17171a"/></svg>Camille Laurent · Maison Verve</span></td><td><span class="chip">Warm Intro</span></td><td>$185,000</td></tr>
        <tr><td><span class="entity"><img class="avatar" src="av2.png" width="26" height="26" alt="Priya Nair"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#0f766e"/><circle cx="8" cy="8" r="2.5" fill="#fff"/></svg>Priya Nair · Looma Health</span></td><td><span class="chip">Proposal Sent</span></td><td>$94,000</td></tr>
      </tbody>
    </table>
    <aside id="drawer" class="drawer" data-drawer role="dialog" aria-label="Contact dossier" hidden></aside>
  </main>
</body></html>`);

  // 3. SEASON — Warm Cinema Preventive Longevity (vsl, <=3 nav links, inset:0 hero + aspect-ratio portraits, labeled form, touching full-bleed bands)
  const dSeason = mk('season');
  writeFileSync(join(dSeason, 'cinema.png'), makeTexturedPng(640, 360, [48, 42, 36], [148, 118, 92], 5));
  writeFileSync(join(dSeason, 'physician.png'), makeTexturedPng(480, 360, [218, 210, 198], [96, 72, 62], 6));
  const seasonPath = join(dSeason, 'index.html');
  writeFileSync(seasonPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SEASON — Preventive Longevity Care</title>
<style>
  :root { --linen: #f7f4ee; --stone: #ede7dc; --oxblood: #6d282c; --ink: #1e1b18; --muted: #5a524a; --rule: rgba(30,27,24,0.10); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--linen); color: var(--ink); font-family: "Instrument Sans", system-ui, sans-serif; font-size: 16px; line-height: 1.56; }
  .skip-link { position: absolute; top: -60px; left: 16px; transition: top 180ms ease; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 18px 56px; background: var(--linen); border-bottom: 1px solid var(--rule); }
  .brand { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; text-decoration: none; color: var(--ink); font-weight: 500; }
  nav { display: flex; gap: 28px; }
  nav a { color: var(--muted); text-decoration: none; font-size: 14px; transition: color 150ms ease; }
  .hero { position: relative; min-height: 620px; padding: 88px 56px; display: flex; align-items: flex-end; color: #f7f4ee; overflow: hidden; }
  .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
  .hero-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(24,20,17,0.35), rgba(24,20,17,0.72)); z-index: 1; }
  .hero-copy { position: relative; z-index: 2; max-width: 620px; }
  h1 { font-family: "Newsreader", Georgia, serif; font-size: 68px; font-weight: 400; line-height: 1.0; letter-spacing: -0.03em; margin-bottom: 16px; }
  .hero-sub { font-size: 18px; line-height: 1.52; max-width: 48ch; margin-bottom: 24px; color: #f3ede4; }
  .hero-actions { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; }
  .btn-oxblood { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 24px; background: var(--oxblood); color: #fff; border: 0; border-radius: 999px; font-size: 15px; font-weight: 500; text-decoration: none; cursor: pointer; transition: opacity 150ms ease; }
  .play-trigger { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 12px; background: transparent; border: 1px solid rgba(255,255,255,0.45); border-radius: 999px; color: #fff; font-size: 15px; cursor: pointer; transition: opacity 150ms ease; }
  .thesis { padding: 96px 56px; background: var(--stone); display: grid; grid-template-columns: 7fr 5fr; gap: 48px; align-items: center; }
  .portrait-frame { aspect-ratio: 4 / 3; overflow: hidden; border-radius: 6px; }
  .portrait-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .thesis p { max-width: 58ch; color: var(--muted); margin-top: 14px; }
  .physician-card { background: var(--linen); border: 1px solid var(--rule); border-radius: 8px; padding: 24px; margin-top: 20px; }
  .membership { padding: 96px 56px; background: var(--linen); display: grid; grid-template-columns: 6fr 6fr; gap: 48px; align-items: start; }
  form { display: grid; gap: 14px; max-width: 420px; }
  .field { display: grid; gap: 6px; }
  label { font-size: 14px; font-weight: 500; color: var(--ink); }
  input[type="text"], input[type="email"] { height: 48px; padding: 0 14px; border-radius: 6px; border: 1px solid rgba(30,27,24,0.28); background: #fff; color: var(--ink); }
  .radio-row { display: flex; gap: 12px; flex-wrap: wrap; }
  .radio-opt { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; border: 1px solid var(--rule); border-radius: 6px; background: #fff; }
  @media (max-width: 768px) {
    header { padding: 14px 20px; }
    nav { display: none; }
    .hero, .thesis, .membership { grid-template-columns: 1fr; padding: 56px 20px; }
    h1 { font-size: 44px; }
  }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header>
    <a class="brand" href="#main" data-wordmark>
      <svg width="24" height="24" viewBox="0 0 26 26" fill="none" aria-hidden="true"><circle cx="13" cy="13" r="10" stroke="#1e1b18" stroke-width="1.4"/><circle cx="13" cy="13" r="2.5" fill="#6d282c"/></svg>
      <span>SEASON</span>
    </a>
    <nav>
      <a href="#film">The Film</a>
      <a href="#panel">110 Biomarkers</a>
      <a href="#membership">Membership</a>
    </nav>
  </header>
  <main id="main">
    <section class="hero" id="film">
      <img class="hero-bg" src="cinema.png" alt="Morning linen still beside sunlit window">
      <div class="hero-scrim"></div>
      <div class="hero-copy">
        <h1>Know what your body is quietly asking for.</h1>
        <p class="hero-sub">110 clinical biomarkers, twice a year — translated into plain language by physicians who listen.</p>
        <div class="hero-actions">
          <a class="btn-oxblood" href="#membership">Join the waitlist</a>
          <button class="play-trigger" type="button">Watch 4-min film</button>
        </div>
      </div>
    </section>
    <section class="thesis" id="panel">
      <div>
        <h2 style="font-family:'Newsreader',Georgia,serif;font-size:42px;font-weight:400;line-height:1.08">Most medicine waits for a symptom.</h2>
        <p>A standard annual physical looks at eighteen markers and asks whether you are ill enough to treat today. Quiet iron depletion, drifting fasting insulin, and early cardiovascular shifts often go unread for years.</p>
        <article class="physician-card">
          <p style="margin:0">Every Season member receives two unhurried 110-marker blood panels annually followed by a written clinical letter from Dr. Priya Nair.</p>
        </article>
      </div>
      <figure class="portrait-frame">
        <img src="physician.png" alt="Dr. Priya Nair reviewing biomarker panels">
      </figure>
    </section>
    <section class="membership" id="membership">
      <div>
        <h2 style="font-family:'Newsreader',Georgia,serif;font-size:42px;font-weight:400;line-height:1.08">$490 per year, transparent.</h2>
        <p style="max-width:48ch;color:var(--muted);margin-top:12px">Includes both 110-marker Quest clinic draws and physician review. Cancel anytime before your lab order is issued.</p>
      </div>
      <form>
        <div class="field"><label for="zip">ZIP code</label><input id="zip" type="text" placeholder="11215" required></div>
        <div class="field"><label for="email">Email address</label><input id="email" type="email" placeholder="hannah@studio.co" required></div>
        <div class="radio-row">
          <label class="radio-opt"><input type="radio" name="focus" value="baseline" checked> Complete baseline</label>
          <label class="radio-opt"><input type="radio" name="focus" value="heart"> Heart &amp; longevity</label>
        </div>
        <button class="btn-oxblood" type="submit">Reserve Spring Cohort</button>
      </form>
    </section>
  </main>
</body></html>`);

  // 4. JETTY — iOS 26 Native Mobile App (mobile-app, 390×844)
  const dJetty = mk('jetty');
  writeFileSync(join(dJetty, 'harbor.png'), makeTexturedPng(360, 200, [30, 56, 94], [255, 134, 92], 7));
  const jettyPath = join(dJetty, 'index.html');
  writeFileSync(jettyPath, `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>JETTY — Coastal Transit Companion</title>
<style>
  :root { --bg: #f4f6f9; --ink: #111624; --cobalt: #1e5eff; --rule: rgba(17,22,36,0.08); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", sans-serif; font-size: 17px; line-height: 1.48; min-height: 844px; padding: max(59px, env(safe-area-inset-top)) 16px max(112px, calc(83px + env(safe-area-inset-bottom))); overflow-x: hidden; }
  h1 { font-size: 34px; font-weight: 700; letter-spacing: -0.03em; margin-bottom: 16px; }
  .hero-card { border-radius: 24px; overflow: hidden; background: #fff; margin-bottom: 16px; border: 1px solid var(--rule); }
  .hero-card img { width: 100%; height: 180px; object-fit: cover; display: block; }
  .hero-meta { padding: 14px 16px; }
  .radar-card { background: #111624; color: #f4f6f9; border-radius: 24px; padding: 18px; margin-bottom: 16px; font-variant-numeric: tabular-nums; }
  .thumb-cta { position: fixed; left: 16px; right: 16px; bottom: 108px; height: 52px; border-radius: 16px; background: var(--cobalt); color: #fff; border: 0; font-size: 16px; font-weight: 600; cursor: pointer; transition: opacity 150ms ease; }
  .tab-bar { position: fixed; left: 16px; right: 16px; bottom: max(34px, env(safe-area-inset-bottom)); height: 54px; border-radius: 999px; background: rgba(255,255,255,0.9); border: 1px solid rgba(17,22,36,0.08); display: grid; grid-template-columns: repeat(4, 1fr); align-items: center; padding: 0 6px; }
  .tab-bar button { height: 44px; border: 0; background: transparent; color: var(--ink); font-size: 13px; font-weight: 500; border-radius: 999px; cursor: pointer; transition: background-color 150ms ease; }
  .tab-bar button[aria-selected="true"] { background: rgba(30,94,255,0.10); color: #1644bf; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <main data-mobile-shell>
    <h1>Crossings</h1>
    <article class="hero-card">
      <img src="harbor.png" width="360" height="180" alt="Split to Hvar ferry crossing at dusk">
      <div class="hero-meta"><strong>Split → Hvar · Berth B04</strong><p style="font-size:15px;color:#525866">Calm sea · 0.3m swell</p></div>
    </article>
    <section class="radar-card">
      <p style="font-size:14px;opacity:0.8">KRILO 09:40 · Catamaran</p>
      <p style="font-size:24px;font-weight:600;margin-top:4px">Boarding in 18m · Gate 4</p>
    </section>
    <button type="button" class="thumb-cta" data-primary-cta>Open Boarding Pass</button>
  </main>
  <nav class="tab-bar" data-tab-bar role="tablist" aria-label="Main navigation">
    <button role="tab" aria-selected="true">Trips</button>
    <button role="tab" aria-selected="false">Harbors</button>
    <button role="tab" aria-selected="false">Passes</button>
    <button role="tab" aria-selected="false">Profile</button>
  </nav>
</body></html>`);

  const fixtures = [
    {name: 'SUNROOM', dir: dSun, path: sunroomPath, archetype: 'marketing', widths: [1440, 390], boardArgs: ['--archetype', 'marketing', '--widths', '1440,390']},
    {name: 'RALLY', dir: dRally, path: rallyPath, archetype: 'crm', widths: [1440, 390], app: true, boardArgs: ['--app', '--archetype', 'crm', '--widths', '1440,390']},
    {name: 'SEASON', dir: dSeason, path: seasonPath, archetype: 'vsl', widths: [1440, 390], boardArgs: ['--archetype', 'vsl', '--widths', '1440,390']},
    {name: 'JETTY', dir: dJetty, path: jettyPath, archetype: 'mobile-app', widths: [390], boardArgs: ['--archetype', 'mobile-app', '--widths', '390']},
  ];

  for (const fx of fixtures) {
    const srv = await serveDir(fx.dir);
    try {
      const renders = await measureUrl({
        url: srv.url,
        widths: fx.widths,
        themes: ['light'],
        screenshots: false,
        playwright,
        archetype: fx.archetype,
        app: !!fx.app,
      });
      for (const r of renders) {
        assert.equal(r.ux.unlabeledInputsCount, 0, `${fx.name} @${r.width}: unlabeledInputsCount=${r.ux.unlabeledInputsCount}`);
        assert.equal(r.ux.unsizedImagesCount, 0, `${fx.name} @${r.width}: unsizedImagesCount=${r.ux.unsizedImagesCount}`);
        assert.equal(r.motion.layoutPropertyAnimations, 0, `${fx.name} @${r.width}: layoutPropertyAnimations=${r.motion.layoutPropertyAnimations}`);
        assert.equal(r.motion.respectsReducedMotion, true, `${fx.name} @${r.width}: respectsReducedMotion`);
        assert.ok(r.ux.heroCompetingPrimaryCtas <= 1, `${fx.name} @${r.width}: heroCompetingPrimaryCtas=${r.ux.heroCompetingPrimaryCtas}`);
        if (r.width <= 480) {
          assert.equal(r.mobile.touchTargetFailures, 0, `${fx.name} @390: touchTargetFailures=${r.mobile.touchTargetFailures}`);
          assert.equal(r.ux.mobileCrowdedNav, false, `${fx.name} @390: mobileCrowdedNav must be false`);
        }
        if (r.width >= 1024) {
          assert.equal(r.ux.desktopUndersizedControls, 0, `${fx.name} @1440: desktopUndersizedControls=${r.ux.desktopUndersizedControls}`);
          if (typeof r.typography.bodyLineHeight === 'number') {
            assert.ok(r.typography.bodyLineHeight >= 1.35 && r.typography.bodyLineHeight <= 1.95, `${fx.name}: bodyLineHeight=${r.typography.bodyLineHeight}`);
          }
          if (typeof r.ux.proximityRatio === 'number') {
            assert.ok(r.ux.proximityRatio >= 1.35, `${fx.name}: proximityRatio=${r.ux.proximityRatio}`);
          }
        }
      }
      if (fx.name === 'SUNROOM') {
        assert.equal(renders[0].layout.navLinkCount, 4);
        assert.equal(renders[0].layout.aboveFoldPrimaryCtaVisible, true);
      }
      if (fx.name === 'SEASON') {
        assert.equal(renders[0].layout.navLinkCount, 3);
        assert.equal(renders[0].layout.aboveFoldPrimaryCtaVisible, true);
      }
    } finally {
      await srv.close();
    }

    // ZERO UX_* codes in review_board.mjs!
    const {report, log} = runBoard(fx.path, fx.boardArgs);
    const uxHits = report.antiSlopCodes.filter((c) => c.startsWith('UX_'));
    assert.deepEqual(uxHits, [], `${fx.name} triggered unexpected UX_* false positives: ${JSON.stringify(uxHits)}\n${log}`);
    for (const w of Object.keys(report.widths)) {
      const uxWarns = (report.widths[w].warnings || []).filter((msg) => msg.includes('[UX_'));
      assert.deepEqual(uxWarns, [], `${fx.name} @${w} triggered unexpected UX_* warnings: ${JSON.stringify(uxWarns)}`);
    }

    // ZERO UX_* findings in detect.mjs!
    const det = scanSource(readFileSync(fx.path, 'utf8'), 'index.html', {archetype: fx.archetype});
    const detUx = det.filter((f) => f.code.startsWith('UX_'));
    assert.deepEqual(detUx, [], `${fx.name} detect.mjs UX_* false positives: ${JSON.stringify(detUx)}`);
  }
});

test('v7.5+ packaging uniformity, SKILL.md budgets, ux-science.md handbook, and bans.md limits hold', () => {
  const skillDirs = readdirSync(resolve(repoRoot, 'skills')).filter((n) => existsSync(resolve(repoRoot, 'skills', n, 'SKILL.md')));
  assert.equal(skillDirs.length, 13);
  const seenVersions = new Set();
  for (const name of skillDirs) {
    const md = readFileSync(resolve(repoRoot, 'skills', name, 'SKILL.md'), 'utf8');
    const vm = md.match(/version:\s*"((?:7|8|9|10)\.\d+\.\d+)"/);
    assert.ok(vm, `${name}/SKILL.md must be uniform version >= 7.0.0`);
    seenVersions.add(vm[1]);
  }
  assert.equal(seenVersions.size, 1, `all 13 skills must share one uniform version, got ${JSON.stringify([...seenVersions])}`);
  const skill = readFileSync(resolve(repoRoot, 'skills/seenry/SKILL.md'), 'utf8');
  assert.ok(skill.split('\n').length <= 120, `SKILL.md lines=${skill.split('\n').length}`);
  assert.ok(skill.split(/\s+/).length < 1297, `SKILL.md words=${skill.split(/\s+/).length}`);
  assert.match(skill, /references\/ux-science\.md/);

  const handbook = readFileSync(resolve(repoRoot, 'skills/seenry/references/ux-science.md'), 'utf8');
  const bansMd = readFileSync(resolve(repoRoot, 'skills/seenry/references/bans.md'), 'utf8');
  for (const code of UX_CODES) {
    assert.ok(handbook.includes(code), `ux-science.md missing ${code}`);
    assert.ok(bansMd.includes(code), `bans.md missing ${code}`);
  }
  const banLines = bans();
  assert.ok(banLines.every((l) => l.length < 140), 'all bans.md first sentences must stay < 140 chars');
});
