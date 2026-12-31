// End-to-end browser verification for skills/seenry/scripts/measure.mjs:
// real WCAG 2.1 contrast (including alpha compositing), keyboard Tab reachability & focus rings,
// font loading, visual hierarchy, and full Studio Craft Telemetry on both AI-slop and real studio pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {collectStudioTelemetry, measureUrl, loadPlaywright, outcomeStatus, probeKeyboard} from '../skills/seenry/scripts/measure.mjs';
import {measureDecisions} from '../skills/seenry/scripts/decision-check.mjs';
import {collectSystemAudit} from '../skills/seenry/scripts/system_audit.mjs';

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) {
  const idx = process.argv.indexOf('--playwright');
  if (idx >= 0) playwright = process.argv[idx + 1];
}
if (!playwright) { try { playwright = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {} }
const skip = playwright ? false : 'Playwright is not installed';

test('measure actual text weights, subtitle marks and separators without treating controls as decoration', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  const fixture = `<!doctype html><meta charset="utf-8"><style>
    body { font: 400 16px/1.5 system-ui; }
    .wrapper { font-weight: 820; }
    .wrapper > * { font-weight: 400; }
    h1 { font-weight: 600; }
    .place, button { display: flex; align-items: center; gap: 8px; }
    .place::before, button i { content: ""; height: 1px; width: 40px; background: currentColor; }
    .subtitle::after { content:""; height: 1px; width: 40px; display: none; }
    select { font-weight: 545; }
    option { font-weight: 721; }
    section, details, td, .question { border-top: 1px solid; }
    .icons { font-weight: 810; }
    .down::after { content:"↓"; }
    .hidden { opacity: 0; }
    @media (min-width: 700px) { button { font-variation-settings: "wght" 575; } }
  </style><div class="wrapper">
    <p class="place">Baler Bay</p><h1 style="font-weight:600">Morning</h1>
    <p class="subtitle">One <span>trip</span> &mdash; two islands</p>
    <button>Book<i aria-hidden="true"></i>₱100</button>
    <select style="font-weight:545"><option>Morning</option></select>
    <section>Departure</section><details><summary>Details</summary><span style="font-weight:321">Closed</span></details><hr>
    <div role="grid"><section>Row</section></div><table><tr><td>Seat</td></tr></table>
    <div class="question"><button style="font-weight:400" aria-expanded="false" aria-controls="answer">How?</button><p id="answer" hidden>Answer</p></div>
    <input type="text" placeholder="Name" style="border:1px solid">
    <p class="subtitle">08:00 &ndash; 10:00 on a one-way service</p>
    <blockquote><p class="subtitle">Quoted &mdash; as written</p></blockquote>
    <p class="subtitle"><q>Keep &mdash; this</q></p>
    <div hidden><p class="subtitle" style="font-weight:385">Missing &mdash; copy</p></div>
    <div class="hidden"><p class="subtitle" style="font-weight:730">Hidden &mdash; text</p></div>
    <dialog><h2 style="font-weight:330">Closed</h2></dialog>
    <div class="icons" style="font-weight:810">+</div>
    <button aria-label="Add">+</button><button aria-label="Close">×</button>
    <a href="#next">Read more ↗</a><button>🔍 Search</button><button>❤️ Save</button><button class="down">Save</button>
    <button>210 × 297 mm</button><button>Plans + pricing</button><button hidden style="display:none">✕</button>
    <button aria-label="Forward"><svg width="16" height="16"><path d="M1 8h14"/></svg></button>
    <div style="position:absolute;left:-5000px;font-weight:300">Off screen</div>
  </div>`;
  try {
    await withServer({'/':fixture}, async url => {
      const renders = await measureUrl({url, widths:[390,1440], themes:['light'], browser, screenshots:false});
      const page = await browser.newPage();
      await page.goto(url);
      for (const {width,typography,surfaces,copy} of renders) {
        assert.deepEqual(typography.weightsUsed,width===390?[400,545,600]:[400,545,575,600]);
        assert.equal(typography.distinctWeightsCount,typography.weightsUsed.length);
        await page.setViewportSize({width,height:800});
        const audit = await page.evaluate(collectSystemAudit);
        assert.deepEqual(audit.fontWeights.map(w=>Number(w.value)).sort((a,b)=>a-b),typography.weightsUsed);
        assert.equal(typography.distinctSizesCount,audit.fontSizes.length);
        assert.equal(copy.subtitleDashCount,1);
        assert.equal(copy.glyphIconCount,6);
        assert.equal(surfaces.textRuleCount,2);
        assert.equal(surfaces.sectionRuleCount,4);
      }
      await page.close();
    });
  } finally { await browser.close(); }
});

test('a page and the product it shows each keep their own scale', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const browser = await (mod.chromium || mod.default?.chromium).launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  try {
    await withServer({'/':`<style>body{font:18px sans-serif}h1{font-size:60px}</style><h1>Know before you go</h1><p>One line.</p>
      <div class="frame" style="font-size:13px"><h2 style="font-size:17px">Today</h2><p>First</p><p style="font-size:12px">Second</p></div>`}, async url => {
      const [render] = await measureUrl({url, widths:[1440], themes:['light'], browser, screenshots:false});
      assert.equal(render.typography.distinctSizesCount, 3);
    });
  } finally { await browser.close(); }
});

test('type checks distinguish interface families from fallback chains, hidden content and code', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  try {
    await withServer({'/':`<style>body{font:16px "Label, Regular", Arial, sans-serif}
      @media(min-width:700px){p{font-family:serif}}</style>
      <p>Welcome</p><span style="font-size:11px">3 requests</span>
      <input value="test" style="font:inherit">
      <code style="font:10px monospace">snippet</code>
      <span hidden style="font:10px Helvetica">hidden</span>`},async url=>{
        const renders=await measureUrl({url,widths:[390,1440],themes:['light'],browser,screenshots:false});
        assert.equal(renders.length,2);
        for(const {width,typography} of renders){
          assert.equal(typography.interfaceFamilyCount,width===390?1:2);
          assert.equal(typography.smallTextCount,1);
          assert.equal(typography.distinctSizesCount,3);
        }
      });
  } finally { await browser.close(); }
});

