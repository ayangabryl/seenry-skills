// Staged interfaces contribute to density, but their labels are distinct from marketing copy.
// A fake player remains a defect in the optional style review even inside a staged interface.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {collectStudioTelemetry} from '../skills/seenry/scripts/measure.mjs';
import {scanSource} from '../skills/seenry/scripts/detect.mjs';

const boardScript = resolve('skills/seenry/scripts/review_board.mjs');
const detectScript = resolve('skills/seenry/scripts/detect.mjs');
const seaPhoto = resolve('skills/seenry/assets/examples/waterline/sea.jpg');
const v42Sable = '/Users/ayangabryl/.gemini/antigravity/brain/a2cfc9b1-4a2e-4bbd-af98-2a2213a118bc/scratch/head-to-head-v42/sable-vsl/index.html';
const v42Kestrel = '/Users/ayangabryl/.gemini/antigravity/brain/a2cfc9b1-4a2e-4bbd-af98-2a2213a118bc/scratch/head-to-head-v42/kestrel-customs/index.html';

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) {
  try { playwright = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {}
}
if (!playwright) {
  try { playwright = createRequire(import.meta.url).resolve('playwright'); } catch {}
}
const skip = playwright ? false : 'Playwright is not installed';
const skipV42 = skip || (!(existsSync(v42Sable) && existsSync(v42Kestrel)) ? 'v4.2 head-to-head fixtures not present' : false);

function runBoard(pagePath, extraArgs = []) {
  const out = mkdtempSync(join(tmpdir(), 'seenry-v43-'));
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

test('Sable VSL reports a fake player while separating its staged content from headline copy', {skip: skipV42}, async () => {
  const t = await probeTelemetry(v42Sable, 'vsl');
  assert.ok(t.heroWordCount > 75, `expected heroWordCount > 75, got ${t.heroWordCount}`);
  assert.equal(t.heroHasRealMedia, false, 'sable-vsl v4.2 has no real <img>/<video>');
  assert.ok(t.heroMediaWordCount >= 35, `expected heroMediaWordCount >= 35, got ${t.heroMediaWordCount}`);
  assert.ok(t.heroNestedBorderDepth >= 2, `expected heroNestedBorderDepth >= 2, got ${t.heroNestedBorderDepth}`);

  const det = spawnSync(process.execPath, [detectScript, v42Sable, '--archetype', 'vsl', '--json'], {encoding: 'utf8'});
  assert.equal(det.status, 2, 'detect.mjs must block sable-vsl with exit code 2');
  const detJson = JSON.parse(det.stdout);
  assert.ok(detJson.codes.includes('FAKE_TEXT_MEDIA'), `expected FAKE_TEXT_MEDIA in ${JSON.stringify(detJson.codes)}`);

  const {report, log} = runBoard(v42Sable, ['--archetype', 'vsl']);
  const f = report.widths[1440].findings;
  const {firstScreen: screen} = report.widths[1440];
  assert.equal(screen.staged, true);
  assert.equal(screen.words, t.heroWordCount);
  assert.ok(screen.copyWords < screen.words);
  assert.deepEqual(f.firstScreenWordBloat, [], log);
  assert.deepEqual(f.heroElementClutter, [], log);
  assert.equal(screen.nestedDepth, t.heroNestedBorderDepth);
  assert.ok(screen.copyWords <= 75);
  assert.ok(f.fakeTextMedia.length > 0, `missing fakeTextMedia: ${log}`);
});

test('Kestrel counts the staged widgets and warns about long copy without blocking on the raw totals', {skip: skipV42}, async () => {
  const t = await probeTelemetry(v42Kestrel, 'landing');
  assert.ok(t.heroWordCount > 75, `expected heroWordCount > 75, got ${t.heroWordCount}`);
  assert.ok(t.heroWidgetCount > 3, `expected heroWidgetCount > 3, got ${t.heroWidgetCount}`);
  assert.equal(t.heroHasRealMedia, false, 'kestrel-customs v4.2 has no real <img>/<video>');

  const {report, log} = runBoard(v42Kestrel, ['--archetype', 'landing']);
  const f = report.widths[1440].findings;
  const {firstScreen: screen} = report.widths[1440];
  assert.equal(screen.staged, true);
  assert.equal(screen.words, t.heroWordCount);
  assert.ok(screen.copyWords < screen.words);
  assert.deepEqual(f.firstScreenWordBloat, [], log);
  assert.deepEqual(f.heroElementClutter, [], log);
  assert.equal(screen.widgets, t.heroWidgetCount);
  assert.ok(screen.copyWords > 75 && screen.copyWords <= 110);
  assert.ok(report.widths[1440].warnings.some(w => w.includes('FIRST_SCREEN_WORD_BLOAT')), log);
});

test('clean minimal agency hero (1 headline + 1 calm line + 1 real visual + 1 button) PASSES with 0 blockers', {skip}, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v43-clean-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const cleanHtml = join(dir, 'index.html');
  const seaUrl = pathToFileURL(seaPhoto).href;
  writeFileSync(cleanHtml, `<!doctype html>
<html lang="en" data-seenry-archetype="vsl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Northsea Studio — Reliability Briefing</title>
  <style>
    :root {
      --bg: #ffffff;
      --ink: #111113;
      --muted: #52525b;
      --rule: rgba(17, 17, 19, 0.07);
      --accent: #111113;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--bg); color: var(--ink); font-family: Georgia, serif; font-size: 17px; line-height: 1.5; }
    header { height: 64px; max-width: 1200px; margin: 0 auto; padding: 0 32px; display: flex; align-items: center; justify-content: space-between; }
    header a { color: var(--ink); text-decoration: none; font-size: 15px; font-weight: 500; }
    main { max-width: 1200px; margin: 0 auto; padding: 0 32px; }
    .hero { padding: 48px 0 96px; display: grid; gap: 36px; }
    .hero-copy { max-width: 640px; }
    h1 { font-size: 56px; font-weight: 400; line-height: 1.05; letter-spacing: -0.03em; margin-bottom: 16px; }
    .lead { color: var(--muted); font-size: 18px; line-height: 1.5; max-width: 48ch; margin-bottom: 24px; }
    .cta { display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 24px; background: var(--accent); color: #ffffff; border: 0; border-radius: 8px; font-size: 15px; font-weight: 500; text-decoration: none; cursor: pointer; transition: opacity 150ms ease; }
    .cta:hover { opacity: 0.88; }
    .cta:focus-visible, .play-btn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
    .poster-frame { position: relative; aspect-ratio: 16 / 9; max-height: 460px; width: 100%; overflow: hidden; border-radius: 12px; background: #18181b; }
    .poster-frame img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .play-btn { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 64px; height: 64px; border-radius: 9999px; border: 0; background: #ffffff; color: #111113; display: grid; place-items: center; cursor: pointer; transition: transform 150ms ease; }
    .play-btn:active { transform: translate(-50%, -50%) scale(0.97); }
    .chapters { padding: 96px 0; display: grid; gap: 24px; }
    .chapters h2 { font-size: 36px; font-weight: 400; letter-spacing: -0.02em; }
    .chapters p { color: var(--muted); max-width: 56ch; }
    .below-photo { width: 100%; height: 320px; object-fit: cover; border-radius: 12px; display: block; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style>
</head>
<body>
  <header>
    <a href="#top" data-wordmark>Northsea</a>
    <a href="#briefing">Briefing</a>
  </header>
  <main id="top">
    <section class="hero">
      <div class="hero-copy">
        <h1>Cut tail latency in fourteen days.</h1>
        <p class="lead">A read-only diagnostic briefing for engineering leaders running Postgres at scale.</p>
        <a class="cta" href="#briefing">Watch the briefing</a>
      </div>
      <div class="poster-frame" data-media>
        <img src="${seaUrl}" alt="Open sea at dusk representing steady production traffic" data-seenry-hero-visual>
        <button type="button" class="play-btn" aria-label="Play briefing">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 6.5v11l9-5.5-9-5.5Z"/></svg>
        </button>
      </div>
    </section>
    <section class="chapters" id="briefing">
      <h2>What the briefing covers</h2>
      <p>Chapters, transcript excerpts, and audited before/after histograms sit calmly below the opening frame.</p>
      <img class="below-photo" src="${seaUrl}" style="object-position: center 90%" alt="Detail view of steady swells">
    </section>
  </main>
</body>
</html>`);

  const tel = await probeTelemetry(cleanHtml, 'vsl');
  assert.ok(tel.heroWordCount <= 40, `expected heroWordCount <= 40, got ${tel.heroWordCount}`);
  assert.ok(tel.heroHeadlineWords <= 9, `expected heroHeadlineWords <= 9, got ${tel.heroHeadlineWords}`);
  assert.ok(tel.heroWidgetCount <= 1, `expected heroWidgetCount <= 1, got ${tel.heroWidgetCount}`);
  assert.equal(tel.heroNestedBorderDepth, 0, `expected heroNestedBorderDepth === 0, got ${tel.heroNestedBorderDepth}`);
  assert.equal(tel.heroHasRealMedia, true, 'expected real loaded <img> above the fold');
  assert.equal(tel.heroMediaWordCount, 0, `expected heroMediaWordCount === 0, got ${tel.heroMediaWordCount}`);

  const det = spawnSync(process.execPath, [detectScript, cleanHtml, '--archetype', 'vsl', '--json'], {encoding: 'utf8'});
  assert.equal(det.status, 0, det.stdout + det.stderr);
  assert.equal(JSON.parse(det.stdout).blockers, 0);

  const {report, log} = runBoard(cleanHtml, ['--archetype', 'vsl', '--observations']);
  assert.equal(report.blockers, 0, log);
  assert.ok(report.pending.length > 0);
  assert.deepEqual(report.widths[1440].findings.brandIdentityThin, []);
  assert.equal(report.widths[1440].telemetry.brand.hasTextWordmark, true);
  const f = report.widths[1440].findings;
  assert.deepEqual(f.firstScreenWordBloat, [], log);
  assert.deepEqual(f.heroElementClutter, [], log);
  assert.deepEqual(f.fakeTextMedia, [], log);
  assert.equal(report.widths[1440].warnings.length, 0, JSON.stringify(report.widths[1440].warnings));
});

test('detect.mjs catches text-stuffed SVG posters while sparing numeric chart axes', () => {
  const fakeSvgPoster = `<!doctype html><html data-seenry-archetype="vsl"><body>
    <svg width="800" height="450" viewBox="0 0 800 450">
      <rect width="800" height="450" fill="#111"/>
      <text x="40" y="60">Why p99 breaks below forty percent CPU</text>
      <text x="40" y="120">Read-only telemetry audit for engineering teams</text>
      <text x="40" y="180">Verified thirty-day before and after histograms</text>
    </svg>
  </body></html>`;
  const hits = scanSource(fakeSvgPoster, 'poster.html');
  assert.ok(hits.some((f) => f.code === 'FAKE_TEXT_MEDIA' && f.severity === 'high'), JSON.stringify(hits));

  const realChart = `<!doctype html><html data-seenry-archetype="landing"><body>
    <svg width="640" height="240" viewBox="0 0 640 240">
      <text x="0" y="20">90%</text>
      <text x="0" y="120">50%</text>
      <text x="0" y="220">10%</text>
      <text x="120" y="235">Jan</text>
      <text x="320" y="235">Feb</text>
      <text x="520" y="235">Mar</text>
    </svg>
  </body></html>`;
  const chartHits = scanSource(realChart, 'chart.html');
  assert.ok(!chartHits.some((f) => f.code === 'FAKE_TEXT_MEDIA'), `false positive on chart SVG: ${JSON.stringify(chartHits)}`);
});

test('dashboard (--app) mode skips first-screen marketing restraint blockers', {skip: skipV42}, () => {
  const {report, log} = runBoard(v42Kestrel, ['--app']);
  const f = report.widths[1440].findings;
  assert.deepEqual(f.firstScreenWordBloat, [], log);
  assert.deepEqual(f.heroElementClutter, [], log);
  assert.deepEqual(f.fakeTextMedia, [], log);
});

test('observations block a broken image and horizontal overflow, keep styling and unresolved links separate', {skip}, t => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-observations-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const file = join(dir, 'example.html');
  writeFileSync(file, '<body><h1 style="width:2000px">Title</h1><a href="#missing">Jump</a><img width="150" height="100" src="missing.png" alt="Harbor">');
  const {report, log} = runBoard(file, ['--observations','--themes','light,dark']);
  for (const mode of [report.widths,report.darkWidths]) {
    const measured = mode[1440].measuredFindings;
    assert.ok(measured.media && measured.overflow, log);
    assert.ok(!measured.unresolvedLinks && !measured.timidDisplayTension, log);
  }
  assert.ok(report.pending.some(p=>p.includes('unresolved link')), log);
  assert.ok(report.blockers >= 4);
});

