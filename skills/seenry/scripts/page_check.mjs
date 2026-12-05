#!/usr/bin/env node
/** The whole page against the person's taste and the page's story, in code: no model, a few seconds.
 *
 *  node page_check.mjs <url | file.html> [--dir .seenry] [--story .seenry/story.md] [--taste .seenry/taste.md]
 *                      [--study .seenry/study.md] [--brief brief.md] [--json out.json] [--app] [--no-story] [--no-study]
 *                      [--playwright <path>]
 *
 *  Blocks what passed every earlier gate and still made a page nobody would buy from:
 *  - the same photograph (or a recoloured copy of it) in two sections;
 *  - a section heading that repeats the hero's own line;
 *  - a story (.seenry/story.md) where two sections do the same job, proof comes after the offer, or the page and the
 *    story list different sections;
 *  - every habit on their taste's Never list that code can see (equal cards, everything boxed or centred, the stock
 *    page order, glow blobs, icons in tinted circles, tilted screenshots, invented quotes, links that go nowhere).
 *  Advises, without blocking, on "What they chose" (typefaces, light or dark, headline size, motion) and on a first
 *  screen with no action outside the navigation; a lesson the person kept (learn.mjs --check) makes that advice block.
 *  Prints how many Never items were checked in code, how many only the critic can judge. Exit 1 on any blocker. */
import {existsSync, readFileSync, writeFileSync, realpathSync, mkdirSync} from 'node:fs';
import {resolve, join, dirname} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {tastePlan, choices, readLessons, loadTaste} from './taste.mjs';
import {parseStudy, studied, decided, followed, pairSheet, measureScreen} from './study.mjs';

export const BLOCK_KEYS = ['repeatedImage', 'heroEcho', 'storyMissing', 'storyFormat', 'storyParts', 'studyMissing', 'equalCards', 'boxedEverything', 'stockOrder', 'allCentred', 'glowBlobs', 'iconCircles', 'tiltedShot', 'inventedQuote', 'deadLink'];
export const ADVICE_KEYS = ['storyFollows', 'followsFit', 'storyRole', 'storyOrder', 'heroControl', 'typefaces', 'pages', 'headlines', 'motion'];
export const PAGE_KEYS = [...BLOCK_KEYS, ...ADVICE_KEYS];
export const FICTIONAL = /\bfictional\b|made[- ]up (company|brand|product)|\bnot a real (company|brand|product)\b/i;