async function withServer(routes, fn) {
  const server = createServer((req, res) => {
    const html = routes[req.url] ?? routes['/'];
    if (!html) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
    res.end(html);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(base);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

const SLOP_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, system-ui, sans-serif; font-size: 16px; background: #ffffff; color: #111827; }
  .hero { background: linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%); color: #ffffff; padding: 64px 32px; text-align: center; }
  .eyebrow { display: inline-block; padding: 4px 12px; border-radius: 999px; background: rgba(255,255,255,0.2); font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; }
  h1 { font-size: 32px; line-height: 1.4; font-weight: 700; margin: 12px 0; }
  .faint-copy { color: #b8bcc4; background: #ffffff; padding: 12px; }
  .overlay-wrap { background: #141413; padding: 16px; }
  .overlay-translucent { background: rgba(255, 255, 255, 0.08); color: rgba(255, 255, 255, 0.25); padding: 12px; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 32px; }
  .card { border: 1px solid #e5e7eb; border-radius: 16px; padding: 20px; background: rgba(255,255,255,0.65); backdrop-filter: blur(12px); box-shadow: 0 12px 32px rgba(0,0,0,0.12); text-align: center; transition: transform 200ms ease; }
  .card:hover { transform: translateY(-6px); }
  .inner-card { border: 1px solid #d1d5db; border-radius: 10px; padding: 14px; background: #f9fafb; box-shadow: 0 4px 12px rgba(0,0,0,0.06); margin-top: 12px; }
  .icon-circle { width: 44px; height: 44px; border-radius: 50%; background: #e0e7ff; margin: 0 auto 12px; display: grid; place-items: center; }
  .btn-inert { display: inline-block; padding: 10px 18px; background: #2563eb; color: #fff; border-radius: 8px; }
  a:focus, button:focus { outline: none; }
</style>
</head>
<body>
  <section class="hero">
    <span class="eyebrow">Next-Gen Platform</span>
    <h1>Elevate your seamless workflow today</h1>
    <p>Supercharge and unlock all-in-one velocity crafted for modern teams.</p>
    <div class="btn btn-inert">Get Started</div>
  </section>
  <section>
    <p class="faint-copy">Low contrast gray body text that fails WCAG AA clearly.</p>
    <div class="overlay-wrap"><p class="overlay-translucent">Translucent text on composited dark surface fails WCAG AA.</p></div>
  </section>
  <section class="grid">
    <div class="card"><div class="icon-circle"><svg width="18" height="18"><circle cx="9" cy="9" r="6" fill="#6366f1"/></svg></div><h3>Fast</h3><p>Seamless automation.</p><div class="inner-card"><p>Nested card box</p></div></div>
    <div class="card"><div class="icon-circle"><svg width="18" height="18"><circle cx="9" cy="9" r="6" fill="#6366f1"/></svg></div><h3>Smart</h3><p>Transform your data.</p><div class="inner-card"><p>Nested card box</p></div></div>
    <div class="card"><div class="icon-circle"><svg width="18" height="18"><circle cx="9" cy="9" r="6" fill="#6366f1"/></svg></div><h3>Scale</h3><p>Unlock growth now.</p><div class="inner-card"><p>Nested card box</p></div></div>
  </section>
</body>
</html>`;

const STUDIO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  :root {
    --paper: #f4f3ed;
    --ink: #171717;
    --muted: #595853;
    --rule: rgba(23, 23, 23, 0.14);
    --accent: #c74025;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --paper: #141413;
      --ink: #f4f3ee;
      --muted: #a3a199;
      --rule: rgba(244, 243, 238, 0.14);
      --accent: #f07456;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--paper); color: var(--ink); font: 400 16px/1.55 Georgia, serif; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 20px 64px; border-bottom: 1px solid var(--rule); }
  nav { display: flex; gap: 24px; }
  a, button { color: inherit; text-decoration: none; transition: opacity 160ms ease; }
  a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
  main { padding: 96px 64px 128px; max-width: 1440px; margin: 0 auto; }
  h1 { font-size: 120px; line-height: 0.98; letter-spacing: -0.035em; font-weight: 400; margin: 0 0 32px; max-width: 14ch; }
  .lede { max-width: 52ch; color: var(--muted); font-size: 18px; margin: 0 0 40px; }
  .cta { display: inline-flex; align-items: center; height: 48px; padding: 0 24px; background: var(--ink); color: var(--paper); font: 500 15px/1 Georgia, serif; }
  .archive { margin-top: 96px; border-top: 1px solid var(--rule); }
  .row { display: grid; grid-template-columns: 120px 1fr 220px; gap: 24px; padding: 20px 0; border-bottom: 1px solid var(--rule); align-items: baseline; }
  .idx { font: 400 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; color: var(--muted); }
  .count { font: 400 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; color: var(--accent); text-align: right; }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }
</style>
</head>
<body>
  <header>
    <a href="#top" data-wordmark>Atelier Nord</a>
    <nav>
      <a href="#archive">Archive</a>
      <a href="#index">Index</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>
  <main id="top">
    <h1>Objects made in oak and stone.</h1>
    <p class="lede">Thirty commissioned tables and archival shelves built each year in our Lisbon workshop, numbered and delivered with timber provenance.</p>
    <a class="cta" href="#contact">Enquire about a piece</a>
    <section id="archive" class="archive" data-seenry-grid>
      <div class="row"><span class="idx">S001</span><span>Lowlyland Dining Table</span><span class="count">+4</span></div>
      <div class="row"><span class="idx">A002 SANDISK</span><span>Cork Reading Bench</span><span class="count">+6</span></div>
      <div class="row"><span class="idx">03</span><span>Archival Shelving Unit</span><span class="count">+2</span></div>
    </section>
  </main>
</body>
</html>`;

test('measure.mjs computes real WCAG contrast, keyboard reachability, hierarchy, and Studio Craft Telemetry', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  const dir = mkdtempSync(join(tmpdir(), 'seenry-measure-'));
  try {
    await withServer({'/slop': SLOP_HTML, '/studio': STUDIO_HTML}, async (base) => {
      // 1. Slop fixture MUST report real non-null contrastFailures, keyboard fail, distinct title, and all slop telemetry
      const [slop] = await measureUrl({url: `${base}/slop`, widths: [1440], themes: ['light'], dir, browser, screenshots: false});
      assert.equal(typeof slop.contrastFailures, 'number');
      assert.ok(slop.contrastFailures >= 2, `expected >= 2 contrast failures (light gray + composited translucent), got ${slop.contrastFailures}`);
      assert.equal(slop.keyboard, 'fail', 'inert .btn without native link/button must fail keyboard');
      assert.equal(slop.hierarchy, 'clear', 'a compact 32px title can lead 16px text despite unrelated faults');
      assert.equal(slop.typography.h1Size, 32);
      assert.equal(slop.typography.displayToBodyRatio, 2);
      assert.equal(slop.typography.isMonoscale, false);
      assert.equal(slop.color.usesDefaultBlue, true);
      assert.equal(slop.color.backgroundPolarity, 'light');
      assert.ok(slop.color.gradientCount >= 1);
      assert.ok(slop.surfaces.shadowCount >= 3);
      assert.ok(slop.surfaces.nestedCardDepth >= 2, `expected nestedCardDepth >= 2, got ${slop.surfaces.nestedCardDepth}`);
      assert.ok(slop.surfaces.glassmorphismCount >= 3);
      assert.ok(slop.layout.equalColumnCardGrids >= 1);
      assert.ok(slop.layout.eyebrowCount >= 1);
      assert.ok(slop.layout.iconCircleCount >= 3);
      assert.ok(slop.layout.hoverLiftCount >= 1);
      for (const word of ['Elevate', 'Seamless', 'Supercharge', 'Unlock', 'Transform', 'Next-gen', 'All-in-one', 'Crafted for modern teams']) {
        assert.ok(slop.copy.buzzwordHits.includes(word), `missing buzzword hit ${word}: ${JSON.stringify(slop.copy.buzzwordHits)}`);
      }
      assert.equal(slop.motion.respectsReducedMotion, false);

      // 2. Real Studio fixture in BOTH light & dark modes MUST pass contrast, keyboard, hierarchy, and clean telemetry
      const [studioLight, studioDark] = await measureUrl({
        url: `${base}/studio`,
        widths: [1440],
        themes: ['light', 'dark'],
        dir,
        browser,
        screenshots: false,
      });
      for (const [label, r, expectedPolarity] of [['light', studioLight, 'light'], ['dark', studioDark, 'dark']]) {
        assert.equal(r.contrastFailures, 0, `${label}: expected 0 contrast failures, got ${r.contrastFailures}`);
        assert.equal(r.keyboard, 'pass', `${label}: expected keyboard pass`);
        assert.equal(r.hierarchy, 'clear', `${label}: expected hierarchy clear`);
        assert.equal(r.overflow, 0, `${label}: expected 0 overflow`);
        assert.equal(r.color.backgroundPolarity, expectedPolarity);
        assert.equal(r.color.usesDefaultBlue, false);
        assert.equal(r.color.gradientCount, 0);
        assert.equal(r.surfaces.shadowCount, 0);
        assert.equal(r.surfaces.nestedCardDepth, 0);
        assert.equal(r.surfaces.glassmorphismCount, 0);
        assert.equal(r.layout.equalColumnCardGrids, 0);
        assert.equal(r.layout.eyebrowCount, 0);
        assert.equal(r.layout.iconCircleCount, 0);
        assert.equal(r.layout.hoverLiftCount, 0);
        assert.ok(r.layout.whitespaceEstimate >= 0.65, `${label}: expected generous whitespace >= 0.65, got ${r.layout.whitespaceEstimate}`);
        assert.deepEqual(r.copy.buzzwordHits, []);
        assert.equal(r.motion.respectsReducedMotion, true);
        assert.equal(r.typography.h1Size, 120);
        assert.ok(r.typography.displayToBodyRatio >= 6.5);
        assert.ok(r.typography.h1TrackingEm <= -0.025);
        assert.ok(r.typography.bodyMeasureCh <= 65);
      }
    });
  } finally {
    await browser.close();
  }
});

test('a scrollbar that takes width does not hide overflow or turn a flush image into an inset one', {skip}, async () => {
  // The styled scrollbar takes space on every system, also where the default one floats over the page.
  const page = (extra) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>Edge</title><style>
    ::-webkit-scrollbar { width: 15px; background: #ddd } ::-webkit-scrollbar-thumb { background: #888 }
    body { margin: 0; font: 400 17px/1.6 system-ui; min-height: 2400px } h1 { font-size: 88px; line-height: 1; margin: 0 }
    .hero { display: grid; grid-template-columns: 43% 57%; min-height: 760px } .hero img { width: 100%; height: 760px; object-fit: cover; display: block }
    ${extra}</style><main><section class="hero"><div><h1>Edge to edge</h1><p>One picture reaches the side of the page.</p><a href="#more">Look closer</a></div>
    <img alt="A plain field" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='800'%3E%3Crect width='900' height='800' fill='%23738'/%3E%3C/svg%3E"></section>
    <section id="more"><h2>More</h2><p class="wide">Text</p></section></main></html>`;
  await withServer({'/flush': page(''), '/wide': page('.wide { width: calc(100% + 10px) }')}, async (base) => {
    const [flush] = await measureUrl({url: `${base}/flush`, widths: [1440], themes: ['light'], screenshots: false, playwright, archetype: 'landing'});
    assert.equal(flush.overflow, 0);
    assert.ok(flush.hero.heroBleedRatio >= 0.85, `the image touches the page edge, got ${flush.hero.heroBleedRatio}`);
    const [wide] = await measureUrl({url: `${base}/wide`, widths: [1440], themes: ['light'], screenshots: false, playwright, archetype: 'landing'});
    assert.equal(wide.overflow, 10);
  });
});

test('measure.mjs rejects non-localhost URLs', async () => {
  await assert.rejects(
    () => measureUrl({url: 'https://example.com/', widths: [1440], screenshots: false}),
    /local development URL/i,
  );
});

test('CSS paint order: background-color under gradient/photo never masks invisible gradient text or photo backgrounds', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  const dir = mkdtempSync(join(tmpdir(), 'seenry-measure-paint-'));
  const gradHtml = `<!doctype html><html lang="en"><body style="margin:0;background:#fff;color:#111;font:400 16px/1.5 Georgia,serif">
    <section style="background-color:#000000;background-image:linear-gradient(135deg,#ffffff 0%,#f5f5f5 100%);color:#ffffff;padding:64px">
      <h1 style="font-size:64px;margin:0">Invisible white heading on white gradient</h1>
      <p>Invisible white copy over a white gradient whose dark fallback background-color sits underneath.</p>
    </section>
  </body></html>`;
  const photoBgHtml = `<!doctype html><html lang="en"><body style="margin:0;background:#fff;color:#111;font:400 16px/1.5 Georgia,serif">
    <section style="background-color:#ffffff;background-image:url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');color:#ffffff;padding:64px">
      <h1 style="font-size:64px;margin:0">White heading over photo background</h1>
    </section>
  </body></html>`;
  try {
    await withServer({'/grad': gradHtml, '/photo': photoBgHtml}, async (base) => {
      const [grad] = await measureUrl({url: `${base}/grad`, widths: [1440], themes: ['light'], dir, browser, screenshots: false});
      assert.ok(grad.contrastFailures >= 2, `white text on white gradient over #000 fallback must fail contrast, got ${grad.contrastFailures}`);

      const [photo] = await measureUrl({url: `${base}/photo`, widths: [1440], themes: ['light'], dir, browser, screenshots: false});
      assert.equal(photo.contrastFailures, 0, `photo-backed text must stay imageBacked instead of comparing against fallback background-color, got ${photo.contrastFailures}`);
    });
  } finally {
    await browser.close();
  }
});

test('dark pass activates :root[data-theme="dark"] in both measure.mjs and review_board.mjs', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  const dir = mkdtempSync(join(tmpdir(), 'seenry-measure-theme-'));
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
    :root { --bg: #ffffff; --fg: #111111; }
    :root[data-theme="dark"] { --bg: #141413; --fg: #262624; }
    body { margin: 0; background: var(--bg); color: var(--fg); font: 400 16px/1.5 Georgia, serif; padding: 64px; }
    h1 { font-size: 64px; line-height: 1.05; margin: 0 0 16px; font-weight: 400; }
    a { color: var(--fg); transition: opacity 150ms ease; }
    a:active { opacity: 0.7; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>Theme polarity test</h1>
    <p>Readable in light mode, unreadable dark ink on dark obsidian when data-theme="dark" activates.</p>
    <a href="#top">Continue</a>
  </body></html>`;
  try {
    await withServer({'/theme': html}, async (base) => {
      const [light, dark] = await measureUrl({url: `${base}/theme`, widths: [1440], themes: ['light', 'dark'], dir, browser, screenshots: false});
      assert.equal(light.color.backgroundPolarity, 'light');
      assert.equal(light.contrastFailures, 0);
      assert.equal(dark.color.backgroundPolarity, 'dark', 'dark pass must activate :root[data-theme="dark"]');
      assert.ok(dark.contrastFailures >= 2, `dark pass must catch #262624 on #141413 contrast failures, got ${dark.contrastFailures}`);
    });
  } finally {
    await browser.close();
  }

  // Also verify review_board.mjs activates [data-theme="dark"] automatically and blocks dark contrast failures
  const file = join(dir, 'theme.html');
  const outDir = join(dir, 'review');
  writeFileSync(file, html);
  const res = spawnSync(
    process.execPath,
    [resolve('skills/seenry/scripts/review_board.mjs'), file, '--out', outDir, '--widths', '1440', '--playwright', playwright],
    {encoding: 'utf8', timeout: 60000},
  );
  assert.equal(res.status, 0, res.stderr || res.stdout);
  const board = JSON.parse(readFileSync(join(outDir, 'board.json'), 'utf8'));
  assert.equal(board.darkWidths['1440'].telemetry.color.backgroundPolarity, 'dark');
  assert.ok(board.darkWidths['1440'].findings.faint.length >= 2, JSON.stringify(board.darkWidths['1440'].findings));
  assert.match(res.stdout, /1440px \(dark\)/);
});

test('v4.2 quiet-luxury checks catch heavy 700/800 UI, 2px #141517 borders, 0.20a bordered row buttons, row washes & card blur shadows — while whisper-clean ElevenLabs/Metalab/Pentagram pass with 0 v4.2 blockers', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  const dir = mkdtempSync(join(tmpdir(), 'seenry-measure-v42-'));

  const V42_SLOP_DASH = `<!doctype html><html lang="en" data-seenry-archetype="dashboard"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, sans-serif; font-size: 14px; background: #f6f7f8; color: #111; padding: 24px; }
    h1 { font-size: 24px; font-weight: 800; margin: 0 0 16px; }
    .kpis { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 16px; }
    .kpi-card { background: #bbf7d0; border: 2px solid #141517; padding: 16px; border-radius: 0; box-shadow: 0 12px 32px rgba(0,0,0,0.14); }
    .kpi { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .panel { background: #fff; border: 1px solid #9ca3af; padding: 16px; border-radius: 8px; box-shadow: 0 12px 32px rgba(0,0,0,0.12); }
    table { width: 100%; border-collapse: collapse; }
    th { font-weight: 600; text-align: left; padding: 8px; }
    td { padding: 10px 8px; border-bottom: 1px solid #9ca3af; }
    tr.alert { background: #fecaca; }
    .row-btn { background: #fff; border: 1px solid #9ca3af; padding: 4px 10px; font-weight: 600; color: #111; border-radius: 4px; transition: opacity 120ms; }
    .row-btn:active { transform: scale(0.97); }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>Meridian Treasury</h1>
    <div class="kpis">
      <div class="kpi-card"><div class="kpi">$4,820,100</div></div>
      <div class="kpi-card"><div class="kpi">$1,210,000</div></div>
    </div>
    <div class="panel"><table>
      <thead><tr><th>Beneficiary</th><th>Amount</th><th>Action</th></tr></thead>
      <tbody>
        <tr class="alert"><td>Acme Ltd</td><td>$12,000</td><td><button class="row-btn">Approve</button></td></tr>
        <tr class="alert"><td>Beta GmbH</td><td>$18,500</td><td><button class="row-btn">Approve</button></td></tr>
        <tr><td>Gamma Inc</td><td>$9,400</td><td><button class="row-btn">Approve</button></td></tr>
        <tr><td>Delta SAS</td><td>$4,200</td><td><button class="row-btn">Approve</button></td></tr>
        <tr><td>Epsilon Co</td><td>$6,800</td><td><button class="row-btn">Approve</button></td></tr>
      </tbody>
    </table></div>
  </body></html>`;

  const ELEVEN_CLEAN_DASH = `<!doctype html><html lang="en" data-seenry-archetype="dashboard"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Georgia, serif; font-size: 14px; background: #fafafa; color: #09090b; padding: 24px; }
    h1 { font-size: 24px; font-weight: 500; letter-spacing: -0.02em; margin: 0 0 16px; }
    .panel { background: #fff; border: 1px solid rgba(0,0,0,0.07); border-radius: 12px; padding: 20px; }
    .kpi { font-size: 28px; font-weight: 500; font-variant-numeric: tabular-nums; letter-spacing: -0.025em; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; }
    th { font-weight: 400; color: #6b7280; text-align: left; padding: 8px; }
    td { font-weight: 400; padding: 12px 8px; border-bottom: 1px solid rgba(0,0,0,0.05); }
    .dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #dc2626; margin-right: 6px; vertical-align: middle; }
    .row-btn { background: transparent; border: 1px solid transparent; padding: 4px 10px; font-weight: 500; color: #52525b; border-radius: 6px; transition: background-color 120ms, color 120ms; }
    .row-btn:focus-visible { outline: 2px solid #09090b; outline-offset: 2px; }
    .row-btn:active { transform: scale(0.97); }
    .primary-btn { height: 36px; padding: 0 14px; border-radius: 8px; background: #fff; color: #09090b; font-weight: 500; border: 1px solid transparent; box-shadow: 0 0 0 1px rgba(0,0,0,0.06), 0 1px 1px rgba(0,0,0,0.03); transition: background-color 120ms; }
    .primary-btn:focus-visible { outline: 2px solid #09090b; outline-offset: 2px; }
    .primary-btn:active { transform: scale(0.97); }
    .popover { position: fixed; right: 24px; bottom: 24px; z-index: 40; width: 200px; height: 80px; background: #fff; border-radius: 10px; box-shadow: 0 0 0 1px rgba(0,0,0,0.06), 0 12px 32px -8px rgba(0,0,0,0.10); padding: 12px; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>Treasury</h1>
    <div class="panel">
      <div class="kpi">$4,820,100</div>
      <table>
        <thead><tr><th>Beneficiary</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          <tr><td>Acme Ltd</td><td><span class="dot" data-seenry-dot></span>Review</td><td><button class="row-btn">Inspect</button></td></tr>
          <tr><td>Beta GmbH</td><td>Settled</td><td><button class="row-btn">Inspect</button></td></tr>
        </tbody>
      </table>
      <button class="primary-btn">New transfer</button>
    </div>
    <div class="popover" data-floating>Floating menu</div>
  </body></html>`;

  const METALAB_CLEAN_STUDIO = `<!doctype html><html lang="en" data-seenry-archetype="studio"><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Georgia, serif; font-size: 16px; background: #000000; color: #ffffff; padding: 64px; }
    h1 { font-size: 88px; font-weight: 400; line-height: 1.02; letter-spacing: -0.03em; margin: 0 0 24px; }
    p { color: #cac5ca; max-width: 52ch; line-height: 1.45; }
    .cta { display: inline-flex; align-items: center; height: 48px; padding: 0 20px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.12); color: #fff; text-decoration: none; font-weight: 400; transition: opacity 120ms; }
    .cta:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
    .cta:active { transform: scale(0.97); }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>We make interfaces.</h1>
    <p>Quiet software engineered for clarity across desktop, web, and mobile platforms since 2006.</p>
    <a class="cta" href="#work">Selected work</a>
  </body></html>`;

  try {
    await withServer({'/slop42': V42_SLOP_DASH, '/eleven': ELEVEN_CLEAN_DASH, '/metalab': METALAB_CLEAN_STUDIO}, async (base) => {
      const [slop] = await measureUrl({url: `${base}/slop42`, widths: [1440], themes: ['light'], dir, browser, screenshots: false, app: true});
      assert.equal(slop.typography.heavyHeadingWeight, 800);
      assert.equal(slop.typography.kpiWeight, 700);
      assert.ok(slop.typography.uiLabelWeight >= 600);
      assert.ok(slop.typography.heavyBoldElementRatio > 0.08, `expected bold ratio > 0.08, got ${slop.typography.heavyBoldElementRatio}`);
      assert.ok(slop.surfaces.thickBorderCount >= 2, `expected thickBorderCount >= 2, got ${slop.surfaces.thickBorderCount}`);
      assert.ok(slop.surfaces.harshBorderCount >= 3, `expected harshBorderCount >= 3, got ${slop.surfaces.harshBorderCount}`);
      assert.ok(slop.surfaces.cardDropShadowCount >= 2, `expected cardDropShadowCount >= 2, got ${slop.surfaces.cardDropShadowCount}`);
      assert.ok(slop.surfaces.dropShadowBlurSum > 24, `expected dropShadowBlurSum > 24, got ${slop.surfaces.dropShadowBlurSum}`);
      assert.equal(slop.surfaces.microRingOnly, false);
      assert.equal(slop.surfaces.borderedRowButtonCount, 5);
      assert.ok(slop.surfaces.rowWashCount >= 2, `expected rowWashCount >= 2, got ${slop.surfaces.rowWashCount}`);

      const [eleven] = await measureUrl({url: `${base}/eleven`, widths: [1440], themes: ['light'], dir, browser, screenshots: false, app: true});
      assert.equal(eleven.typography.heavyHeadingWeight, 500);
      assert.equal(eleven.typography.kpiWeight, 500);
      assert.equal(eleven.typography.uiLabelWeight, 500);
      assert.equal(eleven.typography.heavyBoldElementRatio, 0);
      assert.equal(eleven.surfaces.thickBorderCount, 0);
      assert.equal(eleven.surfaces.harshBorderCount, 0);
      assert.equal(eleven.surfaces.cardDropShadowCount, 0, 'floating popover must be excluded from in-flow card shadows');
      assert.ok(eleven.surfaces.dropShadowBlurSum <= 2, `micro-ring 1px floor sheen should keep blur sum <= 2, got ${eleven.surfaces.dropShadowBlurSum}`);
      assert.equal(eleven.surfaces.microRingOnly, true);
      assert.equal(eleven.surfaces.borderedRowButtonCount, 0);
      assert.equal(eleven.surfaces.rowWashCount, 0);

      const [metalab] = await measureUrl({url: `${base}/metalab`, widths: [1440], themes: ['dark'], dir, browser, screenshots: false});
      assert.equal(metalab.typography.heavyHeadingWeight, 400);
      assert.equal(metalab.typography.heavyBoldElementRatio, 0);
      assert.equal(metalab.surfaces.thickBorderCount, 0);
      assert.equal(metalab.surfaces.harshBorderCount, 0);
      assert.equal(metalab.surfaces.cardDropShadowCount, 0);
      assert.equal(metalab.surfaces.microRingOnly, true);
    });
  } finally {
    await browser.close();
  }

  // Verify review_board.mjs enforces ALL 5 v4.2 codes in --app mode (NOT skipped by appSkip!)
  const slopFile = join(dir, 'slop42.html');
  const slopOut = join(dir, 'review-slop42');
  writeFileSync(slopFile, V42_SLOP_DASH);
  const resSlop = spawnSync(process.execPath, [resolve('skills/seenry/scripts/review_board.mjs'), slopFile, '--out', slopOut, '--widths', '1440', '--app', '--playwright', playwright], {encoding: 'utf8', timeout: 60000});
  assert.equal(resSlop.status, 0, resSlop.stderr || resSlop.stdout);
  const boardSlop = JSON.parse(readFileSync(join(slopOut, 'board.json'), 'utf8'));
  for (const code of ['HEAVY_BOLD_SLOP', 'HARSH_BORDER_SLOP', 'DROP_SHADOW_SLOP', 'BORDERED_ACTION_SPAM', 'ROW_WASH_SLOP']) {
    assert.ok(boardSlop.antiSlopCodes.includes(code), `review_board --app must flag ${code}, got ${JSON.stringify(boardSlop.antiSlopCodes)}`);
  }

  // Clean ElevenLabs fixture in --app mode has ZERO v4.2 anti-slop codes
  const cleanFile = join(dir, 'eleven.html');
  const cleanOut = join(dir, 'review-eleven');
  writeFileSync(cleanFile, ELEVEN_CLEAN_DASH);
  const resClean = spawnSync(process.execPath, [resolve('skills/seenry/scripts/review_board.mjs'), cleanFile, '--out', cleanOut, '--widths', '1440', '--app', '--playwright', playwright], {encoding: 'utf8', timeout: 60000});
  assert.equal(resClean.status, 0, resClean.stderr || resClean.stdout);
  const boardClean = JSON.parse(readFileSync(join(cleanOut, 'board.json'), 'utf8'));
  for (const code of ['HEAVY_BOLD_SLOP', 'HARSH_BORDER_SLOP', 'DROP_SHADOW_SLOP', 'BORDERED_ACTION_SPAM', 'ROW_WASH_SLOP']) {
    assert.ok(!boardClean.antiSlopCodes.includes(code), `clean ElevenLabs fixture must NOT flag ${code}, got ${JSON.stringify(boardClean.antiSlopCodes)}`);
  }
});

test('measureUrl verifies the intended result separately at each width and leaves gaps explicit', {skip}, async () => {
  const markup = '<a href="#ok">Read</a><a href="#lost">More</a><a href="#">Go</a><a href="#top">Top</a><a hidden href="#hidden">Hidden</a><div id="ok"></div>'+
    '<img src="/broken.png" width="100" height="70" alt="Cover">'+
    '<button onclick="document.querySelector(\'output\').textContent=innerWidth<500?\'Wrong selection\':\'Monthly plan\'">Monthly</button><output>Annual plan</output>';
  const label = expected => ({selector:'output', property:'text', expected});
  const task = {controls:['plan'], cases:[{id:'billing', control:'plan', actions:[{type:'click', selector:'button'}], before:[label('Annual plan')], after:[label('Monthly plan')]}]};
  const recovery = {...task,cases:[{...task.cases[0],before:[label('Missing fixture')]}]};
  await withServer({'/billing':markup}, async base => {
    const data = await measureUrl({url:base+'/billing', widths:[390,1440], playwright, screenshots:false, outcomes:{task,recovery}});
    assert.deepEqual(data.map(r=>r.task),['fail','pass']);
    for(const r of data){
      assert.equal(r.recovery,'unchecked');
      assert.equal(r.media,'fail');
      assert.equal(r.unresolvedLinks,2);
      assert.doesNotMatch(JSON.stringify([r.task,r.recovery,r.media]),/Monthly|Wrong selection|Missing fixture/);
    }
  });
});

function componentCSS(selector) {
  const guide = readFileSync(new URL('../skills/seenry-craft/references/components.md', import.meta.url), 'utf8');
  const css = [...guide.matchAll(/```css\s+([\s\S]*?)```/g)].map(m => m[1]).find(s => s.includes(selector));
  assert.ok(css, 'Missing example for ' + selector);
  return css;
}

test('published choice rows move one focus cue with the arrow keys and retain the checked state', {skip}, async () => {
  const css = componentCSS('.choice-row');
  const {chromium} = await loadPlaywright(playwright);
  const browser = await chromium.launch({executablePath: process.env.SEENRY_CHROME_PATH});
  try {
    const page = await browser.newPage();
    for (const forcedColors of ['none', 'active']) {
      await page.emulateMedia({forcedColors});
      await page.setContent(`<style>input:focus-visible {outline:2px solid red} ${css}</style>
        <label class="choice-row"><input type="radio" name="size" checked>Small</label>
        <label class="choice-row"><input type="radio" name="size">Large</label><button>Continue</button>`);
      const outlines = () => page.locator('label, input').evaluateAll(nodes =>
        nodes.map(el => getComputedStyle(el).outlineStyle !== 'none'));
      const rows = page.locator('input');
      await rows.first().click();
      assert.deepEqual(await outlines(), [true, false, false, false]);
      await page.keyboard.press('ArrowRight');
      assert.deepEqual(await outlines(), [false, false, true, false]);
      await page.keyboard.press('Tab');
      assert.deepEqual(await outlines(), [false, false, false, false]);
      assert.equal(await rows.last().isChecked(), true);
    }
  } finally { await browser.close(); }
});

test('published field CSS keeps one stable focus cue on invalid fields and in forced colors', {skip}, async () => {
  const css = componentCSS('.field-control:focus-visible');
  const {chromium} = await loadPlaywright(playwright);
  const browser = await chromium.launch({executablePath: process.env.SEENRY_CHROME_PATH});
  try {
    const page = await browser.newPage();
    for (const forcedColors of ['none', 'active']) {
      await page.emulateMedia({forcedColors});
      await page.setContent(`<style>input {box-shadow:0 0 0 1px gray} ${css}</style>
        <label>Email <input class="field-control" type="email" aria-invalid="true" aria-describedby="error"></label>
        <span id="error">Enter your email address</span>`);
      const field = page.locator('input');
      const before = await field.boundingBox();
      await page.keyboard.press('Tab');
      assert.equal(await field.evaluate(el => el.matches(':focus-visible')), true);
      assert.deepEqual(await field.boundingBox(), before);
      await page.keyboard.press('Shift+Tab');
      const report = await probeKeyboard(page);
      assert.equal(report.visibleFocusCount, 1);
      if (forcedColors === 'none') assert.equal(report.layeredFocusCount, 0);
    }
  } finally { await browser.close(); }
});

test('keyboard follows styled labels to native controls and requires a visible focus cue', {skip}, async () => {
  const {chromium} = await loadPlaywright(playwright);
  const browser = await chromium.launch({executablePath: process.env.SEENRY_CHROME_PATH});
  try {
    const page = await browser.newPage();
    const inspect = async (control, css = '') => {
      await page.setContent(`<style>label {position:relative;display:inline-flex;padding:8px}
        select {position:absolute;inset:0;width:100%;height:100%;opacity:0} ${css}</style>
        <label class="btn">Sort queue ${control}</label>`);
      const {inertActions} = await page.evaluate(collectStudioTelemetry, {});
      return {inertActions, ...await probeKeyboard(page)};
    };
    const select = '<select><option>Due first</option><option>Newest</option></select>';
    const ring = 'label:focus-within {outline:2px solid teal}';
    const proxy = await inspect(select, ring);
    assert.equal(proxy.inertActions, 0);
    assert.equal(proxy.status, 'pass');
    assert.equal(proxy.interactiveCount, 1);
    assert.equal(proxy.reachableCount, 1);
    assert.equal(proxy.visibleFocusCount, 1);
    for (const css of ['', 'label {outline:2px solid teal}', 'label:focus-within {outline:2px solid transparent}']) {
      const missing = await inspect(select, css);
      assert.equal(missing.status, 'fail');
      assert.equal(missing.visibleFocusCount, 0);
    }
    for (const control of ['', '<select disabled></select>', '<select tabindex="-1"></select>',
      '<select hidden></select>', '<select inert></select>', '<input type="hidden">']) {
      const inert = await inspect(control, ring);
      assert.equal(inert.inertActions, 1, control);
      assert.equal(inert.status, 'fail', control);
    }
  } finally { await browser.close(); }
});

test('keyboard distinguishes a single wrapper focus cue from multiple field strokes and static elevation', {skip}, async () => {
  const {chromium} = await loadPlaywright(playwright);
  const browser = await chromium.launch({executablePath: process.env.SEENRY_CHROME_PATH});
  try {
    const page = await browser.newPage();
    const fixture = async css => {
      await page.setContent(`<style>label {display:inline-flex;padding:8px} input {border:0;outline:none} ${css}</style>
        <label><input type="email" value="private@invalid.example"></label>`);
      const report = await probeKeyboard(page);
      assert.doesNotMatch(JSON.stringify(report), /private@|rgb\(|<input/);
      return report;
    };
    const wrapper = 'label:focus-within {outline:2px solid teal;outline-offset:-2px}';
    const field = 'input:focus {outline:2px solid teal;outline-offset:3px}';
    const single = await fixture(wrapper);
    assert.equal(single.visibleFocusCount, 1);
    assert.equal(single.layeredFocusCount, 0);
    assert.equal((await fixture(wrapper + field)).layeredFocusCount, 1);
    assert.equal((await fixture(field + 'label {border:1px solid gray}')).layeredFocusCount, 1);
    assert.equal((await fixture(field + 'input {border:1px solid gray}')).layeredFocusCount, 1);
    assert.equal((await fixture(field + 'input {box-shadow:0 0 0 1px coral}')).layeredFocusCount, 1);
    assert.equal((await fixture(field + 'input {border:1px solid transparent; box-shadow:0 0 6px 2px coral}')).layeredFocusCount, 0);
    assert.equal((await fixture('input {box-shadow:0 2px 8px gray}')).visibleFocusCount, 0);
    await page.emulateMedia({forcedColors:'active'});
    const forced = await fixture(wrapper);
    assert.equal(forced.layeredFocusCount, undefined);
    assert.equal(forced.visibleFocusCount, 1);
  } finally {
    await browser.close();
  }
});

test('a working filter can still move adjacent controls or stack dialogs on a phone', {skip}, async () => {
  const markup = `<style>
      @media (max-width: 500px) { [aria-pressed=true] { padding-inline: 30px } }
      @media (min-width: 501px) { [aria-pressed=true] { transform: scale(.92) } }
    </style>
    <div role="group">
      <button aria-pressed="true">All</button>
      <button aria-pressed="false" id="low">Low</button>
    </div>
    <output>All pieces</output>
    <dialog id="detail"><button id="edit">Adjust</button></dialog>
    <dialog id="counter">Edit count<label style="display:inline-flex;border:1px solid gray;padding:8px">
      <input autofocus style="border:0;outline:none" value="Private input">
    </label></dialog>
    <style>
      label:focus-within {outline:2px solid green;outline-offset:-2px;border-color:transparent!important}
      @media (max-width:500px) {label:focus-within {outline-offset:2px;border-color:gray!important}}
    </style>
    <div hidden role="dialog" aria-modal="true">Hidden</div>
    <script>
      low.onclick = () => {
        low.previousElementSibling.setAttribute('aria-pressed','false');
        low.setAttribute('aria-pressed','true');
        document.querySelector('output').textContent='Low stock';
        detail.showModal();
      };
      edit.onclick = () => {
        if (innerWidth > 500) detail.close();
        counter.showModal();
      };
    </script>`;
  const label = expected => ({selector:'output', property:'text', expected});
  const task = {controls:['stock'], cases:[{
    id:'change stock', control:'stock', before:[label('All pieces')], after:[label('Low stock')],
    actions:[{type:'click',selector:'#low'},{type:'click',selector:'#edit'}]
  }]};
  await withServer({'/inventory':markup}, async base => {
    const data = await measureUrl({url:base+'/inventory', widths:[390,1440], playwright, screenshots:false, outcomes:{task}});
    assert.deepEqual(data.map(r=>r.task), ['pass','pass']);
    assert.deepEqual(data.map(r=>r.interactivity), [
      {selectionShiftCount:1,maxOpenDialogs:2,layeredFocusCount:1,enlargedTask:"pass"},
      {selectionShiftCount:0,maxOpenDialogs:1,dialogStepCount:1,layeredFocusCount:0}
    ]);
    assert.doesNotMatch(JSON.stringify(data), /Private input/);
    const [probe] = await measureUrl({url:base+'/inventory', widths:[1440], playwright, screenshots:false, probe:true, archetype:'landing'});
    assert.equal(probe.interactivity.selectionShiftCount,0);
    assert.equal(probe.interactivity.maxOpenDialogs,1);
    assert.equal(probe.task,'unchecked');
  });
});

test('self-changes and unchanged assertions cannot prove an outcome',()=>{
  const scenario=(selector,property,name,actual)=>{
    const reading={selector,property,name,actual,passed:true};
    return {status:'passed',cases:[{status:'passed',actions:[{action:{type:'click',selector:'#monthly'}}],before:[{...reading,actual:'year'}],after:[reading]}]};
  };
  assert.equal(outcomeStatus(scenario('#monthly','text',undefined,'month')),'unchecked');
  assert.equal(outcomeStatus(scenario('#tab','attribute','aria-pressed','month')),'unchecked');
  assert.equal(outcomeStatus(scenario('#total','text',undefined,'year')),'unchecked');
  assert.equal(outcomeStatus(scenario('#panel','textCollisions',undefined,0)),'unchecked');
  assert.equal(outcomeStatus(scenario('#continue','attribute','href','month')),'pass');
});

test('ordered sequence outcomes compare equal arrays and the same selected order',()=>{
  const reading={selector:'#grid',property:'attributeSequence',name:'data-id',children:':scope > .slot',order:'row-major',actual:['A','B'],passed:true};
  const scenario=(before,after)=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'click',selector:'#arrange'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(scenario(reading,{...reading,actual:['A','B']})),'unchecked');
  assert.equal(outcomeStatus(scenario(reading,{...reading,actual:['B','A']})),'pass');
  assert.equal(outcomeStatus(scenario(reading,{...reading,actual:['B','A'],order:'dom'})),'unchecked');
  assert.equal(outcomeStatus(scenario(reading,{...reading,actual:['B','A'],children:'.other'})),'unchecked');
});

test('rectangle geometry outcomes compare values rather than object identity',()=>{
  const reading={selector:'#mark',property:'svgRectBounds',actual:{x:8,y:1,width:24,height:4,withinViewport:true},passed:true};
  const scenario=actual=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#assign'}}],before:[reading],after:[{...reading,actual}]}]});
  assert.equal(outcomeStatus(scenario({...reading.actual})),'unchecked');
  assert.equal(outcomeStatus(scenario({...reading.actual,x:6})),'pass');
  assert.equal(outcomeStatus(scenario({...reading.actual,withinViewport:false})),'pass');
  const paintScenario=(before,after)=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#assign'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(paintScenario(reading,{...reading,paint:'fill',actual:{...reading.actual,x:6}})),'pass');
  assert.equal(outcomeStatus(paintScenario(reading,{...reading,paint:'stroke',actual:{...reading.actual,x:6}})),'unchecked');
  assert.equal(outcomeStatus(paintScenario({...reading,paint:'stroke'},{...reading,paint:'stroke',actual:{...reading.actual,x:6}})),'pass');
});

test('directed line geometry compares angle and containment with cyclic precision',()=>{
  const reading={selector:'#ray',property:'svgLineDirection',actual:{degrees:359.999,withinViewport:true},passed:true};
  const scenario=actual=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[reading],after:[{...reading,actual}]}]});
  assert.equal(outcomeStatus(scenario({degrees:0,withinViewport:true})),'unchecked');
  assert.equal(outcomeStatus(scenario({degrees:.004,withinViewport:true})),'pass');
  assert.equal(outcomeStatus(scenario({degrees:359.999,withinViewport:false})),'pass');
});

