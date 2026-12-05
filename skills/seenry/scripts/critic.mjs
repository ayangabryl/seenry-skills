#!/usr/bin/env node
/** Blind critic: a fresh model process that has never seen your reasoning scores the rendered page against the
 *  references, the way a design director or client would. Self-review grades its own work 9/10; a blind critic does not.
 *
 *  node critic.mjs --board .seenry/review/board.png --first .seenry/review/first.png --brief BRIEF.md
 *                  [--refs a.png,b.png] [--kept .seenry/refs/kept.md] [--out .seenry/review/critic.json] [--cli codex|claude]
 *                  [--level .seenry/level.md --level-refs a.png,b.png]   the work the person showed for register and level
 *                  [--taste .seenry/taste.md] [--story .seenry/story.md] [--lessons ~/.config/seenry/lessons.md]
 *
 *  Uses the host agent app's CLI (Claude Code's `claude -p` or Codex's `codex exec`), else whichever is installed
 *  (override with --cli or SEENRY_CRITIC), on the person's own model (SEENRY_MODEL names another). Prints scores and the fixes ranked by visible impact, and writes them to --out. */
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {resolve, dirname, join} from 'node:path';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {mkdtempSync} from 'node:fs';
import {findCli, askModel} from './model_cli.mjs';
import {markWorkDir} from './workdir.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const board = resolve(flag('board', '.seenry/review/board.png'));
const first = resolve(flag('first', '.seenry/review/first.png'));
const out = resolve(flag('out', '.seenry/review/critic.json'));
markWorkDir(out);
const refs = (flag('refs', '') || '').split(',').filter(Boolean).map(p => resolve(p)).filter(existsSync);
// The page while scrolling: frames down the page, paired with the named site when there is one.
const scrollStrips = [flag('scroll'), flag('scroll-phone')].filter(Boolean).map(p => resolve(p)).filter(existsSync);
const scrollPaired = args.includes('--scroll-paired');
const identityBoard = flag('identity') && existsSync(resolve(flag('identity'))) ? resolve(flag('identity')) : '';
const keptPath = flag('kept');
const kept = keptPath && existsSync(keptPath) ? readFileSync(keptPath, 'utf8').trim().slice(0, 2400) : '';
// Decisions the designer or owner already made; without them each round reverses the last one's advice.
const decisionsPath = flag('decisions');
const decisions = decisionsPath && existsSync(decisionsPath) ? readFileSync(decisionsPath, 'utf8').trim().slice(0, 2400) : '';
// A pattern map means the person named a site to be inspired by: its patterns are the brief, not copying.
const patternsPath = flag('patterns');
const patterns = patternsPath && existsSync(patternsPath) ? readFileSync(patternsPath, 'utf8').trim().slice(0, 2400) : '';
// Without a named site, references are the craft floor and the critic looks for where the page beats them.
const beyond = refs.length > 0 && !patterns;
// A level reference is work the person showed for register and level: its positive moves are floors, and impact is
// judged against it rather than against the category.
const levelPath = flag('level');
const levelNotes = levelPath && existsSync(levelPath) ? readFileSync(levelPath, 'utf8').trim().slice(0, 2400) : '';
const levelRefs = (flag('level-refs', '') || '').split(',').filter(Boolean).map(p => resolve(p)).filter(existsSync).slice(0, 3);
// The person's taste, the page's story and what they said about earlier results: the critic holds the page to these
// before its own idea of good, so a page that breaks their Never list or their lessons cannot score well.
const readCapped = (name, n) => { const p = flag(name); return p && existsSync(p) ? readFileSync(p, 'utf8').trim().slice(0, n) : ''; };
const tasteNotes = readCapped('taste', 4000), storyNotes = readCapped('story', 2400), lessonNotes = readCapped('lessons', 2400);
const briefPath = flag('brief');
const brief = briefPath && existsSync(briefPath) ? readFileSync(briefPath, 'utf8') : (flag('job') || 'A web page.');
for (const f of [board, first]) if (!existsSync(f)) { console.error(`Missing ${f}. Run review_board.mjs first.`); process.exit(2); }

