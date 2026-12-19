import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {detectArchetype, defaultDialsFor, ARCHETYPE_PLAYBOOKS} from '../skills/seenry/scripts/start.mjs';
import {intent} from '../skills/seenry/scripts/intent.mjs';
import {ARCHETYPES, judgeExecution} from '../skills/seenry/scripts/execution_bar.mjs';
import {measureUrl, loadPlaywright} from '../skills/seenry/scripts/measure.mjs';

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) { try { playwright = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {} }
const skip = playwright ? false : 'Playwright is not installed';

test('start.mjs detects all 8 archetypes and emits calibrated dials + existing playbook paths', () => {
  const cases = [
    ['High-ticket VSL funnel and webinar offer for engineering leaders', 'vsl'],
    ['Signed-in multi-currency corporate treasury dashboard and cash ledger', 'dashboard'],
    ['B2B SaaS landing page for customs brokerage platform', 'landing'],
    ['Transparent subscription pricing plans and checkout page', 'pricing'],
    ['DTC ecommerce product detail page for studio monitors with add to bag', 'ecommerce'],
    ['Independent architectural design studio portfolio and exhibition archive', 'studio'],
    ['Developer API reference documentation and CLI quickstart portal', 'docs'],
    ['Native iOS mobile app onboarding flow and trial paywall', 'mobile-app'],
  ];
  for (const [brief, expected] of cases) {
    const detected = detectArchetype(brief);
    assert.equal(detected, expected, `brief "${brief}" -> expected ${expected}, got ${detected}`);
    const playbook = ARCHETYPE_PLAYBOOKS[detected];
    assert.ok(existsSync(resolve('skills/seenry', playbook)), `missing playbook ${playbook}`);
    const dials = defaultDialsFor(detected, brief);
    assert.ok(dials.richness >= 1 && dials.richness <= 5);
    assert.ok(dials.density >= 1 && dials.density <= 5);
    assert.ok(dials.variance >= 1 && dials.variance <= 5);
    assert.ok(dials.motion >= 0 && dials.motion <= 4);
  }
  assert.equal(intent('High-trust VSL sales letter and course offer funnel').journey, 'vsl');

  // Verify brief tone modifiers shift richness & density & polarity appropriately
  const quiet = defaultDialsFor('landing', 'quiet minimal monochrome light landing page');
  const bold = defaultDialsFor('landing', 'bold rich expressive vibrant flagship landing page');
  assert.ok(bold.richness > quiet.richness);
  assert.equal(quiet.polarity, 'light');
  assert.equal(bold.polarity, 'pigment-ground');
});

test('all 8 mechanics playbooks + vsl-funnel style + dials-and-verbs exist with live catalog anchors & chart matrix', () => {
  const mechanicsDir = resolve('skills/seenry/references/mechanics');
  for (const f of ['index.md', 'vsl-funnel.md', 'dashboard.md', 'landing.md', 'pricing-checkout.md', 'ecommerce.md', 'studio-editorial.md', 'docs-devtools.md', 'mobile-app.md']) {
    const text = readFileSync(join(mechanicsDir, f), 'utf8');
    assert.ok(text.length > 800, `${f} too short`);
    assert.match(text, /(?:page|design):[a-f0-9]{32}/, `${f} must cite verified Seenry catalog IDs`);
  }
  const dashText = readFileSync(join(mechanicsDir, 'dashboard.md'), 'utf8');
  assert.match(dashText, /25-Pattern Chart/i);
  assert.match(dashText, /\|\s*25\s*\|/);
  const vslText = readFileSync(join(mechanicsDir, 'vsl-funnel.md'), 'utf8');
  assert.match(vslText, /VSL_SCAM_SLOP/);
  assert.match(vslText, /7 Required Studio VSL Beats/i);
  const dialsText = readFileSync(resolve('skills/seenry/references/dials-and-verbs.md'), 'utf8');
  for (const verb of ['direct', 'options', 'bolder', 'quieter', 'distill', 'unslop', 'typeset', 'arrange', 'colorize', 'clarify', 'animate', 'critique', 'harden', 'polish']) {
    assert.ok(dialsText.includes(`**\`${verb}\`**`), `missing verb ${verb}`);
  }
  const skillLines = readFileSync(resolve('skills/seenry/SKILL.md'), 'utf8').split('\n').length;
  assert.ok(skillLines <= 140, `SKILL.md has ${skillLines} lines (must stay <= 140)`);
});

test('execution_bar.mjs supports all 8 archetypes and relaxes hue ceiling for rich commerce', () => {
  for (const k of ['vsl', 'dashboard', 'landing', 'pricing', 'ecommerce', 'studio', 'docs', 'mobile-app']) {
    assert.ok(ARCHETYPES[k], `missing archetype ${k}`);
  }
  const richEcom = judgeExecution({
    width: 1440,
    archetype: 'ecommerce',
    richness: 4,
    product: null,
    chart: false,
    hues: [[210, 500000], [18, 250000]],
    productHues: [],
    head: {size: 64, weight: 500, lines: 2, text: 'Kanso M2 Monitors'},
  });
  assert.deepEqual(richEcom.notes, [], 'rich ecommerce allows up to 2 disciplined brand hues');
});

test('measure.mjs probeArchetype() verifies real interactive DOM state changes for VSL & E-Commerce', {skip}, async () => {
  const vslHtml = `<!doctype html><html lang="en" data-seenry-archetype="vsl"><head><meta charset="utf-8"><style>
    body { margin: 0; background: #141413; color: #f4f4f2; font: 400 16px/1.55 Georgia, serif; padding: 48px; }
    h1 { font-size: 56px; line-height: 1.02; margin: 0 0 16px; }
    button { height: 44px; padding: 0 16px; background: #f4f4f2; color: #141413; border: 0; cursor: pointer; }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    #transcript[hidden] { display: none; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>Sable 30-Day Distributed Systems Reliability Audit</h1>
    <p id="active-chapter">Chapter 1: Latency Bottlenecks (00:00)</p>
    <button data-chapter="1" aria-pressed="true">00:00 Problem</button>
    <button data-chapter="2" aria-pressed="false" onclick="document.getElementById('active-chapter').textContent='Chapter 2: Quorum Failure Modes (03:15)'; this.setAttribute('aria-pressed','true')">03:15 Mechanism</button>
    <button data-transcript-toggle aria-expanded="false" onclick="const t=document.getElementById('transcript'); t.hidden=!t.hidden; this.setAttribute('aria-expanded', String(!t.hidden))">Transcript</button>
    <div id="transcript" hidden><p>Full briefing transcript covering WAL fsync stalls and pool saturation.</p></div>
  </body></html>`;

  const ecomHtml = `<!doctype html><html lang="en" data-seenry-archetype="ecommerce"><head><meta charset="utf-8"><style>
    body { margin: 0; background: #ffffff; color: #111111; font: 400 16px/1.5 Georgia, serif; padding: 48px; }
    h1 { font-size: 56px; line-height: 1.02; margin: 0 0 16px; }
    button { height: 44px; padding: 0 16px; background: #111111; color: #ffffff; border: 0; cursor: pointer; }
    button:focus-visible { outline: 2px solid #111; outline-offset: 2px; }
    #bag[hidden] { display: none; }
    @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
  </style></head><body>
    <h1>Kanso M2 Studio Monitors</h1>
    <p id="sku">SKU: KM2-RAW · $1,280</p>
    <button data-finish="raw" aria-pressed="true">Raw Aluminum</button>
    <button data-finish="graphite" aria-pressed="false" onclick="document.getElementById('sku').textContent='SKU: KM2-GRP · $1,320'; this.setAttribute('aria-pressed','true')">Matte Graphite</button>
    <button data-add-to-bag onclick="const b=document.getElementById('bag'); b.hidden=false; b.setAttribute('data-open','true')">Add to bag</button>
    <aside id="bag" hidden><p>1 × Matte Graphite — $1,320</p></aside>
  </body></html>`;

  const server = createServer((req, res) => {
    res.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
    res.end(req.url === '/ecom' ? ecomHtml : vslHtml);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const mod = await loadPlaywright(playwright);
  const browser = await (mod.chromium || mod.default?.chromium).launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  try {
    const [vsl] = await measureUrl({url: `${base}/vsl`, widths: [1440], themes: ['light'], screenshots: false, browser, archetype: 'vsl', probe: true});
    assert.equal(vsl.interactivity.archetype, 'vsl');
    assert.equal(vsl.interactivity.testedCount, 2);
    assert.equal(vsl.interactivity.passRate, 100, JSON.stringify(vsl.interactivity));

    const [ecom] = await measureUrl({url: `${base}/ecom`, widths: [1440], themes: ['light'], screenshots: false, browser, archetype: 'ecommerce', probe: true});
    assert.equal(ecom.interactivity.archetype, 'ecommerce');
    assert.equal(ecom.interactivity.testedCount, 2);
    assert.equal(ecom.interactivity.passRate, 100, JSON.stringify(ecom.interactivity));
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
});