test('directed line endpoints compare actual coordinates independently of unchanged direction',()=>{
  const reading={selector:'#measure',property:'svgLineEndpoints',actual:{startX:20,startY:10,endX:20,endY:50,withinViewport:true},passed:true};
  const scenario=actual=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[reading],after:[{...reading,actual}]}]});
  assert.equal(outcomeStatus(scenario({...reading.actual})),'unchecked');
  assert.equal(outcomeStatus(scenario({...reading.actual,startX:20.001,endX:20.001})),'unchecked');
  assert.equal(outcomeStatus(scenario({...reading.actual,startX:28,endX:28})),'pass');
  assert.equal(outcomeStatus(scenario({...reading.actual,startY:50,endY:10})),'pass');
  assert.equal(outcomeStatus(scenario({...reading.actual,withinViewport:false})),'pass');
});

test('SVG annotation containment can fail but cannot alone prove a changed task outcome',()=>{
  const before={selector:'#annotation',property:'svgTextBounds',actual:{x:20,y:10,width:60,height:15,withinViewport:true},passed:true};
  const after={...before,actual:{...before.actual,x:170,withinViewport:false},expected:{withinViewport:false}};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const previous={selector:'#caption',property:'text',actual:'Surface',passed:true};
  scenario.cases[0].before.push(previous);scenario.cases[0].after.push({...previous,actual:'Cross-section'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...after,expected:{withinViewport:true},passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});

test('SVG annotation clearance is a layout guard and requires a separate changed outcome',()=>{
  const before={selector:'#driver',property:'svgTextSeparated',against:'#driven',minGapPx:2,actual:true,gapPx:20,passed:true};
  const after={...before,actual:false,expected:false,gapPx:0};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  scenario.cases[0].after[0]={...before,gapPx:4};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const caption={selector:'#caption',property:'text',actual:'24 teeth',passed:true};
  scenario.cases[0].before.push(caption);scenario.cases[0].after.push({...caption,actual:'12 teeth'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...after,expected:true,passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});

test('track mark outcomes compare physical fractions with measured span and the same axis and track',()=>{
  const reading={selector:'#mark',property:'trackMarkPosition',against:'#track',axis:'x',actual:{fraction:.25,trackSpanPx:100,withinTrack:true},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[reading],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...reading,actual:{fraction:.25,trackSpanPx:400,withinTrack:true}})),'unchecked');
  assert.equal(outcomeStatus(scenario({...reading,actual:{fraction:.254,trackSpanPx:400,withinTrack:true}})),'unchecked');
  const after={...reading,actual:{fraction:.75,trackSpanPx:400,withinTrack:true}};
  assert.equal(outcomeStatus(scenario(after)),'pass');
  assert.equal(outcomeStatus(scenario({...after,against:'#other'})),'unchecked');
  assert.equal(outcomeStatus(scenario({...after,axis:'y'})),'unchecked');
});

test('text range advance compares normalized actual shaping and both measured font sizes',()=>{
  const reading={selector:'#pair',property:'textRangeAdvance',actual:{widthPx:99,fontSizePx:64,advanceEm:99/64},passed:true};
  const scenario=actual=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#kerning'}}],before:[reading],after:[{...reading,actual}]}]});
  assert.equal(outcomeStatus(scenario({widthPx:199,fontSizePx:128,advanceEm:199/128})),'unchecked');
  assert.equal(outcomeStatus(scenario({widthPx:100,fontSizePx:64,advanceEm:100/64})),'unchecked');
  assert.equal(outcomeStatus(scenario({widthPx:106,fontSizePx:64,advanceEm:106/64})),'pass');
  const bad=scenario({widthPx:106,fontSizePx:64,advanceEm:106/64});bad.status='failed-result';bad.cases[0].status='failed-result';bad.cases[0].after[0].passed=false;
  assert.equal(outcomeStatus(bad),'fail');
});

test('track partition outcomes compare actual physical boundaries and axis across resized tracks',()=>{
  const reading={selector:'#bar',property:'trackSegmentPartition',children:':scope > span',name:'data-stream',axis:'x',
    actual:{segments:[{id:'reuse',start:0,end:.5},{id:'recycle',start:.5,end:1}],trackSpanPx:100,contiguous:true},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#assign'}}],before:[reading],after:[after]}]});
  const resized={...reading,actual:{...reading.actual,trackSpanPx:400}};
  assert.equal(outcomeStatus(scenario(resized)),'unchecked');
  const shifted=(end)=>({...resized,actual:{...resized.actual,segments:[{id:'reuse',start:0,end},{id:'recycle',start:end,end:1}]}});
  assert.equal(outcomeStatus(scenario(shifted(.505))),'unchecked');
  assert.equal(outcomeStatus(scenario(shifted(.508))),'pass');
  assert.equal(outcomeStatus(scenario({...shifted(.75),axis:'y'})),'unchecked');
  assert.equal(outcomeStatus(scenario({...shifted(.75),name:'class'})),'unchecked');
  const bad=scenario({...shifted(.75),actual:{...shifted(.75).actual,contiguous:false},passed:false});
  bad.status='failed-result';bad.cases[0].status='failed-result';assert.equal(outcomeStatus(bad),'fail');
});

test('raster color outcomes require a changed measured color at the same physical sample points',()=>{
  const reading={selector:'#plate',property:'rasterColorSamples',points:[{x:.25,y:.5}],actual:{colors:['#345678'],spread:[0]},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[reading],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...reading,actual:{colors:['#37597b'],spread:[1]}})),'unchecked');
  const changed={...reading,actual:{colors:['#982c32'],spread:[0]}};
  assert.equal(outcomeStatus(scenario(changed)),'pass');
  assert.equal(outcomeStatus(scenario({...changed,points:[{x:.75,y:.5}]})),'unchecked');
  assert.equal(outcomeStatus(scenario({...changed,points:[{y:.5,x:.25}]})),'pass');
});

