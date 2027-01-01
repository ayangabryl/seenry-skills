// Browser & CI regression tests for Seenry v10.0.0 / Otherkind Concept, Soul & Bespoke Artifact Engine:
// - Uniform v10.0.0 across all 14 skills, SKILL.md strict budgets (<= 120 lines & < 1,297 words), bans.md < 140 chars
// - references/otherkind-craft.md: all 6 CULTURAL_CONCEPTS, 6 SIGNATURE_CRAFT_TOYS, 6 CLOSING_GRAMMARS, COPY_VOICE_PROTOCOL
// - start.mjs: 6 concepts/toys/closing grammars (null on exempt CRM/dashboard/docs/mobile-app/pricing), CLI stdout <= 61 lines
// - detect.mjs: spares Bayer/dither craft toys from SYNTHETIC_CANVAS_CRUTCH, spares quiet-monograph/horizontal-reel from
//   ICONIC_SCALE_TENSION, and flags repetitive agency brochure spine with warn-only (exit 0) TEMPLATE_SPINE_BROCHURE
// - measure.mjs real Playwright proof across 4 live fixtures:
//   (1) quiet-monograph-column (Otherkind homepage idiom: 452px col, 14px 0-hairline monoscale, Bezier SVG wordmark, timezone dock, reticle cursor)
//   (2) radiant-pigment-showcase (Cloudflare Workers idiom: burnt orange pigment + live 4x4 Bayer Canvas2D 3D globe + dispatch strip)
//   (3) horizontal-gallery-reel (Otherkind Case Studies idiom: 24px shadowless horizontal track, overflow === 0)
//   (4) repetitive agency brochure (3-input contact form + dark giant colophon footer, 0 craft toys -> hasAgencyFormColophonSpine === true)
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {
  CULTURAL_CONCEPT_IDS,
  CULTURAL_CONCEPTS,
  SIGNATURE_CRAFT_TOY_IDS,
  SIGNATURE_CRAFT_TOYS,
  CLOSING_GRAMMAR_IDS,
  CLOSING_GRAMMARS,
  COPY_VOICE_PROTOCOL,
  defaultDialsFor,
  resolveCulturalConcept,
  resolveSignatureCraftToy,
  resolveClosingGrammar,
  resolveOtherkindDirection,
  expandBrief,
  bans,
} from '../skills/seenry/scripts/start.mjs';
import {measureUrl} from '../skills/seenry/scripts/measure.mjs';
import {scanSource} from '../skills/seenry/scripts/detect.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const startScript = resolve(repoRoot, 'skills/seenry/scripts/start.mjs');
const detectScript = resolve(repoRoot, 'skills/seenry/scripts/detect.mjs');
const unlinkedConfig = mkdtempSync(join(tmpdir(), 'seenry-v100-config-'));
const runStart = (args) => spawnSync(process.execPath, [startScript, '--studio', ...args], {
  encoding: 'utf8',
  env: {...process.env, SEENRY_CONFIG_DIR: unlinkedConfig},
});

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) {
  for (const cand of [
    '/Users/ayangabryl/.cache/seenry-pw/node_modules/playwright/index.mjs',
    '/Users/ayangabryl/.cache/seenry-pw/node_modules/playwright/index.js',
  ]) {
    if (existsSync(cand)) { playwright = cand; break; }
  }
}
if (!playwright) {
  try { playwright = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {}
}
const skip = playwright ? false : 'Playwright is not installed';

async function serveDir(dir) {
  const server = createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
    const full = join(dir, rel);
    if (!existsSync(full)) { res.writeHead(404); res.end('not found'); return; }
    const ct = full.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8';
    res.writeHead(200, {'content-type': ct});
    res.end(readFileSync(full));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    close: () => new Promise((r) => server.close(r)),
  };
}

