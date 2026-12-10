#!/usr/bin/env node
/** How real landing pages flow, screen by screen, before the page's story is written.
 *
 *  node study.mjs <url> [<url> ...] [--dir .seenry] [--playwright <path>]
 *  node study.mjs --capture <full-page.png|webp> --name "<site>" [--dir .seenry]   (a library capture, when a site blocks scripts)
 *
 *  Opens each page at 1440×900, scrolls it like a visitor and saves every screen as it is seen, plus one contact sheet
 *  of the whole page. Measures what code can (the largest line on each screen, the words, how much of it is picture),
 *  then appends a table to .seenry/study.md with two columns left for the agent, who must look at each screen:
 *  "Shows" (what a visitor sees first there) and "Why it works". page_check.mjs blocks a landing page whose study has
 *  fewer than two filled sites, and a story row that does not name the studied section it follows.
 *
 *  Pages planned from a list of roles came out as the same essay every time (promise, problem, steps, numbers, FAQ,
 *  price) while the pages people admire are carried by what they show: the product working on the first screen, a
 *  wall of the real thing, one picture and a line per screen. This makes the agent copy a flow it has seen. */
import {existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, realpathSync} from 'node:fs';
import {resolve, join, basename} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {markWorkDir} from './workdir.mjs';

const W = 1440, H = 900, MAX_SCREENS = 12;
export const FILL = '…';

/** Runs in the page, scrolled to one screen. Must stay self-contained. */
export function measureScreen() {
  const vw = innerWidth, vh = innerHeight;
  const skip = el => el.closest('nav,[role=navigation],[aria-hidden=true],script,style,noscript,template');
  const fixed = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
  let words = 0, head = {size: 0, text: ''};
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, el = n.parentElement;
    if (!el || skip(el) || fixed(el)) continue;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) continue;
    const w = (n.textContent.match(/[\p{L}\p{N}’']+/gu) || []).length;
    if (!w) continue;
    words += w;
    const size = parseFloat(s.fontSize);
    if (size > head.size + 1) head = {size, text: (el.innerText || n.textContent).replace(/\s+/g, ' ').trim().slice(0, 70)};
  }
  // Picture share: union of large media on a coarse grid, so stacked layers are not counted twice.
  const cell = 40, cols = Math.ceil(vw / cell), rows = Math.ceil(vh / cell), grid = new Uint8Array(cols * rows);
  for (const el of document.querySelectorAll('img,video,canvas,picture,svg,[style*="background-image"]')) {
    if (skip(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 160 || r.height < 120 || r.bottom <= 0 || r.top >= vh) continue;
    for (let y = Math.max(0, Math.floor(r.top / cell)); y < Math.min(rows, Math.ceil(r.bottom / cell)); y++)
      for (let x = Math.max(0, Math.floor(r.left / cell)); x < Math.min(cols, Math.ceil(r.right / cell)); x++) grid[y * cols + x] = 1;
  }
  const media = Math.round(100 * grid.reduce((a, b) => a + b, 0) / grid.length);
  const actions = [...document.querySelectorAll('a,button')].filter(a => { const r = a.getBoundingClientRect(), s = getComputedStyle(a); return !skip(a) && !fixed(a) && r.top >= 0 && r.bottom <= vh && r.height >= 32 && r.width >= 80 && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) > 0); }).length;
  return {words, head: head.text, headSize: Math.round(head.size), media, actions};
}

/** Runs in the page: accepts a cookie banner like a visitor would (buttons only, never links), including banners that
 *  arrive late or sit in an open shadow root. */
function dismiss() {
  const all = (root, out = []) => { for (const el of root.querySelectorAll('*')) { if (el.matches('button,[role=button]')) out.push(el); if (el.shadowRoot) all(el.shadowRoot, out); } return out; };
  for (const b of all(document)) if (/^(accept( all)?( cookies)?|allow( all)?( cookies)?|i agree|agree|got it|ok(ay)?)$/i.test((b.innerText || b.textContent || '').trim())) b.click();
}