test('circle grid evidence requires a changed measured grid and matching mark selector',()=>{
  const reading={selector:'#plate',property:'svgCircleGrid',children:'#dots > circle',
    actual:{rows:6,columns:8,pitchX:24,pitchY:24,withinViewport:true,regular:true,count:48},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#fine'}}],before:[reading],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...reading,actual:{...reading.actual}})),'unchecked');
  const fine={rows:12,columns:16,pitchX:12,pitchY:12,withinViewport:true,regular:true,count:192};
  assert.equal(outcomeStatus(scenario({...reading,actual:fine})),'pass');
  assert.equal(outcomeStatus(scenario({...reading,actual:fine,children:'.unrelated'})),'unchecked');
});

test('actual local exported bytes are an outcome even when the visible state is unchanged', {skip}, async () => {
  const fixture = value => `<!doctype html><button id="export">Export</button><output>Ready</output><script>
    document.querySelector('button').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([${JSON.stringify(value)}]));a.download='sample.txt';a.click()};
    </script>`;
  const result={selector:'output',property:'text',expected:'Ready'};
  const task={controls:['export'],cases:[{id:'export',control:'export',before:[result],
    actions:[{type:'tap',selector:'#export',download:{filename:'sample.txt',text:'sample:8'}}],after:[result]}]};
  await withServer({'/good':fixture('sample:8'),'/bad':fixture('sample:9')}, async base => {
    for(const [route,expected] of [['good','pass'],['bad','fail']]) {
      const [report]=await measureUrl({url:base+'/'+route,widths:[390],playwright,screenshots:false,outcomes:{task}});
      assert.equal(report.task,expected);
      if(route==='good')assert.equal(report.interactivity.enlargedTask,'pass');
      assert.doesNotMatch(JSON.stringify(report),/sample:[89]/);
    }
  });
});

test('test the reverse input during normal motion and the same state in reduced motion', {skip}, async () => {
  const expanded = expected => ({selector:'button',property:'attribute',name:'aria-expanded',expected});
  const motion = {scope:'main',trigger:'button',reverse:'repeat',before:[expanded('false')],
    after:[expanded('true')],restored:[expanded('false')]};
  const fixture = `<!doctype html><main>
    <button aria-expanded="false">Details</button><div>Service terms</div></main>
    <style>div{transition:transform .75s linear} [aria-expanded=true]+div{transform:translateY(10px)}
      @media(prefers-reduced-motion:reduce){div{transition:none}}</style>
    <script>
      const b=document.querySelector('button');
      b.onclick=()=>{
        if(location.pathname==='/stuck' && b.ariaExpanded==='true' && matchMedia('(prefers-reduced-motion:no-preference)').matches)return;
        b.ariaExpanded=String(b.ariaExpanded!=='true');
      }
      document.addEventListener('keydown',e=>{
        if(e.key==='Escape'){ b.ariaExpanded='false'; b.focus() }
      });
    </script>`;
  await withServer({'/toggle':fixture,'/stuck':fixture},async base=>{
    const run=async (route,change={})=>(await measureUrl({url:base+route,widths:[390],playwright,screenshots:false,outcomes:{motion:{...motion,...change}}}))[0];
    const good=await run('/toggle');
    assert.equal(good.motion.reversal,'pass');
    assert.equal(good.motion.reducedReversal,'pass');
    assert.equal(good.motion.reducedTravel,false);
    assert.equal(good.motion.reversedWhileMoving,true);
    assert.equal(good.task,'unchecked');
    const broken=await run('/stuck');
    assert.equal(broken.motion.reversal,'fail');
    assert.equal(broken.motion.reducedReversal,'pass');
    const dismissed=await run('/toggle',{reverse:'Escape',restored:[expanded('false'),
      {selector:'button',property:'focused',expected:true}]});
    assert.equal(dismissed.motion.reversal,'pass');
    assert.equal(dismissed.motion.reducedReversal,'pass');
    const absent=await run('/toggle',{scope:'#missing'});
    assert.equal(absent.motion.reversal,'unchecked');
    await assert.rejects(run('/toggle',{after:motion.before}),/changes and returns/);
  });
});

test('a real history entry must restore its trigger as well as the selected value', {skip}, async () => {
  const count = expected => ({selector:'output', property:'text', expected});
  const markup=`<!doctype html><button id="go">Choose</button><output>0</output><h1 tabindex="-1">Bag</h1>
    <script>
      const trigger = document.querySelector('button');
      trigger.onclick = () => {
        document.querySelector('output').textContent='1';
        location.hash='bag';
        document.querySelector('h1').focus();
      };
      window.addEventListener('hashchange',()=>{ if(!location.hash && location.pathname==='/good')trigger.focus() });
    </script>`;
  const task={controls:['join'],cases:[{control:'join',id:'select',actions:[{type:'click',selector:'#go'},{type:'back'}],
    before:[count('0')],after:[count('1'),{selector:'#go',property:'focused',expected:true}]}]};
  await withServer({'/good':markup,'/bad':markup},async base=>{
    for(const route of ['/good','/bad']){
      const [r]=await measureUrl({url:base+route,widths:[390],playwright,screenshots:false,outcomes:{task}});
      assert.equal(r.interactivity.focusReturnFailures,route==='/bad'?1:0);
      assert.equal(r.task,route==='/bad'?'fail':'pass');
    }
  });
  const focus=actual=>({selector:'button',property:'focused',actual});
  assert.equal(outcomeStatus({status:'passed',cases:[{actions:[{action:{type:'back'}}],before:[focus(false)],after:[focus(true)]}]}),'unchecked');
});

test('sample contrast under lettering on static imagery and leave unsupported crops unchecked', {skip}, async () => {
  const markup=`<!doctype html><style>
  body{margin:0;background:#fff} main{background-image:linear-gradient(#000,#fff);color:white}
  p{margin:0;font:24px/2 Arial} #last{padding-top:150px}
  </style><main><p id="first">Read the scope</p><p id="last">Read the scope</p><b><span>Mixed</span> type</b></main>`;
  await withServer({'/':markup},async base=>{
    const [r]=await measureUrl({url:base,widths:[390],playwright,screenshots:false,outcomes:{photoText:['#first','#last','b','#missing']}});
    assert.equal(r.color.photoTextFailures,1);
    assert.equal(r.color.photoTextUnchecked,2);
    assert.doesNotMatch(JSON.stringify(r.color),/Read the scope|Mixed|#first|#last/);
    await assert.rejects(measureUrl({url:base,playwright,outcomes:{photoText:['p','p']}}),/distinct/);
  });
});

test('retained state is checked after a decision and after optional local reload', {skip}, async () => {
  const markup = `<!doctype html><button>Resolve</button><output></output><span id="scope"></span>
    <script>
    const show = moved => {
      document.querySelector('output').textContent = moved ? 'Empty' : 'Conflict';
      document.querySelector('span').textContent = moved && (location.pathname === '/lost' ||
        location.pathname === '/late' && sessionStorage.saved) ? 'All' : 'private-setting';
    };
    show(sessionStorage.saved);
    document.querySelector('button').onclick = () => { show(true); sessionStorage.saved = '1'; };
    </script>`;
  const text = expected => ({selector:'output',property:'text',expected});
  const item = {id:'move',control:'berth',before:[text('Conflict')],after:[text('Empty')],
    actions:[{type:'click',selector:'button'}],afterReload:[text('Empty')],
    keep:[{selector:'#scope',property:'text',expected:'private-setting'}]};
  const task = {controls:['berth'],cases:[item]};
  await withServer({'/good':markup,'/lost':markup,'/late':markup}, async base => {
    for (const route of ['/good','/lost','/late']) {
      const [r]=await measureUrl({url:base+route,widths:[320],playwright,screenshots:false,outcomes:{task}});
      assert.equal(r.task,route==='/good'?'pass':'fail',route);
      if(route==='/good')assert.equal(r.interactivity.enlargedTask,'pass');
      assert.doesNotMatch(JSON.stringify(r),/private-setting/);
    }
    for (const key of ['keep','afterReload']) {
      const bad={...task,cases:[{...item,[key]:[{selector:'output',property:'run',expected:'x'}]}]};
      await assert.rejects(measureUrl({url:base,playwright,outcomes:{task:bad}}),/Unsupported assertion/);
    }
  });
});

test('a fitting page can have an overflowing sheet or an outcome that fails only with larger text', {skip}, async () => {
  const page=`<!doctype html><style>
    dialog {width:240px;padding:0;border:0}
    div {width:10rem}
    </style><button onclick="document.querySelector('dialog').showModal();
      document.querySelector('output').textContent=location.pathname==='/wrong'&&parseFloat(getComputedStyle(document.documentElement).fontSize)>20?'Lost':'Ready'">Open</button>
    <output>Waiting</output><dialog><div>Choice</div></dialog>`;
  const text=expected=>({selector:'output',property:'text',expected});
  const task={controls:['choose'],cases:[{control:'choose',id:'sheet',actions:[{type:'click',selector:'button'}],
    before:[text('Waiting')],after:[text('Ready')]}]};
  await withServer({'/panel':page,'/wrong':page}, async base=>{
    for(const route of ['/panel','/wrong']){
      const [r]=await measureUrl({url:base+route,widths:[320],playwright,screenshots:false,outcomes:{task}});
      assert.equal(r.task,'pass');
      assert.equal(r.interactivity.enlargedTask,route==='/wrong'?'fail':'pass');
      assert.equal(r.interactivity.enlargedPanelOverflowPx,80);
      assert.equal(r.layout.enlargedOverflowPx,0);
      assert.equal(r.interactivity.panelOverflowPx,undefined);
    }
    const explicit = {...task,cases:[{...task.cases[0],actions:[{
      type:'click',selector:'button',check:[{selector:'dialog',property:'overflowX',expected:0}]
    }]}]};
    const [checked]=await measureUrl({url:base+'/panel',widths:[320],playwright,screenshots:false,outcomes:{task:explicit}});
    assert.equal(checked.task,'pass');
    assert.equal(checked.interactivity.enlargedTask,'fail');
    assert.equal(checked.interactivity.enlargedPanelOverflowPx,80);
    assert.equal(checked.layout.enlargedOverflowPx,0);
  });
});

test('file audit checks 320px, font requests and text growth separately from ordinary geometry', {skip}, () => {
  const dir=mkdtempSync(join(tmpdir(),'seenry-file-'));
  const file=join(dir,'index.html'),json=join(dir,'audit.json');
  const audit=(...args)=>spawnSync(process.execPath,[resolve('skills/seenry/scripts/audit_page.mjs'),file,'--json',json,'--strict','--playwright',playwright,...args],{encoding:'utf8',timeout:30000});
  writeFileSync(file,`<!doctype html><style>@font-face{font-family:Absent;src:url(missing.woff2)}
    body{margin:0;font-family:Absent}p{width:11rem}</style><p>Pick a date</p>`);
  const result=audit();
  assert.equal(result.status,1,result.stderr);
  const report=JSON.parse(readFileSync(json));
  assert.equal(report.engine,'chromium');
  assert.equal(report.widths[320].missingFonts,1);
  assert.equal(report.widths[320].system.horizontalOverflow,false);
  assert.equal(report.widths[320].layout.enlargedOverflowPx,32);
  assert.equal(report.widths[390].layout.enlargedOverflowPx,0);
  assert.notEqual(audit('--browser','unknown').status,0);
});

test('a built file is measured with its own assets, and a decided shape is not a fault', {skip}, () => {
  const dir=mkdtempSync(join(tmpdir(),'seenry-built-')), run=file=>spawnSync(process.execPath,[resolve('skills/seenry/scripts/measure.mjs'),file,'--widths','390','--json','--out',join(dir,'review'),'--playwright',playwright],{encoding:'utf8',timeout:60000});
  mkdirSync(join(dir,'pages'));
  writeFileSync(join(dir,'site.css'),`body{margin:0;font:16px/1.5 Arial;background:#fff;color:#111}
    h3{width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.cut h3{text-overflow:clip}
    .seg{position:relative;display:inline-flex;background:#eee}.seg i{position:absolute;inset:0 auto 0 0;width:80px;background:#111}.seg button{position:relative;width:80px;height:44px;border:0;background:none;color:#111}.seg [aria-pressed=true]{color:#fff}
    .slim{position:relative;height:28px;width:120px;border:0;background:#ddd;color:#111}.slim::before{content:"";position:absolute;inset:-8px 0}`);
  const body=extra=>`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Page</title><link rel="stylesheet" href="../site.css"><main ${extra}><h1>Rooms</h1><h3>A very long room name that ends in dots</h3>
    <div class="seg"><i></i><button aria-pressed="true">Day</button><button aria-pressed="false">Week</button></div><p><button class="slim">Open</button></p></main></html>`;
  writeFileSync(join(dir,'pages/good.html'),body(''));writeFileSync(join(dir,'pages/cut.html'),body('class="cut"'));
  const read=r=>JSON.parse(r.stdout.slice(r.stdout.indexOf('['),r.stdout.lastIndexOf(']')+1))[0];
  const good=run(join(dir,'pages/good.html')), first=read(good);
  assert.equal(first.contrastFailures,0,good.stderr);assert.equal(first.clipped,0);assert.equal(first.mobile.touchTargetFailures,0,good.stderr);
  const cut=run(join(dir,'pages/cut.html'));
  assert.equal(read(cut).clipped,1);assert.match(cut.stderr,/Text cut off at 390px.*\n?.*h3/s);
  const none=run(join(dir,'absent.html'));assert.equal(none.status,2);assert.match(none.stderr,/No file at/);
});

test('a programme or labelled editable specimen can lead without inflating the page title', {skip}, async () => {
  const pw = await loadPlaywright(playwright);
  const browser = await pw.chromium.launch({headless:true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath:process.env.SEENRY_CHROME_PATH} : {})});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const inspect = async (content, archetype = 'landing') => {
      await page.setContent('<style>body{font:16px Arial}h1{font-size:24px}h2,[contenteditable]{font-size:80px}</style>' +
        '<header><h1>Press</h1></header><main><p>Browse the new editions in the collection.</p>' + content + '</main>');
      return page.evaluate(collectStudioTelemetry, {archetype});
    };
    const work = '<article><h2>River crossing</h2><button>Choose</button></article>';
    const edit = '<div role="textbox" contenteditable="plaintext-only" aria-label="Your sample">Pomelo</div>';
    await page.setContent(`<main>
      <div style="border-top:1px solid"><div><h1>New issue</h1></div></div>
      <div style="border-block:1px solid"><button>Set</button><button>Reset</button></div>
      <div style="border-bottom:1px solid"><input></div>
      <div role="row" style="border-top:1px solid"><button>Edit</button><button>Undo</button></div>
    </main>`);
    assert.equal((await page.evaluate(collectStudioTelemetry)).surfaces.sectionRuleCount, 3);
    const short = '<article><h2 style="font-size:64px;width:222px">Low tide</h2></article>';
    assert.equal((await inspect(short + short)).hierarchy, 'clear');
    const tiny = short.replace('222px', '75px');
    assert.equal((await inspect(tiny + tiny)).hierarchy, 'unclear');
    for (const body of [work + work, edit]) {
      const result = await inspect(body);
      assert.equal(result.hierarchy, 'clear');
      assert.equal(result.typography.timidDisplayTension, false);
      assert.equal(result.typography.h1Size, 24);
      assert.equal((await inspect('<div style="height:1100px"></div>'+body)).hierarchy, 'unclear');
      assert.equal((await inspect(body,'docs')).hierarchy, 'unclear');
    }
    for (const body of [work, '<form>'+edit+'</form>', edit.replace('Pomelo',''), edit.replace('plaintext-only','false'), '<aside>'+edit+'</aside>']) {
      assert.equal((await inspect(body)).hierarchy, 'unclear', body);
    }
  } finally { await browser.close(); }
});

