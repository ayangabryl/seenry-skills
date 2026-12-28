// Comprehensive anti-slop + real studio false-positive regression suite.
// Verifies BOTH:
//   1. Legacy & v4.0 AI slop fixtures MUST FAIL with exact anti-slop codes.
//   2. Real Studio fixtures (Swiss/Aino/RXK 120px display + 11px tabular mono indices + 1px architectural hairline grid +
//      0 shadows, AND Swiss 1.0x monoscale archive) MUST PASS with ZERO blockers and ZERO false positives.
// Usage: node tests/slop-tells.browser.mjs --playwright /absolute/path/to/playwright/index.mjs
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

const index = process.argv.indexOf('--playwright');
const pw = index >= 0 ? process.argv[index + 1] : process.env.SEENRY_PLAYWRIGHT;
if (!pw) throw new Error('Pass --playwright /absolute/path/to/playwright/index.mjs (or set SEENRY_PLAYWRIGHT)');

const boardScript = resolve('skills/seenry/scripts/review_board.mjs');
const execBarScript = resolve('skills/seenry/scripts/execution_bar.mjs');

function runBoard(html, extraArgs = []) {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-tells-'));
  const file = join(dir, 'index.html');
  const outDir = join(dir, 'review');
  writeFileSync(file, html);
  const res = spawnSync(
    process.execPath,
    [boardScript, file, '--out', outDir, '--studio', ...extraArgs, '--playwright', pw],
    {encoding: 'utf8', timeout: 180000},
  );
  const out = res.stdout + res.stderr;
  const report = JSON.parse(readFileSync(join(outDir, 'board.json'), 'utf8'));
  return {status: res.status, out, report, file};
}

// ── Fixture 1: Legacy Marrow tells (dotted uppercase label, "01 /", cream+terracotta, no real material) ──────────
{
  const {out, report} = runBoard(`<!doctype html><html lang="en"><body style="margin:0;background:#f8f4ee;color:#3b2a22;font:18px/1.5 Georgia,serif">
<main style="max-width:1200px;margin:0 auto;padding:48px">
<p style="font:500 12px Arial;letter-spacing:.12em;text-transform:uppercase;color:#a04a2c"><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#a04a2c;margin-right:8px"></span>A little more care. A little less admin.</p>
<h1 style="font-size:64px;font-weight:400;line-height:1.05;margin:16px 0">A full diary.<br><span style="color:#a04a2c">A little breathing room.</span></h1>
<a href="#" style="display:inline-block;background:#a04a2c;color:#fff;padding:14px 22px;border-radius:4px;font:500 16px Arial;text-decoration:none">Find your rhythm</a>
<section style="margin-top:120px;display:grid;grid-template-columns:1fr 1fr;gap:24px">
<div style="background:#f6e9de;padding:32px;min-height:420px"><p style="font:500 12px Arial;letter-spacing:.1em;text-transform:uppercase;color:#a04a2c">01 / Keep the day moving</p><h3 style="font-size:28px;font-weight:400">From “I can’t make it” to “See you at ten.”</h3><p>When a slot opens, Marrow texts the right people on your waitlist.</p></div>
<div style="background:#f6e9de;padding:32px;min-height:420px"><p style="font:500 12px Arial;letter-spacing:.1em;text-transform:uppercase;color:#a04a2c">02 / The whole clinic, in step</p><h3 style="font-size:28px;font-weight:400">The right person. The right room.</h3><p>See practitioners, rooms and equipment together.</p></div>
</section><div style="background:#a04a2c;color:#fff;padding:96px 48px;margin-top:120px"><h2 style="font-size:44px;font-weight:400;margin:0">Make a little room for the work you love.</h2></div></main></body></html>`, ['--software', '--widths', '1440,390']);

  for (const tell of [/uppercase letter-spaced label/, /colored dot in front of text/, /numbered label/, /a palette the skill lists as generated/, /no real material/]) {
    assert.match(out, tell, out.slice(0, 2000));
  }
  assert.ok(report.blockers > 0);
  assert.ok(report.antiSlopCodes.includes('AI_CLICHE_PALETTE'), JSON.stringify(report.antiSlopCodes));
  assert.ok(report.antiSlopCodes.includes('AI_DOT_LABEL'), JSON.stringify(report.antiSlopCodes));
  assert.ok(report.antiSlopCodes.includes('AI_NUMBERED_EYEBROW'), JSON.stringify(report.antiSlopCodes));
}