const hostOf = url => { try { const u = new URL(url); return u.hostname.replace(/^www\./, '') || basename(decodeURIComponent(u.pathname)); } catch { return basename(url); } };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';
const cell = s => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** The table appended to study.md for one site. */
export function studyTable(name, source, screens, {sheet = ''} = {}) {
  const lines = [`## ${name}`, '', `Source: ${source}${sheet ? `  ·  Contact sheet: ${sheet}` : ''}`, '',
    '| Screen | Largest line | Words | Picture | Shows | How it is made |', '| --- | --- | --- | --- | --- | --- |'];
  for (const s of screens) lines.push(`| ${s.n} | ${cell(s.head || '(no text)')}${s.headSize ? ` (${s.headSize}px)` : ''} | ${s.words ?? '?'} | ${s.media ?? '?'}% | ${FILL} | ${FILL} |`);
  const words = screens.map(s => s.words).filter(Number.isFinite).sort((a, b) => a - b);
  if (words.length) lines.push('', `Median ${words[Math.floor(words.length / 2)]} words a screen over ${screens.length} screens.`);
  lines.push('', 'Signature: ' + FILL, 'The flow in one line: ' + FILL, '');
  return lines.join('\n');
}

/** [{name, source, rows: [{screen, words, media, shows, how}], signature, flow}] from study.md, with .ours: the page's
 *  own {signature, product} from its "## Our page" section. */
