import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, existsSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {
  STUDIO_LINEAGES,
  INDUSTRY_WORLDS,
  detectArchetype,
  detectIndustryWorld,
  resolveStudioLineage,
  expandBrief,
  matchStyles,
  bans,
} from '../skills/seenry/scripts/start.mjs';
import {scanSource, AI_SLOP_BRAND_NAME_RE} from '../skills/seenry/scripts/detect.mjs';

const startScript = resolve('skills/seenry/scripts/start.mjs');
const detectScript = resolve('skills/seenry/scripts/detect.mjs');
const unlinked = mkdtempSync(join(tmpdir(), 'seenry-v80-config-'));
const runStart = (args) => spawnSync(process.execPath, [startScript, '--studio', ...args], {
  encoding: 'utf8',
  env: {...process.env, SEENRY_CONFIG_DIR: unlinked},
});

const LAZY_PROMPTS = [
  {
    prompt: 'build me a landing page for my airplane company',
    archetype: 'landing',
    industryWorld: 'aviation',
    lineage: 'sculptural-gallery',
    expectedStyle: null,
  },
  {
    prompt: 'make a website for my dental clinic',
    archetype: 'landing',
    industryWorld: 'healthcare',
    lineage: 'tactile-warm-humanist',
    expectedStyle: 'clinic-warm',
  },
  {
    prompt: 'build a crm for my real estate brokerage',
    archetype: 'crm',
    industryWorld: 'real-estate',
    lineage: 'spatial-crm-workspace',
    expectedStyle: 'app-shell',
  },
  {
    prompt: 'create a vsl funnel for my fitness coaching program',
    archetype: 'vsl',
    industryWorld: 'fitness',
    lineage: 'warm-cinema-campaign',
    expectedStyle: 'vsl-funnel',
  },
  {
    prompt: 'design a mobile app for tracking coffee habits',
    archetype: 'mobile-app',
    industryWorld: 'food-bev',
    lineage: 'tactile-native-mobile',
    expectedStyle: 'mobile-app-landing',
  },
  {
    prompt: 'build a landing page for my law firm',
    archetype: 'landing',
    industryWorld: 'legal',
    lineage: 'editorial-monograph',
    expectedStyle: null,
  },
];

test('v8.0+ uniform skill versions, SKILL.md budgets, bans.md < 140 chars, and brief-expansion.md 18-world parity', () => {
  const skillDirs = readdirSync(resolve('skills')).filter((n) => existsSync(resolve('skills', n, 'SKILL.md')));
  assert.equal(skillDirs.length, 13);
  const seenVersions = new Set();
  for (const name of skillDirs) {
    const md = readFileSync(resolve('skills', name, 'SKILL.md'), 'utf8');
    const m = md.match(/version:\s*"((?:8|9|10)\.\d+\.\d+)"/);
    assert.ok(m, `${name}/SKILL.md must be uniform semver >= 8.0.0`);
    seenVersions.add(m[1]);
  }
  assert.equal(seenVersions.size, 1, `all 13 skills must share one uniform version, got ${JSON.stringify([...seenVersions])}`);

  const skill = readFileSync(resolve('skills/seenry/SKILL.md'), 'utf8');
  const lines = skill.split('\n').length;
  const words = skill.split(/\s+/).length;
  assert.ok(lines <= 120, `SKILL.md has ${lines} lines (must be <= 120)`);
  assert.ok(words < 1297, `SKILL.md has ${words} words (must be < 1297)`);
  assert.match(skill, /references\/brief-expansion\.md/);
  assert.match(skill, /AI_SLOP_BRAND_NAME/);

  const bansMd = readFileSync(resolve('skills/seenry/references/bans.md'), 'utf8');
  assert.match(bansMd, /AI_SLOP_BRAND_NAME/);
  const banLines = bans();
  assert.ok(banLines.every((l) => !l.includes('\n') && l.length < 140), 'all bans.md first sentences must stay < 140 chars');

  const handbook = readFileSync(resolve('skills/seenry/references/brief-expansion.md'), 'utf8');
  assert.equal(Object.keys(INDUSTRY_WORLDS).length, 18);
  for (const id of Object.keys(INDUSTRY_WORLDS)) {
    assert.ok(handbook.includes(`\`${id}\``), `brief-expansion.md missing industry world ${id}`);
  }
});