// One critic run swings about a point either way and changes its mind between rounds, so the score is the median of
// three independent runs and the fixes come from the run that scored the median.
const runs = Number(flag('runs', '3'));
if (runs > 1) {
  const work = mkdtempSync(join(tmpdir(), 'seenry-critic-'));
  const pass = args.filter((a, i) => a !== '--out' && args[i - 1] !== '--out' && a !== '--runs' && args[i - 1] !== '--runs');
  const results = (await Promise.all(Array.from({length: runs}, (_, k) => new Promise(done => {
    const file = join(work, `run-${k}.json`);
    const child = spawn(process.execPath, [new URL(import.meta.url).pathname, ...pass, '--runs', '1', '--out', file], {stdio: ['ignore', 'ignore', 'pipe']});
    let err = ''; child.stderr.on('data', d => err += d);
    child.on('close', code => { try { done(JSON.parse(readFileSync(file, 'utf8'))); } catch { if (code) process.stderr.write(err.slice(0, 600)); done(null); } });
  })))).filter(Boolean);
  if (!results.length) { console.error('critic failed on every run.'); process.exit(1); }
  const median = xs => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];
  const keys = Object.keys(results[0].scores);
  const scores = Object.fromEntries(keys.map(k => [k, median(results.map(r => r.scores[k]))]));
  const chosen = results.find(r => r.scores.overall === scores.overall) || results[0];
  const merged = {...chosen, scores, runs: results.map(r => r.scores.overall)};
  mkdirSync(dirname(out), {recursive: true});
  writeFileSync(out, JSON.stringify(merged, null, 2));
  console.log(`Blind critic (${chosen.cli}, median of ${results.length} runs: ${merged.runs.join('/')}): overall ${scores.overall}/10 · impact ${scores.impact} · execution ${scores.execution} · looks-AI ${scores.looks_ai} · seniority ${scores.seniority} · clarity ${scores.clarity} · premium ${scores.premium} · clean ${scores.clean} · no-slop ${scores.no_slop} · idea ${scores.idea} · identity ${scores.identity} · category ${scores.category_fit} · imagery ${scores.imagery} · type ${scores.typography} · layout ${scores.layout} · craft ${scores.craft} · mobile ${scores.mobile} · story ${scores.story}${scores.reference_fit ? ` · reference fit ${scores.reference_fit}` : ''}`);
  if (chosen.slop.length) console.log('Slop seen: ' + chosen.slop.join('; '));
  if (chosen.ai_tells?.length) console.log(`Reads as AI-made (${scores.looks_ai}/10): ` + chosen.ai_tells.join('; '));
  if (chosen.unclear?.length) console.log(`Unclear at a glance (clarity ${scores.clarity}/10): ` + chosen.unclear.join('; '));
  if (chosen.taste_misses?.length) console.log('Against their taste: ' + chosen.taste_misses.join('; '));
  if (chosen.junior_tells?.length) console.log(`Junior execution (seniority ${scores.seniority}/10): ` + chosen.junior_tells.join('; '));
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
const listing = [`image 1 = the candidate: full desktop page at half scale (left) and phone page (right)`,
  `image 2 = the candidate's desktop first screen beside the reference screens`,
  ...refs.map((r, i) => `image ${i + 3} = reference ${r.split('/').pop()}`),
  ...(existsSync(screen) ? [`image ${refs.length + 3} = the candidate's desktop first screen at full 1440 size: judge text size and weight here`] : []),
  ...(identityBoard ? [`image ${images.length - scrollStrips.length - levelRefs.length} = the designer's own identity board (wordmark, type, color, device, a poster): what the page promised to be`] : []),
  ...levelRefs.map((p, i) => `image ${images.length - scrollStrips.length - levelRefs.length + i + 1} = level reference ${p.split('/').pop()}: work the person showed for the register and level they want`),
  ...scrollStrips.map((p, i) => `image ${images.length - scrollStrips.length + i + 1} = the candidate while scrolling, ${i ? 'on a phone' : 'at 1440'}: frames at even points down the page${scrollPaired ? ', each row the named reference site (left) beside the candidate (right) at the same point of their pages' : ''}`)].join('\n');
