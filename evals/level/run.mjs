#!/usr/bin/env node
/** Does the skill, alone, produce a page at the Studio Bar? One fresh agent per brief and model, then a blind studio judge.
 *
 *  node evals/level/run.mjs [--models claude:sonnet,codex] [--briefs cash-forecast,…] [--out evals/level/results] [--level <dir of level images>] [--dry]
 *
 *  Each run gets an empty folder, the brief, and one instruction: follow skills/seenry/SKILL.md with nobody to review.
 *  The blind studio director judge scores all 7 studio axes (Concept Originality, Typographic Craft, Grid & Negative Space,
 *  Color/Surface Restraint, Media Integration, Copy Authenticity, Zero-Slop) alongside execution, impact, and looks_ai
 *  (1–10, 10 = nothing reads as AI-generated), and enforces the Hard Anti-Slop Cap: any "clean generic SaaS template" is
 *  explicitly capped at <= 6/10 impact and fails the studio bar.
 *
 *  A run only counts when the skill's gate ran (.seenry/review); a run whose gate never ran is "invalid", not a fail. */
import {existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, copyFileSync, statSync, realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve, join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..', '..'), skill = join(root, 'skills', 'seenry');
export const DEFAULT_MODELS = ['claude:sonnet', 'codex'];
export const STUDIO_AXES = [
  'concept_originality',
  'typographic_craft',
  'grid_negative_space',
  'color_surface_restraint',
  'media_integration',
  'domain_mechanics_conversion',
  'copy_authenticity',
  'zero_slop',
  'visual_richness_depth',
  'identity_originality',
  'section_rhythm_variety',
  'production_believability',
];
export const ANTI_SLOP_CAP = 6;
export const PROTOTYPE_CAP = 6;
export const PASS = {execution: 8, impact: 8, zero_slop: 7, human_authorship: 7, studio_min: 7, briefs: 4};

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['execution', 'impact', 'human_authorship', 'looks_ai', ...STUDIO_AXES, 'generic_template', 'below_reference', 'gaps'],
  properties: {
    execution: {type: 'integer', minimum: 1, maximum: 10},
    impact: {type: 'integer', minimum: 1, maximum: 10},
    human_authorship: {type: 'integer', minimum: 1, maximum: 10},
    looks_ai: {type: 'integer', minimum: 1, maximum: 10},
    ...Object.fromEntries(STUDIO_AXES.map(k => [k, {type: 'integer', minimum: 1, maximum: 10}])),
    generic_template: {type: 'boolean'},
    below_reference: {type: 'boolean'},
    gaps: {type: 'array', items: {type: 'string'}},
  },
};

