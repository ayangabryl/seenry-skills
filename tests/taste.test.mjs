// The person's taste is enforced, not only printed; a story where two sections do one job, the same photograph twice
// and a heading that repeats the hero are blocked; complaints become lessons that persist.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, existsSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

const config = mkdtempSync(join(tmpdir(), 'seenry-taste-config-'));
process.env.SEENRY_CONFIG_DIR = config;
const {parseTaste, tastePlan, choices, readLessons, writeLessons, lessonsText, saveTaste, loadTaste, NEVER_CHECKS} = await import('../skills/seenry/scripts/taste.mjs');
const {judgePage, judgeStory, judgeStudy, judgeFollows, parseStory, coverage, PAGE_KEYS} = await import('../skills/seenry/scripts/page_check.mjs');
const {parseStudy, studied, studyTable, followed, FILL} = await import('../skills/seenry/scripts/study.mjs');

const TASTE = `# Taste

Intro line.

## What they chose

- Light or dark, whichever suits the project
- Serif and sans-serif together
- Quiet headlines

## Never

- Three equal cards in a row
- A small uppercase label over every heading
- Stock people pointing at laptops
- Made-up testimonials and placeholder text
- Gradients on every button

## Allowed

They switched these off:

- Everything centred

## Sites and images they love

- Studio: <https://studio.example/>
`;

test('the taste file is read by section', () => {
  const t = parseTaste(TASTE);
  assert.equal(t.never.length, 5);
  assert.deepEqual(t.allowed, ['Everything centred']);
  assert.equal(t.loved.length, 1);
  assert.deepEqual(choices(t.chose), {typefaces: 'both', headlines: 'quiet'});
});

test('each Never item is checked in code, by the critic, or both; Allowed lifts its checks', () => {
  const plan = tastePlan(TASTE);
  assert.ok(plan.linked);
  assert.ok(plan.page.has('equalCards') && plan.page.has('inventedQuote'));
  assert.ok(plan.board.has('eyebrow') && plan.board.has('caps'));
  assert.ok(!plan.page.has('allCentred'), 'not on their Never list');
  assert.ok(plan.critic.includes('Stock people pointing at laptops'));
  assert.ok(plan.critic.includes('Gradients on every button'), 'their own words go to the critic');
  assert.match(coverage(plan), /^Taste: their Never list: 3 checked in code, 2 judged only by the critic/);
  const allowed = tastePlan(TASTE.replace('- Everything centred', '- A small uppercase label over every heading'));
  assert.ok(allowed.allowBoard.has('eyebrow'));
});

test('with no taste linked, every default habit is checked', () => {
  const plan = tastePlan('');
  assert.equal(plan.linked, false);
  assert.equal(plan.code.length + new Set(plan.critic).size - NEVER_CHECKS.filter(c => c.critic && (c.board || c.page)).length, NEVER_CHECKS.length);
  for (const k of ['equalCards', 'boxedEverything', 'stockOrder', 'allCentred', 'glowBlobs', 'iconCircles', 'tiltedShot', 'inventedQuote', 'deadLink']) assert.ok(plan.page.has(k), k);
});

test('the taste is saved beside the work and read back without a network', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-taste-dir-'));
  assert.equal(await loadTaste(dir, {fetchIfMissing: false}), '');
  saveTaste(dir, TASTE);
  assert.equal(await loadTaste(dir), TASTE);
});

// A page made of the measurements collectPage returns.
const page = (over = {}) => ({
  bands: [{i: 0, kind: 'section', part: 'Hero', label: 'header'}, {i: 1, kind: 'section', part: 'Tonight', label: 'section'}, {i: 2, kind: 'section', part: 'Start', label: 'section'}, {i: 3, kind: 'footer', part: '', label: 'footer'}],
  heroBand: 0, parts: [{name: 'Hero'}, {name: 'Tonight'}, {name: 'Start'}], kinds: ['hero', 'section', 'section', 'footer'],
  images: [], hashes: {}, heroWords: 'Fall asleep on time. Lull dims your evening one step at a time.', headings: [], heroControl: true,
  equalRows: [], boxedBands: [], centred: 0, total: 1000, blobs: [], circles: [], tilted: [], quotes: [], dead: [], fonts: ['Inter'], ground: 0.9, h1Size: 48, animated: false, ...over,
});
const H = '01'.repeat(32), H4 = '10' + '01'.repeat(31);
const img = (url, band, region = {x: 0, y: 0, w: 1, h: 1}) => ({url, band, region, w: 1200, h: 700});
const keys = r => r.blockers.map(b => b.key);