/** Runs inside the page. Must stay self-contained. */
export async function collectPage() {
  const vw = innerWidth, vh = innerHeight;
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.01 && !el.closest('[hidden]'); };
  const label = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ([...el.classList].slice(0, 2).map(c => '.' + c).join(''));
  const text = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const pageTop = el => el.getBoundingClientRect().top + scrollY;
  // Bands: the page's top-level blocks. Descend through wrappers that hold nearly the whole page.
  const block = el => vis(el) && !/^(script|style|link|template)$/i.test(el.tagName) && el.getBoundingClientRect().height >= 40;
  let root = document.body;
  for (let i = 0; i < 4; i++) { const kids = [...root.children].filter(block); if (kids.length === 1 && kids[0].getBoundingClientRect().height > document.documentElement.scrollHeight * 0.8 && kids[0].tagName !== 'MAIN') root = kids[0]; else break; }
  let bands = [];
  for (const el of [...root.children].filter(block)) {
    if (el.tagName !== 'MAIN') { bands.push(el); continue; }
    let inner = el;
    for (let i = 0; i < 3; i++) { const kids = [...inner.children].filter(block); if (kids.length === 1) inner = kids[0]; else break; }
    bands.push(...[...inner.children].filter(block));
  }
  const bandOf = el => bands.findIndex(b => b === el || b.contains(el));
  const heroBand = bands.findIndex(b => pageTop(b) < vh * 0.5 && b.getBoundingClientRect().height > vh * 0.3 && b.tagName !== 'NAV');
  const kind = el => el.matches('footer, [role=contentinfo]') ? 'footer' : el.matches('nav') ? 'nav' : 'section';
  const parts = [...document.querySelectorAll('[data-seenry-part]')].filter(vis).map(el => ({name: el.getAttribute('data-seenry-part'), band: bandOf(el), top: Math.round(pageTop(el)), chrome: !!el.closest('footer, nav, [role=contentinfo]') || el.matches('footer, nav')}));
  const bandList = bands.map((b, i) => ({i, kind: kind(b), label: label(b), top: Math.round(pageTop(b)), height: Math.round(b.getBoundingClientRect().height), part: b.getAttribute('data-seenry-part') || '', heading: text(b.querySelector('h1,h2,h3') || document.createElement('i')).slice(0, 80), chars: text(b).length}));

  // Images, with a 64-bit difference hash so a recoloured or darkened copy matches its original, and the part of the
  // source each placement shows (after object-fit, object-position, scale and the boxes that clip it), so a detail
  // crop is told apart from the same view shown again.
  const clipBox = el => { let box = el.getBoundingClientRect(); box = {l: box.left, t: box.top, r: box.right, b: box.bottom};
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflow === 'visible' && s.overflowX === 'visible' && s.overflowY === 'visible') continue; const q = p.getBoundingClientRect(); box = {l: Math.max(box.l, q.left), t: Math.max(box.t, q.top), r: Math.min(box.r, q.right), b: Math.min(box.b, q.bottom)}; }
    return box; };
  const regionOf = el => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el), nw = el.naturalWidth, nh = el.naturalHeight;
    if (el.tagName !== 'IMG' || !nw || !nh || r.width < 1 || r.height < 1) return {x: 0, y: 0, w: 1, h: 1};
    const fit = s.objectFit, k = fit === 'cover' ? Math.max(r.width / nw, r.height / nh) : fit === 'none' ? 1 : fit === 'contain' || fit === 'scale-down' ? Math.min(r.width / nw, r.height / nh) : 0;
    const cw = k ? nw * k : r.width, ch = k ? nh * k : r.height;
    const pos = s.objectPosition.split(' ').map((v, i) => /%$/.test(v) ? parseFloat(v) / 100 : ((i ? r.height - ch : r.width - cw) ? parseFloat(v) / (i ? r.height - ch : r.width - cw) : 0.5));
    const ox = r.left + (r.width - cw) * (pos[0] ?? 0.5), oy = r.top + (r.height - ch) * (pos[1] ?? 0.5), v = clipBox(el);
    const x = Math.max(0, (Math.max(v.l, ox) - ox) / cw), y = Math.max(0, (Math.max(v.t, oy) - oy) / ch);
    return {x, y, w: Math.max(0, Math.min(1, (Math.min(v.r, ox + cw) - ox) / cw) - x), h: Math.max(0, Math.min(1, (Math.min(v.b, oy + ch) - oy) / ch) - y)};
  };
  const images = [];
  for (const el of [...document.body.querySelectorAll('*')].slice(0, 6000)) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 120 || r.height < 80) continue;
    const s = getComputedStyle(el), tag = el.tagName.toLowerCase();
    const urls = tag === 'img' ? [el.currentSrc || el.src] : [...s.backgroundImage.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => new URL(m[1], document.baseURI).href);
    for (const url of urls) if (url && !/^data:|\.svg(\?|#|$)/i.test(url)) images.push({url, el: label(el), band: bandOf(el), top: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), region: regionOf(el), motif: !!el.closest('[data-seenry-motif]')});
  }
  const hashes = {};
  const dhash = url => new Promise(done => {
    const img = new Image();
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = 9; c.height = 8; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0, 9, 8); const d = x.getImageData(0, 0, 9, 8).data; let bits = ''; for (let y = 0; y < 8; y++) for (let i = 0; i < 8; i++) { const p = (y * 9 + i) * 4, q = p + 4; bits += (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) > (0.299 * d[q] + 0.587 * d[q + 1] + 0.114 * d[q + 2]) ? '1' : '0'; } done(bits); } catch { done(''); } };
    img.onerror = () => done('');
    img.src = url;
  });
  for (const url of [...new Set(images.map(i => i.url))].slice(0, 40)) hashes[url] = await dhash(url);

  // The hero's words, and every section heading below it.
  const heroEl = bands[heroBand] || document.body;
  const h1 = document.querySelector('h1');
  const heroWords = [h1 ? text(h1) : '', ...[...heroEl.querySelectorAll('p')].filter(vis).filter(p => pageTop(p) < vh).slice(0, 2).map(text)].join(' ');
  const headings = [...document.querySelectorAll('h2')].filter(h => vis(h) && bandOf(h) !== heroBand).map(h => ({text: text(h).slice(0, 120), band: bandOf(h)}));
  const heroControl = [...heroEl.querySelectorAll('a[href], button, input[type=submit]')].some(el => vis(el) && !el.closest('nav') && pageTop(el) < vh && text(el).length > 1);

  // Boxes: a block that sets itself apart from what is behind it by a fill, a border or a shadow.
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; } return 'rgb(255, 255, 255)'; };
  const boxed = el => { const s = getComputedStyle(el), own = s.backgroundColor, parent = el.parentElement ? bgOf(el.parentElement) : 'rgb(255, 255, 255)';
    const fill = own && !/rgba\(0, 0, 0, 0\)|transparent/.test(own) && own !== parent;
    const border = ['Top', 'Right', 'Bottom', 'Left'].filter(k => parseFloat(s['border' + k + 'Width']) >= 1 && !/rgba\(0, 0, 0, 0\)|transparent/.test(s['border' + k + 'Color'])).length >= 3;
    return fill || border || (s.boxShadow && s.boxShadow !== 'none'); };
  const equalRows = [];
  for (const parent of document.body.querySelectorAll('*')) {
    if (parent.children.length < 3 || !vis(parent) || parent.closest('nav, footer, [data-seenry-product]')) continue;
    // A card led by a photograph (a cabin, a product, an article) is an item to choose between, not a feature card.
    const photoLed = k => [...k.querySelectorAll('img, picture, video')].some(m => { const a = m.getBoundingClientRect(), b = k.getBoundingClientRect(); return a.width * a.height >= b.width * b.height * 0.3; });
    const kids = [...parent.children].filter(k => vis(k) && boxed(k) && text(k).length >= 20 && k.getBoundingClientRect().width >= 160 && !photoLed(k));
    const rows = {};
    for (const k of kids) { const t = Math.round(k.getBoundingClientRect().top / 8); (rows[t] = rows[t] || []).push(k); }
    for (const row of Object.values(rows)) {
      if (row.length < 3) continue;
      const ws = row.map(k => k.getBoundingClientRect().width), hs = row.map(k => k.getBoundingClientRect().height);
      if (Math.max(...ws) / Math.min(...ws) <= 1.04 && Math.max(...hs) / Math.min(...hs) <= 1.1) equalRows.push({el: label(parent), n: row.length, band: bandOf(parent)});
    }
  }
  const boxedBands = bands.map((b, i) => ({i, n: [...b.querySelectorAll('*')].filter(el => vis(el) && el.getBoundingClientRect().width >= 200 && el.getBoundingClientRect().height >= 120 && text(el).length >= 20 && boxed(el) && !el.closest('nav, footer, form, [data-seenry-product]') && el !== b).length}));

  // Alignment of the reading text outside navigation and footer.
  let centred = 0, total = 0;
  for (const el of document.body.querySelectorAll('h1, h2, h3, h4, p, li, blockquote')) {
    if (!vis(el) || el.closest('nav, footer, [role=contentinfo]')) continue;
    const n = text(el).length; if (n < 2) continue;
    total += n; if (getComputedStyle(el).textAlign === 'center') centred += n;
  }

  // Glow blobs, tinted icon circles, tilted screenshots: on elements and their ::before and ::after.
  const hueOf = rgb => { const [r, g, b] = rgb.map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min; if (!d) return {h: 0, s: 0}; const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; return {h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(max + min - 1) || 1)}; };
  const colours = str => [...String(str).matchAll(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g)].filter(m => m[4] === undefined || Number(m[4]) > 0.08).map(m => hueOf([+m[1], +m[2], +m[3]]));
  const coolGlow = cs => cs.some(c => c.s > 0.35 && c.h >= 215 && c.h <= 320);
  const blobs = [], circles = [], tilted = [];
  for (const el of [...document.body.querySelectorAll('*')].slice(0, 6000)) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    for (const pseudo of [null, '::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      if (pseudo && (s.content === 'none' || s.display === 'none')) continue;
      const w = pseudo ? parseFloat(s.width) || 0 : r.width, h = pseudo ? parseFloat(s.height) || 0 : r.height;
      const blur = parseFloat((s.filter.match(/blur\(([\d.]+)px\)/) || [])[1] || 0);
      const glow = (/radial-gradient/.test(s.backgroundImage) && coolGlow(colours(s.backgroundImage))) || (blur >= 30 && coolGlow(colours(s.backgroundColor + ' ' + s.backgroundImage)));
      if (glow && w >= 200 && h >= 200) blobs.push(label(el) + (pseudo || ''));
    }
    const s = getComputedStyle(el);
    // A decorative icon disc: not a round button or link, not an avatar (a photo), not inside a product view.
    if (!el.closest('[data-seenry-product], a, button, [role=button], label') && r.width >= 28 && r.width <= 80 && Math.abs(r.width - r.height) < 4 && parseFloat(s.borderRadius) >= r.width * 0.4 && !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) && el.querySelector('svg, i') && !el.querySelector('img') && text(el).length <= 2) circles.push(label(el));
    const m = s.transform.match(/matrix\(([-\d.e]+), ([-\d.e]+)/);
    let angle = m ? Math.atan2(Number(m[2]), Number(m[1])) * 180 / Math.PI : 0;
    if (!angle && s.rotate && s.rotate !== 'none') angle = parseFloat(s.rotate) * (/rad/.test(s.rotate) ? 180 / Math.PI : /turn/.test(s.rotate) ? 360 : 1);
    if (Math.abs(angle) >= 1.5 && Math.abs(angle) <= 25 && r.width >= 200 && r.height >= 120 && (el.matches('img') || el.querySelector('img, [data-seenry-product]') || (s.boxShadow && s.boxShadow !== 'none'))) tilted.push(`${label(el)} at ${Math.round(angle)}°`);
  }

  // Quotes from people, and links that go nowhere.
  const quoteClass = el => [...el.classList].some(c => /(^|[-_])(testimonials?|quotes?|reviews?)($|[-_])/i.test(c) && !/(^|[-_])(get|request|form|btn|button)([-_]|$)/i.test(c));
  const isQuote = el => el.matches('blockquote, q') || quoteClass(el);
  // A testimonial is a quote credited to a person (a cite, a caption, an author line, "— Name"). A pull quote of the
  // brand's own line, or a customer's message inside a product demo, is not one.
  const credited = el => { const box = el.closest('figure') || el.parentElement || el; return !!box.querySelector('cite, figcaption, [class*=author i], [class*=byline i], [class*=attribution i], [class*=person i], [class*=name i]') || /(^|\n)\s*[—–]\s*\p{Lu}/u.test(box.innerText || ''); };
  const quotes = [...document.querySelectorAll('blockquote, q, [class]')]
    .filter(el => isQuote(el) && vis(el) && !el.closest('form, [data-seenry-product]') && text(el).length >= 30 && !el.closest('[data-seenry-source]') && ![...(function* () { for (let p = el.parentElement; p; p = p.parentElement) yield p; })()].some(isQuote) && credited(el))
    .map(el => ({el: label(el), text: text(el).slice(0, 60)}));
  const dead = [];
  for (const a of document.querySelectorAll('a')) {
    if (!vis(a) || a.closest('[data-seenry-product]')) continue;
    const href = a.getAttribute('href');
    if (href === null) { if (a.closest('nav') || getComputedStyle(a).cursor === 'pointer') dead.push(`"${text(a).slice(0, 30)}" has no href`); continue; }
    const h = href.trim();
    if (!h || h === '#' || /^javascript:/i.test(h)) dead.push(`"${text(a).slice(0, 30)}" → ${h || '(empty)'}`);
    else if (/^#./.test(h)) { const id = decodeURIComponent(h.slice(1)); if (!document.getElementById(id) && !document.getElementsByName(id).length) dead.push(`"${text(a).slice(0, 30)}" → ${h} (no such id)`); }
  }

  // Section kinds, for the stock page order.
  const kinds = bands.map((b, i) => {
    if (i === heroBand) return 'hero';
    const t = text(b);
    const marks = [...b.querySelectorAll('img, svg')].filter(el => { const r = el.getBoundingClientRect(); return vis(el) && r.height <= 80 && r.width <= 240 && r.height >= 12; });
    if (marks.length >= 4 && t.length < 300) return 'logos';
    if ([...b.querySelectorAll('details')].length >= 3 || [...b.querySelectorAll('[aria-expanded]')].length >= 3 || /\b(faq|frequently asked|questions)\b/i.test(text(b.querySelector('h2, h3') || document.createElement('i')))) return 'faq';
    if (b.querySelector('blockquote, q') || [...b.querySelectorAll('[class]')].some(quoteClass)) return 'testimonials';
    if (b.querySelectorAll('ol > li').length >= 3 || [...b.querySelectorAll('li, h3, h4')].filter(el => /^(0?[1-9]|step\s*\d)\b/i.test(text(el))).length >= 3) return 'steps';
    if (equalRows.some(r => r.band === i)) return 'features';
    return kind(b);
  });

  // What the page is made of, for "What they chose".
  const fam = el => el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim() : '';
  const fonts = [...new Set([fam(h1), ...[...document.querySelectorAll('h2')].slice(0, 4).map(fam), ...[...document.querySelectorAll('p')].filter(vis).slice(0, 6).map(fam)].filter(Boolean))];
  const lum = rgb => { const m = rgb.match(/\d+(\.\d+)?/g) || [255, 255, 255]; const [r, g, b] = m.slice(0, 3).map(v => { v = v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ground = lum(bgOf(document.body)), heroGround = h1 ? lum(bgOf(h1)) : ground;
  const animated = document.getAnimations().length > 0 || [...document.querySelectorAll('*')].slice(0, 3000).some(el => { const s = getComputedStyle(el); return s.animationName !== 'none' || parseFloat(s.transitionDuration) > 0; });
  return {vw, vh, height: document.documentElement.scrollHeight, bands: bandList, heroBand, parts, kinds, images, hashes, heroWords, headings, heroControl, equalRows, boxedBands, centred, total, blobs, circles, tilted, quotes, dead, fonts, ground, heroGround, h1Size: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0, animated};
}

// ── Story ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const ROLES = {
  hook: ['hook', 'hero', 'opening'], problem: ['problem', 'stakes', 'pain', 'why'], how: ['how', 'how it works', 'solution', 'product', 'demo', 'mechanism'],
  proof: ['proof', 'evidence', 'results', 'stories', 'testimonials', 'social proof'], objections: ['objections', 'faq', 'questions', 'doubts'],
  offer: ['offer', 'pricing', 'plans', 'price'], close: ['close', 'closing', 'cta', 'signup', 'sign up', 'get started'],
  work: ['work', 'portfolio', 'projects', 'case'], about: ['about', 'team', 'people'], place: ['place', 'rooms', 'location', 'menu'], contact: ['contact', 'booking', 'visit'],
};
const roleOf = word => { const w = String(word).toLowerCase().replace(/[*_`]/g, '').trim(); return Object.keys(ROLES).find(k => ROLES[k].includes(w)) || ''; };

/** Rows "<section> | <role> | [<follows> |] <what it adds>" (a list or a table), plus the Reader and Promise lines.
 *  A header row naming a Follows column (the studied screen the section is modelled on) places it; else it is empty. */
export function parseStory(text = '') {
  const rows = [], meta = {};
  let follows = -1;
  for (const raw of String(text).split('\n')) {
    const m = raw.match(/^\s*(Reader|Promise):\s*(.+)$/i);
    if (m) { meta[m[1].toLowerCase()] = m[2].trim(); continue; }
    const line = raw.replace(/^\s*(?:\d+[.)]|[-*])\s+/, '').trim();
    if (!/\|/.test(line)) continue;
    const cells = line.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
    if (/^(section|part)$/i.test(cells[0])) { follows = cells.findIndex(c => /^(follows|from|learned from|modelled on|like)$/i.test(c)); continue; }
    if (cells.length < 3 || /^:?-+:?$/.test(cells[0])) continue;
    const rest = cells.slice(2).filter((_, i) => i + 2 !== follows);
    rows.push({part: cells[0].replace(/[*_`]/g, ''), roleWord: cells[1], role: roleOf(cells[1]), follows: follows >= 2 ? cells[follows] || '' : '', adds: rest.join(' | ')});
  }
  return {rows, ...meta};
}