export const judgePrompt = refs => `You are an independent design studio director (RXK Studio, Aino, The New Company, Cosmos, Midday, Spiral, Pangram Pangram, Rauno Freiberg caliber). Image 1 is a finished web page. ${refs ? `Images 2 to ${refs + 1} are the reference level it had to reach.` : 'There is no reference; hold it to top independent design studios and flagship product craft.'}

HARD ANTI-SLOP CAP: A "clean generic SaaS template" (safe centered/split hero, 3 equal icon-in-circle feature cards, eyebrow pills, muted gray subtext, AI buzzwords, predictable SaaS layout) MUST set generic_template: true, is capped at <= 6/10 on impact, sets below_reference: true, and FAILS the studio bar however clean its alignment is.

DO NOT PENALIZE authentic studio idioms: 11–12.5px tabular monospace archival catalog indices/colophons (A002 SANDISK, S001, episode_1c88a4), bold >80px editorial display headlines (88–284px), crisp 1px architectural hairline grids with 0 shadows, or deliberate Swiss 1.0× monoscale archives.

Score 1 to 10 on ALL 8 studio axes plus execution, impact, and human_authorship:
- concept_originality: singular, unmistakable creative concept owned by this product/brand vs generic swappable template.
- typographic_craft: intentional non-default type voice (not raw untuned Inter/system-ui or overused Instrument Serif italic-word clichés), archetype-calibrated scale discipline (3.4×–16× studio, 2.8×–7.5× landing/VSL/e-com, 1.35×–2.5× dashboard, 2.0×–3.4× docs, or 1.0× Swiss monoscale), tight display tracking, crisp leading, <=72ch measure.
- grid_negative_space: varied section cadences (no repeating identical card grids), archetype-calibrated breathing room (66–85% studio, 52–68% landing/VSL/e-com, 36–52% dashboard), whitespace & tonal separation first (penalize unnecessary stacked horizontal divider lines or decorative CTA underlines).
- color_surface_restraint: domain-authentic palette discipline (no purple/indigo SaaS gradients, default Tailwind blue, or repetitive cream+terracotta defaults), dial-calibrated elevation (0 shadows minimal/studio; subtle layered depth allowed for rich commerce — never nested cards or glassmorphism spam).
- media_integration: sharp art-directed plates or dead-honest flat product/video/data artifacts at real size (no tilted mocks, stock cliches, or icon-circle grids).
- domain_mechanics_conversion: nails its commercial/functional job (VSL focal video + chapters/transcript + honest paced offer + guarantee; Dashboard KPI-to-ledger + filters + states; E-Com variant→SKU/price sync + bag drawer; Pricing toggle + subgrid; Docs 3-col + runnable quickstart).
- copy_authenticity: concrete domain facts and anti-hype voice (zero AI buzzwords like Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one, Crafted for modern teams, and zero fake urgency/scarcity).
- zero_slop: 10 = zero AI-slop tells; <= 5 if generic SaaS template, purple gradients, icon-card grids, eyebrow pills, unnecessary divider/underline clutter, hover-lift, fake timers, or buzzwords appear.
- execution: finish and real material at real size carried through every section down to the footer on one grid.
- impact: would a design-literate studio director stop scrolling and save it (hard-capped at <= 6 if generic_template is true).
- human_authorship: 10 = unmistakably human studio-directed; <= 4 = obviously AI-generated. Set looks_ai to the exact same integer as human_authorship for backwards compatibility.
- generic_template: true if clean generic SaaS template or AI-default skeleton.
- below_reference: true when visibly a lower class of work${refs ? ' than the references' : ' than a leading independent studio or flagship product site'} (always true when generic_template is true).
- gaps: the three most visible gaps, each as "part: what is missing".`;

/** Apply the Hard Anti-Slop Cap programmatically so a generic SaaS template can never sneak past the bar. */
export function applyStudioJudgeCaps(rawScores) {
  if (!rawScores) return rawScores;
  const s = {...rawScores};
  if (Number.isFinite(s.human_authorship) && !Number.isFinite(s.looks_ai)) s.looks_ai = s.human_authorship;
  else if (Number.isFinite(s.looks_ai) && !Number.isFinite(s.human_authorship)) s.human_authorship = s.looks_ai;
  const authorship = Number.isFinite(s.human_authorship) ? s.human_authorship : s.looks_ai;
  const triggered = s.generic_template === true
    || (Number.isFinite(s.zero_slop) && s.zero_slop <= 5)
    || (Number.isFinite(s.concept_originality) && s.concept_originality <= 5)
    || (Number.isFinite(authorship) && authorship <= 5);
  if (triggered) {
    if (Number.isFinite(s.impact) && s.impact > ANTI_SLOP_CAP) s.impact = ANTI_SLOP_CAP;
    s.below_reference = true;
    s.anti_slop_capped = true;
  }
  return s;
}

export function studioAxesPass(scores) {
  if (!scores || scores.generic_template === true) return false;
  if (Number.isFinite(scores.zero_slop) && scores.zero_slop < PASS.zero_slop) return false;
  const authorship = Number.isFinite(scores.human_authorship) ? scores.human_authorship : scores.looks_ai;
  if (Number.isFinite(authorship) && authorship < PASS.human_authorship) return false;
  return STUDIO_AXES.every(k => !Number.isFinite(scores[k]) || scores[k] >= PASS.studio_min);
}

const task = (b, levelDir) => `Read ${join(skill, 'SKILL.md')} and follow it exactly, step by step, in this folder. Nobody can review: this is an unattended run. The brief is in .seenry/brief.md${b.level && levelDir ? ', and the person showed the work in .seenry/level/ for the level they want' : ''}. Build the page in this folder in the stack the skill has you pick; when it has a build step, run it so the built page exists as dist/index.html. Finish by running the gate (check.mjs), applying what it says and running it again until it prints a final line (QUICK final, PASS or STOP). Do not ask questions.`;