test('the same view of one photograph in two sections blocks; a close detail of another part does not', () => {
  const same = judgePage(page({images: [img('http://x/img/horizon.jpg', 0), img('http://x/img/horizon.jpg', 2, {x: 0, y: 0.05, w: 1, h: 0.8})]}));
  assert.deepEqual(keys(same), ['repeatedImage']);
  assert.match(same.blockers[0].text, /horizon\.jpg in Start shows the same view as horizon\.jpg in Hero/);
  const inside = judgePage(page({images: [img('http://x/a.jpg', 0, {x: 0, y: 0.05, w: 1, h: 0.94}), img('http://x/a.jpg', 1, {x: 0, y: 0.46, w: 1, h: 0.43})]}));
  assert.deepEqual(keys(inside), ['repeatedImage'], 'a band of the same view held inside it is still the same picture');
  const detail = judgePage(page({images: [img('http://x/a.jpg', 0), img('http://x/a.jpg', 1, {x: 0.6, y: 0.5, w: 0.3, h: 0.3})]}));
  assert.deepEqual(keys(detail), []);
  const twoStates = judgePage(page({images: [img('http://x/room.jpg', 1), img('http://x/room-late.jpg', 1)], hashes: {'http://x/room.jpg': H, 'http://x/room-late.jpg': H4}}));
  assert.deepEqual(keys(twoStates), [], 'two states of one scene in one section are one image');
  const copy = judgePage(page({images: [img('http://x/room.jpg', 0), img('http://x/room-late.jpg', 2)], hashes: {'http://x/room.jpg': H, 'http://x/room-late.jpg': H4}}));
  assert.match(copy.blockers[0].text, /is a recoloured copy of/);
  const blank = judgePage(page({images: [img('http://x/a.png', 0), img('http://x/b.png', 2)], hashes: {'http://x/a.png': '0'.repeat(64), 'http://x/b.png': '0'.repeat(62) + '11'}}));
  assert.deepEqual(keys(blank), [], 'two mostly white screenshots hash alike and say nothing about the picture');
  const astro = judgePage(page({images: [img('http://x/_astro/dusk.D2dz0JnE_aJl0j.webp', 0), img('http://x/_astro/dusk.D2dz0JnE_12umbb.webp', 2)]}));
  assert.deepEqual(keys(astro), ['repeatedImage'], 'resized copies count as their source file');
  const thumb = judgePage(page({images: [img('http://x/cabin.jpg', 0), {...img('http://x/cabin.jpg', 2), w: 120, h: 90}]}));
  assert.deepEqual(keys(thumb), [], 'a thumbnail names the item again; it is not the picture again');
});

test('a heading that says the hero again blocks', () => {
  const r = judgePage(page({headings: [{text: 'One step at a time.', band: 1}, {text: 'Then it is morning.', band: 2}]}));
  assert.deepEqual(keys(r), ['heroEcho']);
});

test('the story: each role once, problem before product, proof before offer, the same sections as the page', () => {
  const ok = parseStory(`Reader: someone up at 1am\n| Section | Role | What it adds |\n| --- | --- | --- |\n| Hero | hook | The promise and the one action |\n| Tonight | how | How the evening turns down, shown as one scene |\n| Start | close | The price, the trial and the one field to start |`);
  assert.equal(ok.reader, 'someone up at 1am');
  assert.deepEqual(judgeStory(ok, page()), []);
  const twice = parseStory(`1. Hero | hook | The promise and the one action\n2. How it works | how | The steps of the evening one by one\n3. Tonight | how it works | The app's plan for tonight in the room\n4. Pricing | offer | One price for the whole year\n5. Stories | proof | Three people who fall asleep earlier now`);
  const found = judgeStory(twice, null);
  assert.ok(found.some(f => f.key === 'storyRole' && /2 sections do the same job \(how\): How it works, Tonight/.test(f.text)));
  assert.ok(found.some(f => f.key === 'storyOrder' && /proof comes after the offer/.test(f.text)));
  const parts = judgeStory(parseStory('| Hero | hook | The promise and the one action |\n| Mornings | proof | What changes by week three, measured |'), page());
  assert.ok(parts.some(f => f.key === 'storyParts' && /on the page, not in the story: Tonight, Start/.test(f.text) && /in the story, not on the page: Mornings/.test(f.text)));
  assert.equal(judgeStory(parseStory(''), page())[0].key, 'storyMissing');
  assert.ok(judgeStory(parseStory('| Hero | banner | The promise and the one action |'), null).some(f => f.key === 'storyFormat' && /not recognised: Hero \(“banner”\)/.test(f.text)));
  // Repeats and order are advice (a cabin page books before it proves), unless the person kept a lesson about them.
  const padded = page({parts: [{name: 'Hero'}, {name: 'How it works'}, {name: 'Tonight'}, {name: 'Pricing'}, {name: 'Stories'}]});
  assert.deepEqual(judgePage(padded, {story: twice}).blockers.map(b => b.key), []);
  assert.ok(judgePage(padded, {story: twice}).notes.some(n => /same job \(how\)/.test(n)));
  assert.deepEqual([...new Set(judgePage(padded, {story: twice, lessons: [{status: 'kept', check: 'storyRole'}]}).blockers.map(b => b.key))], ['storyRole']);
  const footer = page({parts: [{name: 'Hero'}, {name: 'Tonight'}, {name: 'Start'}, {name: 'Footer', chrome: true}]});
  assert.deepEqual(judgeStory(ok, footer), [], 'the footer is not a story section');
});