/** A landing page is planned after studying how the best ones are made, not from a list of roles: the study
 *  (study.mjs) must be filled in for two sites or more, and the page must decide its own signature and how it shows its
 *  product. Naming the studied screen a section learned from is advice; copying sections is not the point. */
export function judgeStudy(story, study) {
  if (!story?.rows.length || !story.rows.some(r => r.role === 'hook')) return [];
  const fix = 'node scripts/study.mjs <url> <url> <url>: three landing pages, one in the category and two of the best products anywhere; fill in Shows, How it is made, each Signature and flow line, then Our page (references/page-story.md)';
  const sites = study ? studied(study) : [];
  if (sites.length < 2) return [{key: 'studyMissing', text: study?.length ? `the study is not done: ${sites.length} of ${study.length} site(s) filled in (needs 2 or more: every screen's Shows and How it is made, the Signature and the flow line)` : 'the page was planned without studying how the best landing pages are made (.seenry/study.md is missing)', fix}];
  if (!decided(study.ours)) return [{key: 'studyMissing', text: 'the study does not decide the page\'s own move: fill in "Our page" in study.md, its Signature (one of its own, not a studied site\'s) and Product shown as (the technique and why)', fix}];
  const names = sites.flatMap(s => [s.name, s.name.replace(/\.[a-z]+$/, '')]).map(n => n.toLowerCase());
  const loose = story.rows.filter(r => r.follows && !names.some(n => r.follows.toLowerCase().includes(n)));
  if (loose.length) return [{key: 'storyFollows', advice: true, text: `story sections that name a screen not in the filled study: ${loose.map(r => `${r.part} (“${r.follows}”)`).join(', ')}`}];
  return [];
}

