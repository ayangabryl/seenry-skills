#!/usr/bin/env node
/** Blind studio critic: a fresh model process that has never seen your reasoning scores the rendered page against the
 *  studied studio references on 7 studio axes + execution/impact/looks_ai, enforcing a Hard Anti-Slop Cap (<= 6/10)
 *  on any "clean generic SaaS template".
 *
 *  node critic.mjs --board .seenry/review/board.png --first .seenry/review/first.png --brief BRIEF.md
 *                  [--refs a.png,b.png] [--kept .seenry/refs/kept.md] [--out .seenry/review/critic.json] [--cli codex|claude]
 *                  [--level .seenry/level.md --level-refs a.png,b.png]   the work the person showed for register and level */
import {existsSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, realpathSync} from 'node:fs';
import {resolve, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {findCli, askModel} from './model_cli.mjs';
import {markWorkDir} from './workdir.mjs';

export const STUDIO_AXES = [
  'concept_originality',
  'typographic_craft',
  'grid_negative_space',
  'color_surface_restraint',
  'media_integration',
  'domain_mechanics_conversion',
  'copy_authenticity',
  'zero_slop',
];
export const ANTI_SLOP_CAP = 6;

export function buildCriticSchema({refs = [], beyond = false, patterns = ''} = {}) {
  const KEYS = [
    ...STUDIO_AXES,
    'execution', 'impact', 'human_authorship', 'looks_ai',
    'premium', 'clean', 'no_slop', 'seniority', 'clarity',
    'idea', 'identity', 'category_fit', 'imagery', 'typography', 'layout', 'craft', 'mobile',
    ...(refs.length ? ['reference_fit'] : []),
    'overall',
  ];
  return {
    type: 'object',
    additionalProperties: false,
    required: [
      'scores', 'generic_template', 'slop', 'ai_tells', 'junior_tells', 'unclear', 'verdict', 'fixes',
      ...(refs.length ? ['copies_reference'] : []),
      ...(beyond ? ['beats_reference'] : []),
      ...(patterns ? ['missing_signatures'] : []),
    ],
    properties: {
      ...(patterns ? {missing_signatures: {type: 'array', items: {type: 'string'}}} : {}),
      scores: {
        type: 'object',
        additionalProperties: false,
        required: KEYS,
        properties: Object.fromEntries(KEYS.map(k => [k, {type: 'integer', minimum: 1, maximum: 10}])),
      },
      generic_template: {type: 'boolean'},
      slop: {type: 'array', items: {type: 'string'}},
      ai_tells: {type: 'array', items: {type: 'string'}},
      junior_tells: {type: 'array', items: {type: 'string'}},
      unclear: {type: 'array', items: {type: 'string'}},
      ...(refs.length ? {copies_reference: {type: 'string'}} : {}),
      ...(beyond ? {beats_reference: {type: 'array', items: {type: 'string'}}} : {}),
      verdict: {type: 'string'},
      fixes: {
        type: 'array',
        minItems: 0,
        maxItems: 8,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['where', 'problem', 'fix'],
          properties: {
            where: {type: 'string'},
            problem: {type: 'string'},
            fix: {type: 'string'},
          },
        },
      },
    },
  };
}

/** Enforce studio score invariants including the Hard Anti-Slop Cap:
 *  a "clean generic SaaS template" or page failing Zero-Slop / Concept Originality is capped at <= 6/10 impact & overall. */