test('start.mjs aligns all 12 STUDIO_LINEAGES 1:1 with MCP mcp-tools.json and eliminates drifted lineage IDs', () => {
  const mcp = JSON.parse(readFileSync(resolve('skills/seenry/references/mcp-tools.json'), 'utf8'));
  const dirTool = mcp.tools.find((t) => t.name === 'design_direction');
  const canonicalLineages = dirTool.inputSchema.properties.studioLineage.enum;

  assert.equal(STUDIO_LINEAGES.length, 12);
  assert.deepEqual([...STUDIO_LINEAGES].sort(), [...canonicalLineages].sort());
  for (const drifted of ['monochrome-gallery', 'postmodern-pigment-block', 'warm-luxury-atelier']) {
    assert.ok(!STUDIO_LINEAGES.includes(drifted), `drifted lineage ${drifted} must be removed from STUDIO_LINEAGES`);
  }
});

test('start.mjs --studio routes all 6 lazy prompts cleanly: zero ai-prompt hijack, 6 distinct worlds & lineages, <= 65 lines', () => {
  const mcp = JSON.parse(readFileSync(resolve('skills/seenry/references/mcp-tools.json'), 'utf8'));
  const canonicalLineages = new Set(mcp.tools.find((t) => t.name === 'design_direction').inputSchema.properties.studioLineage.enum);
  const seenWorlds = new Set();
  const seenLineages = new Set();

  for (const tc of LAZY_PROMPTS) {
    assert.equal(detectArchetype(tc.prompt), tc.archetype, tc.prompt);
    assert.equal(detectIndustryWorld(tc.prompt, tc.archetype), tc.industryWorld, tc.prompt);
    assert.equal(resolveStudioLineage(tc.archetype, tc.prompt), tc.lineage, tc.prompt);
    assert.ok(canonicalLineages.has(tc.lineage), `${tc.lineage} must be a valid MCP lineage`);

    const matchedSlugs = matchStyles(tc.prompt).map((m) => m.slug);
    assert.ok(!matchedSlugs.includes('ai-prompt'), `"${tc.prompt}" was hijacked into ai-prompt: ${JSON.stringify(matchedSlugs)}`);
    if (tc.expectedStyle) {
      assert.equal(matchedSlugs[0], tc.expectedStyle, `"${tc.prompt}" expected top style ${tc.expectedStyle}, got ${JSON.stringify(matchedSlugs)}`);
    }

    const cli = runStart([tc.prompt, '--no-taste']);
    assert.equal(cli.status, 0, cli.stderr);
    const outLines = cli.stdout.split('\n').length;
    assert.ok(outLines <= 65, `"${tc.prompt}" printed ${outLines} lines (must be <= 65)`);
    assert.ok(outLines <= 62, `"${tc.prompt}" printed ${outLines} lines (target <= 62)`);
    assert.match(cli.stdout, /references\/brief-expansion\.md/, `"${tc.prompt}" should surface brief-expansion guidance`);
    assert.match(cli.stdout, new RegExp(`World: ${tc.industryWorld}`), tc.prompt);
    assert.match(cli.stdout, new RegExp(`Lineage: ${tc.lineage}`), tc.prompt);

    const jsonRun = runStart(['--json', '--no-taste', tc.prompt]);
    assert.equal(jsonRun.status, 0, jsonRun.stderr);
    const data = JSON.parse(jsonRun.stdout);
    assert.equal(data.archetype, tc.archetype);
    assert.equal(data.industryWorld, tc.industryWorld);
    assert.equal(data.studioLineage, tc.lineage);
    assert.equal(data.briefExpansion.underSpecified, true);
    assert.ok(data.briefExpansion.briefWordCount < 25);
    assert.ok(data.matches.every((m) => m.slug !== 'ai-prompt'));

    seenWorlds.add(data.industryWorld);
    seenLineages.add(data.studioLineage);
  }

  assert.equal(seenWorlds.size, 6, `expected 6 distinct industry worlds, got ${JSON.stringify([...seenWorlds])}`);
  assert.equal(seenLineages.size, 6, `expected 6 distinct lineages, got ${JSON.stringify([...seenLineages])}`);

  // A detailed >= 25-word brief is not marked underSpecified.
  const detailed = expandBrief(
    'Design the flagship web experience for Bramwell Air in Zurich, featuring our Pilatus PC-24 charter fleet, direct route range calculator in nautical miles, cabin photography, and transparent Part 135 pricing.',
    'landing',
  );
  assert.equal(detailed.underSpecified, false);
  assert.equal(detailed.industryWorld, 'aviation');

  // Genuine AI prompt briefs still match ai-prompt cleanly.
  assert.equal(matchStyles('ai agent chat-interface with prompt-box hero')[0].slug, 'ai-prompt');
});