export function judgeStory(story, data) {
  const out = [];
  const fix = 'Write it as references/page-story.md says, then build the page from it';
  if (!story.rows.length) return [{key: 'storyMissing', text: 'the page has no story (.seenry/story.md lists 0 sections, needs one row per section: <section> | <role> | <what it adds>)', fix}];
  const unknown = story.rows.filter(r => !r.role);
  if (unknown.length) out.push({key: 'storyFormat', text: `story roles not recognised: ${unknown.map(r => `${r.part} (“${r.roleWord}”)`).join(', ')} (use one of ${Object.keys(ROLES).join(', ')})`});
  const seen = {};
  for (const r of story.rows.filter(r => r.role)) (seen[r.role] = seen[r.role] || []).push(r.part);
  // What the story says is judged by the person and the critic: a cabin page books before it proves, a calm product page
  // can show how in two scenes. These are advice; a lesson the person kept (learn.mjs --check storyRole) makes them block.
  for (const [role, list] of Object.entries(seen)) if (list.length > 1) out.push({key: 'storyRole', advice: true, text: `${list.length} sections do the same job (${role}): ${list.join(', ')}. Merge them, or give each a different job; a visitor reads a repeat as padding`});
  const at = role => story.rows.findIndex(r => r.role === role);
  if (at('problem') >= 0 && at('how') >= 0 && at('problem') > at('how')) out.push({key: 'storyOrder', advice: true, text: 'the problem comes after the product (name what the visitor is stuck with before showing how it is solved)'});
  if (at('proof') >= 0 && at('offer') >= 0 && at('proof') > at('offer')) out.push({key: 'storyOrder', advice: true, text: 'proof comes after the offer (show it works before asking for the money or the sign-up)'});
  const thin = story.rows.filter(r => (r.adds.match(/[\p{L}\p{N}]+/gu) || []).length < 4);
  if (thin.length) out.push({key: 'storyFormat', text: `story rows that do not say what the section adds: ${thin.map(r => r.part).join(', ')} (one sentence each, 4 words or more)`});
  if (data) {
    const name = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const sections = data.parts.filter(p => !p.chrome);
    if (sections.length) {
      const page = sections.map(p => name(p.name)), told = story.rows.map(r => name(r.part));
      const notTold = sections.filter(p => !told.includes(name(p.name))).map(p => p.name), notBuilt = story.rows.filter(r => r.role !== 'hook' && !page.includes(name(r.part))).map(r => r.part);
      if (notTold.length || notBuilt.length) out.push({key: 'storyParts', text: `the page and its story list different sections${notTold.length ? `; on the page, not in the story: ${notTold.join(', ')}` : ''}${notBuilt.length ? `; in the story, not on the page: ${notBuilt.join(', ')}` : ''} (data-seenry-part names must match the story's section names)`});
    } else {
      const sections = data.bands.filter(b => b.kind === 'section').length;
      if (Math.abs(sections - story.rows.length) > 1) out.push({key: 'storyParts', text: `the story lists ${story.rows.length} sections and the page has ${sections} (mark each section data-seenry-part="<its name in the story>")`});
    }
  }
  return out;
}

