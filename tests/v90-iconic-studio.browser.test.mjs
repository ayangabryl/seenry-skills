// Browser & CI regression tests for Seenry v9.0.0 / Iconic Top-5 Studio Engine:
// - Uniform v9.0.0 across all 14 skills, SKILL.md budgets (<= 120 lines & < 1,297 words), bans.md < 140 chars
// - references/iconic-direction.md 5 CSS-explicit Hero Blueprints, Zero-Photo Poster Mastery, Product UI exemption
// - start.mjs iconicHeroBlueprint / headerSilhouette / zeroPhotoFallback / tonalInversionPlan / scaleTensionTarget (<= 62 lines)
// - detect.mjs warn-only (exit 0) brand-landing checks (strictly scoped to landing|marketing|studio|ecommerce|vsl)
// - measure.mjs 6 real DOM-measured signals across:
//   (1) Full-bleed Iconic Cinema hero + dark chapter inversion + bespoke wordmark + GPU measured motion
//   (2) 8/10 Boxed-photo boutique layout (boxedPhotoUnderHeaderTrap === true, tonalInversionCount < 2)
//   (3) Zero-photo Monumental Typographic Poster (zeroPhotoPosterMode === true, displayBodyRatio >= 5.5)
//   (4) Asymmetric Edge-Bleed split hero & exempt Product UI CRM workspace
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createServer} from 'node:http';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {deflateSync} from 'node:zlib';
import {
  STUDIO_LINEAGES,
  ICONIC_SURFACE_ARCHETYPES,
  ICONIC_HERO_BLUEPRINTS,
  resolveIconicBlueprint,
  resolveIconicDirection,
  expandBrief,
  bans,
} from '../skills/seenry/scripts/start.mjs';
import {measureUrl} from '../skills/seenry/scripts/measure.mjs';
import {scanSource} from '../skills/seenry/scripts/detect.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const startScript = resolve(repoRoot, 'skills/seenry/scripts/start.mjs');
const detectScript = resolve(repoRoot, 'skills/seenry/scripts/detect.mjs');
const unlinkedConfig = mkdtempSync(join(tmpdir(), 'seenry-v90-config-'));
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

// Pure-Node textured PNG builder so fixtures carry genuine raster plates.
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

test('v9.0.0 uniform skill versions, SKILL.md strict budgets, iconic-direction.md playbook, and bans.md < 140 chars', () => {
  const skillDirs = readdirSync(resolve(repoRoot, 'skills')).filter((n) => existsSync(resolve(repoRoot, 'skills', n, 'SKILL.md')));
  assert.equal(skillDirs.length, 14);
  for (const name of skillDirs) {
    const md = readFileSync(resolve(repoRoot, 'skills', name, 'SKILL.md'), 'utf8');
    assert.match(md, /version:\s*"(?:9\.0\.0|10\.\d+\.\d+)"/, `${name}/SKILL.md must be version 9.0.0 or 10.x`);
  }

  const skill = readFileSync(resolve(repoRoot, 'skills/seenry/SKILL.md'), 'utf8');
  const lines = skill.split('\n').length;
  const words = skill.split(/\s+/).length;
  assert.ok(lines <= 120, `SKILL.md has ${lines} lines (must be <= 120)`);
  assert.ok(words < 1297, `SKILL.md has ${words} words (must be < 1297)`);
  assert.match(skill, /references\/iconic-direction\.md/);

  const iconicDoc = readFileSync(resolve(repoRoot, 'skills/seenry/references/iconic-direction.md'), 'utf8');
  for (const bp of ICONIC_HERO_BLUEPRINTS) {
    assert.ok(iconicDoc.includes(bp), `iconic-direction.md missing blueprint ${bp}`);
  }
  assert.match(iconicDoc, /prefers-reduced-motion/i);
  assert.match(iconicDoc, /Exempt Product UI/i);
  assert.match(iconicDoc, /Zero-Photo/i);

  const briefDoc = readFileSync(resolve(repoRoot, 'skills/seenry/references/brief-expansion.md'), 'utf8');
  assert.match(briefDoc, /Zero-Photo Fallback Contract/i);
  assert.match(briefDoc, /iconic-direction\.md/);

  const bansMd = readFileSync(resolve(repoRoot, 'skills/seenry/references/bans.md'), 'utf8');
  assert.match(bansMd, /Boxed-photo-under-white-bar hero trap/i);
  assert.match(bansMd, /Cloned 3-zone SaaS header/i);
  assert.match(bansMd, /Flat single-tone landing scroll/i);
  const banLines = bans();
  assert.ok(banLines.every((l) => !l.includes('\n') && l.length < 140), 'all bans.md first sentences must stay < 140 chars');
});