test('brand evidence distinguishes the product name, a one-path mark, navigation and demo avatars', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const chromium = mod.chromium || mod.default?.chromium;
  const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  try {
    const page = await browser.newPage();
    const examine = async identity => {
      await page.setContent('<header>' + identity + '<button><svg width="20" height="20"><path d="M0 1h18"/><path d="M0 5h18"/></svg>Menu</button></header><main><h1>Invoices</h1><div data-mark="Customer"></div></main>');
      await page.addScriptTag({path: resolve('skills/seenry/assets/base/marks.js')});
      await page.evaluate(() => globalThis.marks.fill());
      return (await page.evaluate(collectStudioTelemetry, {archetype:'landing'})).brand;
    };
    const plain = await examine('<a class="brand" href="/">Hatch</a>');
    assert.equal(plain.hasTextWordmark, true);
    assert.equal(plain.hasSvgLogoMark, false);
    assert.equal(plain.demoMarkCount, 0);
    const avatar = await examine('<div class="brand"><span data-mark="Hatch"></span>Hatch</div>');
    assert.equal(avatar.demoMarkCount, 1);
    assert.equal(avatar.hasSvgLogoMark, false);
    const single = await examine('<svg data-wordmark width="90" height="24"><path d="M0 0h90v24H0z"/></svg>');
    assert.equal(single.hasSvgLogoMark, true);
    assert.equal(single.demoMarkCount, 0);
  } finally { await browser.close(); }
});