export function applyStudioCaps(verdict, {patterns = ''} = {}) {
  const out = {...verdict, scores: {...(verdict.scores || {})}};
  const s = out.scores;
  // Keep human_authorship and backwards-compatible looks_ai aligned (10 = unmistakably human studio-directed).
  if (Number.isFinite(s.human_authorship) && !Number.isFinite(s.looks_ai)) s.looks_ai = s.human_authorship;
  else if (Number.isFinite(s.looks_ai) && !Number.isFinite(s.human_authorship)) s.human_authorship = s.looks_ai;
  // A page made like a named site cannot score above how much it looks like that site.
  if (patterns && Number.isFinite(s.reference_fit) && s.overall > s.reference_fit) {
    out.capped = {from: s.overall, to: s.reference_fit, by: 'reference_fit'};
    s.overall = s.reference_fit;
  }
  const authorship = Number.isFinite(s.human_authorship) ? s.human_authorship : s.looks_ai;
  const triggeredAntiSlop = out.generic_template === true
    || (Number.isFinite(s.zero_slop) && s.zero_slop <= 5)
    || (Number.isFinite(s.no_slop) && s.no_slop <= 5)
    || (Number.isFinite(s.concept_originality) && s.concept_originality <= 5)
    || (Number.isFinite(authorship) && authorship <= 5)
    || (Array.isArray(out.slop) && out.slop.length >= 2)
    || (Array.isArray(out.ai_tells) && out.ai_tells.length >= 2 && Number.isFinite(authorship) && authorship <= 6);

  if (triggeredAntiSlop) {
    const prevImpact = s.impact, prevOverall = s.overall;
    if (Number.isFinite(s.impact) && s.impact > ANTI_SLOP_CAP) s.impact = ANTI_SLOP_CAP;
    if (Number.isFinite(s.overall) && s.overall > ANTI_SLOP_CAP) s.overall = ANTI_SLOP_CAP;
    out.anti_slop_capped = true;
    out.capped = {
      from: prevOverall,
      to: s.overall,
      ...(Number.isFinite(prevImpact) ? {impact_from: prevImpact, impact_to: s.impact} : {}),
      by: 'anti_slop_cap',
      reason: out.generic_template
        ? 'clean generic SaaS template hard cap (<= 6/10 impact & overall)'
        : 'AI slop / weak studio originality hard cap (<= 6/10 impact & overall)',
    };
  }
  const capFrom = [
    ...STUDIO_AXES,
    'idea', 'identity', 'category_fit', 'imagery', 'no_slop', 'human_authorship', 'looks_ai', 'seniority', 'clarity', 'impact', 'execution',
  ].filter(k => Number.isFinite(s[k]));
  if (capFrom.length) {
    const cap = Math.min(...capFrom.map(k => s[k])) + 1;
    if (Number.isFinite(s.overall) && s.overall > cap) {
      out.capped = {from: s.overall, to: cap, by: 'lowest_axis'};
      s.overall = cap;
    }
  }
  return out;
}