const KEYS = ['premium', 'clean', 'no_slop', 'looks_ai', 'seniority', 'clarity', 'impact', 'execution', 'idea', 'identity', 'category_fit', 'imagery', 'typography', 'layout', 'craft', 'mobile', 'story', ...(refs.length ? ['reference_fit'] : []), 'overall'];
const schema = {type: 'object', additionalProperties: false, required: ['scores', 'slop', 'ai_tells', 'junior_tells', 'unclear', 'taste_misses', 'verdict', 'fixes', ...(refs.length ? ['copies_reference'] : []), ...(beyond ? ['beats_reference'] : []), ...(patterns ? ['missing_signatures'] : [])], properties: {
  ...(patterns ? {missing_signatures: {type: 'array', items: {type: 'string'}}} : {}),
  scores: {type: 'object', additionalProperties: false, required: KEYS, properties: Object.fromEntries(KEYS.map(k => [k, {type: 'integer', minimum: 1, maximum: 10}]))},
  slop: {type: 'array', items: {type: 'string'}},
  ai_tells: {type: 'array', items: {type: 'string'}},
  junior_tells: {type: 'array', items: {type: 'string'}},
  unclear: {type: 'array', items: {type: 'string'}},
  taste_misses: {type: 'array', items: {type: 'string'}},
  ...(refs.length ? {copies_reference: {type: 'string'}} : {}),
  ...(beyond ? {beats_reference: {type: 'array', items: {type: 'string'}}} : {}),
  verdict: {type: 'string'},
  fixes: {type: 'array', minItems: 0, maxItems: 8, items: {type: 'object', additionalProperties: false, required: ['where', 'problem', 'fix'],
    properties: {where: {type: 'string'}, problem: {type: 'string'}, fix: {type: 'string'}}}}}};
const prompt = `You are a senior design director at a studio known for brand and product work, who has also shipped product design at companies like Stripe, Linear and Apple. You are reviewing one candidate before it goes to the client. You did not make it and owe it nothing. The client's standard: clean, premium, no AI slop, at the level of the best brands in this product's own category and of the best independent studios. Clean and correct is not the bar: a page with no slop and a tidy conventional layout is a 6. Most AI-built pages are competent templates; your job is to say so when this is one.

${listing}

The reference images are real screens from top companies. ${beyond ? 'They are the craft floor, not the ceiling: a candidate that only matches them is a careful copy and scores below them. It scores above them only where it reaches their craft and is better than all of them for this product\'s own job (a decision none of them needed to make, a state they handle worse). List each such place in beats_reference; when there is none, say so with an empty list. A chart, control or pattern the candidate invented never counts as beating them unless it scores 8 or more on clarity: a new idea lives in what the screen helps people do, not in a chart grammar they have to learn.' : 'They are the bar.'}${decisions ? `

Decisions already made for this page, by the owner or the designer:
${decisions}

Do not ask to reverse a recorded decision. If one clearly breaks usability, say so once in the verdict and leave it out of the fixes.` : ''}${kept ? `

The designer studied these references and kept them for specific reasons. In their words:
${kept}

Check the craft claims on the pixels (spacing, type detail, density, finish) and that the listed conventions are met and listed clichés avoided. Matching a reference's composition, hue or display type earns nothing; copying a reference's layout, copy or signature wholesale is a failure.` : ''}${patterns ? `

The person named a site to be inspired by. The designer's pattern map lists that site's recognizable patterns and how this brand carries each one:
${patterns}

For this site, matching its composition, type treatment, material and components is what was asked for. Check each listed pattern is visibly carried in this brand's own way; a pattern that was dropped or flattened into a generic version costs reference_fit. Never count a listed pattern as slop, decoration, a stand-in or a cliché: the person asked for it. Judge only whether it is carried at the reference's level and in this brand's own way.` : ''}${levelNotes || levelRefs.length ? `

The person showed work for the register and level they want${levelRefs.length ? ' (the level reference images)' : ''}. It sets the floor for visual impact, not the layout to copy.${levelNotes ? ` The designer's level sheet lists its positive moves, measured, and the exceptions it allows:
${levelNotes}` : ''}