test('compare crowded choices, painted controls and charts without penalising a specimen, hit box or labelled graph', {skip}, async () => {
  const mod = await loadPlaywright(playwright);
  const browser = await (mod.chromium || mod.default.chromium).launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    await page.setContent(`<main><h1 style="font:80px/1 sans-serif;margin:0">Choose<br>one</h1><div style="height:580px"></div>
      <form><button aria-pressed="false" style="font-size:16px;width:340px;height:56px;background:navy">Save</button></form>
      <section style="border-bottom:1px solid">From</section><section style="border-top:1px solid">To</section>
      <figure><svg data-chart width="360" height="160"><path d="M0 80L200 5"/></svg></figure>
      <button hidden style="width:340px;height:60px">Invisible</button>
      <svg role="img" width="300" height="200"></svg></main>`);
    assert.deepEqual(await page.evaluate(measureDecisions), {displacedChoiceCount:1,broadActionCount:1,pairedRuleCount:1,unlabelledChartCount:1});
    await page.setViewportSize({width:1280,height:960});
    assert.equal((await page.evaluate(measureDecisions)).displacedChoiceCount, 0);
    await page.setViewportSize({width:1280,height:720});
    await page.evaluate(() => {
      document.querySelector('section').style.border = '1px solid';
      document.querySelector('button').style.background = 'transparent';
      document.querySelector('h1').setAttribute('data-seenry-hero-visual','');
      document.querySelector('figure').insertAdjacentHTML('beforeend','<figcaption>From 8 to 10 cents per kWh</figcaption>');
    });
    assert.deepEqual(await page.evaluate(measureDecisions), {displacedChoiceCount:0,broadActionCount:0,pairedRuleCount:0,unlabelledChartCount:0});
  } finally { await browser.close(); }
});