function formatSummaryLine(label, scores) {
  const studio = STUDIO_AXES.map(k => `${k.replace(/_/g, '-')} ${scores[k]}`).join(' · ');
  const human = scores.human_authorship ?? scores.looks_ai;
  return `${label}: overall ${scores.overall}/10 · impact ${scores.impact} · execution ${scores.execution} · human-authorship ${human} · [${studio}] · seniority ${scores.seniority} · clarity ${scores.clarity}${scores.reference_fit ? ` · reference fit ${scores.reference_fit}` : ''}`;
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
  const board = resolve(flag('board', '.seenry/review/board.png'));
  const first = resolve(flag('first', '.seenry/review/first.png'));
  const out = resolve(flag('out', '.seenry/review/critic.json'));
  markWorkDir(out);
  const refs = (flag('refs', '') || '').split(',').filter(Boolean).map(p => resolve(p)).filter(existsSync);
  const scrollStrips = [flag('scroll'), flag('scroll-phone')].filter(Boolean).map(p => resolve(p)).filter(existsSync);
  const scrollPaired = args.includes('--scroll-paired');
  const identityBoard = flag('identity') && existsSync(resolve(flag('identity'))) ? resolve(flag('identity')) : '';
  const keptPath = flag('kept');
  const kept = keptPath && existsSync(keptPath) ? readFileSync(keptPath, 'utf8').trim().slice(0, 2400) : '';
  const decisionsPath = flag('decisions');
  const decisions = decisionsPath && existsSync(decisionsPath) ? readFileSync(decisionsPath, 'utf8').trim().slice(0, 2400) : '';
  const patternsPath = flag('patterns');
  const patterns = patternsPath && existsSync(patternsPath) ? readFileSync(patternsPath, 'utf8').trim().slice(0, 2400) : '';
  const beyond = refs.length > 0 && !patterns;
  const levelPath = flag('level');
  const levelNotes = levelPath && existsSync(levelPath) ? readFileSync(levelPath, 'utf8').trim().slice(0, 2400) : '';
  const levelRefs = (flag('level-refs', '') || '').split(',').filter(Boolean).map(p => resolve(p)).filter(existsSync).slice(0, 3);
  const briefPath = flag('brief');
  const brief = briefPath && existsSync(briefPath) ? readFileSync(briefPath, 'utf8') : (flag('job') || 'A web page.');
  for (const f of [board, first]) if (!existsSync(f)) { console.error(`Missing ${f}. Run review_board.mjs first.`); process.exit(2); }

  // Median of three independent runs to damp single-call variance.
  const runs = Number(flag('runs', '3'));
  if (runs > 1) {
    const work = mkdtempSync(join(tmpdir(), 'seenry-critic-'));
    const pass = args.filter((a, i) => a !== '--out' && args[i - 1] !== '--out' && a !== '--runs' && args[i - 1] !== '--runs');
    const results = (await Promise.all(Array.from({length: runs}, (_, k) => new Promise(done => {
      const file = join(work, `run-${k}.json`);
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...pass, '--runs', '1', '--out', file], {stdio: ['ignore', 'ignore', 'pipe']});
      let err = ''; child.stderr.on('data', d => err += d);
      child.on('close', code => { try { done(JSON.parse(readFileSync(file, 'utf8'))); } catch { if (code) process.stderr.write(err.slice(0, 600)); done(null); } });
    })))).filter(Boolean);
    if (!results.length) { console.error('critic failed on every run.'); process.exit(1); }
    const median = xs => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];
    const keys = Object.keys(results[0].scores);
    const scores = Object.fromEntries(keys.map(k => [k, median(results.map(r => r.scores[k]))]));
    const genericVotes = results.filter(r => r.generic_template === true).length;
    const chosen = results.find(r => r.scores.overall === scores.overall) || results[0];
    const merged = applyStudioCaps({...chosen, scores, generic_template: genericVotes >= Math.ceil(results.length / 2), runs: results.map(r => r.scores.overall)}, {patterns});
    mkdirSync(dirname(out), {recursive: true});
    writeFileSync(out, JSON.stringify(merged, null, 2));
    console.log(formatSummaryLine(`Blind studio critic (${chosen.cli}, median of ${results.length} runs: ${merged.runs.join('/')})`, merged.scores));
    if (merged.generic_template) console.log('HARD ANTI-SLOP CAP: flagged as a clean generic SaaS template (impact & overall capped at <= 6/10).');
    if (chosen.slop.length) console.log('Slop seen: ' + chosen.slop.join('; '));
    if (chosen.ai_tells?.length) console.log(`Reads as AI-made (${merged.scores.looks_ai}/10): ` + chosen.ai_tells.join('; '));
    if (chosen.unclear?.length) console.log(`Unclear at a glance (clarity ${merged.scores.clarity}/10): ` + chosen.unclear.join('; '));
    if (chosen.junior_tells?.length) console.log(`Junior execution (seniority ${merged.scores.seniority}/10): ` + chosen.junior_tells.join('; '));
    if (chosen.beats_reference) console.log(`Beats the references: ${chosen.beats_reference.length ? chosen.beats_reference.join('; ') : 'nowhere yet'}`);
    if (chosen.missing_signatures?.length) console.log('Missing from the named site: ' + chosen.missing_signatures.join('; '));
    console.log(chosen.verdict);
    chosen.fixes.forEach((f, i) => console.log(`${i + 1}. [${f.where}] ${f.problem} → ${f.fix}`));
    console.log(`\nWritten to ${out}`);
    process.exit(0);
  }

  const found = findCli(flag('cli', process.env.SEENRY_CRITIC));
  if (!found) { console.error('No working critic CLI found (codex or claude). Ask an independent reviewer to score board.png and first.png instead.'); process.exit(2); }
  const {cli} = found;

  const screen = resolve(dirname(first), 'first-1440.png');
  const images = [board, first, ...refs, ...(existsSync(screen) ? [screen] : []), ...(identityBoard ? [identityBoard] : []), ...levelRefs, ...scrollStrips];
  const listing = [
    `image 1 = the candidate: full desktop page at half scale (left) and phone page (right)`,
    `image 2 = the candidate's desktop first screen beside the reference screens`,
    ...refs.map((r, i) => `image ${i + 3} = reference ${r.split('/').pop()}`),
    ...(existsSync(screen) ? [`image ${refs.length + 3} = the candidate's desktop first screen at full 1440 size: judge text size, tracking, and craft here`] : []),
    ...(identityBoard ? [`image ${images.length - scrollStrips.length - levelRefs.length} = the designer's own identity board`] : []),
    ...levelRefs.map((p, i) => `image ${images.length - scrollStrips.length - levelRefs.length + i + 1} = level reference ${p.split('/').pop()}`),
    ...scrollStrips.map((p, i) => `image ${images.length - scrollStrips.length + i + 1} = the candidate while scrolling, ${i ? 'on a phone' : 'at 1440'}${scrollPaired ? ' (paired with the named site)' : ''}`),
  ].join('\n');

  const schema = buildCriticSchema({refs, beyond, patterns});
  const prompt = `You are a creative director at an independent design studio on the level of RXK Studio, Aino, The New Company, Bürocratik, Metalab, Cosmos, Midday, Spiral, Pangram Pangram, DAIKUHARA, and Rauno Freiberg — who has also shipped flagship product craft at Stripe, Linear, and Apple. You are reviewing one candidate before it goes to the client. You did not make it and owe it nothing.

HARD ANTI-SLOP CAP: "Clean and competent" is NOT studio craft. A "clean generic SaaS template" (safe centered or 50/50 split hero, 3 equal icon-in-circle feature cards, eyebrow pills, muted gray subtext, buzzword copy, predictable SaaS section order) MUST set generic_template: true and is HARD-CAPPED at <= 6/10 on impact and overall — it FAILS the studio bar however neat its padding is.

REAL STUDIO IDIOMS YOU MUST NOT PENALIZE:
- Intentional 11–12.5px tabular monospace archival catalog indices, timestamps, coordinates, and colophons (e.g. A002 SANDISK, S001, episode_1c88a4, 01, GBG/OSL 17:25) — these are studio provenance, NOT AI slop (unlike decorative tinted pill eyebrows above headings).
- Bold expressive editorial display headlines > 80px (88px–284px as seen in Metalab, RXK, Pangram Pangram, Dennis Snellenberg, Bürocratik).
- Crisp 1px architectural hairline grids with 0 drop shadows and sharp 0–4px corners (RXK, Spiral, Vercel).
- Deliberate Swiss 1.0× monoscale archival indices (The New Company, Are.na) and flat solid-pigment architectural grids (Memphis Milano).

${listing}

The reference images are real studio and category leaders. ${beyond ? 'They are the craft floor, not the ceiling: a candidate that only matches them is a careful copy and scores below them. List places where it beats them for this product\'s own job in beats_reference.' : 'They are the bar.'}${decisions ? `\n\nDecisions already made:\n${decisions}\nDo not ask to reverse a recorded decision unless it breaks usability.` : ''}${kept ? `\n\nReferences kept and why:\n${kept}` : ''}${patterns ? `\n\nNamed-site pattern map (carry every pattern in this brand's own voice; never penalize a listed pattern as slop):\n${patterns}` : ''}${levelNotes || levelRefs.length ? `\n\nLevel reference floor:\n${levelNotes}` : ''}

The brief:
${brief}
${/\bfictional\b|made[- ]up (company|brand|product)|\bnot a real (company|brand|product)\b/i.test(brief) ? 'The brief says the company is fictional, so specific believable customers/figures are intentional; never ask for "sample"/"placeholder" labels on the page.\n' : ''}
Score 1–10 on ALL 8 STUDIO AXES plus execution, impact, human_authorship (and legacy alias looks_ai with identical 10=human polarity), and the supporting dimensions:
1. concept_originality (Concept Originality): Does a singular, unmistakable creative concept own this page from hero to footer, or could you swap the logo for any other startup? Clean generic template <= 5.
2. typographic_craft (Typographic Craft): Intentional foundry/OFL voice (never raw untuned Inter/system-ui alone, nor overused Instrument Serif italic-word clichés), archetype-calibrated scale discipline (3.4×–16× studio, 2.8×–7.5× landing/VSL/e-com, 1.35×–2.5× dashboard, 2.0×–3.4× docs, or 1.0× Swiss monoscale), tight negative display tracking, readable body measure (<=72ch).
3. grid_negative_space (Grid & Negative Space): Varied architectural section cadences (no two adjacent sections sharing identical grid/card silhouette), archetype-calibrated breathing room (66–85% studio, 52–68% landing/VSL/e-com, 36–52% dense dashboard), whitespace & tonal separation FIRST (penalize unnecessary stacked horizontal 1px section dividers or decorative underlines on standalone CTA links).
4. color_surface_restraint (Color/Surface Restraint): Domain-authentic palette discipline (never defaulting to cream+terracotta OR purple/indigo SaaS gradients OR default Tailwind blue #3b82f6/#2563eb/#6366f1); dial-calibrated elevation (0 shadows for minimal/studio; subtle layered depth allowed for rich commerce/flagship — never nested cards or glassmorphism spam).
5. media_integration (Media Integration): Sharp full-bleed or cleanly inset art-directed plates, OR dead-honest flat interactive product/video/data evidence at real scale — never tilted 3D screenshots, stock cliches, floating boxed photos, or icon-in-circle grids.
6. domain_mechanics_conversion (Domain Mechanics & Conversion): Does it nail its commercial job? (VSL: focal video + chapters/transcript + honest paced offer + concrete proof + risk-reversal guarantee + zero fake timers; Dashboard: compact decision header + KPI-to-ledger + working filters/states; E-Com: variant→SKU/price sync + sticky buy box + bag drawer; Pricing: toggle + aligned subgrid; Docs: 3-col + runnable quickstart; Studio: work-first authority).
7. copy_authenticity (Copy Authenticity): Concrete, anti-hype domain voice with real provenance and sharp editing. Penalize AI buzzwords ("Elevate", "Seamless", "Supercharge", "Unlock", "Transform", "Next-gen", "All-in-one", "Crafted for modern teams"), scammy fake scarcity/urgency, and bloated walls of text.
8. zero_slop (Zero-Slop): 10 = zero AI-slop tells; subtract hard for purple/indigo gradient meshes, 3-col centered icon-in-circle feature cards, eyebrow/pill-badge spam, unnecessary stacked horizontal divider lines or decorative CTA underlines, over-rounded glassmorphism, nested cards, hover-lift cards, untuned Inter defaults, buzzword copy, fake countdowns, or cream+terracotta monoculture.

Supporting required scores (1–10):
- generic_template: true if this reads as a "clean generic SaaS template" or interchangeable AI layout (triggers Hard Anti-Slop Cap <= 6/10); false only when genuine studio art direction is visible.
- execution: finish and material at real size carried through every section down to the footer on one grid.
- impact: the scroll-stop test (10 = studio portfolio save; 8 = stops a design director; <= 6 = clean generic template or timid layout).
- human_authorship: the 1-second glance test (10 = unmistakably human studio-directed; 7 = tidy familiar AI default; <= 4 = obviously AI-generated). Set looks_ai to the exact same integer as human_authorship for backwards compatibility.
- seniority, clarity, premium, clean, no_slop, idea, identity, category_fit, imagery, typography, layout, craft, mobile${refs.length ? ', reference_fit, copies_reference' : ''}${beyond ? ', beats_reference' : ''}${patterns ? ', missing_signatures' : ''}.
- overall: never more than 1 point above the lowest of the 8 studio axes, execution, impact, human_authorship, seniority, clarity, idea, identity, category_fit, imagery. Hard-capped at <= 6 when generic_template is true.

List concrete, high-leverage studio fixes in fixes (where, problem, fix). Do not open any files other than the attached images.`;

  mkdirSync(dirname(out), {recursive: true});
  let rawVerdict;
  try { rawVerdict = askModel(found, {images, prompt, schema}); } catch (e) { console.error(`critic failed: ${e.message}`); process.exit(1); }

  const verdict = applyStudioCaps(rawVerdict, {patterns});
  writeFileSync(out, JSON.stringify({cli, images, ...verdict}, null, 2));
  console.log(formatSummaryLine(`Blind studio critic (${cli})`, verdict.scores));
  if (verdict.generic_template) console.log('HARD ANTI-SLOP CAP: flagged as a clean generic SaaS template (impact & overall capped at <= 6/10).');
  if (verdict.slop.length) console.log('Slop seen: ' + verdict.slop.join('; '));
  if (verdict.ai_tells?.length) console.log(`Reads as AI-made (${verdict.scores.looks_ai}/10): ` + verdict.ai_tells.join('; '));
  if (verdict.unclear?.length) console.log(`Unclear at a glance (clarity ${verdict.scores.clarity}/10): ` + verdict.unclear.join('; '));
  if (verdict.junior_tells?.length) console.log(`Junior execution (seniority ${verdict.scores.seniority}/10): ` + verdict.junior_tells.join('; '));
  if (verdict.beats_reference) console.log(`Beats the references: ${verdict.beats_reference.length ? verdict.beats_reference.join('; ') : 'nowhere yet'}`);
  if (verdict.missing_signatures?.length) console.log('Missing from the named site: ' + verdict.missing_signatures.join('; '));
  console.log(verdict.verdict);
  verdict.fixes.forEach((f, i) => console.log(`${i + 1}. [${f.where}] ${f.problem} → ${f.fix}`));
  console.log(`\nWritten to ${out}`);
}

const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
const isMain = process.argv[1] && real(fileURLToPath(import.meta.url)) === real(process.argv[1]);
if (isMain) await main();