/** Each section against the studied screen it follows, measured the same way on its first screen: a section far wordier
 *  than its model, or with far less to look at, is copied in name only. measured: {part: {words, media}}. */
export function judgeFollows(story, sites, measured, dir = '.seenry') {
  const out = [];
  for (const r of story?.rows || []) {
    const ref = followed(sites, r.follows, dir), ours = measured[r.part];
    if (!ref || !ours || !Number.isFinite(ref.row.words) || !Number.isFinite(ref.row.media)) continue;
    const said = `${r.part} follows ${ref.site.name} ${ref.row.screen} (${ref.row.words} words, ${ref.row.media}% picture: ${ref.row.shows})`;
    if (ref.row.media >= 40 && ours.media < ref.row.media - 30) out.push({key: 'followsFit', text: `${said} but its first screen is ${ours.media}% picture: show the thing as large as the screen it follows does`});
    if (ours.words > Math.max(ref.row.words * 1.6, ref.row.words + 40)) out.push({key: 'followsFit', text: `${said} but says ${ours.words} words on its first screen: cut to what the screen it follows says, and let the picture carry the rest`});
  }
  return out;
}

// ── Judging ─────────────────────────────────────────────────────────────────────────────────────────────────────
const STOP = new Set('a an and the of to in on at for with your you our we is are be it its this that by from as or into than then so not no one more less get every each all just'.split(' '));
const content = s => (String(s).toLowerCase().match(/[\p{L}\p{N}']+/gu) || []).filter(w => !STOP.has(w));
// One name per source file: a framework's resized copies (Astro dusk.D2dz0JnE_aJl0j.webp, Next /_next/image?url=…,
// x@2x.jpg, x-960w.jpg) all count as the file they were made from.
const baseName = url => { try { const u = new URL(url), inner = u.searchParams.get('url'); const p = decodeURIComponent(inner ? new URL(inner, u).pathname : u.pathname).split('/').pop(); return p.replace(/\.[A-Za-z0-9_-]{6,}(?=\.\w+$)/, '').replace(/(@\dx|-\d{2,4}w)(?=\.\w+$)/, '').toLowerCase(); } catch { return String(url).split('/').pop(); } };
const overlap = (a, b) => { if (!a || !b) return 1; const iw = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), ih = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (iw <= 0 || ih <= 0) return 0; const i = iw * ih; return i / (a.w * a.h + b.w * b.h - i); };
const sameView = (a, b) => { if (overlap(a, b) >= 0.5) return true; const area = r => r.w * r.h, small = area(a) < area(b) ? a : b, big = small === a ? b : a; const iw = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), ih = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return iw > 0 && ih > 0 && iw * ih / area(small) >= 0.8 && area(small) / area(big) >= 0.34; };
const distance = (a, b) => { let n = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) n++; return n; };
const SERIF = /serif|georgia|times|garamond|playfair|lora|merriweather|fraunces|newsreader|baskerville|cormorant|spectral|crimson|tiempos|sectra|canela|freight|domaine|signifier|editorial new|lyon|publico|\bnoe\b|caslon|bodoni|didot|minion|charter|cambria|source serif|pt serif|dm serif|instrument serif|young serif/i;
const isSerif = f => SERIF.test(f) && !/sans/i.test(f), isMono = f => /mono|code|courier|consolas|menlo/i.test(f);

