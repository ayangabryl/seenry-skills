/** The person's taste, read once and kept beside the work, so every later step can hold the page to it.
 *
 *  start.mjs fetches the taste file from their Seenry account and saves it to .seenry/taste.md; check.mjs reads that
 *  copy (or fetches it once when it is missing). Nothing here waits long or fails a task: no link means no taste.
 *
 *  The Never list is enforced, not just printed: each default habit maps to the checks that catch it in code
 *  (review_board.mjs keys, page_check.mjs keys), and the rest go to the critic. An Allowed habit lifts its checks.
 *  Their own lessons (learn.mjs) are read from the same config folder as the canvas link. */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {markWorkDir} from './workdir.mjs';

export const configDir = () => process.env.SEENRY_CONFIG_DIR || join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'seenry');

/** The taste file from their Seenry account. Empty when this computer is not linked, taste is off, or no answer. */
export async function fetchTaste({timeout = 2500} = {}) {
  try {
    const config = JSON.parse(readFileSync(join(configDir(), 'canvas-sync.json'), 'utf8'));
    if (!config?.token || !/^https?:\/\//.test(config.server || '')) return '';
    const response = await fetch(config.server.replace(/\/+$/, '') + '/api/account/taste.md', {headers: {authorization: `Bearer ${config.token}`}, signal: AbortSignal.timeout(timeout)});
    return response.status === 200 ? (await response.text()).trim() : '';
  } catch { return ''; }
}

/** Saves the taste beside the work (.seenry/taste.md) so the checks read the same file the agent was given. */
export function saveTaste(dir, text) {
  if (!text) return '';
  // The file holds private upload addresses: the work folder ignores itself, so it is never committed.
  mkdirSync(dir, {recursive: true});
  markWorkDir(dir);
  const file = join(dir, 'taste.md');
  writeFileSync(file, text.endsWith('\n') ? text : text + '\n');
  return file;
}

/** The saved copy, else one quick fetch that is then saved. */
export async function loadTaste(dir, {fetchIfMissing = true} = {}) {
  const file = join(dir, 'taste.md');
  if (existsSync(file)) return readFileSync(file, 'utf8');
  if (!fetchIfMissing) return '';
  const text = await fetchTaste();
  if (text) saveTaste(dir, text);
  return text;
}

/** {chose: string[], never: string[], allowed: string[], loved: string[], not: string[]} from the file's sections. */
export function parseTaste(text = '') {
  const out = {chose: [], never: [], allowed: [], loved: [], not: []};
  const keys = {'what they chose': 'chose', 'never': 'never', 'allowed': 'allowed', 'sites and images they love': 'loved', 'not for them': 'not'};
  let at = null;
  for (const raw of String(text).split('\n')) {
    const head = raw.match(/^##\s+(.+?)\s*$/);
    if (head) { at = keys[head[1].toLowerCase()] || null; continue; }
    const item = raw.match(/^\s*-\s+(.+?)\s*$/);
    if (at && item) out[at].push(item[1]);
  }
  return out;
}

const norm = s => String(s).toLowerCase().replace(/[“”"'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Each default Never habit (seenry-web shared/never-defaults.js, by label) and what catches it.
 *  board: review_board.mjs finding keys; page: page_check.mjs keys; critic: only a model can see it. */
export const NEVER_CHECKS = [
  {label: 'Three equal cards in a row', page: ['equalCards']},
  {label: 'Everything boxed in a card', page: ['boxedEverything']},
  {label: 'The stock page order: hero, logos, three features, steps, testimonials, FAQ', page: ['stockOrder']},
  {label: 'Everything centred', page: ['allCentred']},
  {label: 'Every block the same size and weight', board: ['typeFlat']},
  {label: 'An accent bar down the side of a card', board: ['curvedUnderline']},
  {label: 'A small uppercase label over every heading', board: ['eyebrow', 'caps']},
  {label: 'A headline with half its words in grey or italic', board: ['twoToneHead', 'italicAccent']},
  {label: 'Monospace type used as decoration', board: ['monoGarnish']},
  {label: 'Purple-to-blue glow blobs', page: ['glowBlobs']},
  {label: 'Pale tinted panels in several colours', board: ['washed']},
  {label: 'The framework\'s default blue as the accent', board: ['defaultColor']},
  {label: 'A coloured dot in front of text that is not a live status', board: ['dotText']},
  {label: 'Stock people pointing at laptops', critic: true},
  {label: 'Isometric 3D blobs, handshakes and globes', critic: true},
  {label: 'Icons in tinted circles', page: ['iconCircles']},
  {label: 'Emoji used as icons', board: ['glyphIcon']},
  {label: 'Sparkle, robot or brain icons', board: ['glyphIcon'], critic: true},
  {label: 'A screenshot floating at an angle with a soft shadow', page: ['tiltedShot']},
  {label: 'One chart in a box standing in for the product', board: ['thinProduct'], critic: true},
  {label: 'A cloud of tiny chips to say “many”', board: ['tokenCloud']},
  {label: 'Made-up testimonials and placeholder text', board: ['processNote'], page: ['inventedQuote']},
  {label: 'Initials in a circle standing in for a person', board: ['initialsAvatar']},
  {label: 'Buttons and links that go nowhere', page: ['deadLink']},
];
const byLabel = new Map(NEVER_CHECKS.map(c => [norm(c.label), c]));

/** What the taste turns on and off. With no taste file, every default habit is checked: they are Seenry's own bans. */
export function tastePlan(text = '') {
  const t = parseTaste(text), linked = !!String(text).trim();
  const never = linked ? t.never : NEVER_CHECKS.map(c => c.label), allowedLabels = t.allowed;
  const allowed = allowedLabels.map(l => byLabel.get(norm(l))).filter(Boolean);
  const plan = {linked, code: [], critic: [], board: new Set(), page: new Set(), allowBoard: new Set(), allowPage: new Set(), chose: t.chose, loved: t.loved, allowedLabels};
  for (const line of never) {
    const c = byLabel.get(norm(line));
    if (!c) { plan.critic.push(line); continue; }
    if (c.board || c.page) plan.code.push(c.label); else plan.critic.push(c.label);
    if (c.critic && (c.board || c.page)) plan.critic.push(c.label);
    for (const k of c.board || []) plan.board.add(k);
    for (const k of c.page || []) plan.page.add(k);
  }
  for (const c of allowed) { for (const k of c.board || []) plan.allowBoard.add(k); for (const k of c.page || []) { plan.allowPage.add(k); plan.page.delete(k); } }
  return plan;
}

/** "What they chose", as values a page can be measured against. Unanswered keys are absent. */
export function choices(chose = []) {
  const out = {};
  for (const line of chose) {
    const l = line.toLowerCase();
    if (/^light pages/.test(l)) out.pages = 'light'; else if (/^dark pages/.test(l)) out.pages = 'dark';
    if (/^big headlines/.test(l)) out.headlines = 'big'; else if (/^medium headlines/.test(l)) out.headlines = 'medium'; else if (/^quiet headlines/.test(l)) out.headlines = 'quiet';
    if (/^serif and sans-serif together/.test(l)) out.typefaces = 'both'; else if (/^serif typefaces/.test(l)) out.typefaces = 'serif'; else if (/^sans-serif typefaces/.test(l)) out.typefaces = 'sans';
    if (/^no motion/.test(l)) out.motion = 'still'; else if (/^subtle motion/.test(l)) out.motion = 'subtle'; else if (/^lively motion/.test(l)) out.motion = 'lively';
    if (/^lots of colour/.test(l)) out.colour = 'lots'; else if (/^little or no colour/.test(l)) out.colour = 'none';
  }
  return out;
}

// ── Lessons: what the person said about earlier results, kept across projects ──────────────────────────────────
export const lessonsFile = () => join(configDir(), 'lessons.md');
const LESSON = /^- \[(proposed|kept) (\d{4}-\d{2}-\d{2})\] “(.*?)” → (.+?)(?: \(check: ([A-Za-z]+)\))?$/;

/** [{n, status, date, words, lesson, check}] */
export function readLessons(file = lessonsFile()) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').map(l => l.match(LESSON)).filter(Boolean)
    .map((m, i) => ({n: i + 1, status: m[1], date: m[2], words: m[3], lesson: m[4], check: m[5] || ''}));
}

export function writeLessons(list, file = lessonsFile()) {
  mkdirSync(join(file, '..'), {recursive: true});
  const lines = list.map(l => `- [${l.status} ${l.date}] “${String(l.words).replace(/[“”\n]/g, '"')}” → ${String(l.lesson).replace(/\n/g, ' ')}${l.check ? ` (check: ${l.check})` : ''}`);
  writeFileSync(file, `# Lessons from their feedback\n\nWritten by learn.mjs from what the person said about results. Kept lessons are rules; proposed ones wait for them to confirm.\n\n${lines.join('\n')}\n`);
}

/** The lessons as text for the agent and the critic. */
export function lessonsText(list = readLessons()) {
  const kept = list.filter(l => l.status === 'kept'), proposed = list.filter(l => l.status === 'proposed');
  const out = [];
  if (kept.length) out.push('Lessons they confirmed (rules, like the Never list):', ...kept.map(l => `- ${l.lesson} (they said: “${l.words}”)`));
  if (proposed.length) out.push(...(out.length ? [''] : []), 'From their feedback on earlier results, not yet confirmed (follow them; at the end ask once whether to keep each: learn.mjs keep <n> or drop <n>):', ...proposed.map(l => `- ${l.n}. ${l.lesson} (they said: “${l.words}”)`));
  return out.join('\n');
}