export function parseStudy(text = '') {
  const sites = [], ours = {signature: '', product: ''};
  let site = null, inOurs = false;
  const line = (raw, label) => (raw.match(new RegExp(`^\\**${label}\\b[^:]*:\\**\\s*(.*)$`, 'i')) || [])[1]?.trim();
  for (const raw of String(text).split('\n')) {
    const h = raw.match(/^##\s+(.+?)\s*$/);
    if (h) { inOurs = /^our page$/i.test(h[1]); site = inOurs ? null : {name: h[1], source: '', rows: [], signature: '', flow: ''}; if (site) sites.push(site); continue; }
    if (inOurs) { ours.signature = line(raw, 'Signature') ?? ours.signature; ours.product = line(raw, 'Product shown as') ?? ours.product; continue; }
    if (!site) continue;
    const sig = line(raw, 'Signature');
    if (sig !== undefined) site.signature = sig;
    const src = raw.match(/^Source:\s*(\S+)/);
    if (src) site.source = src[1];
    const flow = raw.match(/^\**The flow in one line\b[^:]*:\**\s*(.*)$/i);
    if (flow) site.flow = flow[1].trim();
    if (!/^\s*\|/.test(raw)) continue;
    const c = raw.replace(/^\s*\||\|\s*$/g, '').split('|').map(x => x.trim());
    if (c.length < 6 || !/^\d+$/.test(c[0])) continue;
    site.rows.push({screen: Number(c[0]), words: parseInt(c[2], 10), media: parseInt(c[3], 10), shows: c[4], how: c[5]});
  }
  sites.ours = ours;
  return sites;
}

const filled = s => s && s !== FILL && (s.match(/[\p{L}\p{N}]+/gu) || []).length >= 3;
/** Sites whose every screen says what it shows and how it is made, with their signature and flow written. */
export const studied = sites => sites.filter(s => s.rows.length >= 3 && s.rows.every(r => filled(r.shows) && filled(r.how)) && filled(s.signature) && filled(s.flow));
/** The page's own signature and how it shows its product, both decided after the study. */
export const decided = ours => filled(ours?.signature) && filled(ours?.product);

async function loadPlaywright(pwPath) {
  let module = null;
  if (pwPath) module = await import(pathToFileURL(resolve(pwPath)).href);
  else for (const base of [process.cwd(), resolve(process.cwd(), '..')]) { try { module = await import(pathToFileURL(createRequire(join(base, 'noop.js')).resolve('playwright')).href); break; } catch {} }
  if (!module) try { module = await import('playwright'); } catch {}
  return module ? module.chromium || module.default?.chromium : null;
}

/** The studied screen a story row follows ("flighty.com 4", "Flighty, screen 4"): {site, row, image} or null. */
export function followed(sites, follows = '', dir = '.seenry') {
  const f = String(follows).toLowerCase(), n = Number((f.match(/(\d+)/) || [])[1]);
  const site = sites.find(s => f.includes(s.name.toLowerCase()) || f.includes(s.name.toLowerCase().replace(/\.[a-z]+$/, '')));
  const row = site?.rows.find(r => r.screen === n);
  return site && row ? {site, row, image: join(dir, 'study', slug(site.name), `${String(n).padStart(2, '0')}.jpg`)} : null;
}

/** Rows of [label, studied screen, our screen], side by side, for the agent to look at. */
export async function pairSheet(page, pairs, out) {
  const html = out.replace(/\.jpg$/, '.html');
  const cellOf = f => f && existsSync(f) ? `<img src="${pathToFileURL(f).href}">` : '<div class="none">not captured</div>';
  writeFileSync(html, `<!doctype html><style>body{margin:0;background:#888;font:600 15px system-ui;color:#fff;padding:8px}h3{margin:14px 0 6px}div.r{display:grid;grid-template-columns:720px 720px;gap:8px}img{width:720px;display:block}.none{height:450px;background:#555;display:grid;place-items:center}</style>${pairs.map(([label, a, b]) => `<h3>${label.replace(/</g, '&lt;')}</h3><div class="r">${cellOf(a)}${cellOf(b)}</div>`).join('')}`);
  await page.setViewportSize({width: 1470, height: 900});
  await page.goto(pathToFileURL(html).href);
  await page.waitForFunction(() => [...document.images].every(i => i.complete));
  await page.screenshot({path: out, fullPage: true, type: 'jpeg', quality: 78});
}

async function sheetOf(page, files, out) {
  // A file page, not setContent: about:blank may not load file:// images.
  const html = out.replace(/\.jpg$/, '.html');
  writeFileSync(html, `<!doctype html><style>body{margin:0;background:#888;display:grid;grid-template-columns:repeat(4,370px);gap:8px;padding:8px;align-items:start}img{width:370px;display:block}</style>${files.map(f => `<img src="${basename(f)}">`).join('')}`);
  await page.setViewportSize({width: 1520, height: 900});
  await page.goto(pathToFileURL(html).href);
  await page.waitForFunction(() => [...document.images].every(i => i.complete));
  await page.screenshot({path: out, fullPage: true, type: 'jpeg', quality: 80});
}

async function studyUrl(browser, url, dir) {
  const name = hostOf(url), folder = join(dir, 'study', slug(name));
  mkdirSync(folder, {recursive: true});
  const page = await browser.newPage({viewport: {width: W, height: H}, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'});
  try {
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 60000});
    await page.waitForTimeout(2500);
    // A cookie banner sits on every screen and hides the design: accept it like a visitor would (buttons only, never links).
    await page.evaluate(dismiss).catch(() => {});
    await page.waitForTimeout(400);
    // Scroll once to the end so lazy images and reveals have run, then shoot each screen on the way down again.
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } scrollTo(0, 0); });
    await page.waitForTimeout(800);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    const screens = [], files = [];
    for (let n = 1, y = 0; y < height && n <= MAX_SCREENS; n++, y += H) {
      await page.evaluate(y => scrollTo(0, y), y);
      await page.waitForTimeout(700);
      await page.evaluate(dismiss).catch(() => {});
      const file = join(folder, `${String(n).padStart(2, '0')}.jpg`);
      await page.screenshot({path: file, type: 'jpeg', quality: 82});
      files.push(file);
      screens.push({n, ...(await page.evaluate(measureScreen))});
    }
    const total = screens.reduce((a, s) => a + s.words, 0);
    if (height <= H * 1.2 && total < 40) return {name, error: `${url} showed one near-empty screen (a bot wall or a consent page). Use the library's capture instead: Seenry MCP get_screenshot for its page, save it, then study.mjs --capture <file> --name "${name}"`};
    const sheet = join(folder, 'sheet.jpg');
    await sheetOf(page, files, sheet);
    return {name, source: url, screens, sheet, folder, more: height > H * MAX_SCREENS};
  } finally { await page.close(); }
}