// ── Fixture 2: Full Modern AI SaaS Slop (must catch EVERY v4.0 anti-slop code!) ──────────────────────────────────
{
  const {status, out, report} = runBoard(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, system-ui, sans-serif; font-size: 16px; line-height: 1.5; background: #ffffff; color: #111827; }
  .hero { background: linear-gradient(135deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%); color: #ffffff; padding: 80px 48px; text-align: center; }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; background: rgba(255,255,255,0.2); border: 1px solid rgba(255,255,255,0.35); font-size: 13px; }
  /* Keep the 32px heading on phones as a clear hierarchy control.
     On desktop the heading barely exceeds body text and trails the 28px section title. */
  @media (min-width: 1000px) { .hero h1 { font-size: 20px; } }
  h1 { font-size: 32px; line-height: 1.35; letter-spacing: 0em; font-weight: 600; margin: 12px auto 16px; max-width: 640px; }
  .cta { display: inline-flex; align-items: center; height: 48px; padding: 0 24px; border-radius: 10px; background: #2563eb; color: #ffffff; text-decoration: none; font-size: 16px; }
  .section { padding: 72px 48px; max-width: 1200px; margin: 0 auto; text-align: center; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 32px; }
  .card { padding: 24px; border-radius: 20px; border: 1px solid #e5e7eb; background: rgba(255,255,255,0.68); backdrop-filter: blur(14px); box-shadow: 0 18px 40px rgba(0,0,0,0.10); text-align: center; transition: transform 200ms ease; }
  .card:hover { transform: translateY(-4px); }
  .inner { margin-top: 16px; padding: 16px; border-radius: 12px; border: 1px solid #d1d5db; background: #f9fafb; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
  .icon-circle { width: 48px; height: 48px; border-radius: 50%; background: #e0e7ff; margin: 0 auto 14px; display: grid; place-items: center; }
</style>
</head>
<body>
  <section class="hero">
    <span class="pill"><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="#fff"/></svg>Next-gen AI</span>
    <h1>Elevate your seamless workflow</h1>
    <p>Supercharge productivity and unlock all-in-one clarity crafted for modern teams.</p>
    <a class="cta" href="#features">Start free trial</a>
  </section>
  <section id="features" class="section">
    <span class="pill"><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="#6366f1"/></svg>Features</span>
    <h2 style="font-size:28px;margin:10px 0 8px">Transform every project</h2>
    <div class="cards">
      <div class="card"><div class="icon-circle"><svg width="20" height="20"><circle cx="10" cy="10" r="7" fill="#6366f1"/></svg></div><h3>Fast</h3><p>Seamless handoffs.</p><div class="inner"><p>Nested details box</p></div></div>
      <div class="card"><div class="icon-circle"><svg width="20" height="20"><circle cx="10" cy="10" r="7" fill="#6366f1"/></svg></div><h3>Smart</h3><p>Unlock automation.</p><div class="inner"><p>Nested details box</p></div></div>
      <div class="card"><div class="icon-circle"><svg width="20" height="20"><circle cx="10" cy="10" r="7" fill="#6366f1"/></svg></div><h3>Scale</h3><p>Supercharge output.</p><div class="inner"><p>Nested details box</p></div></div>
    </div>
  </section>
</body>
</html>`, ['--strict', '--widths', '1440,390']);

  assert.equal(status, 1, 'slop fixture must exit 1 under --strict');
  const desktop = report.widths[1440], phone = report.widths[390];
  assert.equal(desktop.telemetry.hierarchy, 'unclear');
  assert.ok(desktop.findings.flatScale.length > 0);
  assert.equal(phone.telemetry.hierarchy, 'clear');
  assert.equal(phone.findings.flatScale.length, 0, 'a 32px title over 16px text can lead clearly');
  const expectedCodes = [
    'AI_PURPLE_GRADIENT',
    'AI_ICON_CARD_GRID',
    'AI_GLASSMORPHISM_SPAM',
    'AI_NESTED_CARDS',
    'AI_EYEBROW_SPAM',
    'AI_FLAT_TYPE_SCALE',
    'AI_GENERIC_FONT_DEFAULT',
    'AI_BUZZWORD_COPY',
    'AI_HOVER_LIFT',
    'AI_DEFAULT_TAILWIND_BLUE',
  ];
  for (const code of expectedCodes) {
    assert.ok(report.antiSlopCodes.includes(code), `missing ${code} in ${JSON.stringify(report.antiSlopCodes)}\n${out.slice(0, 2500)}`);
  }
}

// ── Fixture 3: Real Studio Fixture (Swiss / Aino / RXK-inspired) -> MUST PASS WITH ZERO FALSE POSITIVES ──────────
{
  const studioHtml = `<!doctype html>
<html lang="en" data-seenry-archetype="studio">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root {
    --paper: #f9f9f8;
    --ink: #171717;
    --muted: #555552;
    --rule: rgba(23, 23, 23, 0.16);
    --signal: #1b5e4a;
    --on-signal: #ffffff;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --paper: #121314;
      --ink: #f4f4f2;
      --muted: #a3a39e;
      --rule: rgba(244, 244, 242, 0.14);
      --signal: #5fd4ad;
      --on-signal: #0b1612;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--paper); color: var(--ink); font: 400 16px/1.55 Georgia, serif; }
  a, button { color: inherit; text-decoration: none; transition: color 160ms ease, background-color 160ms ease, opacity 160ms ease; }
  a:active, button:active { opacity: 0.72; }
  a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
  .frame { max-width: 1312px; margin: 0 auto; padding: 0 64px; }
  header { border-bottom: 1px solid var(--rule); }
  .nav-bar { display: flex; align-items: center; justify-content: space-between; height: 64px; }
  .nav-links { display: flex; gap: 32px; font-size: 15px; }
  .hero { padding: 112px 0 180px; min-height: 820px; display: flex; flex-direction: column; justify-content: center; }
  h1 { font: 400 120px/0.98 Georgia, serif; letter-spacing: -0.035em; margin: 0 0 32px; max-width: 13ch; text-wrap: balance; }
  .hero-grid { display: grid; grid-template-columns: 1fr auto; gap: 48px; align-items: end; }
  .lede { font-size: 18px; line-height: 1.5; color: var(--muted); max-width: 48ch; margin: 0; }
  .primary { display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 28px; background: var(--signal); color: var(--on-signal); font: 500 15px/1 Georgia, serif; border-radius: 0; }
  .index-sec { padding: 64px 0 96px; border-top: 1px solid var(--rule); }
  .sec-head { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px 24px; padding-bottom: 24px; border-bottom: 1px solid var(--rule); }
  .sec-head h2 { font: 400 40px/1.1 Georgia, serif; letter-spacing: -0.025em; margin: 0; }
  .meta { font: 400 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; color: var(--muted); letter-spacing: 0.04em; text-transform: uppercase; }
  .rows { border-bottom: 1px solid var(--rule); }
  .row { display: grid; grid-template-columns: 140px 1fr 180px 80px; gap: 24px; padding: 20px 0; border-bottom: 1px solid var(--rule); align-items: baseline; }
  .row:last-child { border-bottom: 0; }
  .row-title { font-size: 24px; line-height: 1.2; margin: 0; font-weight: 400; }
  .count { font: 400 11px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; color: var(--signal); text-align: right; }
  .spec-sec { padding: 64px 0 96px; border-top: 1px solid var(--rule); }
  .spec-sec h2 { font: 400 40px/1.1 Georgia, serif; letter-spacing: -0.025em; margin: 0 0 32px; }
  .spec-grid { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--rule); border-left: 1px solid var(--rule); }
  .spec-cell { padding: 28px 24px; border-right: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
  .spec-cell h3 { font: 400 24px/1.25 Georgia, serif; margin: 12px 0 8px; }
  .spec-cell p { font-size: 16px; color: var(--muted); margin: 0; max-width: 32ch; }
  footer { border-top: 1px solid var(--rule); padding: 32px 0 48px; }
  .foot-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  @media (max-width: 767px) {
    .frame { padding: 0 20px; }
    .hero { min-height: 0; padding: 72px 0 80px; }
    h1 { font-size: 52px; }
    .sec-head { flex-direction: column; }
    .sec-head h2, .spec-sec h2 { font-size: 32px; }
    .hero-grid { grid-template-columns: 1fr; gap: 24px; }
    .row { grid-template-columns: 96px 1fr; gap: 8px 16px; }
    .spec-grid { grid-template-columns: 1fr; }
    .nav-links { gap: 8px; }
    header a, footer a { min-height: 44px; min-width: 44px; display: inline-flex; align-items: center; padding: 0 6px; }
  }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }
</style>
</head>
<body>
  <header>
    <div class="frame nav-bar">
      <a href="#top" data-wordmark style="font-size:16px;font-weight:500">Oda &amp; Finch</a>
      <nav class="nav-links">
        <a href="#archive">Archive</a>
        <a href="#practice">Practice</a>
        <a href="#enquire">Enquire</a>
      </nav>
    </div>
  </header>
  <main id="top" class="frame">
    <section class="hero">
      <h1 data-seenry-hero-visual>Timber made to hold a room.</h1>
      <div class="hero-grid">
        <p class="lede">Thirty oak and Portuguese cork pieces built to order each year in our Lisbon workshop, with ten to fourteen week lead times.</p>
        <a class="primary" href="#enquire">Commission a piece</a>
      </div>
    </section>
    <section id="archive" class="index-sec" data-seenry-grid>
      <div class="sec-head">
        <h2>Selected archive</h2>
        <span class="meta">GBG/OSL 17:25 · 2026</span>
      </div>
      <div class="rows">
        <div class="row"><span class="meta">S001</span><h3 class="row-title">Lowlyland Dining Table</h3><span class="meta">A002 SANDISK</span><span class="count">+12</span></div>
        <div class="row"><span class="meta">S002</span><h3 class="row-title">Cork Reading Bench</h3><span class="meta">episode_1c88a4</span><span class="count">+8</span></div>
        <div class="row"><span class="meta">03</span><h3 class="row-title">Trestle Drawing Desk</h3><span class="meta">W-0412</span><span class="count">+5</span></div>
        <div class="row"><span class="meta">04</span><h3 class="row-title">Kiln-Dried Linen Credenza</h3><span class="meta">W-0418</span><span class="count">+9</span></div>
        <div class="row"><span class="meta">05</span><h3 class="row-title">Quarter-Sawn Library Shelf</h3><span class="meta">W-0421</span><span class="count">+4</span></div>
        <div class="row"><span class="meta">06</span><h3 class="row-title">Cantilever Stool Pair</h3><span class="meta">W-0425</span><span class="count">+3</span></div>
        <div class="row"><span class="meta">07</span><h3 class="row-title">Mortised Hallway Console</h3><span class="meta">W-0429</span><span class="count">+7</span></div>
        <div class="row"><span class="meta">08</span><h3 class="row-title">Joinery Sample Case</h3><span class="meta">W-0432</span><span class="count">+6</span></div>
      </div>
    </section>
    <section id="practice" class="spec-sec" data-seenry-grid>
      <h2>Workshop discipline</h2>
      <div class="spec-grid">
        <div class="spec-cell"><h3>Air-dried oak</h3><p>Selected by plank from certified northern European yards and acclimatised for eighteen months.</p><span class="meta" style="display:block;margin-top:16px">SPEC-01 · 18 MO</span></div>
        <div class="spec-cell"><h3>Zero fasteners</h3><p>Wedged mortise and tenon frames that tighten over decades and repair cleanly.</p><span class="meta" style="display:block;margin-top:16px">SPEC-02 · JOINERY</span></div>
        <div class="spec-cell"><h3>Ten to fourteen weeks</h3><p>Built by two makers from measured drawing to hand-rubbed linseed oil finish.</p><span class="meta" style="display:block;margin-top:16px">SPEC-03 · LEAD TIME</span></div>
      </div>
    </section>
  </main>
  <footer id="enquire">
    <div class="frame foot-row">
      <span class="meta">38.7223°N 9.1393°W · LISBON</span>
      <a href="#top" class="meta">BACK TO TOP</a>
    </div>
  </footer>
</body>
</html>`;

  const {status, out, report, file} = runBoard(studioHtml, ['--strict', '--themes', 'light,dark']);
  assert.equal(status, 0, `Real studio fixture MUST pass with 0 blockers!\n${out}`);
  assert.equal(report.blockers, 0, `Expected 0 blockers on real studio fixture:\n${out}`);
  assert.deepEqual(report.antiSlopCodes, [], `Expected 0 anti-slop codes: ${JSON.stringify(report.antiSlopCodes)}`);
  assert.ok(report.widths[1440] && report.widths[1024] && report.widths[390], 'must check 1440, 1024, and 390 viewports');
  assert.ok(report.darkWidths[1440] && report.darkWidths[1024] && report.darkWidths[390], 'must check dark polarity');
  assert.equal(report.widths[1440].telemetry.typography.h1Size, 120);
  assert.equal(report.widths[1440].telemetry.surfaces.shadowCount, 0);
  assert.equal(report.widths[1440].telemetry.surfaces.nestedCardDepth, 0);
  assert.equal(report.widths[1440].telemetry.contrastFailures, 0);
  assert.equal(report.darkWidths[1440].telemetry.contrastFailures, 0);

  // Confirm execution_bar.mjs also passes the 120px display studio fixture with 0 blockers and 0 notes
  const eb = spawnSync(process.execPath, [execBarScript, file, '--json', '--playwright', pw], {encoding: 'utf8', timeout: 60000});
  assert.equal(eb.status, 0, eb.stdout + eb.stderr);
  const ebJson = JSON.parse(eb.stdout);
  assert.equal(ebJson.archetype, 'studio');
  assert.deepEqual(ebJson.thinProduct, []);
  assert.deepEqual(ebJson.notes, [], `Expected 0 execution_bar notes on 120px studio headline: ${JSON.stringify(ebJson.notes)}`);
}

// ── Fixture 4: Swiss 1.0x Monoscale Archive (The New Company / Are.na style) -> ZERO false positives ──────────────
{
  const monoscaleHtml = `<!doctype html>
<html lang="en" data-seenry-monoscale data-seenry-archetype="archive">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root { --paper: #ffffff; --ink: #111111; --muted: #595959; --rule: #e2e2e2; --signal: #d91c1c; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--paper); color: var(--ink); font: 400 13px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
  a { color: inherit; text-decoration: none; transition: opacity 140ms ease; }
  a:active { opacity: 0.65; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 16px 32px; border-bottom: 1px solid var(--rule); }
  header a { display: inline-flex; align-items: center; gap: 8px; }
  main { padding: 72px 32px 64px; }
  h1 { font-size: 13px; font-weight: 500; margin: 0 0 24px; }
  .strip { display: grid; grid-template-columns: 120px 1fr 64px; gap: 16px; padding: 16px 0; border-top: 1px solid var(--rule); }
  .more { color: var(--signal); text-align: right; }
  @media (max-width: 767px) { header { padding: 8px 20px; } header a { min-height: 44px; min-width: 44px; justify-content: center; padding: 0 6px; } }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style>
</head>
<body>
  <header>
    <a href="#index" data-wordmark><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1" y="1" width="14" height="14" stroke="currentColor" stroke-width="1.5"/><rect x="5" y="5" width="6" height="6" fill="var(--signal)"/></svg>New Archive</a>
    <nav style="display:flex;gap:12px"><a href="#index">Index</a><a href="#notes">Notes</a></nav>
  </header>
  <main id="index" data-seenry-grid>
    <h1>Index of twenty-four printed monographs, 2019 to 2026</h1>
    <section class="strips">
      <div class="strip"><span>A001</span><span>Zurich Type Specimen Contact Sheet</span><span class="more">+9</span></div>
      <div class="strip"><span>A002</span><span>Kyoto Stone Garden Measured Elevations</span><span class="more">+14</span></div>
      <div class="strip"><span>A003</span><span>Gothenburg Studio Darkroom Plates</span><span class="more">+6</span></div>
      <div class="strip"><span>A004</span><span>Lisbon Oak Joinery Drawings</span><span class="more">+11</span></div>
    </section>
  </main>
</body>
</html>`;

  const {status, out, report} = runBoard(monoscaleHtml, ['--strict', '--widths', '1440,390']);
  assert.equal(status, 0, `Swiss monoscale archive MUST pass with 0 blockers!\n${out}`);
  assert.equal(report.blockers, 0, out);
  assert.equal(report.widths[1440].telemetry.typography.isMonoscale, true);
  assert.equal(report.widths[1440].telemetry.hierarchy, 'clear');
  assert.deepEqual(report.antiSlopCodes, []);
}

console.log('slop tells + studio false-positive regressions: ok (4/4 fixtures)');
