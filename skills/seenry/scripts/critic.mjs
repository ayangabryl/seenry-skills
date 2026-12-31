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
export const TIER3_TEMPLATE_CAP = 6;
export const TIER4_SPEC_SHEET_CAP = 6;

export function buildCriticSchema({refs = [], beyond = false, patterns = ''} = {}) {
  const KEYS = [
    ...STUDIO_AXES,
    'studio_lineage_fidelity',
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
      'scores', 'generic_template', 'wireframe_prototype', 'passes_squint_test', 'passes_first_glance_human_test', 'tier3_template_smell', 'tier3_saas_template', 'tier4_spec_sheet_smell', 'slop', 'ai_tells', 'junior_tells', 'unclear', 'verdict', 'fixes',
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
      passes_squint_test: {type: 'boolean'},
      passes_first_glance_human_test: {type: 'boolean'},
      tier3_template_smell: {type: 'boolean'},
      tier3_saas_template: {type: 'boolean'},
      tier4_spec_sheet_smell: {type: 'boolean'},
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

/** Enforce studio score invariants including the Hard Anti-Slop Cap & v6.0 Squint & Swap Test:
 *  any Tailwind/v0/Tremor template, failed Squint Test, or sparse wireframe prototype is capped at <= 6/10 impact & overall. */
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
  const triggeredTier4 = out.passes_first_glance_human_test === false
    || out.tier4_spec_sheet_smell === true;
  const triggeredTier3 = out.passes_squint_test === false
    || out.tier3_template_smell === true
    || out.tier3_saas_template === true
    || (Number.isFinite(s.studio_lineage_fidelity) && s.studio_lineage_fidelity <= 5);
  const triggeredPrototype = out.wireframe_prototype === true
    || (Number.isFinite(s.visual_richness_depth) && s.visual_richness_depth <= 5)
    || (Number.isFinite(s.identity_originality) && s.identity_originality <= 5)
    || (Number.isFinite(s.production_believability) && s.production_believability <= 5);
  const triggeredAntiSlop = out.generic_template === true
    || triggeredTier4
    || triggeredTier3
    || triggeredPrototype
    || (Number.isFinite(s.zero_slop) && s.zero_slop <= 5)
    || (Number.isFinite(s.no_slop) && s.no_slop <= 5)
    || (Number.isFinite(s.concept_originality) && s.concept_originality <= 5)
    || (Number.isFinite(authorship) && authorship <= 5)
    || (Array.isArray(out.slop) && out.slop.length >= 2)
    || (Array.isArray(out.ai_tells) && out.ai_tells.length >= 2 && Number.isFinite(authorship) && authorship <= 6);

  if (triggeredAntiSlop) {
    const prevImpact = s.impact, prevOverall = s.overall;
    const capVal = triggeredTier4 ? TIER4_SPEC_SHEET_CAP : triggeredTier3 ? TIER3_TEMPLATE_CAP : triggeredPrototype ? PROTOTYPE_CAP : ANTI_SLOP_CAP;
    if (Number.isFinite(s.impact) && s.impact > capVal) s.impact = capVal;
    if (Number.isFinite(s.overall) && s.overall > capVal) s.overall = capVal;
    out.anti_slop_capped = true;
    if (triggeredPrototype) out.prototype_capped = true;
    if (triggeredTier3) out.tier3_capped = true;
    if (triggeredTier4) out.tier4_capped = true;
    out.capped = {
      from: prevOverall,
      to: s.overall,
      ...(Number.isFinite(prevImpact) ? {impact_from: prevImpact, impact_to: s.impact} : {}),
      by: triggeredTier4 ? 'tier4_spec_sheet_cap' : triggeredTier3 ? 'tier3_template_cap' : triggeredPrototype ? 'prototype_cap' : 'anti_slop_cap',
      reason: triggeredTier4
        ? 'Tier-4 Tech-Brutalist Vermilion Spec-Sheet / First-Glance Human Taste Test hard cap (<= 6/10 impact & overall)'
        : triggeredTier3
          ? 'Tier-3 v0/Tailwind/Tremor SaaS template / Squint & Swap Test hard cap (<= 6/10 impact & overall)'
          : triggeredPrototype
            ? 'sparse wireframe prototype / thin identity hard cap (<= 6/10 impact & overall)'
            : out.generic_template
              ? 'clean generic SaaS template hard cap (<= 6/10 impact & overall)'
              : 'AI slop / weak studio originality hard cap (<= 6/10 impact & overall)',
    };
  }
  const capFrom = [
    ...STUDIO_AXES,
    'studio_lineage_fidelity',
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
    const squintFailVotes = results.filter(r => r.passes_squint_test === false).length;
    const firstGlanceFailVotes = results.filter(r => r.passes_first_glance_human_test === false).length;
    const tier3Votes = results.filter(r => r.tier3_template_smell === true || r.tier3_saas_template === true).length;
    const tier4Votes = results.filter(r => r.tier4_spec_sheet_smell === true).length;
    const chosen = results.find(r => r.scores.overall === scores.overall) || results[0];
    const merged = applyStudioCaps({
      ...chosen,
      scores,
      generic_template: genericVotes >= Math.ceil(results.length / 2),
      wireframe_prototype: protoVotes >= Math.ceil(results.length / 2),
      passes_squint_test: squintFailVotes < Math.ceil(results.length / 2),
      passes_first_glance_human_test: firstGlanceFailVotes < Math.ceil(results.length / 2),
      tier3_template_smell: tier3Votes >= Math.ceil(results.length / 2),
      tier3_saas_template: tier3Votes >= Math.ceil(results.length / 2),
      tier4_spec_sheet_smell: tier4Votes >= Math.ceil(results.length / 2),
      runs: results.map(r => r.scores.overall),
    }, {patterns});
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
  const prompt = `You are a creative director at an independent studio on the level of Otherkind, Metalab, Collins, Aino, Cosmos, Bang & Olufsen, Attio, Folk, Family, Flighty, Amie, and Mercury — who has also shipped flagship product craft at Stripe, Linear, and Apple. You are reviewing one candidate before it goes to the client. You did not make it and owe it nothing.

FIRST-GLANCE HUMAN TASTE TEST (MANDATORY — < 2 SECONDS):
Ask immediately: "Does this look 100% designed by Otherkind / Metalab / Attio / Family / Cosmos / Mercury, or does it trigger Tier-1/2/3/4 AI radar in under 2 seconds?"
- TIER-4 TECH-BRUTALIST VERMILION SPEC-SHEET CAP (MANDATORY): If the page falls into 2026 Tier-4 AI slop — unprompted #F5F4F0/#F3F2EE bone paper + #E8491D/#E5533D vermilion accent on a non-hardware brief, procedural <canvas> sine-wave/oscilloscope spaghetti substituting for commissioned photography/3D/cinema, fake GPS/print-plate telemetry cosplay ("LAT 47.3°N", "EPOCH 01", "Plate 02 · Uncropped", "Set in Newsreader" footer colophon), recycled DACH male-industrial personas (Hendrik Vermeer, Lukas Brenner, Martin Lindqvist, Soren Lindholm), bare static gray CRM tables with grey initials circles (CRM_TABLE_SLOP), or shrunk desktop web layouts on mobile frames lacking iOS 26 safe areas/bottom tabs/thumb-zone CTAs (MOBILE_WEB_SHRINK) — you MUST set passes_first_glance_human_test: false and tier4_spec_sheet_smell: true. This HARD-CAPS impact & overall at <= 6/10.
- SQUINT & SWAP TEST (TIER-3 CAP): Zoom out mentally to a 25% thumbnail. If you can clock the layout as a Tailwind/v0/Tremor/Framer SaaS template BEFORE reading a word — OR if it ships ANY Tier-3 tell (announcement pill above hero H1, fake macOS ••• traffic-light window chrome, bento/KPI cards with icons inside tinted rounded squares, card-inside-card Russian-doll nesting, Most popular pricing cards with checkmark walls, chunky ECharts rounded bars or 4-color Tremor donuts, repeated bright solid ✓ Approve row slabs, or recycled Maya Chen / David Okafor personas) — you MUST set passes_squint_test: false, tier3_template_smell: true, tier3_saas_template: true, and studio_lineage_fidelity <= 5. This HARD-CAPS impact & overall at <= 6/10.
- DO NOT PENALIZE 0-SHADOW LEVEL-4 STUDIO CRAFT: Real flagship studios (Otherkind, Metalab, Collins, Attio, Family, Linear, Midday, Bang & Olufsen) ship 0 resting card shadows, 0–1 card nesting, <= 2–3 concentric radii, >= 75% text at weight 300–500, living chromatic worlds, commissioned art-directed media or 150ms visual entity anchors (real portraits + SVG marks), and monumental display tension.
- DO NOT REWARD STERILE WIREFRAMES: Empty monochrome or bone-beige wireframe pages lacking commissioned art direction, living color temperature, real human entity anchors, or authentic interaction set wireframe_prototype: true (capped <= 6/10).

${listing}

The reference images are real studio and category leaders. ${beyond ? 'They are the craft floor, not the ceiling: a candidate that only matches them is a careful copy and scores below them. List places where it beats them for this product\'s own job in beats_reference.' : 'They are the bar.'}${decisions ? `\n\nDecisions already made:\n${decisions}\nDo not ask to reverse a recorded decision unless it breaks usability.` : ''}${kept ? `\n\nReferences kept and why:\n${kept}` : ''}${patterns ? `\n\nNamed-site pattern map (carry every pattern in this brand's own voice; never penalize a listed pattern as slop):\n${patterns}` : ''}${levelNotes || levelRefs.length ? `\n\nLevel reference floor:\n${levelNotes}` : ''}

The brief:
${brief}
${/\bfictional\b|made[- ]up (company|brand|product)|\bnot a real (company|brand|product)\b/i.test(brief) ? 'The company is fictional. Keep requested data disclosures and distinguish simulations from live actions. Do not invent endorsements or imply verified customer results.\n' : ''}
Score 1–10 on ALL 12 STUDIO AXES plus execution, impact, human_authorship (and legacy alias looks_ai with identical 10=human polarity), and the supporting dimensions:
1. concept_originality (Concept Originality): Does a singular, unmistakable creative concept own this page from hero to footer, or could you swap the logo for any other startup? Clean generic template <= 5.
2. typographic_craft (Typographic Craft): At reading size compare the same role across the first and changed views. Check face, weight, tracking, line height and wrap with real names and figures. Preserve a working house style. Identify the specific pair of roles that competes or drifts and why.
3. grid_negative_space (Grid & Negative Space): Follow the edges used to compare information. Does spacing bind labels to the right values? Check the densest row beside its peers and the same material in detail. Flag decorative badges, repeated icons or dividers only when they obscure that relationship.
4. color_surface_restraint (Color/Surface Calibration): Domain-authentic palette with intentional brand hue + semantic status/chart tokens (penalize 2026 warm-paper/charcoal/serif/mono clone AND Tier-1 purple/Tailwind-blue slop); allow tasteful layered elevation on product stages/popovers while blocking muddy shadow spam and glassmorphism.
5. media_integration (Media Integration): Cohesive art-directed photography, video, or honest flat/layered product/data evidence at real scale — never generic stock portraits with heavy dark scrims, tilted 3D screenshots, or icon-in-circle grids.
6. domain_mechanics_conversion (Domain Mechanics & Conversion): Nails its commercial job with working multi-state controls and credible proof.
7. copy_authenticity (Copy Authenticity): Concrete, anti-hype domain voice with real provenance and thorough useful detail (do NOT penalize pages over 700 words when content is structured and valuable).
8. zero_slop (Zero-Slop): 10 = zero Tier-1 or Tier-2 AI-slop tells (purple gradients, icon-circle cards, buzzwords, fake countdowns, cream+terracotta, 2026 warm-beige/charcoal/serif/mono clone, full-bleed bottom-left hero clone).
9. visual_richness_depth (Visual Richness & Depth): Does this look like a real shipped product with layered UI, charts, icons, brand assets, and authentic media — or a sparse wireframe prototype? (<= 5 triggers Hard Prototype Cap <= 6/10.)
10. identity_originality (Identity Originality): Preserve supplied identity. Could the name, lettering, palette and composition survive a swap with a competitor unchanged? Compare a new symbol with the name alone at actual size. Can you still locate selection without hue? (<= 5 triggers Hard Prototype Cap <= 6/10.)
11. section_rhythm_variety (Section Rhythm Variety): Do shifts in scale and pace support the reading sequence? In an operational product, reward repeated rows and stable controls when repetition serves comparison. In a story, check whether the next section develops the opening.
12. production_believability (Production Believability): Side-by-side with Linear / Stripe / ElevenLabs / Ramp / Metalab / Apple, would a senior design director believe a real product team shipped this? (<= 5 triggers Hard Prototype Cap <= 6/10.)

Supporting required scores (1–10) & v7.0 Human Taste / Squint & Swap verdicts:
- studio_lineage_fidelity (1–10 inside scores): How faithfully the page commits to one of Seenry's 12 Diverse Human Studio Lineages (living chromatic world, Positive Art Direction, 0–1 nesting, <=3 radii, 150ms visual entity anchors in software, 0 Tier-3 & 0 Tier-4 tells). <= 5 triggers Hard Cap <= 6/10.
- passes_first_glance_human_test (boolean): false if the build triggers Tier-1/2/3/4 AI radar in under 2 seconds instead of looking 100% crafted by Otherkind / Metalab / Attio / Family / Cosmos (triggers Hard Cap <= 6/10).
- tier4_spec_sheet_smell (boolean): true if unprompted bone+vermilion spec-sheet cosplay, synthetic <canvas> hero crutch, cold telemetry/colophon jargon, DACH persona monoculture, CRM_TABLE_SLOP, or MOBILE_WEB_SHRINK appears (triggers Hard Cap <= 6/10).
- passes_squint_test (boolean): false if a 25% thumbnail immediately reads as a v0/Tailwind/Shadcn/Tremor/Framer template (triggers Hard Cap <= 6/10).
- tier3_template_smell / tier3_saas_template (boolean): true if any Tier-3 SaaS template tell appears (hero pill above H1, macOS dots, tinted icon-square bento/KPIs, Most popular pricing cards, nested card soup, chunky BI donuts/bars, repeated solid row action slabs) (triggers Hard Cap <= 6/10).
- generic_template: true if interchangeable SaaS template (triggers Hard Cap <= 6/10).
- wireframe_prototype: true if sparse empty wireframe lacking brand mark, media/instrument depth, or real craft (triggers Hard Prototype Cap <= 6/10).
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