test('start.mjs emits all 5 Iconic Direction fields on brand/landing surfaces, exempts CRM/dashboard/mobile-app, keeps 1:1 MCP lineages & <= 62 lines', () => {
  const mcp = JSON.parse(readFileSync(resolve(repoRoot, 'skills/seenry/references/mcp-tools.json'), 'utf8'));
  const canonicalLineages = mcp.tools.find((t) => t.name === 'design_direction').inputSchema.properties.studioLineage.enum;
  assert.deepEqual([...STUDIO_LINEAGES].sort(), [...canonicalLineages].sort());
  assert.equal(ICONIC_HERO_BLUEPRINTS.length, 5);
  assert.deepEqual([...ICONIC_SURFACE_ARCHETYPES].sort(), ['ecommerce', 'landing', 'marketing', 'studio', 'vsl']);

  // Brand / landing cases covering all 5 blueprints
  const iconicCases = [
    {prompt: 'build me a landing page for my airplane company', bp: 'fullbleed-horizon-cinema', hdr: 'transparent-floating-rail'},
    {prompt: 'make a website for my dental clinic', bp: 'asymmetric-edge-bleed', hdr: 'integrated-column-masthead'},
    {prompt: 'build a landing page for my law firm', bp: 'editorial-broadsheet-grid', hdr: 'broadsheet-edition-rule'},
    {prompt: 'dark developer cli landing page for postgres', bp: 'darkroom-hardware-stage', hdr: 'darkroom-telemetry-bar'},
    {prompt: 'zero-photo typographic poster landing page for a type foundry', bp: 'monumental-poster-zero-photo', hdr: 'hairline-poster-masthead'},
    {prompt: 'create a vsl funnel for my fitness coaching program', bp: 'fullbleed-horizon-cinema', hdr: 'transparent-floating-rail'},
  ];

  for (const tc of iconicCases) {
    const cli = runStart([tc.prompt, '--no-taste']);
    assert.equal(cli.status, 0, cli.stderr);
    const outLines = cli.stdout.split('\n').length;
    assert.ok(outLines <= 62, `"${tc.prompt}" printed ${outLines} lines (must be <= 62)`);
    assert.match(cli.stdout, new RegExp(`Hero: ${tc.bp} \\(${tc.hdr}\\)`), tc.prompt);

    const jsonRun = runStart(['--json', '--no-taste', tc.prompt]);
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const data = JSON.parse(jsonRun.stdout);
    assert.equal(data.iconicHeroBlueprint, tc.bp, tc.prompt);
    assert.equal(data.headerSilhouette, tc.hdr, tc.prompt);
    assert.ok(data.zeroPhotoFallback === 'monumental-poster-zero-photo' || data.zeroPhotoFallback === 'darkroom-hardware-stage');
    assert.match(data.tonalInversionPlan, /content changes/);
    assert.doesNotMatch(data.tonalInversionPlan + data.scaleTensionTarget, />=|mandatory/);
    assert.match(data.scaleTensionTarget, /clamp\(/);
    assert.equal(data.briefExpansion.iconicHeroBlueprint, tc.bp);
    assert.equal(data.briefExpansion.headerSilhouette, tc.hdr);
  }

  // Zero-photo override resolves to monumental-poster-zero-photo or darkroom-hardware-stage
  assert.equal(resolveIconicBlueprint('landing', 'healthcare', 'light', 'tactile-warm-humanist', 'dental clinic', false), 'monumental-poster-zero-photo');
  assert.equal(resolveIconicBlueprint('landing', 'developer', 'dark', 'precision-obsidian-tool', 'cli tool', false), 'darkroom-hardware-stage');

  // Exempt Product UI / Native Mobile surfaces MUST return null for iconic fields
  for (const exemptPrompt of [
    'build a crm for my real estate brokerage',
    'design a mobile app for tracking coffee habits',
    'build a treasury analytics dashboard for ops teams',
    'create api documentation quickstart portal',
  ]) {
    const jsonRun = runStart(['--json', '--no-taste', exemptPrompt]);
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const data = JSON.parse(jsonRun.stdout);
    assert.equal(data.iconicHeroBlueprint, null, `"${exemptPrompt}" (${data.archetype}) must be exempt from Iconic Hero Blueprints`);
    assert.equal(data.headerSilhouette, null);
    assert.equal(data.zeroPhotoFallback, null);
    assert.equal(data.tonalInversionPlan, null);
    assert.equal(data.scaleTensionTarget, null);
  }

  assert.equal(resolveIconicDirection('crm', 'real-estate', 'light', 'spatial-crm-workspace').iconicHeroBlueprint, null);
  assert.equal(expandBrief('build a crm for my real estate brokerage', 'crm').iconicHeroBlueprint, null);
});

test('detect.mjs emits warn-only (exit 0) brand-landing checks strictly on iconic surfaces and NEVER on crm/dashboard/mobile-app', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v90-detect-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));

  const boutiqueHtml = `<!doctype html>
<html lang="en"><head><title>Bramwell Air</title><style>
  body { background: #f3f6f9; color: #0c1929; font-family: "Albert Sans", sans-serif; font-size: 16px; }
  h1 { font-size: 60px; font-weight: 400; letter-spacing: -0.03em; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head><body>
  <header><a href="/"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="4"/><rect x="2" y="14" width="12" height="4"/></svg>Bramwell</a></header>
  <main>
    <section>
      <h1>Direct alpine charter routes.</h1>
      <div class="hero-placeholder"></div>
      <img src="https://placehold.co/1200x800" width="1200" height="800" alt="Placeholder frame">
    </section>
  </main>
</body></html>`;
  const file = join(dir, 'index.html');
  writeFileSync(file, boutiqueHtml);

  // On iconic landing archetype -> warn about missing media alone, exit code stays 0!
  const landingRun = spawnSync(process.execPath, [detectScript, file, '--archetype', 'landing', '--json'], {encoding: 'utf8'});
  assert.equal(landingRun.status, 0, `warn-only iconic checks must exit 0, got ${landingRun.status}: ${landingRun.stdout}`);
  const landingJson = JSON.parse(landingRun.stdout);
  assert.equal(landingJson.blockers, 0);
  assert.ok(landingJson.codes.includes('ICONIC_ZERO_PHOTO_PLACEHOLDER'), JSON.stringify(landingJson.codes));
  assert.ok(!landingJson.codes.includes('ICONIC_SCALE_TENSION'), JSON.stringify(landingJson.codes));
  for (const code of ['ICONIC_ZERO_PHOTO_PLACEHOLDER']) {
    const f = landingJson.findings.find((x) => x.code === code);
    assert.equal(f.severity, 'warn');
  }

  // On exempt Product UI / Mobile archetypes -> ZERO iconic checks fire!
  for (const exemptArch of ['crm', 'dashboard', 'mobile-app', 'docs', 'pricing']) {
    const findings = scanSource(boutiqueHtml, 'index.html', {archetype: exemptArch});
    const iconicHits = findings.filter((f) => f.code.startsWith('ICONIC_'));
    assert.deepEqual(iconicHits, [], `archetype=${exemptArch} must never trigger ICONIC_* checks: ${JSON.stringify(iconicHits)}`);
  }

  // Monumental >= 72px landing with real local asset fires ZERO ICONIC_* warnings!
  const iconicCleanHtml = boutiqueHtml
    .replace('font-size: 60px;', 'font-size: clamp(3.75rem, 8vw, 8.25rem);')
    .replace('<div class="hero-placeholder"></div>', '')
    .replace('https://placehold.co/1200x800', './assets/hero.jpg');
  const cleanHits = scanSource(iconicCleanHtml, 'index.html', {archetype: 'landing'}).filter((f) => f.code.startsWith('ICONIC_'));
  assert.deepEqual(cleanHits, [], JSON.stringify(cleanHits));
});

