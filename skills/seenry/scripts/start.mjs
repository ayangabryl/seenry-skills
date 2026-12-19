#!/usr/bin/env node
/** The first call of a design task: prints only what this task needs, short enough to read whole.
 *
 *  node start.mjs "<the brief, or a few keywords>"   the 2–3 style briefs that fit best, the bans, the fast-path steps
 *  node start.mjs .seenry/brief.md                    the same, matched against a brief file
 *  node start.mjs --style <slug>                      that style brief in full, then the bans and the steps
 *  node start.mjs                                     reads .seenry/brief.md when it exists
 *
 *  --no-steps leaves out the steps and the mode; --json prints {matches, bans, steps, mode, taste} for another tool.
 * The mode says where the pick is built: in the project's own code when this folder holds one (a package.json, a
 * framework, an app), on the canvas as a full page when the folder is empty.
 * Matching is keyword overlap against references/styles/index.json: no model is asked.
 * When this computer is linked to the person's Seenry account (seenry-canvas link), their taste file is printed
 * too: what they chose, what they never want, the sites and images they love. --no-taste leaves it out. */
import {explicitEdit} from './design-guard.mjs';
import {intent,buildMode} from './intent.mjs';
import {existsSync, readFileSync, readdirSync, realpathSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stylesDir = join(root, 'references', 'styles');

export const loadIndex = () => JSON.parse(readFileSync(join(stylesDir, 'index.json'), 'utf8'));

const words = text => String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
const GENERIC = new Set(['app', 'landing', 'page', 'site', 'website', 'product', 'mobile']);
const stem = w => w.length > 4 ? w.replace(/(ies|es|s|ing|ed)$/, '') : w;

export const ARCHETYPE_PLAYBOOKS = {
  vsl: 'references/mechanics/vsl-funnel.md',
  dashboard: 'references/mechanics/dashboard.md',
  crm: 'references/mechanics/crm.md',
  landing: 'references/mechanics/landing.md',
  marketing: 'references/mechanics/marketing.md',
  pricing: 'references/mechanics/pricing-checkout.md',
  ecommerce: 'references/mechanics/ecommerce.md',
  studio: 'references/mechanics/studio-editorial.md',
  docs: 'references/mechanics/docs-devtools.md',
  'mobile-app': 'references/mechanics/mobile-app.md',
};

const ARCHETYPE_DEFAULTS = {
  landing: {variance: 3, warmth: 3, artDirection: 3, richness: 3, density: 3, motion: 2, polarity: 'light', typeVoice: 'architectural-grotesk'},
  marketing: {variance: 4, warmth: 4, artDirection: 5, richness: 5, density: 2, motion: 3, polarity: 'light', typeVoice: 'editorial-serif'},
  dashboard: {variance: 2, warmth: 2, artDirection: 2, richness: 2, density: 4, motion: 1, polarity: 'dual-adaptive', typeVoice: 'architectural-grotesk'},
  crm: {variance: 2, warmth: 3, artDirection: 3, richness: 3, density: 4, motion: 1, polarity: 'light', typeVoice: 'humanist-warm'},
  vsl: {variance: 3, warmth: 4, artDirection: 4, richness: 4, density: 2, motion: 2, polarity: 'light', typeVoice: 'editorial-serif'},
  pricing: {variance: 1, warmth: 2, artDirection: 2, richness: 2, density: 3, motion: 1, polarity: 'dual-adaptive', typeVoice: 'architectural-grotesk'},
  ecommerce: {variance: 3, warmth: 4, artDirection: 5, richness: 5, density: 3, motion: 2, polarity: 'light', typeVoice: 'editorial-serif'},
  studio: {variance: 5, warmth: 3, artDirection: 5, richness: 5, density: 1, motion: 3, polarity: 'light', typeVoice: 'editorial-serif'},
  docs: {variance: 2, warmth: 2, artDirection: 2, richness: 2, density: 3, motion: 1, polarity: 'dual-adaptive', typeVoice: 'technical-mono'},
  'mobile-app': {variance: 3, warmth: 4, artDirection: 4, richness: 4, density: 3, motion: 3, polarity: 'dual-adaptive', typeVoice: 'humanist-warm'},
};

export const STUDIO_LINEAGES = [
  'editorial-brand-craft',
  'spatial-crm-workspace',
  'tactile-native-mobile',
  'warm-cinema-campaign',
  'swiss-architectural-grid',
  'editorial-monograph',
  'precision-obsidian-tool',
  'spatial-craft-product',
  'kinetic-typographic-poster',
  'monochrome-gallery',
  'postmodern-pigment-block',
  'warm-luxury-atelier',
];

/** Resolve one of Seenry v7.0's 12 Diverse Human Studio Lineages deterministically from archetype + brief + 5 Taste Dials. */
export function resolveStudioLineage(archetype = 'landing', brief = '', dials = {}) {
  const arch = String(archetype || 'landing').toLowerCase();
  const t = String(brief || '').toLowerCase();
  const dark = dials.polarity === 'dark' || /\b(dark|obsidian|noir|terminal|sre|devtools|cli|security)\b/.test(t);
  const explicitHardware = /\b(hardware|synth|synthesizer|metrology|oscilloscope|audio instrument|camera body|industrial instrument|teenage engineering|braun)\b/.test(t);
  if (arch === 'marketing') {
    if (dials.polarity === 'pigment-ground' || /\b(memphis|bragg|wise|colorful|pigment|vibrant|pop)\b/.test(t)) return 'postmodern-pigment-block';
    if (/\b(film|cinema|keynote|documentary|video launch)\b/.test(t)) return 'warm-cinema-campaign';
    if (/\b(luxury|atelier|ceramic|watch|speaker|audio|sculpture|bespoke object)\b/.test(t)) return 'warm-luxury-atelier';
    return 'editorial-brand-craft';
  }
  if (arch === 'crm') {
    if (dark) return 'precision-obsidian-tool';
    return 'spatial-crm-workspace';
  }
  if (arch === 'mobile-app') {
    return 'tactile-native-mobile';
  }
  if (arch === 'dashboard') {
    if (dark) return 'precision-obsidian-tool';
    if (explicitHardware || /\b(scientific|metrology|swiss)\b/.test(t)) return 'swiss-architectural-grid';
    return 'spatial-craft-product';
  }
  if (arch === 'docs') {
    if (dark) return 'precision-obsidian-tool';
    if (explicitHardware || /\b(swiss|spec|archival)\b/.test(t)) return 'swiss-architectural-grid';
    return 'spatial-craft-product';
  }
  if (arch === 'vsl') {
    if (dark || /\b(postgres|latency|sre|engineering|infra|technical|devops)\b/.test(t)) return 'precision-obsidian-tool';
    if (/\b(brand|otherkind|editorial|lifestyle)\b/.test(t)) return 'editorial-brand-craft';
    return 'warm-cinema-campaign';
  }
  if (arch === 'ecommerce') {
    if (dials.polarity === 'pigment-ground' || /\b(vibrant|bragg|beverage|colorful|cpg|pop)\b/.test(t)) return 'postmodern-pigment-block';
    if (/\b(monochrome|gallery|archive|fashion catalog)\b/.test(t)) return 'monochrome-gallery';
    if (explicitHardware) return 'swiss-architectural-grid';
    if (/\b(sunlit|brand|lifestyle|editorial)\b/.test(t)) return 'editorial-brand-craft';
    return 'warm-luxury-atelier';
  }
  if (arch === 'studio') {
    if (/\b(foundry|type|motion|festival|poster|kinetic|avant[- ]garde)\b/.test(t)) return 'kinetic-typographic-poster';
    if (/\b(archive|index|monoscale|gallery)\b/.test(t)) return 'monochrome-gallery';
    if (/\b(otherkind|collins|brand studio|creative direction)\b/.test(t)) return 'editorial-brand-craft';
    return 'editorial-monograph';
  }
  if (arch === 'pricing') {
    if (dark) return 'precision-obsidian-tool';
    if (explicitHardware || /\b(metered|swiss|infra)\b/.test(t)) return 'swiss-architectural-grid';
    return 'spatial-craft-product';
  }
  // landing (vermilion swiss-architectural-grid scoped strictly to explicit hardware/metrology!)
  if (explicitHardware) return 'swiss-architectural-grid';
  if (dark || /\b(devtools|cli|api|sdk|security|database|cloud|developer)\b/.test(t)) return 'precision-obsidian-tool';
  if (/\b(foundry|poster|kinetic)\b/.test(t)) return 'kinetic-typographic-poster';
  if (/\b(otherkind|collins|daylight|warm|editorial|lifestyle|consumer|brand|health|calm)\b/.test(t)) return 'editorial-brand-craft';
  return 'spatial-craft-product';
}

/** Detect one of Seenry v7.0's 10 first-class archetypes deterministically from brief text. */
export function detectArchetype(brief) {
  const t = String(brief || '').toLowerCase();
  if (!t.trim()) return 'landing';
  if (/\b(vsl|video sales|sales letter|offer funnel|webinar funnel|course sales|launch funnel|book[- ]a[- ]call|masterclass|direct response|sales page|opt[- ]in funnel|apply now funnel|lead magnet)\b/.test(t)) return 'vsl';
  if (/\b(pricing|plans?|tiers?|billing page|subscription plans?|compare plans?|checkout|payment form|order summary)\b/.test(t) && !/\b(ios|android|swiftui|expo|react native|mobile paywall)\b/.test(t)) return 'pricing';
  if (/\b(docs?|documentation|api reference|quickstart|quick start|sdk guide|cli reference|developer portal|changelog|knowledge base|handbook|wiki)\b/.test(t)) return 'docs';
  if (/\b(ecommerce|e-commerce|pdp|product detail|storefront|online store|dtc|shop|catalog|add to (?:cart|bag)|merch|apparel|sneaker|eyewear|skincare|furniture store|hardware store|studio monitors)\b/.test(t)) return 'ecommerce';
  if (/\b(crm|pipeline|deals|contacts|accounts|relationship(?:s)?(?:\s+intelligence)?|sales workspace|revops|lead tracker|attio|folk|clay|hubspot|salesforce|kanban crm|prospects|outreach)\b/.test(t)) return 'crm';
  if (/\b(dashboard|admin|console|workspace|analytics|telemetry|ledger|invoice table|inbox|queue|operations|monitoring|observability|backoffice|treasury|settings)\b/.test(t)) return 'dashboard';
  if (/\b(ios|android|mobile app|swiftui|expo|react native|onboarding flow|mobile paywall|tab bar|bottom sheet|phone app|sleep app)\b/.test(t)) return 'mobile-app';
  if (/\b(marketing|campaign|product launch|brand site|brand campaign|brand launch|launch page|editorial brand|otherkind|collins|daylight|storytelling|rebrand|flagship launch)\b/.test(t)) return 'marketing';
  if (/\b(studio|agency|portfolio|selected works?|case stud(?:y|ies)|architect(?:ure)?|atelier|editorial|magazine|journal|manifesto|exhibition|archive|photographer|creative director|showreel)\b/.test(t)) return 'studio';
  return 'landing';
}

/** Resolve brief-calibrated 5 Taste Dials (variance, warmth, artDirection, density, motion + polarity & legacy richness). */
export function defaultDialsFor(archetype, brief = '') {
  const id = Object.hasOwn(ARCHETYPE_DEFAULTS, archetype) ? archetype : 'landing';
  const d = {...ARCHETYPE_DEFAULTS[id]};
  const t = String(brief || '').toLowerCase();
  if (/\b(minimal|simple|quiet|clean|austere|swiss|calm|brutalist|plain|monochrome|archival|restrained)\b/.test(t)) {
    d.artDirection = Math.max(1, d.artDirection - 1);
    d.warmth = Math.max(1, d.warmth - 1);
  }
  if (/\b(rich|bold|expressive|editorial luxury|cinematic|tactile|playful|vibrant|maximal|colorful|lush|kinetic|immersive|flagship|otherkind)\b/.test(t)) {
    d.artDirection = Math.min(5, d.artDirection + 1);
    d.warmth = Math.min(5, d.warmth + 1);
  }
  if (/\b(warm|sunlit|human|ceramic|plaster|linen|cozy|inviting|organic)\b/.test(t)) d.warmth = Math.min(5, Math.max(4, d.warmth));
  if (/\b(clinical|cold|obsidian|sterile|terminal)\b/.test(t)) d.warmth = Math.min(2, d.warmth);
  if (/\b(dense|power[- ]user|terminal|bloomberg|compact|telemetry|trading|ops|observability|crm|table)\b/.test(t)) d.density = Math.min(5, Math.max(4, d.density));
  if (/\b(airy|spacious|gallery|magazine|luxury|zen)\b/.test(t)) d.density = Math.min(2, d.density);
  if (/\b(asymmetric|editorial|avant[- ]garde|unconventional|poster)\b/.test(t)) d.variance = Math.min(5, d.variance + 1);
  if (/\b(dark|obsidian|noir|night|cinema|black)\b/.test(t)) d.polarity = 'dark';
  else if (/\b(colorful|vibrant|pastel|terracotta|green|yellow|cobalt|pigment|celadon|ochre|butter|oxblood)\b/.test(t)) d.polarity = 'pigment-ground';
  else if (/\b(light|paper|white|bright|daylight|sunlit|alabaster)\b/.test(t)) d.polarity = 'light';
  d.richness = d.artDirection;
  return d;
}

/** Score each style by how many of its keywords the brief uses; a word of its name counts half. Ties keep shelf order.
 *  The best two that match at all are kept, and a third only when it scores at least a third of the best. */
export function matchStyles(brief, index = loadIndex(), limit = 3) {
  const said = new Set(), all = words(brief);
  for (const w of all) { said.add(w); said.add(stem(w)); for (const part of w.split('-')) { said.add(part); said.add(stem(part)); } }
  const hit = k => said.has(k) || said.has(stem(k)) || k.split('-').every(p => said.has(p) || said.has(stem(p)));
  return index
    .map((s, order) => {
      // Words every brief uses ("landing page for my app") never match a style by its name alone.
      const keys = s.keywords.filter(hit), soft = [...new Set(words(s.name).filter(w => w.length > 2 && !GENERIC.has(w) && !keys.includes(w) && hit(w)))];
      return {...s, score: keys.length + soft.length / 2, matched: [...keys, ...soft], order};
    })
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .filter((s, i, list) => i < 2 || s.score >= list[0].score / 3)
    .slice(0, limit)
    .map(({order, ...s}) => s);
}

/** The bans as one line each: the clause before the first full stop. */
export function bans() {
  const text = readFileSync(join(root, 'references', 'bans.md'), 'utf8');
  return text.split('\n').filter(l => /^- /.test(l)).map(l => l.slice(2).split(/(?<=\.)\s/)[0].replace(/\.$/, ''));
}

/** The fast path from SKILL.md's step table: number, name and the command to run. */
export function steps() {
  const text = readFileSync(join(root, 'SKILL.md'), 'utf8');
  return [...text.matchAll(/^\| (\d+) \| \*\*([^*]+?)\.?\*\*[^|]*\| ([^|]*) \|/gm)].map(([, n, name, run]) => `${n}. ${name}${/^\s*\(/.test(run) ? '' : `: ${run.trim()}`}`);
}

// The first matching dependency names the framework, so a meta-framework wins over the library under it.
const FRAMEWORKS = [['next', 'Next.js'], ['astro', 'Astro'], ['@remix-run/react', 'Remix'], ['@react-router/dev', 'React Router'], ['nuxt', 'Nuxt'],
  ['@sveltejs/kit', 'SvelteKit'], ['gatsby', 'Gatsby'], ['@builder.io/qwik', 'Qwik'], ['@11ty/eleventy', 'Eleventy'], ['expo', 'Expo'],
  ['react-native', 'React Native'], ['@angular/core', 'Angular'], ['solid-js', 'Solid'], ['svelte', 'Svelte'], ['vue', 'Vue'], ['react', 'React'], ['vite', 'Vite']];
const MARKERS = [['Gemfile', /\brails\b/, 'Rails', 'Ruby'], ['composer.json', /laravel/, 'Laravel', 'PHP'], ['manage.py', null, 'Django'], ['pubspec.yaml', null, 'Flutter'],
  ['Package.swift', null, 'Swift'], ['go.mod', null, 'Go'], ['pyproject.toml', /django/i, 'Django', 'Python'], ['Cargo.toml', null, 'Rust']];

/** Where the picked direction is built. A folder with a package.json, a framework's marker file or HTML pages is a
 *  project: the pick goes straight into its code. Anything else is an empty folder: the full page goes on the canvas. */
export function projectMode(cwd = process.cwd()) {
  const read = name => { try { return readFileSync(join(cwd, name), 'utf8'); } catch { return null; } };
  const pkg = read('package.json');
  if (pkg !== null) {
    let deps = {}, scripts = {};
    try { const data = JSON.parse(pkg); deps = {...data.dependencies, ...data.devDependencies}; scripts = data.scripts || {}; } catch {}
    const found = FRAMEWORKS.find(([name]) => name in deps);
    if (found) return {project: true, framework: found[1], evidence: 'package.json'};
    // Setup installs Playwright into an empty folder; that package.json alone is not an app.
    const app = Object.keys(deps).some(d => !/^(@playwright\/test|playwright(-core)?)$/.test(d)) || Object.keys(scripts).length || ['src', 'app', 'pages'].some(d => existsSync(join(cwd, d)));
    if (app) return {project: true, framework: 'its Node setup', evidence: 'package.json'};
  }
  for (const [file, pattern, named, plain = named] of MARKERS) {
    const text = read(file);
    if (text !== null) return {project: true, framework: !pattern || pattern.test(text) ? named : plain, evidence: file};
  }
  let html = '';
  try { html = readdirSync(cwd).find(f => /\.html?$/i.test(f)) || ''; } catch {}
  return html ? {project: true, framework: 'its plain HTML', evidence: html} : {project: false, framework: '', evidence: ''};
}

export const SKIP_PHRASES = ['just build it', 'no options', 'skip the canvas', 'straight in code'];

/** The mode as two lines: where the pick is built, and when the canvas is skipped altogether. */
export function modeLines(mode = projectMode()) {
  return [
    mode.project
      ? `Mode: project found (${mode.evidence}): build the pick in ${mode.framework}. Step 7 writes the full page straight in its code, not on the canvas; step 8 shows it beside the picked sketch.`
      : 'Mode: empty folder: full page on canvas. Step 7 extends the pick there; step 8 picks the stack and moves the page into it.',
    `Skip the canvas when the person says ${SKIP_PHRASES.map(p => `"${p}"`).join(', ')}, or their project instructions say so: one direction, straight in code (steps 1 to 4, then 7 to 9; write Canvas: skipped "<their words>" in .seenry/brief.md). The brief, references, taste, bans, MOTION.md and check.mjs still run.`,
  ];
}

/** The person's taste file from their Seenry account, read with the link this computer already has. Empty when the
 *  computer is not linked, taste is switched off, or Seenry does not answer in time: a task never waits on it. */
export async function taste({timeout = 2500} = {}) {
  try {
    const folder = process.env.SEENRY_CONFIG_DIR || join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'seenry');
    const config = JSON.parse(readFileSync(join(folder, 'canvas-sync.json'), 'utf8'));
    if (!config?.token || !/^https?:\/\//.test(config.server || '')) return '';
    const response = await fetch(config.server.replace(/\/+$/, '') + '/api/account/taste.md', {headers: {authorization: `Bearer ${config.token}`}, signal: AbortSignal.timeout(timeout)});
    return response.status === 200 ? (await response.text()).trim() : '';
  } catch { return ''; }
}

// Keep explicit constraints. Only project-specific lesson history is retrieved by relevance.
export function relevantTaste(text, brief) {
  const parts = text.split(/^ *(?:#+ *)?Lessons they confirmed.*$/mi);
  if (parts.length === 1) return text;
  const query = new Set(words(brief).filter(w => w.length > 3 && !GENERIC.has(w) && !['with', 'from', 'make', 'build', 'design', 'that', 'this', 'have', 'want'].includes(w)).map(stem));
  const lessons = parts.slice(1).join('\n').split(/\n(?=\s*[-*] )/).map(line => line.trim()).filter(Boolean);
  const matches = lessons.map(line => ({line, hits: new Set(words(line).map(stem).filter(w => query.has(w))).size}))
    .filter(x => x.hits).sort((a, b) => b.hits - a.hits).slice(0, 2);
  return [parts[0].trim(), ...matches.map(x => x.line), 'Use --full-taste for the entire lesson history.'].join('\n');
}

export function decisionTest(brief) {
  const tokens = new Set(words(brief).flatMap(w => [w, stem(w)]));
  const cases = JSON.parse(readFileSync(join(root, 'references', 'decision-tests.json'), 'utf8'));
  const best = cases.map(c => ({...c, score: words(c.terms).filter(t => tokens.has(t) || tokens.has(stem(t))).length}))
    .filter(c => c.score).sort((a, b) => b.score - a.score)[0];
  return best ? 'Test inspired by ' + best.project + ' (' + best.source + '). ' + best.test : '';
}

async function main(args) {
  const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const valued = new Set(['--style','--suggested']);
  const free = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1])).join(' ').trim();
  const index = loadIndex(), slug = flag('style');
  let brief = free;
  if (free && !/\s/.test(free) && /\.(md|txt)$/i.test(free)) {
    if (!existsSync(resolve(free))) { console.error(`No brief at ${free}.`); return 2; }
    brief = readFileSync(resolve(free), 'utf8');
  } else if (!free && existsSync(resolve('.seenry/brief.md'))) brief = readFileSync(resolve('.seenry/brief.md'), 'utf8');

  if (slug && !index.some(s => s.slug === slug)) { console.error(`No style "${slug}". The shelf: ${index.map(s => s.slug).join(', ')}`); return 2; }
  const matches = slug ? index.filter(s => s.slug === slug) : matchStyles(brief, index);
  const mine = args.includes('--no-taste') ? '' : await taste();
  const edit=explicitEdit(brief);
  const visitor=intent(brief,flag('suggested'));
  const archetype=detectArchetype(brief);
  const dials=defaultDialsFor(archetype,brief);
  const studioLineage=resolveStudioLineage(archetype,brief,dials);
  const playbook=ARCHETYPE_PLAYBOOKS[archetype]||ARCHETYPE_PLAYBOOKS.landing;
  const action=buildMode(args,brief,mine);
  const directSteps=[
    'Build in code by default. Use design_direction with public terms. Preserve project constraints and the requested visitor task.',
    'Keep approved copy, destinations and field values local. Apply the visual direction separately.',
    'Render phone and desktop, verify the actual action with local fixtures, run design_review and recheck fixes.'
  ];
  const plan=args.includes('--no-steps')?[]:action==='options'?steps():directSteps;
  if (args.includes('--json')) { console.log(JSON.stringify({edit,archetype,studioLineage,playbook,dials,matches, bans: bans(), steps: plan, action, visitor, mode: projectMode(), taste: mine}, null, 2)); return 0; }

  const out = [];
  if (slug) {
    out.push(readFileSync(join(stylesDir, `${slug}.md`), 'utf8').trim(), '', `Its Imagery block is the two image jobs: fill every <…> with this product's own, save as .seenry/canvas/img/jobs.json, run image.mjs --batch on it.`);
  } else if (!brief.trim()) {
    out.push('No brief yet: write .seenry/brief.md (or pass a few words), then run this again to get the styles that fit.');
  } else if (!matches.length) {
    out.push(`No style on the shelf matches these words. Shelf: ${index.map(s => s.slug).join(', ')}.`, 'Pick one with --style <slug>, or work from the references alone.');
  } else {
    out.push('Styles that fit (read one whole with --style <slug>; each is an identity, never a page order):');
    for (const s of matches) out.push(`  ${s.slug.padEnd(20)} ${s.for}  [${s.matched.slice(0, 4).join(', ')}]`);
    out.push('One direction may take a style; the others answer the brief differently.');
  }
  out.push('', 'Never (references/bans.md):', ...bans().map(b => `  - ${b}`));
  if (mine) out.push('', 'Their taste, from their Seenry account. The project and the brief come first; use this where they leave a choice open:', ...mine.split('\n').filter(l => !/^# Taste\s*$/.test(l)).map(l => `  ${l}`.trimEnd()));
  if(edit)out.push('Requested preset change '+JSON.stringify(edit)+'. Preserve unrelated choices.');
  if (brief.trim()) out.push(`Archetype: ${archetype} (${playbook}) · Lineage: ${studioLineage} · Dials: Var${dials.variance} Warm${dials.warmth} Art${dials.artDirection} Den${dials.density} Mot${dials.motion} ${dials.polarity}`);
  if(visitor.journey)out.push('Visitor goal hint: '+visitor.journey+'. Explicit instructions win.');
  if (plan.length && action==='build') out.push('', ...plan);
  if (plan.length && action==='options') out.push('', 'Steps (SKILL.md):', ...plan.map(s => '  '+s), '', ...modeLines());
  // Keep CLI summary compact (<=50 lines including trailing newline) when showing full options plan + bans list.
  if (action === 'options' && out.length > 48) {
    const neverIdx = out.indexOf('Never (references/bans.md):');
    const stepIdx = out.indexOf('Steps (SKILL.md):');
    if (neverIdx >= 0 && stepIdx > neverIdx) {
      const banLines = stepIdx - neverIdx - 2;
      const excess = out.length - 48;
      const drop = Math.min(banLines - 6, excess);
      if (drop > 0) out.splice(neverIdx + 1 + (banLines - drop), drop);
    }
  }
  console.log(out.join('\n'));
  return 0;
}

const real = path => { try { return realpathSync(path); } catch { return resolve(path); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exitCode = await main(process.argv.slice(2));