test('v10.20.2 uniform skill versions, SKILL.md strict budgets, otherkind-craft.md playbook & bans.md < 140 chars', () => {
  const skillDirs = readdirSync(resolve(repoRoot, 'skills')).filter((n) => existsSync(resolve(repoRoot, 'skills', n, 'SKILL.md')));
  assert.equal(skillDirs.length, 14);
  for (const name of skillDirs) {
    const md = readFileSync(resolve(repoRoot, 'skills', name, 'SKILL.md'), 'utf8');
    assert.match(md, /version:\s*"10\.20\.2"/, `${name}/SKILL.md must be version 10.20.2`);
  }

  const skill = readFileSync(resolve(repoRoot, 'skills/seenry/SKILL.md'), 'utf8');
  const lines = skill.split('\n').length;
  const words = skill.trim().split(/\s+/).length;
  assert.ok(lines <= 120, `SKILL.md has ${lines} lines (must be <= 120)`);
  assert.ok(words < 1297, `SKILL.md has ${words} words (must be < 1297)`);
  assert.match(skill, /references\/otherkind-craft\.md/);
  assert.match(skill, /references\/iconic-direction\.md/);
  assert.match(skill, /references\/brief-expansion\.md/);
  assert.match(skill, /AI_SLOP_BRAND_NAME/);

  const otherkindDoc = readFileSync(resolve(repoRoot, 'skills/seenry/references/otherkind-craft.md'), 'utf8');
  assert.equal(CULTURAL_CONCEPT_IDS.length, 6);
  assert.equal(SIGNATURE_CRAFT_TOY_IDS.length, 6);
  assert.equal(CLOSING_GRAMMAR_IDS.length, 6);
  for (const id of CULTURAL_CONCEPT_IDS) assert.ok(otherkindDoc.includes(id), `otherkind-craft.md missing concept ${id}`);
  for (const id of SIGNATURE_CRAFT_TOY_IDS) assert.ok(otherkindDoc.includes(id), `otherkind-craft.md missing toy ${id}`);
  for (const id of CLOSING_GRAMMAR_IDS) assert.ok(otherkindDoc.includes(id), `otherkind-craft.md missing closing ${id}`);
  assert.match(otherkindDoc, /COPY_VOICE_PROTOCOL/);
  assert.match(otherkindDoc, /prefers-reduced-motion/i);
  assert.match(otherkindDoc, /hasAgencyFormColophonSpine/);
  // Verify HTML/JS recipes inside otherkind-craft.md never leak data-seenry-* authoring attributes
  const codeBlocks = [...otherkindDoc.matchAll(/```(?:html|css|js)\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
  assert.doesNotMatch(codeBlocks, /data-seenry-/, 'otherkind-craft.md recipes must not emit data-seenry-* tags');

  const iconicDoc = readFileSync(resolve(repoRoot, 'skills/seenry/references/iconic-direction.md'), 'utf8');
  assert.match(iconicDoc, /otherkind-craft\.md/);
  const briefDoc = readFileSync(resolve(repoRoot, 'skills/seenry/references/brief-expansion.md'), 'utf8');
  assert.match(briefDoc, /otherkind-craft\.md/);

  const bansMd = readFileSync(resolve(repoRoot, 'skills/seenry/references/bans.md'), 'utf8');
  assert.match(bansMd, /TEMPLATE_SPINE_BROCHURE/);
  assert.match(bansMd, /Stiff agency-brochure prose/i);
  assert.match(bansMd, /Quiet Monograph Columns/i);
  assert.match(bansMd, /Radiant Halftone/i);
  assert.match(bansMd, /Horizontal Exhibition Strips/i);
  const banLines = bans();
  assert.ok(banLines.every((l) => !l.includes('\n') && l.length < 140), 'all bans.md first sentences must stay < 140 chars');
});

test('studio references distinguish client work, studio pages and unrelated workers', () => {
  for (const [q, concept, toy] of [
    ['Otherkind Cloudflare Workers', 'radiant-pigment-showcase', 'procedural-halftone-canvas'],
    ["Otherkind.design's Cloudflare case study", 'radiant-pigment-showcase', 'procedural-halftone-canvas'],
    ['Otherkind team page', 'tactile-editorial-object', 'dithered-portrait-grid'],
    ['Otherkind case studies', 'horizontal-gallery-reel', 'horizontal-exhibition-strip'],
    ['Horizontal reel for a Cloudflare Workers case study', 'horizontal-gallery-reel', 'horizontal-exhibition-strip'],
  ]) {
    const expansion = expandBrief(q, 'marketing', defaultDialsFor('marketing', q));
    assert.equal(expansion.culturalConcept, concept, q);
    assert.equal(expansion.signatureCraftToy, toy, q);
  }
  for (const q of ['A website for healthcare workers', 'A green website for healthcare workers', 'Union of shift workers']) {
    const expansion = expandBrief(q, 'landing', defaultDialsFor('landing', q));
    assert.notEqual(expansion.culturalConcept, 'radiant-pigment-showcase', q);
    assert.notEqual(expansion.signatureCraftToy, 'procedural-halftone-canvas', q);
  }
});

test('start.mjs mirrors all 6 concepts/toys/closing grammars, exempts Product UI, and holds CLI stdout <= 61 lines', () => {
  assert.equal(Object.keys(CULTURAL_CONCEPTS).length, 6);
  assert.equal(Object.keys(SIGNATURE_CRAFT_TOYS).length, 6);
  assert.equal(Object.keys(CLOSING_GRAMMARS).length, 6);
  assert.ok(COPY_VOICE_PROTOCOL.voice && COPY_VOICE_PROTOCOL.monographIntroWords);

  const conceptCases = [
    {prompt: 'quiet design studio monograph in the spirit of otherkind', concept: 'quiet-monograph-column', toy: 'bezier-wordmark-inspector', close: 'fixed-bottom-timezone-dock'},
    {prompt: 'radiant pigment edge network showcase with interactive 3d globe for cloudflare workers', concept: 'radiant-pigment-showcase', toy: 'procedural-halftone-canvas', close: 'single-command-dispatch-strip'},
    {prompt: 'horizontal case study exhibition reel for selected studio works', concept: 'horizontal-gallery-reel', toy: 'horizontal-exhibition-strip', close: 'horizontal-reel-loop'},
    {prompt: 'tactile team page with dithered pixel-art portraits for a synth studio', concept: 'tactile-editorial-object', toy: 'dithered-portrait-grid', close: 'direct-mailto-whisper'},
    {prompt: 'build me a landing page for my airplane company', concept: 'fullbleed-horizon-cinema', toy: 'live-timezone-dock', close: 'single-command-dispatch-strip'},
    {prompt: 'zero-photo typographic poster landing page for a type foundry', concept: 'monumental-poster-zero-photo', toy: null, close: null},
  ];

  const seenConcepts = new Set();
  for (const tc of conceptCases) {
    const cli = runStart([tc.prompt, '--no-taste']);
    assert.equal(cli.status, 0, cli.stderr);
    const outLines = cli.stdout.split('\n').length;
    assert.ok(outLines <= 61, `"${tc.prompt}" printed ${outLines} lines (must be <= 61)`);
    assert.match(cli.stdout, new RegExp(`Concept: ${tc.concept} · Toy: `), tc.prompt);

    const jsonRun = runStart(['--json', '--no-taste', tc.prompt]);
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const data = JSON.parse(jsonRun.stdout);
    assert.equal(data.culturalConcept, tc.concept, tc.prompt);
    assert.ok(SIGNATURE_CRAFT_TOY_IDS.includes(data.signatureCraftToy), tc.prompt);
    assert.ok(CLOSING_GRAMMAR_IDS.includes(data.closingGrammar), tc.prompt);
    if (tc.toy) assert.equal(data.signatureCraftToy, tc.toy, tc.prompt);
    if (tc.close) assert.equal(data.closingGrammar, tc.close, tc.prompt);
    assert.equal(data.briefExpansion.culturalConcept, tc.concept);
    assert.equal(data.briefExpansion.signatureCraftToy, data.signatureCraftToy);
    assert.equal(data.briefExpansion.closingGrammar, data.closingGrammar);
    seenConcepts.add(data.culturalConcept);
  }
  assert.equal(seenConcepts.size, 6, `expected all 6 distinct cultural concepts, got ${JSON.stringify([...seenConcepts])}`);

  // Options mode stays <= 48 lines
  const optCli = runStart(['--options', '--no-taste', 'quiet design studio monograph']);
  assert.equal(optCli.status, 0, optCli.stderr);
  assert.ok(optCli.stdout.split('\n').length <= 48, `options mode printed ${optCli.stdout.split('\n').length} lines`);

  // Exempt Product UI / Native Mobile surfaces MUST return null for all Otherkind direction fields
  for (const exemptPrompt of [
    'build a crm for my real estate brokerage',
    'design a mobile app for tracking coffee habits',
    'build a treasury analytics dashboard for ops teams',
    'create api documentation quickstart portal',
    'pricing page for a saas product',
  ]) {
    const jsonRun = runStart(['--json', '--no-taste', exemptPrompt]);
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const data = JSON.parse(jsonRun.stdout);
    assert.equal(data.culturalConcept, null, `"${exemptPrompt}" (${data.archetype}) must be exempt`);
    assert.equal(data.signatureCraftToy, null);
    assert.equal(data.closingGrammar, null);
    assert.equal(data.copyVoiceProtocol, null);
    assert.equal(data.briefExpansion.culturalConcept, null);
  }

  assert.equal(resolveCulturalConcept({archetype: 'crm'}), null);
  assert.equal(resolveSignatureCraftToy({conceptId: 'quiet-monograph-column', archetype: 'dashboard'}), null);
  assert.equal(resolveClosingGrammar({conceptId: 'quiet-monograph-column', archetype: 'pricing'}), null);
  assert.equal(resolveOtherkindDirection('docs', 'developer').culturalConcept, null);
  assert.equal(expandBrief('build a crm for my real estate brokerage', 'crm').culturalConcept, null);
});

test('detect.mjs spares Bayer halftone canvas & quiet-monograph/reel scales, and flags TEMPLATE_SPINE_BROCHURE warn-only (exit 0)', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v100-detect-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));

  // 1. Verified Bayer halftone canvas on committed radiant pigment marketing surface -> 0 blockers, spared from SYNTHETIC_CANVAS_CRUTCH!
  const pigmentHalftoneHtml = `<!doctype html>
<html lang="en"><head><title>Kestrel Edge</title><style>
  body { background: #f05a1a; color: #16100c; font-family: "Schibsted Grotesk", sans-serif; }
  h1 { font-size: 84px; font-weight: 400; letter-spacing: -0.045em; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
</style></head><body>
  <main data-craft-toy="procedural-halftone-canvas">
    <h1>Run code in 330 cities.</h1>
    <canvas id="bayer-globe" width="360" height="360"></canvas>
    <script>const BAYER4 = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];</script>
  </main>
</body></html>`;
  const halftoneFindings = scanSource(pigmentHalftoneHtml, 'pigment.html', {archetype: 'marketing'});
  assert.equal(halftoneFindings.filter((f) => f.severity === 'high').length, 0, JSON.stringify(halftoneFindings));
  assert.ok(!halftoneFindings.some((f) => f.code === 'SYNTHETIC_CANVAS_CRUTCH'), JSON.stringify(halftoneFindings));

  // 2. Unprompted #F5F4F0 + #E8491D vermilion spec-sheet canvas is STILL blocked!
  const vermilionSlop = pigmentHalftoneHtml
    .replace('#f05a1a', '#f5f4f0')
    .replace('#16100c', '#e8491d');
  const vermilionFindings = scanSource(vermilionSlop, 'slop.html', {archetype: 'marketing'});
  assert.ok(vermilionFindings.some((f) => f.code === 'SYNTHETIC_CANVAS_CRUTCH' || f.code === 'TIER4_SPEC_SHEET_SLOP'), JSON.stringify(vermilionFindings));

  // 3. Quiet monograph and horizontal reel spared from ICONIC_SCALE_TENSION
  const quietHtml = `<!doctype html><html lang="en"><head><title>Atelier North</title><style>
    body { background: #f7f7f7; color: #262626; font-family: "Hanken Grotesk", sans-serif; font-size: 14px; }
    h1 { font-size: 58px; font-weight: 400; }
  </style></head><body>
    <main><svg data-bezier-wordmark viewBox="0 0 400 100"><path d="M0 0 L100 100"/><circle cx="20" cy="20" r="4"/></svg><h1>North</h1></main>
    <div data-timezone-dock>SEOUL <time>06:42</time></div>
  </body></html>`;
  assert.ok(!scanSource(quietHtml, 'quiet.html', {archetype: 'studio'}).some((f) => f.code === 'ICONIC_SCALE_TENSION'));

  const reelHtml = `<!doctype html><html lang="en"><head><title>Atelier North — Work</title><style>
    body { background: #f7f7f7; color: #262626; font-family: "Hanken Grotesk", sans-serif; font-size: 14px; }
    h1 { font-size: 60px; font-weight: 400; }
  </style></head><body>
    <main><div data-horizontal-reel><h1>Selected Works</h1></div></main>
  </body></html>`;
  assert.ok(!scanSource(reelHtml, 'reel.html', {archetype: 'studio'}).some((f) => f.code === 'ICONIC_SCALE_TENSION'));

  // 4. Repetitive agency brochure spine -> warn-only TEMPLATE_SPINE_BROCHURE (exit 0) on iconic surfaces, NEVER on exempt Product UI!
  const brochureHtml = `<!doctype html>
<html lang="en"><head><title>Halstead Studio</title><style>
  :root { --obsidian: #0d0e11; }
  body { background: #f6f6f4; color: #16181c; font-family: "Hanken Grotesk", sans-serif; font-size: 16px; }
  h1 { font-size: 84px; font-weight: 400; letter-spacing: -0.04em; }
  footer { background: #0d0e11; color: #f6f6f4; padding: 80px 48px; }
  .footer-wordmark { font-size: 128px; line-height: 0.82; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
</style></head><body>
  <header><a href="/"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="4"/><rect x="2" y="14" width="12" height="4"/></svg>Halstead</a></header>
  <main>
    <section><h1>We build digital products.</h1><a href="#contact">Start project</a></section>
    <section id="contact">
      <form>
        <label for="f-name">Name</label><input id="f-name" type="text" placeholder="Your name">
        <label for="f-email">Email</label><input id="f-email" type="email" placeholder="you@company.com">
        <label for="f-msg">Brief</label><textarea id="f-msg" placeholder="Tell us about your project"></textarea>
        <button type="submit">Send inquiry</button>
      </form>
    </section>
  </main>
  <footer><div class="footer-wordmark">HALSTEAD</div></footer>
</body></html>`;
  const brochureFile = join(dir, 'brochure.html');
  writeFileSync(brochureFile, brochureHtml);

  const cliRun = spawnSync(process.execPath, [detectScript, brochureFile, '--archetype', 'landing', '--json'], {encoding: 'utf8'});
  assert.equal(cliRun.status, 0, `TEMPLATE_SPINE_BROCHURE must stay exit 0 (warn-only), got ${cliRun.status}: ${cliRun.stdout}`);
  const parsed = JSON.parse(cliRun.stdout);
  assert.equal(parsed.blockers, 0, JSON.stringify(parsed.findings));
  assert.ok(parsed.codes.includes('TEMPLATE_SPINE_BROCHURE'), JSON.stringify(parsed.codes));
  const hit = parsed.findings.find((f) => f.code === 'TEMPLATE_SPINE_BROCHURE');
  assert.equal(hit.severity, 'warn');

  // Exempt Product UI archetypes must NEVER fire TEMPLATE_SPINE_BROCHURE
  for (const exemptArch of ['crm', 'dashboard', 'docs', 'mobile-app', 'pricing']) {
    const hits = scanSource(brochureHtml, 'brochure.html', {archetype: exemptArch}).filter((f) => f.code === 'TEMPLATE_SPINE_BROCHURE');
    assert.deepEqual(hits, [], `archetype=${exemptArch} must not fire TEMPLATE_SPINE_BROCHURE`);
  }
});

test('measure.mjs Playwright proof across: (1) quiet-monograph-column, (2) radiant-pigment-showcase, (3) horizontal-gallery-reel, (4) agency brochure spine', {skip}, async (t) => {
  const rootDir = mkdtempSync(join(tmpdir(), 'seenry-v100-browser-'));
  t.after(() => rmSync(rootDir, {recursive: true, force: true}));

  // -------------------------------------------------------------------------
  // Fixture 1: quiet-monograph-column (Otherkind homepage idiom)
  // -------------------------------------------------------------------------
  const dQuiet = mkdtempSync(join(rootDir, 'quiet-'));
  writeFileSync(join(dQuiet, 'index.html'), `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Otherkind — Quiet Monograph Studio</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f7f7f7; color: #262626; font-family: "Hanken Grotesk", Georgia, sans-serif; font-size: 14px; line-height: 1.62; }
  main.monograph { max-width: 452px; margin: 0 auto; padding: 64px 20px 120px; }
  .wordmark-toy svg { width: 100%; height: auto; display: block; color: #191919; }
  .bezier-overlay { opacity: 0.9; transition: opacity 180ms cubic-bezier(0.16, 1, 0.3, 1); }
  .wordmark-bar { display: flex; justify-content: space-between; align-items: center; margin: 10px 0 24px; font-family: ui-monospace, monospace; font-size: 12px; color: #525252; font-variant-numeric: tabular-nums; }
  .wordmark-bar button { min-height: 44px; padding: 0 8px; border: 0; background: transparent; color: #262626; cursor: pointer; }
  h1 { font-size: 14px; font-weight: 500; line-height: 1.55; color: #262626; margin-bottom: 14px; }
  p { color: #525252; margin-bottom: 14px; }
  a.dotted { color: #262626; text-decoration: underline dotted 1px rgba(38,38,38,0.6); text-underline-offset: 3px; }
  .whisper-row { margin: 18px 0 28px; }
  .cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .dither-card { background: #eaeaea; border-radius: 20px; box-shadow: none; padding: 12px; }
  .dither-card canvas { width: 100%; aspect-ratio: 4 / 3; image-rendering: pixelated; border-radius: 12px; display: block; margin-bottom: 8px; }
  .dither-card p { margin: 0; font-size: 13px; color: #262626; }
  .timezone-dock { position: fixed; inset: auto 0 0 0; height: 48px; z-index: 50; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; background: #f7f7f7; font-family: ui-monospace, monospace; font-size: 12px; color: #262626; font-variant-numeric: tabular-nums; }
  .timezone-dock__group { display: flex; align-items: center; gap: 16px; }
  .timezone-dock a { display: inline-flex; align-items: center; min-height: 44px; color: #262626; text-decoration: underline dotted 1px rgba(38,38,38,0.6); text-underline-offset: 3px; }
  .reticle-cursor { position: fixed; top: 0; left: 0; z-index: 90; pointer-events: none; display: inline-flex; align-items: center; gap: 6px; transform: translate3d(-200px, -200px, 0); color: #ff9500; font-family: ui-monospace, monospace; font-size: 11px; }
  @media (max-width: 520px) { .cards { grid-template-columns: 1fr; } .dock-nyc { display: none; } }
  @media (prefers-reduced-motion: reduce) { .bezier-overlay { transition: none; } .reticle-cursor { display: none; } }
</style></head>
<body>
  <main class="monograph">
    <figure class="wordmark-toy" data-craft-toy="bezier-wordmark-inspector" data-label="Inspect Bezier nodes">
      <svg data-bezier-wordmark viewBox="0 0 412 104" width="412" height="104" role="img" aria-label="Studio wordmark with Bezier nodes">
        <path d="M16 78 C16 28, 86 28, 86 78 C86 92, 70 96, 51 96 C32 96, 16 92, 16 78 Z" fill="none" stroke="currentColor" stroke-width="9"/>
        <path d="M112 24 V92 M112 56 C128 36, 166 36, 166 64 V92 M194 24 V92 M194 60 L236 32" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
        <path d="M262 78 C262 30, 326 30, 326 60 H262 M352 32 V92" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>
        <g class="bezier-overlay" data-bezier-overlay aria-hidden="true">
          <line class="handle" x1="16" y1="28" x2="86" y2="28" stroke="#ff9500" stroke-width="1"/>
          <circle class="handle" cx="16" cy="28" r="3.5" fill="#f7f7f7" stroke="#ff9500" stroke-width="1.2"/>
          <rect class="anchor" data-anchor x="48.5" y="25.5" width="5" height="5" fill="#ffffff" stroke="#ff9500" stroke-width="1.2"/>
          <rect class="anchor" data-anchor x="163.5" y="61.5" width="5" height="5" fill="#ffffff" stroke="#ff9500" stroke-width="1.2"/>
        </g>
      </svg>
      <div class="wordmark-bar">
        <button type="button" data-bezier-cycle>Cycle anchor</button>
        <output data-bezier-readout aria-live="polite">ANCHOR 01 · X:051 Y:028</output>
      </div>
    </figure>
    <h1>Northroom is a small industrial and web craft practice in Seoul and New York.</h1>
    <p>We work directly with founders on <a class="dotted" href="#work">brand systems</a>, interactive objects, and durable software interfaces.</p>
    <div class="whisper-row"><a class="dotted" href="mailto:hello@northroom.co" data-label="Direct founder inbox">hello@northroom.co</a></div>
    <div class="cards" id="work" data-craft-toy="dithered-portrait-grid">
      <article class="dither-card" data-label="Bean — Design Dog">
        <canvas data-dither="1" width="160" height="120" aria-label="Dithered portrait of Bean"></canvas>
        <p>Bean — Design Dog</p>
      </article>
      <article class="dither-card" data-label="Join Northroom">
        <canvas data-dither="2" width="160" height="120" aria-label="Open studio seat silhouette"></canvas>
        <p>(join northroom)</p>
      </article>
    </div>
  </main>
  <div class="timezone-dock" data-timezone-dock data-craft-toy="live-timezone-dock" role="contentinfo">
    <div class="timezone-dock__group">
      <span>SEOUL <time data-clock>06:42:18</time></span>
      <span class="dock-nyc">NYC <time data-clock>17:42:18</time></span>
    </div>
    <div class="timezone-dock__group">
      <a href="mailto:hello@northroom.co">Email</a>
      <a href="#work">Index</a>
    </div>
  </div>
  <!-- Reticle overlay intentionally includes coordinates + LAT token to prove copyText & contrast isolation -->
  <div class="reticle-cursor" data-reticle-cursor data-craft-toy="coordinate-reticle-cursor" aria-hidden="true">
    <span>X:0742 Y:0318 · LAT 37.56 LON 126.97 · EPOCH 2026</span>
  </div>
  <script>
    const BAYER4 = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    document.querySelectorAll('canvas[data-dither]').forEach((c) => {
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#eaeaea'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#262626';
      const s = Number(c.dataset.dither) || 1;
      for (let y = 0; y < c.height; y += 2) {
        for (let x = 0; x < c.width; x += 2) {
          const dx = (x - 80) / 36, dy = (y - 54) / 36;
          const v = dx * dx + dy * dy < 1 ? 0.3 + 0.4 * Math.sin(x * 0.1 + s) : 0.95;
          if (v < (BAYER4[((y >> 1) & 3) * 4 + ((x >> 1) & 3)] + 0.5) / 16) ctx.fillRect(x, y, 2, 2);
        }
      }
    });
  </script>
</body></html>`);

  // -------------------------------------------------------------------------
  // Fixture 2: radiant-pigment-showcase (Otherkind Cloudflare Workers idiom)
  // -------------------------------------------------------------------------
  const dPigment = mkdtempSync(join(rootDir, 'pigment-'));
  const pigmentHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kestrel Edge — Radiant Pigment Showcase</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f05a1a; color: #16100c; font-family: "Schibsted Grotesk", Georgia, sans-serif; font-size: 16px; line-height: 1.5; }
  main { min-height: 100svh; display: grid; grid-template-rows: auto 1fr auto; gap: 28px; padding: 28px 48px; }
  .top-meta { display: flex; justify-content: space-between; align-items: center; font-family: ui-monospace, monospace; font-size: 12px; }
  .stage { border: 1px solid rgba(22,16,12,0.22); border-radius: 20px; box-shadow: none; padding: 40px; display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 32px; align-items: center; }
  h1 { font-size: 84px; font-weight: 400; line-height: 0.92; letter-spacing: -0.045em; max-width: 11ch; margin-bottom: 18px; }
  .lead { font-size: 16px; max-width: 40ch; margin-bottom: 24px; }
  .nodes { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .nodes button { min-width: 48px; min-height: 44px; padding: 0 14px; border: 1px solid rgba(22,16,12,0.24); border-radius: 999px; background: transparent; color: #16100c; font-family: ui-monospace, monospace; font-size: 12px; cursor: pointer; }
  .nodes button[aria-pressed="true"] { background: #16100c; color: #fff5ee; }
  canvas { width: 360px; height: 360px; max-width: 100%; image-rendering: pixelated; display: block; margin: 0 auto; }
  .dispatch { display: flex; justify-content: space-between; align-items: center; padding-top: 16px; border-top: 1px solid rgba(22,16,12,0.22); font-family: ui-monospace, monospace; font-size: 13px; }
  .dispatch button { min-height: 44px; padding: 0 18px; background: #16100c; color: #fff5ee; border: 0; border-radius: 4px; cursor: pointer; }
  @media (max-width: 900px) { main { padding: 20px; } .stage { grid-template-columns: 1fr; padding: 20px; } h1 { font-size: 48px; } }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
</style></head>
<body>
  <main>
    <div class="top-meta"><span>KESTREL EDGE</span><span>330 CITIES · 0MS COLD START</span></div>
    <section class="stage" data-craft-toy="procedural-halftone-canvas" data-halftone-stage>
      <div>
        <h1>Run code at the edge.</h1>
        <p class="lead">Deploy V8 isolates across 330 cities in under four seconds.</p>
        <div class="nodes" role="group" aria-label="Edge nodes">
          <button type="button" data-reticle-node aria-pressed="true">SFO</button>
          <button type="button" data-reticle-node aria-pressed="false">LHR</button>
          <button type="button" data-reticle-node aria-pressed="false">ICN</button>
          <button type="button" data-reticle-node aria-pressed="false">ZRH</button>
        </div>
        <p aria-live="polite" id="node-out">SFO · 4.2ms edge cold start</p>
      </div>
      <canvas id="bayer-globe" width="360" height="360" aria-label="Interactive Bayer-dithered 3D globe"></canvas>
    </section>
    <div class="dispatch">
      <code>npx kestrel-edge deploy</code>
      <button type="button" id="copy-cmd">Copy command</button>
    </div>
  </main>
  <script>
    const canvas = document.getElementById('bayer-globe');
    const ctx = canvas.getContext('2d');
    const BAYER4 = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    const step = 4, w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2, rad = w * 0.42;
    ctx.fillStyle = '#f05a1a'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff5ee';
    for (let py = 0; py < h; py += step) {
      for (let px = 0; px < w; px += step) {
        const dx = (px - cx) / rad, dy = (py - cy) / rad, d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const dz = Math.sqrt(1 - d2);
        const light = Math.max(0, Math.min(1, dx * -0.45 + dy * -0.45 + dz * 0.78));
        if (light > (BAYER4[((py / step) & 3) * 4 + ((px / step) & 3)] + 0.5) / 16) ctx.fillRect(px, py, step - 1, step - 1);
      }
    }
  </script>
</body></html>`;
  writeFileSync(join(dPigment, 'index.html'), pigmentHtml);

  // -------------------------------------------------------------------------
  // Fixture 3: horizontal-gallery-reel (Otherkind Case Studies idiom)
  // -------------------------------------------------------------------------
  const dReel = mkdtempSync(join(rootDir, 'reel-'));
  writeFileSync(join(dReel, 'index.html'), `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Northroom — Selected Works Reel</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: #f7f7f7; color: #262626; font-family: "Hanken Grotesk", Georgia, sans-serif; font-size: 14px; overflow-x: clip; }
  .reel-top { display: flex; justify-content: space-between; align-items: center; padding: 20px 28px; }
  .reel-top a, .reel-top button { min-height: 44px; display: inline-flex; align-items: center; padding: 0 12px; color: #262626; text-decoration: none; border: 0; background: transparent; cursor: pointer; font-family: ui-monospace, monospace; font-size: 12px; }
  .reel-track { display: flex; gap: 20px; padding: 12px 28px 40px; overflow-x: auto; scroll-snap-type: x proximity; width: 100%; }
  .reel-plate { flex: 0 0 auto; width: 580px; height: 520px; border-radius: 24px; box-shadow: none; background: #e9e9e7; padding: 28px; display: flex; flex-direction: column; justify-content: space-between; scroll-snap-align: start; }
  .reel-plate h1, .reel-plate h2 { font-size: 28px; font-weight: 400; letter-spacing: -0.025em; }
  .reel-plate p { color: #525252; max-width: 36ch; }
  .reticle-cursor { position: fixed; top: 0; left: 0; pointer-events: none; transform: translate3d(-200px,-200px,0); }
  @media (prefers-reduced-motion: reduce) { .reticle-cursor { display: none; } }
</style></head>
<body>
  <div class="reel-top">
    <a href="#start">BACK</a>
    <output data-reel-counter>01 / 04</output>
    <div><button type="button" data-reel-prev>Prev</button><button type="button" data-reel-next>Next</button></div>
  </div>
  <main id="start" data-craft-toy="horizontal-exhibition-strip">
    <div class="reel-track" data-horizontal-reel tabindex="0" aria-label="Exhibition plates">
      <figure class="reel-plate" data-label="01 · Edge Network"><h1>Cloudflare Workers</h1><p>Halftone 3D globe identity and developer launch surface — 2026.</p></figure>
      <figure class="reel-plate" data-label="02 · Acoustic Monitor"><h2>Kansei Reference</h2><p>Machined aluminum enclosure and field calibration companion — 2026.</p></figure>
      <figure class="reel-plate" data-label="03 · Archival Index"><h2>Monograph Press</h2><p>Quiet typographic publishing system for independent architectural essays — 2025.</p></figure>
      <figure class="reel-plate" data-label="04 · End of Reel"><h2>Inquire</h2><p>Direct projects with founding teams in Seoul and New York.</p></figure>
    </div>
  </main>
  <div class="reticle-cursor" data-reticle-cursor data-craft-toy="coordinate-reticle-cursor" aria-hidden="true">X:0000 Y:0000</div>
</body></html>`);

  // -------------------------------------------------------------------------
  // Fixture 4: Repetitive Agency Brochure (3-input form + dark giant colophon, 0 toys)
  // -------------------------------------------------------------------------
  const dBrochure = mkdtempSync(join(rootDir, 'brochure-'));
  const brochureHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Halstead Studio — Digital Product Agency</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f6f6f4; color: #16181c; font-family: "Hanken Grotesk", Georgia, sans-serif; font-size: 16px; line-height: 1.55; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 20px 48px; border-bottom: 1px solid rgba(22,24,28,0.10); }
  header a { color: #16181c; text-decoration: none; }
  nav { display: flex; gap: 24px; }
  section { padding: 72px 48px; }
  h1 { font-size: 84px; font-weight: 400; line-height: 0.94; letter-spacing: -0.04em; margin-bottom: 20px; }
  h2 { font-size: 40px; font-weight: 400; margin-bottom: 16px; }
  p { max-width: 56ch; margin-bottom: 20px; }
  .cta { display: inline-flex; align-items: center; min-height: 44px; padding: 0 22px; background: #16181c; color: #ffffff; text-decoration: none; }
  form { display: grid; gap: 14px; max-width: 480px; }
  label { display: block; font-size: 14px; font-weight: 500; margin-bottom: 4px; }
  input, textarea { width: 100%; min-height: 44px; padding: 10px 12px; border: 1px solid rgba(22,24,28,0.20); background: #ffffff; color: #16181c; }
  button[type="submit"] { min-height: 44px; padding: 0 24px; background: #16181c; color: #ffffff; border: 0; cursor: pointer; justify-self: start; }
  footer { background: #0d0e11; color: #f6f6f4; min-height: 320px; padding: 72px 48px 36px; display: flex; flex-direction: column; justify-content: space-between; }
  .footer-wordmark { font-size: 120px; font-weight: 400; line-height: 0.82; letter-spacing: -0.05em; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
</style></head>
<body>
  <header>
    <a href="/"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="4" fill="currentColor"/><rect x="2" y="14" width="12" height="4" fill="currentColor"/></svg> Halstead</a>
    <nav><a href="#about">About</a><a href="#contact">Contact</a></nav>
  </header>
  <main>
    <section>
      <h1>Digital systems for global teams.</h1>
      <p>We help technology companies ship websites, design systems, and flagship product launches.</p>
      <a class="cta" href="#contact">Start a project</a>
    </section>
    <section id="about">
      <h2>About the studio</h2>
      <p>Our team works across brand strategy, interface architecture, and frontend engineering.</p>
    </section>
    <section id="contact">
      <h2>Start a conversation</h2>
      <form>
        <div><label for="b-name">Full name</label><input id="b-name" type="text" placeholder="Jane Doe"></div>
        <div><label for="b-email">Work email</label><input id="b-email" type="email" placeholder="jane@company.com"></div>
        <div><label for="b-notes">Project scope</label><textarea id="b-notes" placeholder="Timeline and goals"></textarea></div>
        <button type="submit">Send inquiry</button>
      </form>
    </section>
  </main>
  <footer>
    <p>© 2026 Halstead Studio · London</p>
    <div class="footer-wordmark">HALSTEAD</div>
  </footer>
</body></html>`;
  writeFileSync(join(dBrochure, 'index.html'), brochureHtml);

  const [sQuiet, sPigment, sReel, sBrochure] = await Promise.all([
    serveDir(dQuiet),
    serveDir(dPigment),
    serveDir(dReel),
    serveDir(dBrochure),
  ]);

  try {
    // 1. quiet-monograph-column (1440 + 390)
    const [quietDesktop, quietMobile] = await measureUrl({
      url: sQuiet.url,
      widths: [1440, 390],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'studio',
    });
    assert.equal(quietDesktop.hero.narrowEditorialColumn, true, 'expected narrowEditorialColumn === true');
    assert.equal(quietDesktop.hero.hasInteractiveSvgWordmark, true, 'expected hasInteractiveSvgWordmark === true');
    assert.equal(quietDesktop.hero.hasFixedBottomDock, true, 'expected hasFixedBottomDock === true');
    assert.equal(quietDesktop.hero.conceptMode, 'quiet-monograph', `expected quiet-monograph, got ${quietDesktop.hero.conceptMode}`);
    assert.equal(quietDesktop.brand.hasCustomWordmark, true, 'colossal Bezier SVG wordmark must satisfy hasCustomWordmark');
    assert.equal(quietDesktop.typography.isMonoscale, true, '0-hairline quiet monograph must infer isMonoscale === true');
    assert.equal(quietDesktop.hierarchy, 'clear', 'quiet monograph monoscale must have hierarchy === clear');
    assert.equal(quietDesktop.typography.timidDisplayTension, false);
    assert.equal(quietDesktop.surfaces.decorativeUnderlineCount, 0, 'dotted editorial & dock links must be exempted from decorativeUnderlineCount');
    assert.equal(quietDesktop.surfaces.heroSecondaryUnderline, false);
    assert.equal(quietDesktop.surfaces.restingCardShadowCount, 0);
    assert.equal(quietDesktop.richness.hasSignatureCraftToy, true);
    assert.equal(quietDesktop.richness.signatureCraftToyKind, 'bezier-wordmark-inspector');
    assert.equal(quietDesktop.sections.hasAgencyFormColophonSpine, false);
    assert.equal(quietDesktop.tier4.coldSpecJargonCount, 0, 'reticle cursor readout must be isolated from copyText');
    assert.equal(quietDesktop.contrastFailures, 0);
    assert.equal(quietDesktop.overflow, 0);
    assert.equal(quietMobile.overflow, 0);

    // 2. radiant-pigment-showcase
    const [pigmentRender] = await measureUrl({
      url: sPigment.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'marketing',
    });
    assert.equal(pigmentRender.hero.conceptMode, 'radiant-pigment', `expected radiant-pigment, got ${pigmentRender.hero.conceptMode}`);
    assert.equal(pigmentRender.hero.hasRadiantPigmentStage, true);
    assert.equal(pigmentRender.richness.hasSignatureCraftToy, true);
    assert.equal(pigmentRender.richness.signatureCraftToyKind, 'procedural-halftone-canvas');
    assert.equal(pigmentRender.tier4.isBoneVermilionSpecSheet, false);
    assert.equal(pigmentRender.surfaces.restingCardShadowCount, 0);
    assert.equal(pigmentRender.sections.hasAgencyFormColophonSpine, false);
    assert.equal(pigmentRender.overflow, 0);
    // Confirm detect.mjs spares this exact pigment fixture's Bayer halftone canvas
    const pigmentScan = scanSource(pigmentHtml, 'index.html', {archetype: 'marketing'});
    assert.ok(!pigmentScan.some((f) => f.code === 'SYNTHETIC_CANVAS_CRUTCH'), JSON.stringify(pigmentScan));
    assert.equal(pigmentScan.filter((f) => f.severity === 'high').length, 0, JSON.stringify(pigmentScan));

    // 3. horizontal-gallery-reel
    const [reelRender] = await measureUrl({
      url: sReel.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'studio',
    });
    assert.equal(reelRender.hero.conceptMode, 'horizontal-reel', `expected horizontal-reel, got ${reelRender.hero.conceptMode}`);
    assert.equal(reelRender.richness.hasSignatureCraftToy, true);
    assert.equal(reelRender.richness.signatureCraftToyKind, 'horizontal-exhibition-strip');
    assert.equal(reelRender.overflow, 0, 'horizontal-gallery-reel must maintain 0 body overflow');
    assert.equal(reelRender.surfaces.restingCardShadowCount, 0);
    assert.equal(reelRender.sections.hasAgencyFormColophonSpine, false);

    // 4. repetitive agency brochure spine
    const [brochureRender] = await measureUrl({
      url: sBrochure.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'landing',
    });
    assert.equal(brochureRender.richness.hasSignatureCraftToy, false);
    assert.equal(brochureRender.richness.signatureCraftToyKind, null);
    assert.equal(brochureRender.sections.hasAgencyFormColophonSpine, true, 'expected hasAgencyFormColophonSpine === true on repetitive brochure');
    const brochureScan = scanSource(brochureHtml, 'index.html', {archetype: 'landing'});
    const spineHit = brochureScan.find((f) => f.code === 'TEMPLATE_SPINE_BROCHURE');
    assert.ok(spineHit, `expected TEMPLATE_SPINE_BROCHURE in ${JSON.stringify(brochureScan)}`);
    assert.equal(spineHit.severity, 'warn');
  } finally {
    await Promise.all([sQuiet.close(), sPigment.close(), sReel.close(), sBrochure.close()]);
  }
});

test('phone comparison ignores stale desktop images and never discloses private file names', {skip}, () => {
  const tmp = mkdtempSync(join(tmpdir(), 'seenry-phone-'));
  const script = resolve(repoRoot, 'skills/seenry/scripts/review_board.mjs');
  const page = join(tmp,'sample.html');
  const run = (...args) => spawnSync(process.execPath,[script,page,'--observations','--widths','390','--out',tmp,'--playwright',playwright,...args],{encoding:'utf8',timeout:60000});
  try {
    writeFileSync(page, '<!doctype html><title>Example</title><style>body{margin:0;min-height:200vh}main{width:calc(100% + .0625rem - 1px)}p{font:1rem monospace;overflow-wrap:anywhere;width:150px}</style><main><p>Availability</p></main>');
    writeFileSync(join(tmp,'first-1440.png'), 'stale file');
    writeFileSync(join(tmp,'full-1440.png'), 'stale file');
    const reference = join(tmp,'private-label.png');
    const missing = run('--refs',reference);
    assert.equal(missing.status,2);
    assert.match(missing.stderr,/Reference 1/);
    assert.doesNotMatch(missing.stderr,/private-label/);
    assert.equal(run('--ref-width','1440').status,2);
    writeFileSync(reference, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64'));
    const result=run('--refs',reference);
    assert.equal(result.status,0,result.stderr);
    const json=readFileSync(join(tmp,'board.json'),'utf8');
    assert.doesNotMatch(json,/private-label/);
    assert.match(result.stdout,/390px inspect split words at double root text size/);
    assert.match(result.stdout,/390px inspect 1px extra overflow/);
    assert.equal(JSON.parse(json).blockers,0,'advisories should remain separate from blockers');
    assert.doesNotMatch(result.stdout,/Availability|private-label/);
    assert.deepEqual(JSON.parse(json).comparison,{width:390,references:1,file:'first.png'});
    const sheet = readFileSync(join(tmp,'first.png'));
    assert.equal(sheet.readUInt32BE(16),828);
    assert.ok(sheet.readUInt32BE(20)<940, 'the second crop should stay beside the first');
    assert.equal(readFileSync(join(tmp,'first-390.png')).readUInt32BE(16),390);
  } finally {
    rmSync(tmp,{recursive:true,force:true});
  }
});