async function studyCapture(browser, file, name, dir) {
  const folder = join(dir, 'study', slug(name));
  mkdirSync(folder, {recursive: true});
  const page = await browser.newPage({viewport: {width: W, height: H}});
  try {
    const holder = join(folder, 'capture.html');
    writeFileSync(holder, `<!doctype html><style>body{margin:0}img{width:${W}px;display:block}</style><img src="${pathToFileURL(resolve(file)).href}">`);
    await page.goto(pathToFileURL(holder).href);
    await page.waitForFunction(() => document.images[0]?.complete);
    const height = await page.evaluate(() => document.images[0].getBoundingClientRect().height);
    const screens = [], files = [];
    for (let n = 1, y = 0; y < height && n <= MAX_SCREENS; n++, y += H) {
      await page.evaluate(y => scrollTo(0, y), y);
      const out = join(folder, `${String(n).padStart(2, '0')}.jpg`);
      await page.screenshot({path: out, type: 'jpeg', quality: 82});
      files.push(out);
      screens.push({n, head: '(read it from the screen)', words: undefined, media: undefined});
    }
    const sheet = join(folder, 'sheet.jpg');
    await sheetOf(page, files, sheet);
    return {name, source: file, screens, sheet, folder};
  } finally { await page.close(); }
}

async function main() {
  const args = process.argv.slice(2);
  const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  const valued = new Set(['--dir', '--playwright', '--capture', '--name']);
  const urls = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && valued.has(args[i - 1])));
  if (!urls.length && !flag('capture')) { console.error('Usage: node study.mjs <url> [<url> ...] [--dir .seenry] [--playwright path]\n       node study.mjs --capture <full-page image> --name "<site>"'); return 2; }
  const dir = resolve(flag('dir') || '.seenry');
  mkdirSync(dir, {recursive: true});
  markWorkDir(join(dir, 'study'));
  const chromium = await loadPlaywright(flag('playwright') || process.env.SEENRY_PLAYWRIGHT);
  if (!chromium) { console.error('Playwright not found. Install it (npm i -D playwright && npx playwright install chromium) or pass --playwright.'); return 2; }
  const browser = await chromium.launch({headless: true, args: ['--allow-file-access-from-files'], ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  const studyFile = join(dir, 'study.md');
  if (!existsSync(studyFile)) writeFileSync(studyFile, `# Study\n\nHow the best landing pages are made, screen by screen: not their sections to copy, the moves behind them. Read each contact sheet, open at full size the screens worth learning from, then replace each ${FILL}, 12 words or fewer: what a visitor sees, how it is made (how the product is drawn, the layout, the graphic or photograph, the type), each site's signature (the move that is only theirs) and its flow.\n\n## Our page\n\nSignature: ${FILL}\nProduct shown as: ${FILL}\n\n`);
  let failed = 0;
  try {
    const jobs = flag('capture') ? [() => studyCapture(browser, flag('capture'), flag('name') || basename(flag('capture')), dir)] : urls.map(u => () => studyUrl(browser, u, dir));
    for (const job of jobs) {
      let r;
      try { r = await job(); } catch (e) { r = {error: String(e.message || e).split('\n')[0]}; }
      if (r.error) { failed++; console.log(`✗ ${r.error}`); continue; }
      const already = parseStudy(readFileSync(studyFile, 'utf8')).some(s => s.name === r.name);
      if (!already) appendFileSync(studyFile, studyTable(r.name, r.source, r.screens, {sheet: r.sheet}) + '\n');
      console.log(`✓ ${r.name}: ${r.screens.length} screens${r.more ? ` (the first ${MAX_SCREENS})` : ''} in ${r.folder}; contact sheet ${r.sheet}${already ? ' (already in study.md, table kept)' : ''}`);
    }
  } finally { await browser.close(); }
  const sites = parseStudy(readFileSync(studyFile, 'utf8')), done = studied(sites);
  console.log(`\n${studyFile}: ${sites.length} site(s), ${done.length} filled in. Look at every screen, fill in Shows, How it is made, each Signature and flow line, then decide Our page: a signature of its own (never one of theirs) and how it shows the product.`);
  return failed && !sites.length ? 1 : 0;
}

const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exitCode = await main();