test('a landing page is planned after studying how the best are made, and decides its own signature', () => {
  const screens = [1, 2, 3].map(n => ({n, head: `Line ${n}`, headSize: 48, words: 20, media: 60}));
  const blank = studyTable('alpha.com', 'https://alpha.com', screens) + '\n' + studyTable('beta.io', 'https://beta.io', screens);
  assert.equal(parseStudy(blank).length, 2);
  assert.match(blank, /How it is made/);
  assert.equal(studied(parseStudy(blank)).length, 0, 'the script leaves the looking to the agent');
  const sites = blank.split(FILL).join('a bento of tiles, each a tiny working miniature');
  assert.equal(studied(parseStudy(sites)).length, 2);
  assert.equal(studied(parseStudy(sites.replace(/^Signature: .*$/m, `Signature: ${FILL}`))).length, 1, 'each site needs its signature');
  assert.equal(parseStudy(sites.replace(/The flow in one line:/g, '**The flow in one line (from the sheet):**'))[0].flow.length > 0, true, 'a note before the colon still reads');
  const ours = `## Our page\n\nSignature: the evening dimming, one step per section\nProduct shown as: the app screen at 3x in a device in a bedside photograph\n\n`;
  const story = parseStory('| Section | Role | Learned from | What it adds |\n| --- | --- | --- | --- |\n| Hero | hook | alpha.com 1 | The promise, the action and the product under it |\n| Library | how | beta 2 | The product itself at full width under one line |\n| Close | close | | The line and the button again, nothing else |');
  assert.equal(story.rows[1].follows, 'beta 2');
  assert.equal(story.rows[0].adds, 'The promise, the action and the product under it', 'Learned from is not part of what it adds');
  assert.deepEqual(judgeStudy(story, null).map(b => b.key), ['studyMissing']);
  assert.deepEqual(judgeStudy(story, parseStudy(blank)).map(b => b.key), ['studyMissing']);
  const undecided = judgeStudy(story, parseStudy(sites));
  assert.deepEqual(undecided.map(b => b.key), ['studyMissing']);
  assert.match(undecided[0].text, /Our page/);
  assert.deepEqual(judgeStudy(story, parseStudy(`# Study\n\n${ours}${sites}`)), [], 'a row with no screen named is fine');
  const named = judgeStudy(parseStory('| Section | Role | Learned from | What it adds |\n| --- | --- | --- | --- |\n| Hero | hook | gamma.com 1 | The promise, the action and the product under it |'), parseStudy(`# Study\n\n${ours}${sites}`));
  assert.deepEqual(named.map(b => [b.key, b.advice]), [['storyFollows', true]], 'naming a screen nobody studied is advice');
  // An old three-column story still parses, and a page without a hook (an app screen) needs no study.
  assert.equal(parseStory('| Section | Role | What it adds |\n| --- | --- | --- |\n| Hero | hook | The promise and the action |').rows[0].adds, 'The promise and the action');
  assert.deepEqual(judgeStudy(parseStory('| Section | Role | What it adds |\n| --- | --- | --- |\n| Rooms | place | The rooms at full size, one line each |'), null), []);
});

test('a section far wordier, or with far less to see, than the screen it learned from is flagged', () => {
  const sites = studied(parseStudy(studyTable('alpha.com', 'https://alpha.com', [{n: 1, head: 'A', words: 30, media: 90}, {n: 2, head: 'B', words: 70, media: 5}, {n: 3, head: 'C', words: 20, media: 50}]).split(FILL).join('the app itself, huge, cropped off the edge')));
  assert.equal(followed(sites, 'Alpha, screen 2').row.words, 70);
  assert.equal(followed(sites, 'beta.io 2'), null);
  const story = parseStory('| Section | Role | Follows | What it adds |\n| --- | --- | --- | --- |\n| Hero | hook | alpha.com 1 | The promise, the action and the product |\n| Questions | objections | alpha.com 2 | Two doubts answered in a line each |\n| Morning | how | alpha.com 3 | The check-in card large under one line |');
  const out = judgeFollows(story, sites, {Hero: {words: 25, media: 40}, Questions: {words: 100, media: 0}, Morning: {words: 90, media: 60}});
  assert.equal(out.length, 2);
  assert.match(out[0].text, /Hero follows alpha.com 1 .* 40% picture/);
  assert.match(out[1].text, /Morning .* says 90 words/);
  assert.deepEqual(judgeFollows(story, sites, {Hero: {words: 30, media: 85}}), [], 'close to its model passes');
});