export function command(model, work, prompt) {
  const [cli, name] = model.split(':');
  if (cli === 'codex') return ['codex', ['exec', '--skip-git-repo-check', '--dangerously-bypass-approvals-and-sandbox', ...(name ? ['-m', name] : []), '-C', work, prompt]];
  return ['claude', ['-p', prompt, ...(name ? ['--model', name] : []), '--permission-mode', 'bypassPermissions', '--add-dir', root]];
}

// The agent's shell must find the same Playwright the runner uses, or the gate cannot start a browser.
function playwrightPath() {
  if (process.env.SEENRY_PLAYWRIGHT) return process.env.SEENRY_PLAYWRIGHT;
  for (const base of [process.cwd(), root, ...String(process.env.NODE_PATH || '').split(':').filter(Boolean).map(d => join(d, '..'))]) {
    try { const main = createRequire(join(base, 'noop.js')).resolve('playwright'); const mjs = join(dirname(main), 'index.mjs'); return existsSync(mjs) ? mjs : main; } catch {}
  }
  return null;
}

/** What the gate itself recorded, so the result does not depend on how the agent worded its last message. */
export function gateRecord(work) {
  const review = join(work, '.seenry', 'review'), read = f => { try { return JSON.parse(readFileSync(join(review, f), 'utf8')); } catch { return null; } };
  const history = read('check.json') || [], scored = [...history].reverse().find(h => h && h.critic), log = String(read('last-run.json')?.log || '');
  const line = (log.match(/^(PASS|FAIL|QUICK|STOP|LAST ROUND|GATE DID NOT RUN)[^\n]*/gm) || []).pop() || null;
  return {ran: !!scored, rounds: history.length, line, critic: scored ? {overall: scored.critic.overall, impact: scored.critic.impact, execution: scored.critic.execution} : null};
}

/** Image files the run left beside its page, outside the references and the gate's own renders. */
export function imagesMade(work) {
  const skip = /(^|\/)(node_modules|\.renders|refs|level|review|research)(\/|$)/, found = [];
  const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n); if (skip.test(p.slice(work.length))) continue; const s = statSync(p); if (s.isDirectory()) walk(p); else if (/\.(png|jpe?g|webp|avif)$/i.test(n) && n !== 'page.png' && s.size > 20000) found.push(p.slice(work.length + 1)); } };
  try { walk(work); } catch {}
  return found;
}

/** The Stack line the build wrote in DESIGN.md, and the framework it names. */
export function stackOf(work) {
  const file = [join(work, 'DESIGN.md'), join(work, '.seenry', 'DESIGN.md')].find(existsSync);
  const line = file ? ((readFileSync(file, 'utf8').match(/^[ \t>*_-]*Stack:[ \t*_]*(.+)$/mi) || [])[1] || '').trim() : '';
  const what = line.split(/,?\s*\bbecause\b/i)[0];
  const framework = (what.match(/astro|next\.?js|vite|remix|nuxt|sveltekit|svelte|vue|angular|hydrogen|expo|react/i) || [])[0] || (/\bhtml\b/i.test(what) ? 'plain HTML' : line ? 'other' : null);
  return {line: line || null, framework};
}