/** {blockers: [{key, text, fix?}], notes: [string]} */
export function judgePage(data, {plan = tastePlan(''), story = null, study = undefined, lessons = [], app = false, fictional = false} = {}) {
  const blockers = [], notes = [];
  const appOff = new Set(app ? ['equalCards', 'boxedEverything', 'stockOrder', 'allCentred'] : []);
  const on = key => !appOff.has(key) && !plan.allowPage.has(key) && (plan.page.has(key) || !['equalCards', 'boxedEverything', 'stockOrder', 'allCentred', 'glowBlobs', 'iconCircles', 'tiltedShot', 'inventedQuote', 'deadLink'].includes(key));
  const enforced = new Set(lessons.filter(l => l.status === 'kept' && l.check).map(l => l.check));
  const advise = (key, text) => enforced.has(key) ? blockers.push({key, text: `${text} (a lesson they kept)`}) : notes.push(text);

  // The same photograph in two sections, or a recoloured copy of one. Two copies in one section are one image in
  // two states (a crossfade), which is allowed.
  const seen = [];
  // Thumbnails (a cabin in a booking picker, an avatar) are the item named again, not a picture shown again.
  for (const img of data.images) {
    if (img.band < 0 || img.w < 200 || img.h < 140) continue;
    const name = baseName(img.url), hash = data.hashes[img.url] || '';
    // Difference hashes: a recoloured or darkened copy is 0 to 5 bits away, a recrop or a near-identical scene 6 to 10.
    const where = b => data.bands[b]?.part || data.bands[b]?.label;
    // One file in two sections is the same picture again when the two placements show mostly the same part of it: their
    // visible source regions overlap by half or more, or one holds the other and is under three times its size. A close
    // detail (a third of the frame or less) reads as a new picture.
    const textured = h => { const ones = (h.match(/1/g) || []).length; return ones >= 12 && ones <= 52; };
    const same = o => o.name === name ? sameView(o.region, img.region) : hash && o.hash && o.url !== img.url && textured(hash) && textured(o.hash) && distance(o.hash, hash) <= 5;
    const hit = seen.find(o => o.band !== img.band && same(o));
    if (hit && !blockers.some(b => b.key === 'repeatedImage' && b.text.includes(name))) blockers.push({key: 'repeatedImage', text: `the same photograph is shown twice: ${name} in ${where(img.band)} ${hit.name === name ? `shows the same view as` : 'is a recoloured copy of'} ${hit.name} in ${where(hit.band)}`, fix: 'Give that section its own image: a new photograph of the same world (another moment, another subject), generated with image.mjs, or at most a close detail of another part of it marked data-seenry-motif'});
    const like = !hit && hash && textured(hash) && seen.find(o => o.band !== img.band && o.hash && textured(o.hash) && o.url !== img.url && distance(o.hash, hash) <= 10);
    if (like) notes.push(`${name} in ${where(img.band)} looks very like ${like.name} in ${where(like.band)} (same composition and light); a visitor may read it as the same picture again: change the subject, the framing or the time of day`);
    if (!seen.some(o => o.url === img.url && o.band === img.band)) seen.push({...img, name, hash});
  }
  // A heading that says the hero's line again.
  const hero = new Set(content(data.heroWords));
  for (const h of data.headings) {
    const words = content(h.text);
    if (words.length >= 2 && words.filter(w => hero.has(w)).length / words.length >= 0.8) blockers.push({key: 'heroEcho', text: `“${h.text}” repeats the hero's own line (“${data.heroWords.slice(0, 80)}”)`, fix: 'Each section heading says something the hero has not: what the visitor gets from this section'});
  }
  if (story) for (const s of judgeStory(story, data)) if (s.advice) advise(s.key, s.text); else blockers.push(s);
  if (story && study !== undefined && !app) for (const s of judgeStudy(story, study)) if (s.advice) advise(s.key, s.text); else blockers.push(s);

  if (on('equalCards') && data.equalRows.length) blockers.push({key: 'equalCards', text: `three or more equal cards in a row: ${data.equalRows.slice(0, 3).map(r => `${r.n} in ${r.el}`).join(', ')} (on their Never list)`, fix: 'Show the one thing that matters large, or one image with the points beside it; never equal boxes'});
  const sections = data.boxedBands.filter(b => data.bands[b.i]?.kind === 'section' && b.i !== data.heroBand);
  if (on('boxedEverything') && sections.length >= 3 && sections.filter(b => b.n >= 2).length / sections.length >= 0.7) blockers.push({key: 'boxedEverything', text: `everything is boxed: ${sections.filter(b => b.n >= 2).length} of ${sections.length} sections are made of cards (on their Never list)`, fix: 'Let sections sit on the page: separate by space and type, keep a box only for a thing that is an object'});
  if (on('allCentred') && data.total >= 400 && data.centred / data.total >= 0.8) blockers.push({key: 'allCentred', text: `${Math.round(data.centred / data.total * 100)}% of the reading text is centred (on their Never list)`, fix: 'Centre the hero line at most; set sections on the page grid, left-aligned'});
  const stock = ['logos', 'features', 'steps', 'testimonials', 'faq'], seq = data.kinds.filter(k => stock.includes(k));
  const lcs = (() => { const a = stock, b = seq, t = Array.from({length: a.length + 1}, () => Array(b.length + 1).fill(0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) t[i][j] = a[i - 1] === b[j - 1] ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]); return t[a.length][b.length]; })();
  if (on('stockOrder') && lcs >= 4) blockers.push({key: 'stockOrder', text: `the stock page order: ${data.kinds.filter(k => k !== 'nav').join(', ')} (on their Never list)`, fix: 'Order the page by its story (.seenry/story.md), not by the template'});
  if (on('glowBlobs') && data.blobs.length) blockers.push({key: 'glowBlobs', text: `purple-to-blue glow: ${data.blobs.slice(0, 3).join(', ')} (on their Never list)`});
  if (on('iconCircles') && data.circles.length >= 3) blockers.push({key: 'iconCircles', text: `${data.circles.length} icons in tinted circles (on their Never list)`, fix: 'Drop the circles; an icon from one set at text size, or no icon'});
  if (on('tiltedShot') && data.tilted.length) blockers.push({key: 'tiltedShot', text: `a screenshot tilted at an angle: ${data.tilted.slice(0, 2).join(', ')} (on their Never list)`});
  if (on('inventedQuote') && data.quotes.length && fictional) notes.push(`${data.quotes.length} quote(s) from invented people; the brief says the company is fictional, so list them under Assumed. Proof from the product itself (a real screen, what happens tonight, the trial terms) persuades more than a quote nobody can check`);
  else if (on('inventedQuote') && data.quotes.length) blockers.push({key: 'inventedQuote', text: `${data.quotes.length} quote(s) from people with no source, e.g. “${data.quotes[0].text}…” (made-up testimonials are on their Never list)`, fix: 'Use only quotes the brief gives, marked data-seenry-source="<where from>"; otherwise prove it with the product itself: a real screen, what happens tonight, the trial terms'});
  if (on('deadLink') && data.dead.length) blockers.push({key: 'deadLink', text: `${data.dead.length} link(s) that go nowhere: ${data.dead.slice(0, 3).join('; ')} (on their Never list)`, fix: 'Point each at a real section id or page, or remove it'});

  // Advice: the first screen's action, and "What they chose".
  if (!app && !data.heroControl) advise('heroControl', 'the first screen has no action outside the navigation; a visitor who is convinced by the hero has to find the nav button (a button under the line usually converts better)');
  const c = choices(plan.chose);
  const serif = data.fonts.some(isSerif), sans = data.fonts.some(f => !isSerif(f) && !isMono(f));
  if (c.typefaces === 'both' && !(serif && sans)) advise('typefaces', `they chose serif and sans-serif together; this page sets ${data.fonts.join(', ')} (${serif ? 'serif only' : 'sans only'}). Follow it unless the project's own type says otherwise, and say why in DESIGN.md`);
  if (c.typefaces === 'serif' && !serif) advise('typefaces', `they chose serif typefaces; this page sets ${data.fonts.join(', ')}`);
  if (c.typefaces === 'sans' && !sans) advise('typefaces', `they chose sans-serif typefaces; this page sets ${data.fonts.join(', ')}`);
  if (c.pages === 'light' && data.ground < 0.2) advise('pages', 'they chose light pages; this page is dark');
  if (c.pages === 'dark' && data.ground > 0.5) advise('pages', 'they chose dark pages; this page is light');
  if (c.headlines === 'quiet' && data.h1Size > 56) advise('headlines', `they chose quiet headlines; the hero headline is ${Math.round(data.h1Size)}px`);
  if (c.headlines === 'big' && data.h1Size && data.h1Size < 64) advise('headlines', `they chose big headlines; the hero headline is ${Math.round(data.h1Size)}px`);
  if (c.motion === 'still' && data.animated) advise('motion', 'they chose no motion; this page animates');
  return {blockers, notes};
}