test('Never items block only when they are on the list; invented quotes are advice for a fictional company', () => {
  const plan = tastePlan(TASTE);
  const r = judgePage(page({equalRows: [{el: 'div.grid', n: 3, band: 1}], centred: 900, total: 1000, quotes: [{el: 'blockquote', text: 'I sleep now'}]}), {plan});
  assert.deepEqual(keys(r).sort(), ['equalCards', 'inventedQuote'], 'everything centred is allowed by them');
  const fictional = judgePage(page({quotes: [{el: 'blockquote', text: 'I sleep now'}]}), {plan, fictional: true});
  assert.deepEqual(keys(fictional), []);
  assert.ok(fictional.notes.some(n => /invented people/.test(n)));
});

test('what they chose is advice, and a lesson they kept turns it into a blocker', () => {
  const plan = tastePlan(TASTE);
  const advice = judgePage(page({heroControl: false, h1Size: 88}), {plan});
  assert.deepEqual(keys(advice), []);
  assert.ok(advice.notes.some(n => /serif and sans-serif together/.test(n)));
  assert.ok(advice.notes.some(n => /quiet headlines; the hero headline is 88px/.test(n)));
  assert.ok(advice.notes.some(n => /no action outside the navigation/.test(n)));
  const kept = judgePage(page({heroControl: false}), {plan, lessons: [{status: 'kept', check: 'heroControl'}, {status: 'proposed', check: 'typefaces'}]});
  assert.deepEqual(keys(kept), ['heroControl']);
});

test('lessons: add from their words, keep, drop, printed for the next task', () => {
  const learn = (...a) => spawnSync(process.execPath, [resolve('skills/seenry/scripts/learn.mjs'), ...a], {encoding: 'utf8', env: {...process.env, SEENRY_CONFIG_DIR: config}});
  assert.equal(learn('add', 'repeated images? lmao', '--lesson', 'Never show the same photograph twice on a page').status, 0);
  assert.equal(learn('add', 'this wont convert', '--lesson', 'Put a button under the hero line', '--check', 'heroControl').status, 0);
  assert.equal(learn('add', 'x', '--lesson', 'y', '--check', 'nope').status, 2);
  assert.match(learn('add', 'again', '--lesson', 'never show the same photograph twice on a page').stdout, /Already learned/);
  let list = readLessons(join(config, 'lessons.md'));
  assert.deepEqual(list.map(l => [l.status, l.check]), [['proposed', ''], ['proposed', 'heroControl']]);
  assert.match(lessonsText(list), /not yet confirmed[\s\S]*1\. Never show the same photograph twice on a page \(they said: “repeated images\? lmao”\)/);
  assert.equal(learn('keep', '2').status, 0);
  assert.equal(learn('drop', '1').status, 0);
  list = readLessons(join(config, 'lessons.md'));
  assert.deepEqual(list.map(l => [l.status, l.lesson]), [['kept', 'Put a button under the hero line']]);
  assert.match(lessonsText(list), /^Lessons they confirmed/);
  writeLessons([], join(config, 'lessons.md'));
  assert.ok(existsSync(join(config, 'lessons.md')));
  assert.ok(PAGE_KEYS.includes('heroControl'));
});

test('start.mjs prints the lessons after the taste', () => {
  writeLessons([{status: 'proposed', date: '2026-12-05', words: 'repeated images? lmao', lesson: 'Never show the same photograph twice', check: ''}], join(config, 'lessons.md'));
  const r = spawnSync(process.execPath, [resolve('skills/seenry/scripts/start.mjs'), 'sleep app landing page', '--no-steps'], {encoding: 'utf8', env: {...process.env, SEENRY_CONFIG_DIR: config}, cwd: mkdtempSync(join(tmpdir(), 'seenry-start-'))});
  assert.match(r.stdout, /From their feedback on earlier results[\s\S]*Never show the same photograph twice/);
  assert.ok(!readFileSync(join(config, 'lessons.md'), 'utf8').includes('kept'));
});