async function main() {
  const args = process.argv.slice(2), flag = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : f; };
  const dry = args.includes('--dry'), rejudge = args.includes('--rejudge');
  const models = String(flag('models', DEFAULT_MODELS.join(','))).split(',').map(s => s.trim()).filter(Boolean);
  const wanted = flag('briefs') ? new Set(flag('briefs').split(',')) : null;
  const briefs = JSON.parse(readFileSync(join(here, 'briefs.json'), 'utf8')).filter(b => !wanted || wanted.has(b.id));
  const out = resolve(flag('out', join(here, 'results'))), levelDir = flag('level') ? resolve(flag('level')) : null;
  const images = d => d && existsSync(d) ? readdirSync(d).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).map(f => join(d, f)) : [];
  const pw = playwrightPath(), env = {...process.env, ...(pw ? {SEENRY_PLAYWRIGHT: pw} : {})};

  const results = [];
  for (const model of models) for (const b of briefs) {
    const work = join(out, model.replace(/[^\w.-]+/g, '-'), b.id);
    mkdirSync(join(work, '.seenry'), {recursive: true});
    if (!rejudge) writeFileSync(join(work, '.seenry', 'brief.md'), `# Brief\n\n${b.brief}\n`);
    if (b.level && levelDir) { mkdirSync(join(work, '.seenry', 'level'), {recursive: true}); for (const f of images(levelDir)) copyFileSync(f, join(work, '.seenry', 'level', f.split('/').pop())); }
    const [bin, argv] = command(model, work, task(b, levelDir));
    if (dry) { console.log(`${model}  ${b.id}\n  cd ${work} && ${bin} ${argv.map(a => /\s/.test(a) ? JSON.stringify(a.slice(0, 80) + (a.length > 80 ? '…' : '')) : a).join(' ')}`); continue; }
    const started = Date.now();
    if (!rejudge) { const run = spawnSync(bin, argv, {cwd: work, env, encoding: 'utf8', timeout: 3 * 60 * 60 * 1000, maxBuffer: 1 << 28}); writeFileSync(join(work, 'transcript.txt'), (run.stdout || '') + (run.stderr || '')); }
    const page = ['index.html', 'dist/index.html', 'out/index.html', 'build/index.html', '.next/server/app/index.html'].map(f => join(work, f)).find(existsSync) || join(work, 'index.html'), row = {model, brief: b.id, page: existsSync(page) ? page : null, seconds: Math.round((Date.now() - started) / 1000)};
    const gate = gateRecord(work), made = imagesMade(work);
    Object.assign(row, {gate: gate.line, gateRan: gate.ran, gateRounds: gate.rounds, gateCritic: gate.critic, images: made.length, imageFiles: made.slice(0, 12)});
    if (row.page) {
      const shot = join(work, 'page.png');
      spawnSync(process.execPath, [join(skill, 'scripts', 'render_page.mjs'), page, shot, '--full', '--reduced', ...(pw ? ['--playwright', pw] : [])], {stdio: 'ignore', env});
      if (existsSync(shot)) {
        const {findCli, askModel} = await import(join(skill, 'scripts', 'model_cli.mjs'));
        const refs = b.level ? images(levelDir).slice(0, 3) : [];
        try {
          const rawScores = askModel(findCli(process.env.SEENRY_CRITIC), {images: [shot, ...refs], prompt: judgePrompt(refs.length), schema: SCHEMA});
          row.scores = applyStudioJudgeCaps(rawScores);
        } catch (e) { row.judgeError = String(e.message || e).slice(0, 200); }
      }
    }
    const stack = stackOf(work);
    Object.assign(row, {stack: stack.line, framework: stack.framework});
    row.invalid = !row.gateRan;
    row.pass = !row.invalid && !!row.stack && !!row.scores && row.scores.execution >= PASS.execution && row.scores.impact >= PASS.impact && !row.scores.below_reference && studioAxesPass(row.scores);
    results.push(row);
    console.log(`${model}  ${b.id}  ${row.invalid ? 'INVALID (the gate did not run)' : row.pass ? 'pass' : 'below the bar'}  gate ${row.gateRan ? `ran ${row.gateRounds}×` : 'did not run'}, ${row.images} image${row.images === 1 ? '' : 's'}, stack ${row.framework || 'not stated'}${row.scores ? `  execution ${row.scores.execution} impact ${row.scores.impact} looks-AI ${row.scores.looks_ai} zero-slop ${row.scores.zero_slop}${row.scores.generic_template ? ' [GENERIC TEMPLATE CAP]' : ''}` : row.page ? '  not judged' : '  no page built'}  ${row.seconds}s`);
  }
  if (!dry) {
    const summary = models.map(m => { const all = results.filter(r => r.model === m), rows = all.filter(r => !r.invalid), passed = rows.filter(r => r.pass).length; return {model: m, passed, of: rows.length, invalid: all.length - rows.length, pass: rows.length > 0 && passed >= Math.min(PASS.briefs, rows.length)}; });
    mkdirSync(out, {recursive: true});
    writeFileSync(join(out, 'results.json'), JSON.stringify({at: new Date().toISOString(), threshold: PASS, summary, results}, null, 2));
    for (const s of summary) console.log(`${s.model}: ${s.passed}/${s.of} briefs at the bar${s.invalid ? `, ${s.invalid} invalid` : ''}, ${s.pass ? 'PASS' : s.of ? 'FAIL' : 'NO VALID RUN'} (needs ${PASS.briefs})`);
    process.exit(summary.every(s => s.pass) ? 0 : 1);
  }
}

const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
const isMain = process.argv[1] && real(fileURLToPath(import.meta.url)) === real(process.argv[1]);
if (isMain) await main();