/** Coverage line: their Never list, split by who checks it. */
export function coverage(plan) {
  const critic = [...new Set(plan.critic)];
  return `Taste: ${plan.linked ? 'their Never list' : 'no taste linked, Seenry\'s defaults'}: ${plan.code.length} checked in code, ${critic.length} judged only by the critic${critic.length ? ` (${critic.slice(0, 4).join('; ')}${critic.length > 4 ? '; …' : ''})` : ''}${plan.allowedLabels.length ? `; ${plan.allowedLabels.length} allowed by them` : ''}.`;
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
  const target = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
  if (!target) { console.error('Usage: node page_check.mjs <url | file.html> [--dir .seenry] [--story story.md] [--taste taste.md] [--json out.json] [--playwright path]'); return 2; }
  const dir = resolve(flag('dir', '.seenry'));
  const tasteText = flag('taste') ? (existsSync(flag('taste')) ? readFileSync(flag('taste'), 'utf8') : '') : await loadTaste(dir);
  const storyPath = flag('story', join(dir, 'story.md'));
  const story = args.includes('--no-story') ? null : existsSync(storyPath) ? parseStory(readFileSync(storyPath, 'utf8')) : {rows: []};
  const plan = tastePlan(tasteText);
  const pwPath = flag('playwright', process.env.SEENRY_PLAYWRIGHT);
  let module = null;
  if (pwPath) module = await import(pathToFileURL(resolve(pwPath)).href);
  else for (const base of [process.cwd(), resolve(process.cwd(), '..')]) { try { module = await import(pathToFileURL(createRequire(join(base, 'noop.js')).resolve('playwright')).href); break; } catch {} }
  if (!module) try { module = await import('playwright'); } catch {}
  if (!module) { console.error('Playwright not found. Install it (npm i -D playwright && npx playwright install chromium) or pass --playwright.'); return 2; }
  const chromium = module.chromium || module.default?.chromium;
  const browser = await chromium.launch({headless: true, args: ['--allow-file-access-from-files'], ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
  let data, followSheet = '';
  const measured = {};
  const studyPath = flag('study', join(dir, 'study.md'));
  const study = args.includes('--no-study') ? undefined : existsSync(studyPath) ? parseStudy(readFileSync(studyPath, 'utf8')) : null;
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion: 'reduce'});
    const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(target)).href;
    await page.goto(url, {waitUntil: 'load', timeout: 60000});
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 200)); });
    data = await page.evaluate(collectPage);
    // Each section's first screen beside the studied screen it follows, measured the same way.
    if (study?.length && story?.rows.length) {
      const pairs = [], shots = join(dir, 'review', 'follow');
      mkdirSync(shots, {recursive: true});
      for (const [i, r] of story.rows.entries()) {
        const ref = followed(studied(study), r.follows, dir);
        const top = await page.evaluate(name => { const el = [...document.querySelectorAll('[data-seenry-part]')].find(e => e.getAttribute('data-seenry-part').toLowerCase() === name.toLowerCase()); return el ? el.getBoundingClientRect().top + scrollY : null; }, r.part);
        if (top === null || !ref) continue;
        await page.evaluate(y => scrollTo(0, y), top);
        await page.waitForTimeout(250);
        const file = join(shots, `${String(i + 1).padStart(2, '0')}.jpg`);
        await page.screenshot({path: file, type: 'jpeg', quality: 78});
        measured[r.part] = await page.evaluate(measureScreen);
        pairs.push([`${r.part}  ←  ${ref.site.name} ${ref.row.screen}`, ref.image, file]);
      }
      if (pairs.length) { followSheet = join(dir, 'review', 'follow.jpg'); await pairSheet(page, pairs, followSheet); }
    }
  } finally { await browser.close(); }
  const brief = flag('brief') && existsSync(flag('brief')) ? readFileSync(flag('brief'), 'utf8') : existsSync(join(dir, 'brief.md')) ? readFileSync(join(dir, 'brief.md'), 'utf8') : '';
  const result = judgePage(data, {plan, story, study, lessons: readLessons(), app: args.includes('--app'), fictional: FICTIONAL.test(brief)});
  if (study?.length && !args.includes('--app')) result.notes.push(...judgeFollows(story, studied(study), measured, dir).map(f => f.text));
  if (flag('json')) writeFileSync(flag('json'), JSON.stringify({...result, coverage: coverage(plan), kinds: data.kinds, fonts: data.fonts, ...(followSheet ? {follow: followSheet} : {})}, null, 2));
  console.log(coverage(plan));
  for (const b of result.blockers) console.log(`  ✗ ${b.text}${b.fix ? `\n    ${b.fix}` : ''}`);
  for (const n of result.notes) console.log(`  · ${n}`);
  if (followSheet) console.log(`  Look at ${followSheet}: each section (right) beside the studied screen it follows (left). A section that does not do that screen's job at its proportions is not done.`);
  console.log(result.blockers.length ? `${result.blockers.length} blocker(s) from the taste and story check.` : 'Taste and story: no blockers.');
  return result.blockers.length ? 1 : 0;
}

const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exitCode = await main();