test('measure.mjs proves all 6 Iconic signals on: (1) full-bleed iconic hero, (2) 8/10 boxed-photo boutique, (3) zero-photo monumental poster, (4) asymmetric edge-bleed & exempt CRM', {skip}, async (t) => {
  const rootDir = mkdtempSync(join(tmpdir(), 'seenry-v90-browser-'));
  t.after(() => rmSync(rootDir, {recursive: true, force: true}));

  // -------------------------------------------------------------------------
  // Fixture 1: Full-Bleed Iconic Hero (`fullbleed-horizon-cinema`)
  // -------------------------------------------------------------------------
  const dIconic = mkdtempSync(join(rootDir, 'iconic-'));
  writeFileSync(join(dIconic, 'horizon.png'), makeTexturedPng(1440, 900, [16, 26, 38], [62, 96, 134], 21));
  writeFileSync(join(dIconic, 'cabin.png'), makeTexturedPng(960, 640, [24, 30, 36], [148, 122, 88], 22));
  writeFileSync(join(dIconic, 'index.html'), `<!doctype html>
<html lang="en" data-seenry-archetype="landing">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bramwell Air — Direct Alpine Charter</title>
<style>
  :root { --paper: #f3f6f9; --obsidian: #0a0b0d; --ink: #0c1929; --light-ink: #f4f7fa; --accent: #164b8a; --hairline: rgba(12,25,41,0.14); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--paper); color: var(--ink); font-family: "Albert Sans", Georgia, sans-serif; font-size: 16px; line-height: 1.55; }
  .cinema-nav { position: fixed; inset: 0 0 auto 0; z-index: 40; display: flex; justify-content: space-between; align-items: center; padding: 24px 48px; background: transparent; color: var(--light-ink); }
  .wordmark { display: inline-flex; align-items: center; gap: 10px; font-family: "Albert Sans", sans-serif; font-size: 15px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: inherit; text-decoration: none; }
  .cinema-links { display: flex; gap: 32px; font-size: 14px; }
  .cinema-links a { color: inherit; text-decoration: none; }
  .hero-cinema { position: relative; width: 100%; height: 100svh; min-height: 760px; overflow: hidden; background: var(--obsidian); color: var(--light-ink); }
  .hero-cinema__plate { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 0; }
  .hero-cinema__stage { position: relative; z-index: 2; height: 100%; display: grid; grid-template-rows: 1fr auto; padding: 112px 48px 36px; }
  h1 { font-family: "Albert Sans", sans-serif; font-size: 96px; font-weight: 400; line-height: 0.90; letter-spacing: -0.045em; max-width: 11ch; color: var(--light-ink); }
  .hero-dock { display: flex; justify-content: space-between; align-items: flex-end; gap: 32px; padding-top: 24px; border-top: 1px solid rgba(244,247,250,0.22); }
  .hero-dock p { max-width: 44ch; color: rgba(244,247,250,0.9); }
  .btn-sharp { display: inline-flex; align-items: center; min-height: 48px; padding: 0 24px; background: var(--light-ink); color: var(--ink); text-decoration: none; font-weight: 500; transition: transform 140ms cubic-bezier(0.16, 1, 0.3, 1); }
  .btn-sharp:active { transform: scale(0.97); }
  .thesis-band { background: var(--paper); color: var(--ink); padding: 96px 48px; }
  .thesis-band h2 { font-size: 64px; font-weight: 400; letter-spacing: -0.04em; line-height: 0.96; margin-bottom: 20px; }
  .thesis-band p { max-width: 54ch; }
  .darkroom-chapter { background: var(--obsidian); color: var(--light-ink); padding: 104px 48px; display: grid; grid-template-columns: 5fr 7fr; gap: 48px; align-items: center; }
  .darkroom-chapter h2 { font-size: 72px; font-weight: 400; letter-spacing: -0.042em; line-height: 0.94; margin-bottom: 20px; }
  .darkroom-chapter p { max-width: 46ch; color: rgba(244,247,250,0.86); }
  .plate-reveal { clip-path: inset(0 0 0 0); opacity: 1; transition: clip-path 780ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease-out; overflow: hidden; }
  .plate-reveal img { width: 100%; height: auto; display: block; transition: transform 900ms cubic-bezier(0.16, 1, 0.3, 1); }
  .plate-reveal:hover img { transform: scale(1.03); }
  .ledger-band { background: var(--paper); color: var(--ink); padding: 96px 48px; }
  .index-ledger { border-bottom: 1px solid var(--hairline); margin-top: 28px; }
  .index-ledger:hover .index-row:not(:hover) { opacity: 0.42; }
  .index-row { display: grid; grid-template-columns: 80px 1.5fr 1fr; padding: 20px 0; border-top: 1px solid var(--hairline); transition: opacity 220ms ease; }
  .index-row__title { transition: transform 280ms cubic-bezier(0.16, 1, 0.3, 1); }
  .index-row:hover .index-row__title { transform: translateX(8px); }
  .line-mask > span { display: block; transform: translateY(0); transition: transform 640ms cubic-bezier(0.16, 1, 0.3, 1); }
  @media (prefers-reduced-motion: reduce) {
    .plate-reveal, .plate-reveal img, .line-mask > span, .index-row, .index-row__title, .btn-sharp {
      clip-path: none !important; opacity: 1 !important; transform: none !important; transition: none !important;
    }
  }
</style></head>
<body>
  <header class="cinema-nav">
    <a href="#top" class="wordmark" data-wordmark>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="3" fill="currentColor"/><polygon points="2,19 22,12 22,16 2,19" fill="currentColor"/></svg>
      <span>BRAMWELL<sup class="wordmark-sup">AIR</sup></span>
    </a>
    <nav class="cinema-links" aria-label="Primary">
      <a href="#thesis">Routes</a>
      <a href="#cabin">Cabin</a>
      <a href="#ledger">Fleet</a>
    </nav>
  </header>
  <main id="top">
    <section class="hero-cinema">
      <img class="hero-cinema__plate" src="horizon.png" width="1440" height="900" alt="Dawn charter jet staged on alpine tarmac">
      <div class="hero-cinema__stage">
        <h1><span class="line-mask"><span>Direct Alpine</span></span><span class="line-mask"><span>charter.</span></span></h1>
        <div class="hero-dock">
          <p>Owned Pilatus PC-24 and Challenger 350 hulls stationed across Zurich, Geneva, and Saanen with direct crew dispatch.</p>
          <a class="btn-sharp" href="#ledger">Plan a route</a>
        </div>
      </div>
    </section>
    <section class="thesis-band" id="thesis">
      <h2>Eighteen minutes to wheels up.</h2>
      <p>Every aircraft is flown by our salaried Swiss flight crews with guaranteed hull availability across Alpine airfields year-round.</p>
    </section>
    <section class="darkroom-chapter" id="cabin">
      <div>
        <h2>Quiet acoustic cabins at FL450.</h2>
        <p>Unbleached wool club seating, hand-oiled Alpine walnut tables, and 4,850 ft cabin altitude tuned for rested continental arrivals.</p>
      </div>
      <figure class="plate-reveal"><img src="cabin.png" width="960" height="640" alt="Wool club seating inside Bramwell cabin"></figure>
    </section>
    <section class="ledger-band" id="ledger">
      <h2>Owned Fleet Index</h2>
      <div class="index-ledger" data-filter="fleet">
        <div class="index-row"><span>01</span><span class="index-row__title">Pilatus PC-24</span><span>2,000 nm · 8 pax</span></div>
        <div class="index-row"><span>02</span><span class="index-row__title">Challenger 350</span><span>3,200 nm · 10 pax</span></div>
      </div>
    </section>
  </main>
</body></html>`);

  // -------------------------------------------------------------------------
  // Fixture 2: 8/10 Boxed-Photo Boutique Layout (trap + single-tone scroll)
  // -------------------------------------------------------------------------
  const dBoutique = mkdtempSync(join(rootDir, 'boutique-'));
  writeFileSync(join(dBoutique, 'boxed.png'), makeTexturedPng(1000, 560, [215, 224, 232], [58, 92, 134], 31));
  writeFileSync(join(dBoutique, 'index.html'), `<!doctype html>
<html lang="en" data-seenry-archetype="landing">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Polite Boutique Charter</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f3f6f9; color: #16181d; font-family: Inter, system-ui, sans-serif; font-size: 16px; line-height: 1.55; }
  header { position: sticky; top: 0; height: 68px; background: #ffffff; border-bottom: 1px solid rgba(22,24,29,0.10); display: flex; justify-content: space-between; align-items: center; padding: 0 48px; }
  header a { color: #16181d; text-decoration: none; font-size: 16px; font-weight: 500; }
  nav { display: flex; gap: 24px; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 0 48px; }
  section { padding: 56px 0; }
  .sec-a { background: #f3f6f9; }
  .sec-b { background: #f7f8fa; }
  .sec-c { background: #eff3f7; }
  .sec-d { background: #f5f7f9; }
  h1 { font-size: 60px; font-weight: 500; line-height: 1.04; letter-spacing: -0.025em; margin-bottom: 16px; }
  p { max-width: 56ch; margin-bottom: 24px; }
  .boxed-frame { border-radius: 12px; overflow: hidden; border: 1px solid rgba(22,24,29,0.12); }
  .boxed-frame img { width: 100%; height: 420px; object-fit: cover; display: block; border-radius: 12px; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <header>
    <a href="/">Bramwell</a>
    <nav><a href="#a">Routes</a><a href="#b">Fleet</a><a href="#c">Safety</a><a href="#d">Contact</a></nav>
  </header>
  <main>
    <section class="sec-a" id="a"><div class="wrap">
      <h1>Direct charter routes across Europe.</h1>
      <p>Private aviation flights connecting Zurich, Geneva, and regional alpine airfields with transparent hourly charter pricing.</p>
      <figure class="boxed-frame"><img src="boxed.png" width="1000" height="560" alt="Charter aircraft in boxed card"></figure>
    </div></section>
    <section class="sec-b" id="b"><div class="wrap"><h2>Owned Fleet</h2><p>Every airframe is maintained in-house by certified engineers stationed at our regional hangar facility.</p></div></section>
    <section class="sec-c" id="c"><div class="wrap"><h2>Safety Record</h2><p>Independent third-party operational audits are published every quarter for charter members and brokers.</p></div></section>
    <section class="sec-d" id="d"><div class="wrap"><h2>Flight Desk</h2><p>Reach our licensed dispatch team twenty-four hours a day for direct itinerary coordination.</p></div></section>
  </main>
</body></html>`);

  // -------------------------------------------------------------------------
  // Fixture 3: Zero-Photo Monumental Typographic Poster (`monumental-poster-zero-photo`)
  // -------------------------------------------------------------------------
  const dPoster = mkdtempSync(join(rootDir, 'poster-'));
  writeFileSync(join(dPoster, 'index.html'), `<!doctype html>
<html lang="en" data-seenry-archetype="studio">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kestrel Optical — Zero-Photo Monumental Poster</title>
<style>
  :root { --ground: #0a0b0d; --bone: #f5f4f0; --ink: #f4f3ef; --dark-ink: #111110; --accent: #bd410c; --hairline: rgba(244,243,239,0.16); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--ground); color: var(--ink); font-family: "Schibsted Grotesk", Georgia, sans-serif; font-size: 16px; line-height: 1.55; }
  .hero-poster { min-height: 96svh; display: grid; grid-template-rows: auto 1fr auto; background: var(--ground); color: var(--ink); }
  .poster-rail { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 24px; padding: 20px 48px; border-bottom: 1px solid var(--hairline); }
  .poster-mark { font-family: "Schibsted Grotesk", sans-serif; font-size: 18px; font-weight: 600; letter-spacing: 0.14em; color: var(--ink); text-decoration: none; }
  .poster-nav { display: flex; gap: 28px; font-size: 14px; }
  .poster-nav a { color: var(--ink); text-decoration: none; }
  .poster-canvas { padding: 64px 48px; border-bottom: 1px solid var(--hairline); display: flex; align-items: center; }
  h1 { font-family: "Schibsted Grotesk", sans-serif; font-size: 112px; font-weight: 400; line-height: 0.88; letter-spacing: -0.052em; max-width: 12ch; }
  .line-mask > span { display: block; transition: transform 640ms cubic-bezier(0.16, 1, 0.3, 1); }
  .poster-band { display: grid; grid-template-columns: 0.9fr 1.3fr 1fr; border-bottom: 1px solid var(--hairline); }
  .poster-cell { padding: 28px 48px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
  .poster-cell + .poster-cell { border-left: 1px solid var(--hairline); }
  .poster-cell p { max-width: 44ch; color: rgba(244,243,239,0.78); }
  .btn-sharp { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 24px; background: var(--ink); color: var(--ground); text-decoration: none; font-weight: 500; transition: transform 140ms ease; }
  .btn-sharp:active { transform: scale(0.97); }
  .monograph-bone { background: var(--bone); color: var(--dark-ink); padding: 96px 48px; }
  .monograph-bone h2 { font-size: 72px; font-weight: 400; letter-spacing: -0.04em; line-height: 0.94; margin-bottom: 18px; }
  .monograph-bone p { max-width: 52ch; }
  .pigment-band { background: var(--accent); color: #ffffff; padding: 96px 48px; }
  .pigment-band h2 { font-size: 64px; font-weight: 400; letter-spacing: -0.04em; line-height: 0.96; margin-bottom: 16px; }
  .index-ledger:hover .index-row:not(:hover) { opacity: 0.42; }
  .index-row { padding: 18px 0; border-top: 1px solid rgba(17,17,16,0.16); transition: opacity 220ms ease; }
  .index-row:hover .index-row__title { transform: translateX(8px); }
  .index-row__title { display: inline-block; transition: transform 280ms cubic-bezier(0.16, 1, 0.3, 1); }
  @media (prefers-reduced-motion: reduce) {
    .line-mask > span, .btn-sharp, .index-row, .index-row__title { transform: none !important; opacity: 1 !important; transition: none !important; }
  }
</style></head>
<body>
  <main>
    <section class="hero-poster">
      <header class="poster-rail">
        <a href="#top" class="poster-mark" data-wordmark>KESTREL<sup class="poster-reg">®</sup></a>
        <span>ZURICH · ISSUE 04</span>
        <nav class="poster-nav"><a href="#monograph">Practice</a><a href="#pigment">Commission</a></nav>
      </header>
      <div class="poster-canvas">
        <h1><span class="line-mask"><span>Precision optical</span></span><span class="line-mask"><span>instruments.</span></span></h1>
      </div>
      <div class="poster-band">
        <div class="poster-cell"><span>SPECIMEN 04</span><span>99.4% CALIBRATED</span></div>
        <div class="poster-cell">
          <p>Independent industrial design and optical engineering practice building enduring mechanical instruments and tactile studio software.</p>
          <a class="btn-sharp" href="#monograph">Inspect Index</a>
        </div>
        <div class="poster-cell">
          <svg viewBox="0 0 320 140" width="320" height="140" role="img" aria-label="Harmonic calibration curve">
            <line x1="0" y1="70" x2="320" y2="70" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
            <line x1="160" y1="0" x2="160" y2="140" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"/>
            <circle cx="160" cy="70" r="46" fill="none" stroke="currentColor" stroke-opacity="0.24" stroke-width="1"/>
            <path d="M 16 108 C 76 108, 108 24, 160 24 C 212 24, 244 108, 304 108" fill="none" stroke="#bd410c" stroke-width="1.5"/>
          </svg>
        </div>
      </div>
    </section>
    <section class="monograph-bone" id="monograph">
      <h2>Exposed structure replaces decoration.</h2>
      <p>Every mechanical assembly and digital interface is calibrated on a single architectural grid with zero synthetic gradients or filler plates.</p>
      <div class="index-ledger" data-filter="works">
        <div class="index-row"><span class="index-row__title">01 Acoustic Reference Monitor</span></div>
        <div class="index-row"><span class="index-row__title">02 Field Photometer MK-II</span></div>
      </div>
    </section>
    <section class="pigment-band" id="pigment">
      <h2>Commission an instrument.</h2>
      <p>Direct engineering engagements accepted quarterly from Zurich and Kyoto studio benches.</p>
    </section>
  </main>
</body></html>`);

  // -------------------------------------------------------------------------
  // Fixture 4: Asymmetric Edge-Bleed Split Hero (`asymmetric-edge-bleed`)
  // -------------------------------------------------------------------------
  const dSplit = mkdtempSync(join(rootDir, 'split-'));
  writeFileSync(join(dSplit, 'clinic.png'), makeTexturedPng(900, 900, [224, 218, 206], [13, 115, 105], 41));
  writeFileSync(join(dSplit, 'index.html'), `<!doctype html>
<html lang="en" data-seenry-archetype="landing">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Harrow Dental — Restorative Care</title>
<style>
  :root { --paper: #f5faf9; --dark: #102422; --ink: #11201e; --hairline: rgba(17,32,30,0.14); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--paper); color: var(--ink); font-family: "Instrument Sans", Georgia, sans-serif; font-size: 16px; line-height: 1.55; }
  .hero-split { display: grid; grid-template-columns: minmax(420px, 42fr) minmax(0, 58fr); min-height: 100svh; width: 100%; border-bottom: 1px solid var(--hairline); }
  .hero-split__ed { display: grid; grid-template-rows: auto 1fr auto; padding: 28px 48px; border-right: 1px solid var(--hairline); }
  .masthead { display: flex; justify-content: space-between; padding-bottom: 18px; border-bottom: 1px solid var(--hairline); }
  .wordmark { font-family: "Source Serif 4", Georgia, serif; font-size: 18px; letter-spacing: 0.08em; text-transform: uppercase; text-decoration: none; color: var(--ink); }
  h1 { align-self: center; font-family: "Source Serif 4", Georgia, serif; font-size: 88px; font-weight: 400; line-height: 0.94; letter-spacing: -0.04em; max-width: 9ch; }
  .hero-split__media { position: relative; min-height: 100svh; overflow: hidden; border-radius: 0; }
  .hero-split__media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 0; }
  .dark-chapter { background: var(--dark); color: #f5faf9; padding: 96px 48px; }
  .dark-chapter p { max-width: 52ch; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head>
<body>
  <main>
    <section class="hero-split">
      <div class="hero-split__ed">
        <header class="masthead"><a href="#top" class="wordmark" data-wordmark>HARROW<sup>41</sup></a><nav><a href="#care">Care</a></nav></header>
        <h1>Restorative dental craft.</h1>
        <p>Calm conservative dentistry in Copenhagen using low-dose imaging and hand-finished ceramics.</p>
      </div>
      <figure class="hero-split__media"><img src="clinic.png" width="900" height="900" alt="Sunlit oak and porcelain dental reception"></figure>
    </section>
    <section class="dark-chapter" id="care">
      <h2>Conservative care built to last decades.</h2>
      <p>Every restorative plan preserves natural enamel structure with transparent upfront fee bands.</p>
    </section>
  </main>
</body></html>`);

  // -------------------------------------------------------------------------
  // Fixture 5: Exempt CRM Workspace (`archetype: 'crm'`, `app: true`)
  // -------------------------------------------------------------------------
  const dCrm = mkdtempSync(join(rootDir, 'crm-'));
  writeFileSync(join(dCrm, 'index.html'), `<!doctype html>
<html lang="en" data-seenry-archetype="crm">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cairn Realty CRM</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #fcfcfa; color: #17171a; font-family: "Geist", system-ui, sans-serif; font-size: 14px; display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }
  aside { background: #f6f5f2; border-right: 1px solid rgba(20,20,18,0.08); padding: 18px; }
  main { padding: 20px 28px; }
  h1 { font-size: 20px; font-weight: 500; }
</style></head>
<body>
  <aside><a href="/" data-wordmark><svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" fill="#1d5650"/><rect x="13" y="13" width="8" height="8" fill="#17171a"/></svg>Cairn</a></aside>
  <main><h1>Active Escrow Pipeline</h1><p>Dual buyer and seller closing workflow across active residential mandates.</p></main>
</body></html>`);

  // Run Playwright measurements for all 5 fixtures
  const sIconic = await serveDir(dIconic);
  const sBoutique = await serveDir(dBoutique);
  const sPoster = await serveDir(dPoster);
  const sSplit = await serveDir(dSplit);
  const sCrm = await serveDir(dCrm);
  try {
    // 1. Full-bleed iconic hero
    const [iconicRender] = await measureUrl({
      url: sIconic.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'landing',
    });
    assert.ok(iconicRender.hero.heroBleedRatio >= 0.98, `expected heroBleedRatio >= 0.98, got ${iconicRender.hero.heroBleedRatio}`);
    assert.equal(iconicRender.hero.boxedPhotoUnderHeaderTrap, false, 'full-bleed cinema hero must not trigger boxedPhotoUnderHeaderTrap');
    assert.ok(iconicRender.typography.displayBodyRatio >= 5.0, `expected displayBodyRatio >= 5.0, got ${iconicRender.typography.displayBodyRatio}`);
    assert.equal(iconicRender.typography.displayBodyRatio, iconicRender.typography.displayToBodyRatio);
    assert.ok(iconicRender.sections.tonalInversionCount >= 2, `expected tonalInversionCount >= 2, got ${iconicRender.sections.tonalInversionCount}`);
    assert.ok(iconicRender.sections.tonalLuminanceSpread >= 0.30, `expected tonalLuminanceSpread >= 0.30, got ${iconicRender.sections.tonalLuminanceSpread}`);
    assert.equal(iconicRender.brand.hasCustomWordmark, true, 'expected hasCustomWordmark === true');
    assert.equal(iconicRender.hero.zeroPhotoPosterMode, false, 'photo-led hero must have zeroPhotoPosterMode === false');
    assert.equal(iconicRender.richness.zeroPhotoPosterMode, false);
    assert.ok(iconicRender.motion.motionSignatureCount >= 2, `expected motionSignatureCount >= 2, got ${iconicRender.motion.motionSignatureCount}`);
    assert.equal(iconicRender.motion.layoutPropertyAnimations, 0);
    assert.equal(iconicRender.motion.respectsReducedMotion, true);

    // 2. 8/10 Boxed-photo boutique layout
    const [boutiqueRender] = await measureUrl({
      url: sBoutique.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'landing',
    });
    assert.equal(boutiqueRender.hero.boxedPhotoUnderHeaderTrap, true, 'boxed photo under opaque white header must trigger boxedPhotoUnderHeaderTrap');
    assert.ok(boutiqueRender.hero.heroBleedRatio > 0 && boutiqueRender.hero.heroBleedRatio < 0.85, `expected boxed heroBleedRatio in (0, 0.85), got ${boutiqueRender.hero.heroBleedRatio}`);
    assert.ok(boutiqueRender.typography.displayBodyRatio >= 3.4 && boutiqueRender.typography.displayBodyRatio < 4.2, `expected boutique displayBodyRatio in [3.4, 4.2), got ${boutiqueRender.typography.displayBodyRatio}`);
    assert.ok(boutiqueRender.sections.tonalInversionCount < 2, `expected single-tone scroll tonalInversionCount < 2, got ${boutiqueRender.sections.tonalInversionCount}`);
    assert.equal(boutiqueRender.brand.hasCustomWordmark, false, 'plain Inter text header without SVG mark must have hasCustomWordmark === false');
    assert.equal(boutiqueRender.hero.zeroPhotoPosterMode, false);
    assert.equal(boutiqueRender.motion.motionSignatureCount, 0, `expected static boutique motionSignatureCount === 0, got ${boutiqueRender.motion.motionSignatureCount}`);

    // 3. Zero-photo monumental typographic poster
    const [posterRender] = await measureUrl({
      url: sPoster.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'studio',
    });
    assert.equal(posterRender.hero.zeroPhotoPosterMode, true, 'monumental zero-photo poster must emit hero.zeroPhotoPosterMode === true');
    assert.equal(posterRender.richness.zeroPhotoPosterMode, true, 'monumental zero-photo poster must emit richness.zeroPhotoPosterMode === true');
    assert.equal(posterRender.hero.heroBleedRatio, 0);
    assert.equal(posterRender.hero.boxedPhotoUnderHeaderTrap, false);
    assert.ok(posterRender.typography.displayBodyRatio >= 5.5, `expected poster displayBodyRatio >= 5.5, got ${posterRender.typography.displayBodyRatio}`);
    assert.ok(posterRender.sections.tonalInversionCount >= 2, `expected poster tonalInversionCount >= 2, got ${posterRender.sections.tonalInversionCount}`);
    assert.equal(posterRender.brand.hasCustomWordmark, true, 'bespoke tracked KESTREL® mark must set hasCustomWordmark === true');
    assert.ok(posterRender.motion.motionSignatureCount >= 2, `expected poster motionSignatureCount >= 2, got ${posterRender.motion.motionSignatureCount}`);

    // 4. Asymmetric edge-bleed split hero
    const [splitRender] = await measureUrl({
      url: sSplit.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'landing',
    });
    assert.ok(splitRender.hero.heroBleedRatio >= 0.85, `asymmetric flush-right split expected heroBleedRatio >= 0.85, got ${splitRender.hero.heroBleedRatio}`);
    assert.equal(splitRender.hero.boxedPhotoUnderHeaderTrap, false);
    assert.ok(splitRender.typography.displayBodyRatio >= 5.0);
    assert.ok(splitRender.sections.tonalInversionCount >= 2);
    assert.equal(splitRender.brand.hasCustomWordmark, true);

    // 5. Exempt CRM workspace
    const [crmRender] = await measureUrl({
      url: sCrm.url,
      widths: [1440],
      themes: ['light'],
      screenshots: false,
      playwright,
      archetype: 'crm',
      app: true,
    });
    assert.equal(crmRender.hero.boxedPhotoUnderHeaderTrap, false);
    assert.equal(crmRender.hero.zeroPhotoPosterMode, false);
    assert.equal(crmRender.richness.zeroPhotoPosterMode, false);
    assert.equal(crmRender.brand.hasCustomWordmark, true);
  } finally {
    await Promise.all([sIconic.close(), sBoutique.close(), sPoster.close(), sSplit.close(), sCrm.close()]);
  }
});
