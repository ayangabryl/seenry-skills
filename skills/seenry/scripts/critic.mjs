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
  'visual_richness_depth',
  'identity_originality',
  'section_rhythm_variety',
  'production_believability',
];
export const ANTI_SLOP_CAP = 6;
export const PROTOTYPE_CAP = 6;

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
      'scores', 'generic_template', 'wireframe_prototype', 'slop', 'ai_tells', 'junior_tells', 'unclear', 'verdict', 'fixes',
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
      wireframe_prototype: {type: 'boolean'},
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
  const triggeredPrototype = out.wireframe_prototype === true
    || (Number.isFinite(s.visual_richness_depth) && s.visual_richness_depth <= 5)
    || (Number.isFinite(s.identity_originality) && s.identity_originality <= 5)
    || (Number.isFinite(s.production_believability) && s.production_believability <= 5);
  const triggeredAntiSlop = out.generic_template === true
    || triggeredPrototype
    || (Number.isFinite(s.zero_slop) && s.zero_slop <= 5)
    || (Number.isFinite(s.no_slop) && s.no_slop <= 5)
    || (Number.isFinite(s.concept_originality) && s.concept_originality <= 5)
    || (Number.isFinite(authorship) && authorship <= 5)
    || (Array.isArray(out.slop) && out.slop.length >= 2)
    || (Array.isArray(out.ai_tells) && out.ai_tells.length >= 2 && Number.isFinite(authorship) && authorship <= 6);

  if (triggeredAntiSlop) {
    const prevImpact = s.impact, prevOverall = s.overall;
    const capVal = triggeredPrototype ? PROTOTYPE_CAP : ANTI_SLOP_CAP;
    if (Number.isFinite(s.impact) && s.impact > capVal) s.impact = capVal;
    if (Number.isFinite(s.overall) && s.overall > capVal) s.overall = capVal;
    out.anti_slop_capped = true;
    if (triggeredPrototype) out.prototype_capped = true;
    out.capped = {
      from: prevOverall,
      to: s.overall,
      ...(Number.isFinite(prevImpact) ? {impact_from: prevImpact, impact_to: s.impact} : {}),
      by: triggeredPrototype ? 'prototype_cap' : 'anti_slop_cap',
      reason: triggeredPrototype
        ? 'sparse wireframe prototype / thin identity hard cap (<= 6/10 impact & overall)'
        : out.generic_template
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
    const protoVotes = results.filter(r => r.wireframe_prototype === true).length;
    const chosen = results.find(r => r.scores.overall === scores.overall) || results[0];
    const merged = applyStudioCaps({...chosen, scores, generic_template: genericVotes >= Math.ceil(results.length / 2), wireframe_prototype: protoVotes >= Math.ceil(results.length / 2), runs: results.map(r => r.scores.overall)}, {patterns});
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

HARD PROTOTYPE & ANTI-SLOP CAP: "Clean and competent" OR a sterile monochrome wireframe is NOT production craft. A generic SaaS template (generic_template: true) OR a sparse AI wireframe prototype lacking brand identity, layered UI depth, icons, charts, or varied section rhythm (wireframe_prototype: true, or visual_richness_depth / identity_originality / production_believability <= 5) is HARD-CAPPED at <= 6/10 on impact and overall.

DO NOT REWARD STERILE MONOCHROME WIREFRAMES:
- Do NOT praise empty warm-paper/stone + charcoal + serif + mono-label pages with zero brand mark, zero icons, and zero layered depth as "tasteful restraint." Restraint only counts when the underlying artifact is rich, specific, and real.
- Do NOT penalize legitimate production craft: 500–600 UI button/label weights, 400–700 type scales, crisp <=0.24α control rims, tasteful layered elevation (0 1px 2px + 0 8px 24–32px rgba(0,0,0,<=0.10)) on focal product stages/popovers, semantic status dots/colors, or real 12–14px sans UI labels.
- Intentional 11–12.5px tabular monospace archival catalog indices, timestamps, coordinates, and colophons remain protected studio provenance (never decorative marketing caption garnish).

${listing}

The reference images are real studio and category leaders. ${beyond ? 'They are the craft floor, not the ceiling: a candidate that only matches them is a careful copy and scores below them. List places where it beats them for this product\'s own job in beats_reference.' : 'They are the bar.'}${decisions ? `\n\nDecisions already made:\n${decisions}\nDo not ask to reverse a recorded decision unless it breaks usability.` : ''}${kept ? `\n\nReferences kept and why:\n${kept}` : ''}${patterns ? `\n\nNamed-site pattern map (carry every pattern in this brand's own voice; never penalize a listed pattern as slop):\n${patterns}` : ''}${levelNotes || levelRefs.length ? `\n\nLevel reference floor:\n${levelNotes}` : ''}

The brief:
${brief}
${/\bfictional\b|made[- ]up (company|brand|product)|\bnot a real (company|brand|product)\b/i.test(brief) ? 'The brief says the company is fictional, so specific believable customers/figures are intentional; never ask for "sample"/"placeholder" labels on the page.\n' : ''}
Score 1–10 on ALL 12 STUDIO AXES plus execution, impact, human_authorship (and legacy alias looks_ai with identical 10=human polarity), and the supporting dimensions:
1. concept_originality (Concept Originality): Does a singular, unmistakable creative concept own this page from hero to footer, or could you swap the logo for any other startup? Clean generic template <= 5.
2. typographic_craft (Typographic Craft): Intentional foundry/OFL voice (never raw untuned Inter/system-ui alone, nor italicized-word serif clichés), calibrated 400–700 weight scale, tight negative display tracking, readable body measure (<=72ch), crisp 12–14px sans UI labels.
3. grid_negative_space (Grid & Negative Space): Varied architectural section cadences, archetype-calibrated breathing room, balanced gallery margins framing rich artifacts.
4. color_surface_restraint (Color/Surface Calibration): Domain-authentic palette with intentional brand hue + semantic status/chart tokens (penalize 2026 warm-paper/charcoal/serif/mono clone AND Tier-1 purple/Tailwind-blue slop); allow tasteful layered elevation on product stages/popovers while blocking muddy shadow spam and glassmorphism.
5. media_integration (Media Integration): Cohesive art-directed photography, video, or honest flat/layered product/data evidence at real scale — never generic stock portraits with heavy dark scrims, tilted 3D screenshots, or icon-in-circle grids.
6. domain_mechanics_conversion (Domain Mechanics & Conversion): Nails its commercial job with working multi-state controls and credible proof.
7. copy_authenticity (Copy Authenticity): Concrete, anti-hype domain voice with real provenance and thorough useful detail (do NOT penalize pages over 700 words when content is structured and valuable).
8. zero_slop (Zero-Slop): 10 = zero Tier-1 or Tier-2 AI-slop tells (purple gradients, icon-circle cards, buzzwords, fake countdowns, cream+terracotta, 2026 warm-beige/charcoal/serif/mono clone, full-bleed bottom-left hero clone).
9. visual_richness_depth (Visual Richness & Depth): Does this look like a real shipped product with layered UI, charts, icons, brand assets, and authentic media — or a sparse wireframe prototype? (<= 5 triggers Hard Prototype Cap <= 6/10.)
10. identity_originality (Identity Originality): Could this belong to a real company with its own geometric SVG logo mark, cohesive icon system, domain color grammar, and chosen hero architecture — or is it the 2026 warm-paper/charcoal/serif/mono AI clone? (<= 5 triggers Hard Prototype Cap <= 6/10.)
11. section_rhythm_variety (Section Rhythm Variety): Do sections change visual grammar, column ratios, polarity, and pacing down the scroll, or repeat the same 40/60 split skeleton?
12. production_believability (Production Believability): Side-by-side with Linear / Stripe / ElevenLabs / Ramp / Metalab / Apple, would a senior design director believe a real product team shipped this? (<= 5 triggers Hard Prototype Cap <= 6/10.)

Supporting required scores (1–10):
- generic_template: true if interchangeable SaaS template (triggers Hard Cap <= 6/10).
- wireframe_prototype: true if sparse empty wireframe lacking brand mark, icons, media/product depth, or real craft (triggers Hard Prototype Cap <= 6/10).
- execution: finish and material at real size carried through every section down to the footer on one grid.
- impact: the scroll-stop test (10 = studio portfolio save; 8 = stops a design director; <= 6 = generic template or wireframe prototype).
- human_authorship: the 1-second glance test (10 = unmistakably human studio-directed; <= 4 = obviously AI-generated). Set looks_ai to the exact same integer as human_authorship for backwards compatibility.
- seniority, clarity, premium, clean, no_slop, idea, identity, category_fit, imagery, typography, layout, craft, mobile${refs.length ? ', reference_fit, copies_reference' : ''}${beyond ? ', beats_reference' : ''}${patterns ? ', missing_signatures' : ''}.
- overall: never more than 1 point above the lowest of the 12 studio axes, execution, impact, human_authorship, seniority, clarity, idea, identity, category_fit, imagery. Hard-capped at <= 6 when generic_template or wireframe_prototype is true.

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