test('SVG path proximity requires a separate changed result and retains failed geometry',()=>{
  const before={selector:'#bridge',property:'svgPathProximity',against:'#rope',maxGap:1,actual:true,distance:.1,lower:0,upper:.23,passed:true};
  const after={...before,actual:false,expected:false,distance:7,lower:6.87,upper:7.13};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const caption={selector:'#caption',property:'text',actual:'First rope',passed:true};
  scenario.cases[0].before.push(caption);scenario.cases[0].after.push({...caption,actual:'Second rope'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...after,expected:true,passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});


test('signed circle relation verifies exact radii and requires a separate changed task result',()=>{
  const original={selector:'#roller',property:'svgCircleClearance',against:'#cam',actual:{gap:0,subjectRadius:8,referenceRadius:38,subjectCenter:[130,78],referenceCenter:[148,120]},passed:true};
  const moved={...original,actual:{...original.actual,gap:5,subjectCenter:[130,73]},passed:true};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[original],after:[moved]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const caption={selector:'#angle',property:'text',actual:'0°',passed:true};
  scenario.cases[0].before.push(caption);scenario.cases[0].after.push({...caption,actual:'45°'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...moved,expected:{gap:0,subjectRadius:8,referenceRadius:38},passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});


test('sampled path fill containment guards geometry and needs a separate changed result',()=>{
  const before={selector:'#vein',property:'svgPathWithinFill',against:'#leaf',maxOutside:.5,actual:true,distance:0,lower:0,upper:.135,outsideSamples:0,passed:true};
  const after={...before,actual:false,expected:false,distance:6,lower:5.865,upper:6.135,outsideSamples:21};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const caption={selector:'#caption',property:'text',actual:'First specimen',passed:true};
  scenario.cases[0].before.push(caption);scenario.cases[0].after.push({...caption,actual:'Second specimen'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...after,expected:true,passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});


test('SVG text strip compares exact physical values and matching measurement contract',()=>{
  const reading={selector:'#seal',property:'svgTextStrip',children:'.digit text',axis:'x',minGapPx:2,actual:{values:['0','1'],aligned:true,separated:true,gapsPx:[12]},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[reading],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...reading,actual:{...reading.actual,gapsPx:[24]}})),'unchecked');
  const after={...reading,actual:{...reading.actual,values:['0','2']}};
  assert.equal(outcomeStatus(scenario(after)),'pass');
  for(const change of [{axis:'y'},{children:'.other'},{minGapPx:4}])assert.equal(outcomeStatus(scenario({...after,...change})),'unchecked');
  const bad=scenario({...after,actual:{...after.actual,separated:false},passed:false});bad.status='failed-result';bad.cases[0].status='failed-result';
  assert.equal(outcomeStatus(bad),'fail');
});


test('SVG circle ring is a consistency guard and requires a separate changed task outcome',()=>{
  const before={selector:'#wheel',property:'svgCircleRing',children:'.hole',name:'data-side',actual:{values:['L','R','L','R'],centerX:160,centerY:145,ringRadius:122,markRadius:4.5,startAngleDeg:0,regular:true},passed:true};
  const after={...before,actual:{...before.actual,values:['R','L','R','L']}};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const record={selector:'#caption',property:'text',actual:'286 / 288 mm',passed:true};
  scenario.cases[0].before.push(record);scenario.cases[0].after.push({...record,actual:'290 / 292 mm'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...after,actual:{...after.actual,regular:false},passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});


test('SVG filled-path outcomes compare actual local bounds rather than witness counts',()=>{
  const before={selector:'#relief',property:'svgPathBounds',actual:{x:99,y:47,width:122,height:126,withinViewport:true,edgeWitnessDistances:[.03,.03,.04,.04],subjectSamples:1300},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#depth'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...before,actual:{...before.actual,subjectSamples:1500,edgeWitnessDistances:[.02,.02,.04,.04]}})),'unchecked');
  const after={...before,actual:{...before.actual,x:101.4,y:50.2}};assert.equal(outcomeStatus(scenario(after)),'pass');
  const bad=scenario({...after,passed:false});bad.status='failed-result';bad.cases[0].status='failed-result';assert.equal(outcomeStatus(bad),'fail');
});


test('text whitespace outcomes compare exact raw text and the same normalized advance threshold',()=>{
  const before={selector:'#line',property:'textWhitespace',expected:{text:'A b',minSpaceEm:.1},actual:{text:'A b',minSpaceEm:.1,fontSizePx:24,preserved:true,spaces:[{index:1,advanceEm:.25,distinct:true}]},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#compose'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...before,actual:{...before.actual,fontSizePx:48}})),'unchecked');
  const after={...before,expected:{text:' A b ',minSpaceEm:.1},actual:{...before.actual,text:' A b '}};assert.equal(outcomeStatus(scenario(after)),'pass');
  assert.equal(outcomeStatus(scenario({...after,expected:{...after.expected,minSpaceEm:.2},actual:{...after.actual,minSpaceEm:.2}})),'unchecked');
  const bad=scenario({...after,actual:{...after.actual,preserved:false},passed:false});bad.status='failed-result';bad.cases[0].status='failed-result';assert.equal(outcomeStatus(bad),'fail');
});


test('SVG rectangle strip compares normalized physical extents and the same stock and axis',()=>{
  const before={selector:'#cut',property:'svgRectStrip',against:'#stick',children:'#pieces > rect',name:'data-cut',axis:'x',actual:{segments:[{id:'side-1',start:0,end:.48},{id:'kerf-1',start:.48,end:.5}],stockSpan:200,stockSpanPx:300,crossSpanPx:30,aligned:true,contiguous:true,withinViewport:true},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...before,actual:{...before.actual,stockSpanPx:600}})),'unchecked');
  const after={...before,actual:{...before.actual,segments:[{id:'side-1',start:0,end:.96},{id:'kerf-1',start:.96,end:1.01}]}};
  assert.equal(outcomeStatus(scenario(after)),'pass');
  for(const change of [{against:'#other'},{axis:'y'},{children:'.other'},{name:'data-other'}])assert.equal(outcomeStatus(scenario({...after,...change})),'unchecked');
  const bad=scenario({...after,actual:{...after.actual,contiguous:false},passed:false});bad.status='failed-result';bad.cases[0].status='failed-result';
  assert.equal(outcomeStatus(bad),'fail');
});


test('SVG rectangle clearance compares signed relative edges and matching reference',()=>{
  const before={selector:'#object',property:'svgRectClearance',against:'#case',actual:{left:.1,right:.1,top:.2,bottom:.2,reference:{widthPx:200,heightPx:100},subject:{widthPx:160,heightPx:60},withinViewport:true},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#rotate'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...before,actual:{...before.actual,reference:{widthPx:400,heightPx:200},subject:{widthPx:320,heightPx:120}}})),'unchecked');
  const after={...before,actual:{...before.actual,left:-.1,right:.15,top:.3,bottom:.3}};
  assert.equal(outcomeStatus(scenario(after)),'pass');
  assert.equal(outcomeStatus(scenario({...after,against:'#other'})),'unchecked');
  const bad=scenario({...after,actual:{...after.actual,withinViewport:false},passed:false});bad.status='failed-result';bad.cases[0].status='failed-result';
  assert.equal(outcomeStatus(bad),'fail');
});


test('SVG polygon joint is a consistency guard and requires a separate changed task result',()=>{
  const before={selector:'#left',property:'svgPolygonJoint',against:'#right',actual:false,expected:false,matchingEndpoints:0,passed:true};
  const after={...before,actual:true,expected:true,matchingEndpoints:2,edgeLength:40,witnesses:[{opposite:true}]};
  const scenario={status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]};
  assert.equal(outcomeStatus(scenario),'unchecked');
  const record={selector:'#caption',property:'text',actual:'Separate stones',passed:true};
  scenario.cases[0].before.push(record);scenario.cases[0].after.push({...record,actual:'Joined stones'});
  assert.equal(outcomeStatus(scenario),'pass');
  scenario.status='failed-result';scenario.cases[0].status='failed-result';scenario.cases[0].after[0]={...after,actual:false,passed:false};
  assert.equal(outcomeStatus(scenario),'fail');
});


test('SVG path chord compares directed actual local endpoints independent of physical resize and path length',()=>{
  const before={selector:'#crack',property:'svgPathChord',actual:{start:{x:60,y:139},end:{x:301,y:144},dx:241,dy:5,chordPx:240,length:247},passed:true};
  const scenario=after=>({status:'passed',cases:[{status:'passed',actions:[{action:{type:'tap',selector:'#select'}}],before:[before],after:[after]}]});
  assert.equal(outcomeStatus(scenario({...before,actual:{...before.actual,chordPx:480,length:260}})),'unchecked');
  const after={...before,actual:{start:{x:183,y:21},end:{x:178,y:262},dx:-5,dy:241,chordPx:240,length:247}};
  assert.equal(outcomeStatus(scenario(after)),'pass');
  const reversed={...before,actual:{...before.actual,start:before.actual.end,end:before.actual.start,dx:-241,dy:-5}};
  assert.equal(outcomeStatus(scenario(reversed)),'pass');
  const bad=scenario({...after,passed:false});bad.status='failed-result';bad.cases[0].status='failed-result';
  assert.equal(outcomeStatus(bad),'fail');
});