test('observations measure dialog overflow separately and flag enlarged labels for inspection in each theme', {skip}, t => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-dialog-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const file = join(dir, 'example.html');
  writeFileSync(file, `<!doctype html><style>
    html { font-size:16px }
    [role=dialog] { width:240px; overflow:auto }
    .line { width:max(248px, 10rem) }
    button, p { width:120px; font:1rem monospace }
    button { white-space:nowrap; overflow:hidden }
    p { overflow-wrap:anywhere }
  </style>
  <div role="dialog"><div class="line">Summary</div><button>Continue</button><p>Membership</p></div>`);
  const {report, log} = runBoard(file, ['--observations', '--themes', 'light,dark']);
  for (const [mode, label] of [[report.widths, '1440px'], [report.darkWidths, '1440px (dark)']]) {
    const measured = mode[1440].measuredFindings;
    assert.match(measured.panelOverflowPx[0], /^8px /, log);
    assert.match(measured.enlargedPanelOverflowPx[0], /^80px /, log);
    assert.ok(!measured.enlargedOverflowPx && !measured.enlargedClippedCount && !measured.enlargedSplitCount);
    assert.ok(report.pending.some(p => p.startsWith(label + ' inspect clipped controls')), log);
    assert.ok(report.pending.some(p => p.startsWith(label + ' inspect split words')), log);
  }
});