test('detect.mjs flags AI_SLOP_BRAND_NAME as warn-only (exit 0) in title/header/H1 with zero false positives on real brands', (t) => {
  assert.ok(AI_SLOP_BRAND_NAME_RE instanceof RegExp);

  const cliches = [
    'SkyJet',
    'AeroFlow',
    'ApexAir',
    'NovaJet',
    'LuminaFlow',
    'AuraSync',
    'BrightDental',
    'SmileCare',
    'LuxHomes',
    'FitPro',
    'Vanguard Law',
  ];

  const cleanShell = (title, headerBrand, h1, body = 'Direct charter routes across Europe.') => `<!doctype html>
<html lang="en" data-seenry-archetype="landing"><head><title>${title}</title><style>
  :root { --paper: #f3f6f9; --ink: #0c1929; --accent: #164b8a; }
  body { background: var(--paper); color: var(--ink); font-family: "Albert Sans", sans-serif; }
  h1 { font-size: 72px; font-weight: 400; letter-spacing: -0.035em; }
  @media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
</style></head><body>
  <header><a href="/"><svg width="24" height="24" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="4"/><circle cx="12" cy="16" r="4"/></svg>${headerBrand}</a></header>
  <main><h1>${h1}</h1><p>${body}</p></main>
</body></html>`;

  for (const name of cliches) {
    const findings = scanSource(cleanShell(`${name} — Studio`, name, `Welcome to ${name}`), 'index.html');
    const hit = findings.find((f) => f.code === 'AI_SLOP_BRAND_NAME');
    assert.ok(hit, `expected AI_SLOP_BRAND_NAME warning for "${name}"`);
    assert.equal(hit.severity, 'warn', `AI_SLOP_BRAND_NAME must be warn-only for "${name}"`);
  }

  // CLI exit code remains 0 on warn-only AI_SLOP_BRAND_NAME!
  const dir = mkdtempSync(join(tmpdir(), 'seenry-v80-brand-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const file = join(dir, 'index.html');
  writeFileSync(file, cleanShell('SkyJet Charter', 'SkyJet', 'Fly direct with AeroFlow'));
  const run = spawnSync(process.execPath, [detectScript, file, '--json'], {encoding: 'utf8'});
  assert.equal(run.status, 0, `AI_SLOP_BRAND_NAME must stay exit 0 (warn-only), got ${run.status}: ${run.stdout}`);
  const parsed = JSON.parse(run.stdout);
  assert.equal(parsed.blockers, 0);
  assert.ok(parsed.codes.includes('AI_SLOP_BRAND_NAME'));

  // Scoped strictly to title/header/H1: body prose mentioning a cliché is NOT flagged.
  const bodyOnly = scanSource(cleanShell('Bramwell Air', 'Bramwell Air', 'Direct flights across Europe', 'Compare our dispatch reliability against SkyJet and AeroFlow.'), 'body-only.html');
  assert.ok(!bodyOnly.some((f) => f.code === 'AI_SLOP_BRAND_NAME'), 'body copy must not trigger AI_SLOP_BRAND_NAME');

  // Client-mandated opt-out via data-seenry-brand-locked suppresses warning cleanly.
  const lockedHtml = cleanShell('SkyJet Charter', 'SkyJet', 'SkyJet Fleet').replace('<html ', '<html data-seenry-brand-locked="true" ');
  const locked = scanSource(lockedHtml, 'locked.html');
  assert.ok(!locked.some((f) => f.code === 'AI_SLOP_BRAND_NAME'), 'data-seenry-brand-locked must opt out cleanly');

  // Zero false positives on real-world brands!
  const realBrands = [
    'Cloudflare',
    'Stripe',
    'Linear',
    'Vanguard',
    'Vercel',
    'Raycast',
    'Apple',
    'Airbnb',
    'Flighty',
    'Polestar',
    'Bang & Olufsen',
    'Sunroom',
    'Bramwell Air',
    'Harrow Dental',
    'Cairn Realty',
    'Mercer & Halstead',
  ];
  for (const brand of realBrands) {
    const findings = scanSource(cleanShell(`${brand} — Official`, brand, `${brand} builds durable craft`), 'real.html');
    assert.ok(!findings.some((f) => f.code === 'AI_SLOP_BRAND_NAME'), `false positive AI_SLOP_BRAND_NAME on real brand "${brand}"`);
  }
});