Check each listed move is met at the reference's strength or beyond: hero image share, an image composed into the layout rather than boxed behind it, product UI beside the subject, color fields, display scale, density. A move that is missing or set weaker is an impact fix. A listed exception is part of the asked-for level: never count it as slop or an AI tell at the listed usage; count only usage beyond it.` : ''}${tasteNotes ? `

The person's own taste, from their Seenry account. The brief and the project come first; everywhere they leave a choice open, this decides. Each item under Never that you can see on the page is a failure: list it in taste_misses with where it is, cap no_slop at 6, and make it a fix. Where the page ignores "What they chose" (their typefaces, light or dark, headline size, colour, motion) without a reason in the brief, list it in taste_misses too. Their loved sites and images are the level they want, not layouts to copy.
${tasteNotes}` : ''}${lessonNotes ? `

What this person said about earlier results, in their words, with the lesson taken from it. Hold the page to every lesson: a page that repeats a mistake they already called out is the worst failure there is. List each one it repeats in taste_misses, cap overall at 6, and make it the first fix.
${lessonNotes}` : ''}${storyNotes ? `

The page's story, as the designer wrote it (each section, its job, what it adds):
${storyNotes}

Judge whether the built page tells this story and whether the story itself would move this visitor to act.` : ''}

The brief:
${brief}
${/\bfictional\b|made[- ]up (company|brand|product)|\bnot a real (company|brand|product)\b/i.test(brief) ? 'The brief says the company is fictional, so its customers, quotes and figures are invented on purpose. Judge whether they are specific and believable; never mark the page down for having them.\n' : ''}Never ask for a label such as "illustrative", "sample" or "placeholder" on the page: it ships as the owner's real site, and what must be swapped is listed in the report.

Reward design thinking in the small parts: when the product's idea shows up simply in ordinary components (progress in the product's own unit, selection that changes the object, buttons written as the user's reply, a payoff made from the user's answers) and stays instantly legible, that is the strongest sign of a designed product; credit it under idea and craft. A metaphor that needs learning, or one applied to everything, is a gimmick.

When the idea is physical objects (a brand printed on a thing, a collection, a table of items), they must read as real objects: material, construction details and depth with one consistent light. Flat colored rectangles with a label, arranged in a tidy grid, cost at least two points on craft and imagery.

When the brief names an existing app as the reference, judge against what it asked for. "Similar to", "like" or "replicate" asks for that app's look with new content: resemblance is the goal, so do not mark it down for looking like the reference; mark down only unchanged copy, assets or wordmark. "Inspired by" asks for the reference's recognizable design patterns in a new brand: someone who knows the reference should recognize the family at a glance (its layout moves, type treatment, material and mood, signature components, motion), while the name, copy, artwork and subject are this brand's own. Carrying the patterns is the goal and scores well on idea and identity; a page that keeps only an abstract concept and looks unrelated to the reference has missed the brief and scores low on reference_fit. Only reproducing its content, assets, wordmark text or exact artwork is copying. If research/core.md principles are quoted in the brief, check each one is visibly carried.

Score 1-10, calibrated so that the reference screens score about 8-9 and a competent template scores 5. Calibration anchors: the first screen most AI tools produce (headline and subhead left, two buttons, a card or illustration right, a pill badge, a row of stats) is a competent template, 6 at most, however cleanly built; a clean hero with the headline on the left and the product boxed in a rounded card on the right is a competent template, 6 at most, unless this category's leaders compose exactly that way; a page any category could have produced by swapping the copy is 6 at most; a text column on the left with a photograph filling the right half, a giant standalone numeral (a count, a time, a date) as the hero device, or a centered headline over a boxed product card is a generated template, 6 at most, however clean; 9 means a studio would put it in its portfolio. Do not reward effort, interactivity or polish on a composition that is wrong for the category:
- premium: would this sit beside the references as the same level of craft?
- clean: calm, uncluttered, clear hierarchy, nothing decorative that does not help the job.
- no_slop: 10 = none of the AI-generated tells; subtract for each: uppercase letter-spaced labels or eyebrows, numbered labels like "01 /", italic serif accent words, trendy default fonts, default AI palettes (cream+terracotta, plum+peach, navy+lime), clip-art imagery (sunset circles, vinyl records, flat product stand-ins), colored KPI hero cards with decoration, pill badges everywhere, tilted floating cards with stickers, floating toast or notification cards around a product mock, cards that lift with a growing drop shadow on hover, a row of three invented stats under the hero, a struck-through word in the headline, a hero that explains itself with labels, tooltips and instruction lines, the product inside an app-style card with tabs, heavy 700+ weights, gradient blobs, generic slogans, tiny or faint text.
- looks_ai: the glance test. Could a designer tell within a second that an AI tool made this, even when none of the tells above are present? 10 = nobody would guess; 7 = clean and correct but the familiar AI default (the current house palette such as warm off-white with one muted accent, the standard skeleton every model produces for this kind of screen, every block at equal weight, generic copy and tidy fake data, no decision a designer would recognise as made for this product); 4 or lower = obviously generated. List in ai_tells exactly what gives it away, and name the change that would make each one read as designed. A page that reads as AI-made is slop even with zero tells.
- seniority: the execution test. Would a senior product designer at the company behind the best reference ship this screen as it is, or would they hand it back? A strong idea does not raise this score; only its execution does. 10 = indistinguishable from senior work at the references' level; 7 = the right idea with junior execution; 5 = a student project. Junior execution looks like: several action styles competing (filled, outlined, underlined link and colored text links on one screen) instead of one primary and one quiet style; one color carrying several meanings (state, action, emphasis and brand at once); emphasis everywhere, so nothing leads; blocks that share no edge, baseline or column with their neighbours; mixed type sizes inside one line or other gimmicks that trade readability for novelty; density that changes from airy to cramped between sections; heavy rules or containers doing the work spacing should do; a signature element drawn roughly (thin marks, sparse or uneven axis labels, labels floating over data); dead space nobody designed. List in junior_tells each one you see, where it is, and what the senior version does, naming the reference that shows it.
- impact: the scroll-stop test. Would a design-literate person scrolling X or Dribbble stop on this first screen and keep scrolling the page? 10 = they stop and save it; 8 = they stop; 7 = correct and tasteful but they scroll past; 5 = forgettable. ${levelNotes || levelRefs.length ? 'Score it against the level reference: below its visual strength is 7 or lower however clean the page is.' : 'Score it against the strongest reference.'} Impact comes from material and composition (one large subject composed into the layout, product UI at real scale beside it, committed color fields, confident display scale), never from decoration. Restraint that leaves the page empty or timid scores 6 or lower: removing tells is not the same as making something people want to look at. When this is below 8, at least two fixes must name the move that would make the page stop a scroller.
- execution: the finish test, judged against ${levelNotes || levelRefs.length ? 'the level reference' : 'the strongest reference'} part by part. Parts (1) and (2) apply only when the page presents a software product; for any other page (a studio, a portfolio, a shop, a clinic, an editorial page) judge in their place (1) real material at real size: the work, the goods or the place itself, photographed or art-directed and shown large, never thumbnails in equal cards or drawn stand-ins, and (2) one colour system held from the first screen to the footer. Score five things and take the lowest: (1) product UI density and realism: the product shown is a whole app (side navigation or tabs, a top bar, avatars or a status line, a primary and a quiet action, metric cards that each carry a different mini visual, a tooltip or selected state, data that tells one story), never one chart in a box; (2) chart form: charts are designed objects in the brand's own form (sticks with a mirrored row, stacked blocks, tick gauges, a curve with the breach filled), in the page's one hue with exactly one highlight, never default bars with a new fill and never red, green and orange status colours on a one-hue page; (3) image and UI interlock: the image sits in front of the UI, or the UI is translucent to the image at its top and melts into the page at its bottom, or cards fan out with connectors; a rectangle panel placed on a picture fails; (4) the whole page, section by section: every section below the hero has one moment of its own (the hero's image or pattern returning in a new crop or role, a product moment, or one measured number), sibling tiles never show the same image at the same crop, and pricing, questions and the closing are built from the page's own device instead of default cards; a section that could belong to another page fails, and so does a strong hero over a plain lower page; one grid, where every block shares the page's left and right edges or differs for a visible reason; (5) finish: logos are marks (an icon and a wordmark in one colour), buttons and pills carry icon tiles where the reference does, tabs are a designed control, one radius family, a headline of two lines in a light or regular weight. 10 = each of the five matches or beats the reference; 8 = all five hold; 6 = two or more are missing; 5 or lower = a chart in a box on a picture. A layout, palette and image subject taken together from one reference is a reskin: 5 at most, and name the reference in copies_reference. Every fix for a failed part names the section it is in (in where) and what to build there, not what to remove.
- idea: is there one clear idea that comes from this product's own claim and proof, carried through the hero, imagery, copy and a signature detail? A page assembled from generic patterns, or one that borrows another brand's signature idea, scores low even when it is clean. ${patterns ? 'The named site\'s look is what was asked for: judge idea by whether this brand\'s own story shows through it (its name, copy, artwork and one signature detail).' : 'If putting a reference\'s or a category leader\'s logo on it would make it read as that brand\'s page, idea is 6 or lower.'}
- identity: is there a designed identity, the way a studio would deliver one: one typographic voice with character set with conviction, one color used as a full field, one graphic device that comes from the brand's truth and repeats across sections, and one consistent image treatment? ${patterns ? 'For a named site, resembling that site is the brief, never a fault: score identity on whether the name, copy, artwork and one signature detail are clearly this brand\'s own, and on how confidently the reference\'s identity is carried. A page that drifts away from the reference toward a generic look is 6 or lower.' : 'Cover the logo: if the page is still recognizable as this brand, 8+; if it reads as a well-made template with a palette applied, 6 or lower.'} Identity can be quiet: a calm, photography-led page with a precise type voice and one consistent image treatment (the way Aesop or Apple work) scores as high as a loud color field when it is just as recognizable; never reward loudness for its own sake, and mark down color fields and display type that crowd out a real subject.${identityBoard ? ' Compare the page with the designer\'s identity board (last image): a page that sets the board\'s type, color field, device and poster composition with less confidence than the board itself, or drops them into ordinary web sections, is identity 6 or lower, and say what from the board the page lost.' : ''}
- category_fit: name the category and two or three of its best brands, then ask whether they would ship this first screen. A composition imported from another category (a SaaS split with a boxed product card for a luxury object, dashboard cards on an editorial or hospitality page, an app-store hero for a physical product) is 5 or lower. Luxury and physical products let the object own the frame; boxed media, tabs, tooltips and instruction lines around the hero object are UI chrome that cheapens it.
- imagery: real photography or a faithful render of the actual subject earns points; generated imagery with implausible detail (mechanisms, hands, text, food, architecture or products that do not make physical sense, mismatched lighting) is a slop tell and scores 4 or lower however polished it looks, because the target customer notices. No imagery where the category expects it scores low; decorative stock scores low. Judge how the images are composed into the page as hard as the images themselves: premium pages let one image own its section, set type or product UI over a calm field the image leaves, layer a cut-out subject with the headline, blend edges into the ground and grade every image to one look; a boxed photo floating in an empty band, images in several unrelated grades or corner radii, or type fighting a busy part of a photo caps imagery at 6, and the fix must name the composition move (see image-composition.md).
- typography, layout, craft, mobile. Layout includes vertical rhythm: a headline jammed under the nav, or a column stretched to match an image's height with dead gaps instead of being composed, costs at least two points.${refs.length ? `
- copies_reference: ${patterns ? 'for a named site, layout and composition are meant to follow it; name the reference only if the candidate reuses its actual content: its copy, logo or wordmark text, or its exact images. Otherwise the empty string.' : 'name the reference file if any section of the candidate reproduces that one reference\'s layout, composition or signature visual nearly unchanged (same arrangement, same imagery treatment, same distinctive device), otherwise the empty string. Learning a pattern is fine; copying one page is not.'}
- reference_fit: ${patterns ? 'recognition of the named site: would someone who knows it see its family at once (layout moves, type treatment, material, components, motion) while the brand, copy and artwork are clearly this product\'s own? 9-10 = recognized at a glance and its own; 6 = a few patterns survive; 4 = only an abstract concept survives and it looks unrelated. Then, separately, ' : ''}does the candidate reach the reference screens' class of craft and meet the usability conventions people expect, while looking like its own product? 9-10 = same craft class, clearly different identity; 6 = a lesser class of product; 3 = misses conventions people need. When this is below 8, at least two fixes must name the reference and the craft lesson to meet (spacing, type detail, finish), never its look.` : ''}
- clarity: the five-second test for every chart, graph, visualization, status system and unusual control. For each one, write down what a first-time user of this kind of product would read it as within five seconds, then compare that with what it actually shows and what it wants them to do. 10 = every one reads correctly at a glance in the form people in this category already know; 7 = readable after study or with the legend; 5 or lower = a reasonable user would misread it (bars that look like a time series but are individual items, a future region that looks like a forecast, two series told apart only by a faint tint, a new encoding nobody has seen). List in unclear each one that fails: where it is, what a user would wrongly read, and the conventional form this category uses for that job (for receivables, the aging buckets Current, 1-30, 31-60, 61-90 and 90+ days; for cash flow, collected per period with a plain label). Hold every chart and product view to the floor: a chart has a value axis with tick labels and units, gridlines, a legend when it has more than one series, its state (now, past and planned, or actual and forecast) and labels clear of its lines; a product view has real app chrome (tabs or navigation, a toolbar or status, one primary action) and populated data whose numbers agree. A bare line or bars in an empty field, or a product card with no chrome, scores 6 or lower here: list it in unclear with the missing parts.
- story: the conversion test. Read the page top to bottom as the visitor in the brief, someone who has never heard of the product. Does it name what they are stuck with before it shows the product? Does each section do a different job (no second "how it works", no heading that repeats the hero's line), with proof before the price? Is there one clear action on the first screen and again at the close, and does the close give a reason to act now? Would they sign up, buy or book? 10 = a studio's best landing page, you want it by the end; 8 = it persuades; 6 = attractive sections in a stock order that never make the case; 4 = no story at all. The same photograph shown in two sections, or a section that repeats an earlier one, costs at least two points. When this is below 8, at least two fixes must say which section to cut, merge, move or rewrite and what it should say instead.
- overall: against the client's standard. Decoration never earns points; distinctiveness counts only when achieved cleanly. overall is never more than one point above the lowest of idea, identity, category_fit, imagery, no_slop, looks_ai, seniority, clarity, impact, execution and story: one failing dimension fails the page.
List every slop tell you see. Then the fixes that would raise overall most, most visible first, only fixes worth at least half a point (none when nothing is): where on the page, the problem, and a concrete change (sizes, weights, colors, what to remove or replace). Remove decoration, but when you remove material (a photo, a diagram, a section's visual), say what stronger material replaces it, usually the product working at real scale; a page stripped to headings and small lists is worse, not cleaner. Judge editing the way a top studio's creative director would: name anything a studio would cut (a crowded first screen, captions that explain what the image already shows, a second supporting paragraph, a section that repeats an earlier point, secondary text squeezed into tight space), and treat over-density as a premium and layout problem even when every part is good. Judge typographic range below the first screen: when the middle repeats one heading-plus-paragraph treatment, or the display face is used the same way in every section, say so in typography and name the move each such section should use (a pull quote set large in the text face, a captioned grid, a measured number with its annotation, an editorial passage with a margin note, a sharp scale contrast inside the section). Judge the second half as hard as the hero: when the identity is strong in the first screen but pricing, FAQ, security, testimonials or the closing band fall back to stock patterns, say so, cap identity at 7, and say how each such section should carry the type voice, field color and device. Flag generated photography that uses the generator's default light (golden hour, moody mist) on a brand whose truth suggests another. Flag repeated section rhythm (the same heading, paragraph and bordered module down the page) and demos where several elements compete at equal weight, and say which different composition each such section should take. Flag sections that are small or sparse for a 1440 canvas (section headings under 40px, no visual anchor) the way the references would never ship them. Say what the references do that the candidate does not. Never recommend text smaller than 16px for paragraphs, 15px for other readable text or 14px for short labels at 1440; image 1 is shown at about half scale, so judge text size from the full-size first screen and relative to the references, never from the scaled board. check.mjs has already verified every text size and contrast minimum, so name text size as a problem only where it is visibly smaller than the equivalent text in the references.
${patterns ? `Missing signatures: look at the named site itself in the reference images${scrollPaired ? ' and the left side of each scroll pair' : ''}, not only at the designer\'s pattern map. List in missing_signatures every recognizable element of that site the candidate lacks or carries visibly worse (its hero object and how type and imagery layer, its color and light in the state shown, its header, its section moves, its signature components), each with where it shows. reference_fit is 8 or more only when none is missing, and each missing signature is a fix, ahead of other fixes.\n` : ''}${scrollStrips.length ? `Judge the scroll frames as hard as the stills: a person sees every one of them. Anything that only goes wrong while scrolling counts in craft, layout and mobile: a fixed or sticky header or control sitting over text with no backing, text or images cut at the fold, a section change caught half-finished or blank, content that jumps or overlaps between frames. Any one of these caps craft at 6 and must appear in the fixes with the frame it shows in.${scrollPaired ? ' For the named site, compare each pair: where the reference has a moment (a header state, a scene, a reveal, a change of ground) and the candidate does not, or carries it worse, say so under reference_fit and in the fixes.' : ''}\n` : ''}Do not open any files other than the attached images.`;

mkdirSync(dirname(out), {recursive: true});
let verdict;
try { verdict = askModel(found, {images, prompt, schema}); } catch (e) { console.error(`critic failed: ${e.message}`); process.exit(1); }

// A page made like a named site cannot score above how much it looks like that site.
if (patterns && Number.isFinite(verdict.scores.reference_fit) && verdict.scores.overall > verdict.scores.reference_fit) { verdict.capped = {from: verdict.scores.overall, to: verdict.scores.reference_fit, by: 'reference_fit'}; verdict.scores.overall = verdict.scores.reference_fit; }
const capFrom = ['idea', 'identity', 'category_fit', 'imagery', 'no_slop', 'looks_ai', 'seniority', 'clarity', 'impact', 'execution', 'story'].filter(k => Number.isFinite(verdict.scores[k]));
if (capFrom.length) { const cap = Math.min(...capFrom.map(k => verdict.scores[k])) + 1; if (verdict.scores.overall > cap) { verdict.capped = {from: verdict.scores.overall, to: cap}; verdict.scores.overall = cap; } }
writeFileSync(out, JSON.stringify({cli, images, ...verdict}, null, 2));
const s = verdict.scores;
console.log(`Blind critic (${cli}): overall ${s.overall}/10 · impact ${s.impact} · looks-AI ${s.looks_ai} · seniority ${s.seniority} · clarity ${s.clarity} · premium ${s.premium} · clean ${s.clean} · no-slop ${s.no_slop} · idea ${s.idea} · identity ${s.identity} · category ${s.category_fit} · imagery ${s.imagery} · type ${s.typography} · layout ${s.layout} · craft ${s.craft} · mobile ${s.mobile} · story ${s.story}${s.reference_fit ? ` · reference fit ${s.reference_fit}` : ''}`);
if (verdict.slop.length) console.log('Slop seen: ' + verdict.slop.join('; '));
if (verdict.ai_tells?.length) console.log(`Reads as AI-made (${verdict.scores.looks_ai}/10): ` + verdict.ai_tells.join('; '));
if (verdict.unclear?.length) console.log(`Unclear at a glance (clarity ${verdict.scores.clarity}/10): ` + verdict.unclear.join('; '));
if (verdict.taste_misses?.length) console.log('Against their taste: ' + verdict.taste_misses.join('; '));
if (verdict.junior_tells?.length) console.log(`Junior execution (seniority ${verdict.scores.seniority}/10): ` + verdict.junior_tells.join('; '));
if (verdict.beats_reference) console.log(`Beats the references: ${verdict.beats_reference.length ? verdict.beats_reference.join('; ') : 'nowhere yet'}`);
if (verdict.missing_signatures?.length) console.log('Missing from the named site: ' + verdict.missing_signatures.join('; '));
console.log(verdict.verdict);
verdict.fixes.forEach((f, i) => console.log(`${i + 1}. [${f.where}] ${f.problem} → ${f.fix}`));
console.log(`\nWritten to ${out}`);
