#!/usr/bin/env node
/** Director's review board: see the page the way a reviewer does, next to the references it must beat.
 *
 *  node review_board.mjs <url | file.html> [--refs a.png,b.png --ref-width 390] [--out .seenry/review] [--playwright path] [--strict]
 *
 *  Writes board.png (desktop full page at half scale beside the phone page, as reviewers and clients see it),
 *  first.png (the requested first screen beside corresponding reference crops) and board.json, and
 *  prints craft findings that a pixel-grid audit cannot see: text that is too small at review scale, eyebrows above
 *  titles, numbered labels, heavy or too many weights, italic accent words, numbers rendered in a fallback font,
 *  clipped phone rows, fixed bars that cover content, and missing interaction motion. --strict exits 1 on blockers. */
import {mkdirSync, writeFileSync, readFileSync, existsSync, statSync} from 'node:fs';
import {resolve, join, extname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {openBrowser} from './browser.mjs';
import {markWorkDir} from './workdir.mjs';
import {collectChartGeometry, judgeCharts} from './chart_check.mjs';
import {collectImageLayout, judgeImageLayout} from './image_layout.mjs';
import {collectExecution, judgeExecution, collectHero, judgeHero} from './execution_bar.mjs';
import {measureDecisions} from './decision-check.mjs';
import {measureLargeText} from './text-fit.mjs';
import {collectStudioTelemetry, activateDarkThemeIfDeclared} from './measure.mjs';

const args = process.argv.slice(2);
const observations = args.includes('--observations');
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const valuedFlags = new Set(['--ref-width', '--refs', '--out', '--playwright', '--allow', '--widths', '--themes', '--archetype', '--lineage']);
const target = args.find((a, i) => !a.startsWith('--') && !(i > 0 && valuedFlags.has(args[i - 1])));
if (!target) { console.error('Usage: node review_board.mjs <url | file.html> [--refs a.png,b.png --ref-width 390] [--out dir]'); process.exit(2); }
const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const out = resolve(flag('out', '.seenry/review'));
markWorkDir(out);
const refs = args.includes('--refs') ? (flag('refs', '') || '').split(',').map(p => p.trim()) : [];
for (const [i, path] of refs.entries()) {
  if (!path || !statSync(path, {throwIfNoEntry:false})?.isFile() || !/\.(?:png|jpe?g|webp)$/i.test(path)) {
    console.error('Reference ' + (i+1) + ' must be a readable PNG, JPEG or WebP file.');
    process.exit(2);
  }
}
mkdirSync(out, {recursive: true});

async function loadPlaywright() {
  const explicit = flag('playwright', process.env.SEENRY_PLAYWRIGHT);
  if (explicit) return import(pathToFileURL(resolve(explicit)).href);
  for (const base of [process.cwd(), resolve(process.cwd(), '..')]) {
    try { return import(pathToFileURL(createRequire(join(base, 'noop.js')).resolve('playwright')).href); } catch {}
  }
  try { return await import('playwright'); } catch {}
  console.error('Playwright not found. Install it (npm i -D playwright && npx playwright install chromium) or pass --playwright.');
  process.exit(2);
}

function inspect({phone, tablet, studio, quiet, software, app}) {
  // Text kept for screen readers (a chart's data table, a skip link's name) is not part of what people see.
  const spokenOnly = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.clipPath === 'inset(50%)' || (n.offsetWidth <= 1 && n.offsetHeight <= 1 && s.overflow === 'hidden')) return true; } return false; };
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0 && !el.closest('[aria-hidden="true"],svg') && !spokenOnly(el); };
  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
  const label = el => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''} "${(el.textContent || '').trim().slice(0, 40)}"`;
  const els = [...document.body.querySelectorAll('*')].filter(el => ownText(el) && vis(el));
  const f = {dotText: [], defaultColor: [], radiusAwkward: [], radiusMixed: [], small: [], desktopSmall: [], faint: [], caps: [], eyebrow: [], numbered: [], heavy: [], heavyBoldSlop: [], harshBorderSlop: [], dropShadowSlop: [], borderedActionSpam: [], rowWashSlop: [], firstScreenWordBloat: [], heroElementClutter: [], fakeTextMedia: [], visualRichnessDeficit: [], sectionRhythmMonotony: [], heroTemplateCliche: [], brandIdentityThin: [], productDepthMissing: [], aiBeigeSlop: [], tier4SpecSheetSlop: [], syntheticCanvasCrutch: [], artDirectionDeficit: [], crmTableSlop: [], mobileWebShrink: [], uxChoiceOverload: [], uxFormNoLabel: [], uxTouchTarget: [], uxReadabilityMeasure: [], uxMotionClsSafety: [], uxGestaltProximity: [], tier3AnnouncementPill: [], tier3FakeWindowChrome: [], tier3IconBoxBento: [], tier3SaasPricingClone: [], tier3BadgeSoup: [], cardSoupNesting: [], timidDisplayTension: [], radiusSprawl: [], chunkyBiChart: [], repeatedSolidRowAction: [], llmPersonaCliche: [], italicAccent: [], fallback: [], tabularPunct: [], clipped: [], fixed: [], tokenCloud: [], processNote: [], dividers: [], deviceOnce: [], phoneHero: [], tokenDrift: [], clichePalette: [], repeatedVisual: [], heroNoImage: [], fewImages: [], brandBand: [], noMaterial: [], repeatedMotif: [], twoToneHead: [], monoGarnish: [], splitHeader: [], initialsAvatar: [], typeFlat: [], denseHero: [], tooMuchCopy: [], heavyCaption: [], curvedUnderline: [], dashLabel: [], glyphIcon: [], repeatedPhoto: [], textWall: [], washed: [], purpleGradient: [], gradientSlop: [], iconCardGrid: [], glassmorphism: [], nestedCards: [], pillBadgeSpam: [], flatScale: [], genericFont: [], aiBuzzwords: [], hoverLift: [], vslScamSlop: [], dashboardMarketingSlop: [], decorativeUnderline: [], sideStripe: []};
  const weights = new Set(), headings = [...document.querySelectorAll('h1,h2,h3,[role=heading]')].filter(vis);
  const canvas = document.createElement('canvas').getContext('2d');
  const paint = document.createElement('canvas'); paint.width = paint.height = 1;
  const pctx = paint.getContext('2d', {willReadFrequently: true});
  // Computed colors can be oklch(), lab() or color(); paint them to read sRGB instead of parsing text.
  const toRGBA = c => { pctx.clearRect(0, 0, 1, 1); pctx.fillStyle = '#000'; pctx.fillStyle = c; pctx.fillRect(0, 0, 1, 1); const d = pctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  // A wordmark or a logo row is a mark, drawn once at its own weight; it is not a text weight of the page.
  const MARK = 'header a[href="/"], [data-wordmark], .logo, .wordmark';
  // The part of the source an <img> shows, as fractions of the picture, and whether it is a ground (laid behind the
  // section: positioned, and bled across the page, masked into the surface or dimmed) or a figure (a picture in flow).
  const cropOf = img => {
    const r = img.getBoundingClientRect(), s = getComputedStyle(img), nw = img.naturalWidth || r.width, nh = img.naturalHeight || r.height;
    if (!/cover|none/.test(s.objectFit) || !nw || !nh) return {x: 0, y: 0, w: 1, h: 1};
    const k = s.objectFit === 'none' ? 1 : Math.max(r.width / nw, r.height / nh), w = Math.min(1, r.width / k / nw), h = Math.min(1, r.height / k / nh);
    const [px, py] = s.objectPosition.split(' ').map((v, i) => /%$/.test(v) ? parseFloat(v) / 100 : ((i ? nh * k - r.height : nw * k - r.width) ? parseFloat(v) / -(i ? nh * k - r.height : nw * k - r.width) : 0.5));
    return {x: Math.min(1, Math.max(0, px)) * (1 - w), y: Math.min(1, Math.max(0, py)) * (1 - h), w, h};
  };
  const sameCrop = (a, b) => { const iw = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), ih = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (iw <= 0 || ih <= 0) return 0; const i = iw * ih; return i / (a.w * a.h + b.w * b.h - i); };
  const isGround = img => { const s = getComputedStyle(img), r = img.getBoundingClientRect(); return /absolute|fixed/.test(s.position) && (r.width >= innerWidth * 0.9 || (s.maskImage && s.maskImage !== 'none') || (s.webkitMaskImage && s.webkitMaskImage !== 'none') || +s.opacity < 0.9); };
  const numbered = /^\s*(\(?0\d{1,2}\)?\s*[\/·•.\-–—)]|\(\d{2,3}\)|№\s?\d|No\.\s?\d|`\s?\d|\d{2}\s*\/\s*\d{2}\s*$)/;
  const mediaRects = [...document.querySelectorAll('img,video,canvas,picture')].map(m => [m, m.getBoundingClientRect()]).filter(([, q]) => q.width > 120 && q.height > 80);
  // Real design studios & cultural archives (Aino, RXK, Spiral, Lué, The New Company) use intentional 11-12.5px
  // tabular monospace indices/colophons (e.g. A002 SANDISK, S001, episode_1c88a4, 01, GBG/OSL 17:25).
  // Distinguish those from decorative pill eyebrows and tiny marketing paragraphs.
  const isMonoFont = ff => /mono|courier|consolas|menlo|berkeley|geist\s*mono|jetbrains|ibm\s*plex\s*mono|sf\s*mono|fira\s*code/i.test(ff || '');
  const isArchivalMonoMeta = (el, s, text, size, inProduct, isAboveHeading) => {
    if (inProduct || isAboveHeading) return false;
    const marked = !!el.closest('[data-seenry-index],[data-seenry-colophon],time,figcaption');
    if (!isMonoFont(s.fontFamily) && !marked) return false;
    if (size < 10.5 || size > 14.5 || text.length > 48) return false;
    if (/^\s*0\d\s*(?:\/|·|•)\s*[A-Za-z]{2,}/.test(text)) return false;
    if (el.tagName === 'P' && text.length > 36 && !marked) return false;
    const r = el.getBoundingClientRect();
    const filledPill = parseFloat(s.borderTopLeftRadius) >= r.height / 2 - 2 && toRGBA(s.backgroundColor)[3] > 0.08;
    if (filledPill) return false;
    const tnum = s.fontVariantNumeric.includes('tabular') || (s.fontFeatureSettings || '').includes('tnum');
    const archival = /^[A-Z]{1,3}[-_]?\d{2,5}\b|^\+?\d[\d,]{0,7}$|episode_|t\+\d|\d{1,2}:\d{2}|°[NSWE]|\d+(\.\d+)?[×x%]|·|©|Est\./.test(text);
    return tnum || marked || archival;
  };
  const isEyebrowContainerOf = (el, h) => {
    if (el.parentElement === h.parentElement) return true;
    if (el.parentElement && el.parentElement.contains(h)) return true;
    const p = el.parentElement;
    return !!(p && !p.querySelector('h1,h2,h3,h4,h5,h6,[role=heading]') && p.parentElement && p.parentElement.contains(h));
  };
  const explicitMonoscale = !!(document.documentElement.hasAttribute('data-seenry-monoscale') || document.body.hasAttribute('data-seenry-monoscale') || document.querySelector('[data-seenry-monoscale],[data-scale="monoscale"]'));
  for (const el of els) {
    const s = getComputedStyle(el), size = parseFloat(s.fontSize), text = ownText(el), weight = +s.fontWeight;
    if (!el.closest(MARK)) weights.add(weight);
    const letters = text.replace(/[^A-Za-z]/g, '');
    const upper = s.textTransform === 'uppercase' || (letters.length > 3 && letters === letters.toUpperCase());
    const tracked = parseFloat(s.letterSpacing) / size > 0.03;
    // Inside a marked product view the type is an app's own: 12px labels are real interface density, and the view is
    // already held to the product inventory. Under 12px is unreadable anywhere.
    const inProduct = !!el.closest('[data-seenry-product]');
    const device = el.closest('[data-seenry-device]');
    const rEl = el.getBoundingClientRect();
    const headingBelow = headings.find(h => { const hr = h.getBoundingClientRect(); return !h.contains(el) && !el.contains(h) && isEyebrowContainerOf(el, h) && hr.top >= rEl.bottom - 2 && hr.top - rEl.bottom < 80 && hr.left < rEl.right && hr.right > rEl.left; });
    const archivalMeta = isArchivalMonoMeta(el, s, text, size, inProduct, !!headingBelow && parseFloat(getComputedStyle(headingBelow).fontSize) >= 24);
    const monoscaleOk = explicitMonoscale && size >= 12.5;
    // v5.0: stop forcing the mono-exemption loophole — allow crisp 12–14px sans UI labels (>=4.5:1 AA);
    // reserve 15–16px floor strictly for running body prose <p> (>50 chars).
    const isRunningProseP = el.tagName === 'P' && text.length > 50 && !el.closest('nav,header,footer,figcaption,table,[role=table]');
    const isCompactUiLabel = !isRunningProseP && size >= 12 && size <= 14.5 && !inProduct;
    if (!archivalMeta && !monoscaleOk && !isCompactUiLabel && (size < (inProduct ? 12 : 13) || (phone && !inProduct && isRunningProseP && size < 14)) && text.length > 2 && !/^[\d:.,\s]+$/.test(text)) f.small.push(`${size}px ${label(el)}`);
    else if (!archivalMeta && !monoscaleOk && !inProduct && !phone && text.length > 2 && !/^[\d:.,\s]+$/.test(text) && isRunningProseP && size < 15) f.desktopSmall.push(`${size}px ${label(el)}`);
    if (text.length > 2 && size < 24) {
      const rgb = c => (c === 'transparent' || /rgba?\([^)]*,\s*0\)$/.test(c)) ? [0, 0, 0, 0] : toRGBA(c);
      let bg = null;
      for (let n = el; n && !bg; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.9)) bg = c; if (getComputedStyle(n).backgroundImage !== 'none') break; }
      const fg = rgb(s.color);
      if (bg && fg.length >= 3 && (fg[3] === undefined || fg[3] > 0.9)) {
        const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
        const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x), ratio = (a + 0.05) / (b + 0.05);
        // Text lying over an image is measured against the image by textOverImage; the CSS color of an ancestor is
        // not what is behind it, and reading it gave a false 1.7:1 on a hero lede.
        const tr = el.getBoundingClientRect(), cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
        const onImage = mediaRects.some(([m, q]) => !el.contains(m) && q.width > tr.width && q.left <= cx && q.right >= cx && q.top <= cy && q.bottom >= cy);
        if (ratio < 4.5 && !onImage && !el.closest('button:disabled,[aria-disabled="true"],del,s')) f.faint.push(`${ratio.toFixed(1)}:1 ${label(el)}`);
      }
    }
    if (upper && tracked && size <= 14 && !device && !archivalMeta) {
      if (headingBelow) f.eyebrow.push(`${label(el)} above ${label(headingBelow)}`);
    }
    // Sentence-case eyebrows & pill badges above display headings count too (v6.0: do NOT exempt <a>/<button> announcement pills above <h1>!).
    else if (!device && !inProduct && !archivalMeta && size <= 15 && text.length >= 3 && text.length <= 64 && !el.closest('nav,header,footer,label,li,figcaption,[role=tab],[role=status]')) {
      const r = el.getBoundingClientRect(), mid = (r.left + r.right) / 2;
      const isPillAboveH1 = !app && (parseFloat(s.borderTopLeftRadius) >= r.height / 2 - 3 || parseFloat(s.borderTopLeftRadius) >= 14) && (toRGBA(s.backgroundColor)[3] > 0.04 || parseFloat(s.borderTopWidth) >= 0.5);
      const isAction = !!el.closest('a,button');
      if (!isAction && ![...el.querySelectorAll('*')].some(c => !(c.closest('svg') || (['SPAN', 'I'].includes(c.tagName) && !c.textContent.trim())))) {
        const below = headings.find(h => { const hr = h.getBoundingClientRect(); return parseFloat(getComputedStyle(h).fontSize) >= 24 && !h.contains(el) && isEyebrowContainerOf(el, h) && hr.top >= r.bottom - 2 && hr.top - r.bottom < 44 && (Math.abs(hr.left - r.left) <= 8 || Math.abs((hr.left + hr.right) / 2 - mid) <= 8); });
        if (below) f.eyebrow.push(`${label(el)} above ${label(below)}`);
      } else if (isAction && isPillAboveH1 && el.matches('a,button')) {
        const h1Below = headings.find(h => h.tagName === 'H1' && !h.contains(el) && h.getBoundingClientRect().top >= r.bottom - 4 && h.getBoundingClientRect().top - r.bottom <= 84 && h.getBoundingClientRect().left < r.right + 40 && h.getBoundingClientRect().right > r.left - 40);
        if (h1Below) f.eyebrow.push(`${label(el)} above ${label(h1Below)}`);
      }
    }
    if (upper && tracked && size <= 14 && letters.length > 3 && !archivalMeta) f.caps.push(label(el));
    if (size <= 16 && numbered.test(text) && !device && !archivalMeta) f.numbered.push(label(el));
    if (/^h[12]$/i.test(el.tagName) || el.closest('h1,h2')) {
      const h = el.closest('h1,h2');
      for (const it of h ? h.querySelectorAll('em,i,[style*="italic"],span') : []) {
        const is = getComputedStyle(it);
        if (is.fontStyle === 'italic' && is.fontFamily !== getComputedStyle(h).fontFamily) { f.italicAccent.push(label(h)); break; }
      }
    }
    if (/\d/.test(text) && /[,.:€$£%−-]/.test(text)) {
      const first = s.fontFamily.split(',')[0].trim();
      if (!/^(system-ui|-apple-system|sans-serif|serif|monospace|ui-)/.test(first)) {
        const w = fam => { canvas.font = `${s.fontStyle} ${s.fontWeight} ${size}px ${first}, ${fam}`; return canvas.measureText(text).width; };
        if (Math.abs(w('serif') - w('monospace')) > 0.5) f.fallback.push(`${first} ${label(el)}`);
      }
      if (s.fontVariantNumeric.includes('tabular') && !isMonoFont(s.fontFamily)) {
        const probe = document.createElement('span');
        probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${s.fontStyle} ${s.fontWeight} ${size}px ${s.fontFamily};font-variant-numeric:tabular-nums;letter-spacing:0`;
        document.body.append(probe);
        const width = t => { probe.textContent = t; return probe.getBoundingClientRect().width; };
        const digit = width('0000000000') / 10, comma = width(',,,,,,,,,,') / 10;
        probe.remove();
        if (comma > digit * 0.6) f.tabularPunct.push(label(el));
      }
    }
  }
  for (const el of document.body.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    if (!vis(el)) continue;
    if (phone && /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 4 && el.getBoundingClientRect().width > 200) f.clipped.push(label(el));
    if (s.position === 'fixed' && el.getBoundingClientRect().top > innerHeight * 0.5) f.fixed.push(label(el));
  }
  let reduced = false, active = false, keyframes = 0, hasCssTokens = false, hasDarkCss = false;
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    const walk = list => { for (const r of list) { const t = r.cssText || ''; if (t.includes('prefers-reduced-motion')) reduced = true; if (t.includes('prefers-color-scheme: dark') || t.includes('light-dark(') || /\[data-theme\s*=\s*["']?dark/i.test(r.selectorText || '')) hasDarkCss = true; if (/--[\w-]+\s*:/.test(t)) hasCssTokens = true; if (/:active/.test(r.selectorText || '')) active = true; if (r.type === 7) keyframes++; if (r.cssRules) walk(r.cssRules); } };
    walk(rules);
  }
  const defaults = {'rgb(37, 99, 235)': 'blue-600', 'rgb(59, 130, 246)': 'blue-500', 'rgb(43, 98, 227)': 'default-blue', 'rgb(29, 78, 216)': 'blue-700', 'rgb(79, 70, 229)': 'indigo-600', 'rgb(99, 102, 241)': 'indigo-500', 'rgb(124, 58, 237)': 'violet-600', 'rgb(139, 92, 246)': 'violet-500', 'rgb(16, 185, 129)': 'emerald-500', 'rgb(249, 115, 22)': 'orange-500', 'rgb(234, 88, 12)': 'orange-600'};
  const hits = new Map();
  for (const el of document.body.querySelectorAll('*')) {
    if (!vis(el)) continue;
    const cs = getComputedStyle(el);
    for (const c of [cs.backgroundColor, cs.color, cs.borderTopColor]) {
      const v = toRGBA(c);
      if (v.length < 3 || (v[3] !== undefined && v[3] < 0.9)) continue;
      for (const [k, name] of Object.entries(defaults)) {
        const d = k.match(/\d+/g).map(Number);
        if (Math.hypot(v[0] - d[0], v[1] - d[1], v[2] - d[2]) < 12) { hits.set(name, (hits.get(name) || 0) + 1); break; }
      }
    }
  }
  // On phone the first screen must show the hero visual, not only words and buttons: a product, photograph, render or
  // monumental editorial display type (>=44px, or data-seenry-hero-visual), with at least 120px of it above the fold.
  if (phone && scrollY < 10) {
    const fold = innerHeight, media = [...document.querySelectorAll('img, picture, video, canvas, svg, [data-seenry-hero-visual], [role=img]')]
      .concat([...document.querySelectorAll('section, header, div, figure')].filter(el => /url\(/.test(getComputedStyle(el).backgroundImage)));
    const shown = media.some(el => { if (!vis(el)) return false; const r = el.getBoundingClientRect(); const big = el.hasAttribute('data-seenry-hero-visual') || (r.width >= 160 && r.height >= 120); return big && r.top < fold - 120 && r.bottom > 0 && !el.closest('nav, header nav, [aria-label*=logo i], .logo, [data-wordmark]'); });
    const h1El = [...document.querySelectorAll('h1')].find(vis);
    const typographicHero = !software && (explicitMonoscale || (h1El && parseFloat(getComputedStyle(h1El).fontSize) >= 44 && h1El.getBoundingClientRect().top < fold - 120));
    if (!shown && !typographicHero) f.phoneHero.push('no product, image or marked hero visual in the first 844px');
  }
  // Visuals: a page that shows the same chart or image twice reads as padding; a quiet page is led by imagery.
  if (!phone && studio) {
    const big = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width >= 200 && r.height >= 120 && cs.visibility !== 'hidden' && +cs.opacity > 0 && cs.display !== 'none'; };
    const inDevice = el => !!el.closest('.device-screen, .laptop-screen, [data-seenry-screen]');
    const seen = new Map(), dup = [];
    for (const el of document.querySelectorAll('svg, img, canvas, picture')) {
      if (!big(el) || el.closest('nav, header nav, footer') || (el.tagName === 'IMG' && el.closest('picture'))) continue;
      let key = '';
      if (el.tagName === 'svg') { const ps = [...el.querySelectorAll('path, rect, circle, line, polyline, polygon')]; if (ps.length < 3) continue; key = 'svg:' + (el.parentElement?.className || el.getAttribute('class') || '') + ':' + ps.length + ':' + ps.map(x => x.tagName).join(''); if (!String(el.parentElement?.className || el.getAttribute('class') || '').trim()) key += ':' + ps.slice(0, 4).map(x => (x.getAttribute('d') || '').slice(0, 12)).join('|'); }
      else if (el.tagName === 'IMG' && !isGround(el)) key = 'img:' + (el.currentSrc || el.src).split('?')[0];
      else continue;
      const y = Math.round(el.getBoundingClientRect().top + scrollY);
      if (seen.has(key) && Math.abs(seen.get(key) - y) > innerHeight * 0.6) dup.push(el.tagName.toLowerCase() + (el.getAttribute('aria-label') ? ` "${el.getAttribute('aria-label').slice(0, 30)}"` : '')); else if (!seen.has(key)) seen.set(key, y);
    }
    // A section that repeats a whole composition (same structure of a chart block) counts too.
    const blocks = new Map();
    for (const el of document.querySelectorAll('figure, [class*=chart], [class*=diagram], [class*=split], [class*=sankey], [class*=flow]')) {
      if (!big(el) || el.parentElement?.closest('figure, [class*=chart], [class*=diagram]')) continue;
      const sig = el.className + ':' + el.querySelectorAll('*').length + ':' + (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (blocks.has(sig)) dup.push(`block .${String(el.className).split(' ')[0]}`); else blocks.set(sig, 1);
    }
    if (dup.length) f.repeatedVisual.push(dup.slice(0, 4).join(', '));
    // Real material: a page built only from type, rules and circles reads as a sketch. It needs photographs, video or
    // the product's own interface (an HTML product stage marked data-seenry-product) at real size, at least twice.
    const realSize = (el, w, h) => { const r = el.getBoundingClientRect(); return r.width >= w && r.height >= h && getComputedStyle(el).visibility !== 'hidden'; };
    const material = [...document.querySelectorAll('img, picture, video')].filter(el => realSize(el, 480, 300) && !(el.tagName === 'IMG' && el.closest('picture')) && !el.closest('nav, footer'))
      .concat([...document.querySelectorAll('section, div, figure')].filter(el => realSize(el, 480, 300) && /url\(/.test(getComputedStyle(el).backgroundImage)))
      .concat([...document.querySelectorAll('[data-seenry-product]')].filter(el => realSize(el, 560, 340)));
    const momentsOf = new Set(material.map(el => Math.round((el.getBoundingClientRect().top + scrollY) / (innerHeight * 0.8))));
    const stages = [...document.querySelectorAll('[data-seenry-product]')].filter(el => realSize(el, 560, 340)).length;
    const h1Top = [...document.querySelectorAll('h1')].find(vis);
    const h1Px = h1Top ? parseFloat(getComputedStyle(h1Top).fontSize) : 0;
    const bodyPx = parseFloat(getComputedStyle(document.body).fontSize) || 16;
    const typographicStudio = !software && (explicitMonoscale || (h1Px >= 88 && h1Px / bodyPx >= 4.5));
    if (software && !stages) f.noMaterial.push('software page with no product interface at real size: borrowed art, prints or stock photos never stand in for the product (build its real UI on a stage and mark it data-seenry-product)');
    if (!typographicStudio && momentsOf.size < 2) f.noMaterial.push(`${momentsOf.size} moment(s) of photography, video or product interface at real size (480×300 or larger; mark an HTML product stage with data-seenry-product)`);
    // One visual idea used three or more times (the same step circles, chips or mini-diagram in hero, band and footer).
    const secOf = el => el.closest('section, header, footer, main > *');
    const motif = new Map();
    for (const el of document.querySelectorAll('body [class], [data-seenry-device]')) {
      if (el.closest('nav, button, a, label, form, table, [role=tablist]') || el.matches('button, a, input, li, h1, h2, h3, h4, p')) continue;
      const r = el.getBoundingClientRect(), dev = !!el.dataset.seenryDevice; if (r.height < 32 || r.width < 120 || (!dev && el.children.length < 3)) continue;
      if (!dev && (el.querySelector('h1, h2, h3, p, button, a') || (el.textContent || '').trim().split(/\s+/).length > 14)) continue;
      const cls = el.dataset.seenryDevice ? 'device ' + el.dataset.seenryDevice : String(el.className.baseVal ?? el.className).split(/\s+/)[0]; const sec = secOf(el); if (!cls || !sec) continue;
      if (!motif.has(cls)) motif.set(cls, new Set()); motif.get(cls).add(sec);
    }
    for (const [cls, secs] of motif) if (secs.size >= 3) f.repeatedMotif.push(`.${cls} in ${secs.size} sections`);
    if (quiet) {
      const imagery = [...document.querySelectorAll('img, picture, video, canvas')].filter(el => big(el) && !inDevice(el) && !el.closest('nav, footer, [data-wordmark]'))
        .concat([...document.querySelectorAll('section, div, figure')].filter(el => big(el) && /url\(/.test(getComputedStyle(el).backgroundImage) && !inDevice(el)));
      const area = el => { const r = el.getBoundingClientRect(); const top = Math.max(0, r.top + scrollY), bottom = Math.min(innerHeight, r.bottom + scrollY); return Math.max(0, bottom - top) * r.width; };
      const heroArea = imagery.reduce((a, el) => a + area(el), 0);
      if (heroArea < innerWidth * innerHeight * 0.22) f.heroNoImage.push(`${Math.round(heroArea / (innerWidth * innerHeight) * 100)}% of the first screen is photograph, painting or a rendered scene (a quiet page leads with imagery: about a quarter or more; a phone screenshot does not count)`);
      const moments = new Set(imagery.map(el => Math.round((el.getBoundingClientRect().top + scrollY) / (innerHeight * 0.8))));
      if (moments.size < 3) f.fewImages.push(`${moments.size} image moment(s) down the page (a quiet page needs the hero and at least two more)`);
      const bands = [...document.querySelectorAll('section, header, footer, main > *, div')].filter(el => { const r = el.getBoundingClientRect(); if (r.width < innerWidth * 0.6 || r.height < 280) return false; const c = toRGBA(getComputedStyle(el).backgroundColor); if (c[3] < 0.9) return false; const mx = Math.max(...c.slice(0, 3)) / 255, mn = Math.min(...c.slice(0, 3)) / 255, l = (mx + mn) / 2, d = mx - mn; const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0; return sat > 0.35 && l > 0.12 && l < 0.85; });
      if (bands.length) f.brandBand.push(`${bands.length} full-width band(s) of saturated brand color`);
    }
  }
  // Cliché palettes the skill lists as generated (anti-slop): judged from the large painted surfaces.
  if (!phone && studio) {
    const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
    const kinds = new Set();
    for (const el of document.querySelectorAll('body, section, header, footer, main > *, div')) {
      const r = el.getBoundingClientRect(); if (r.width < innerWidth * 0.5 || r.height < 160) continue;
      const c = toRGBA(getComputedStyle(el).backgroundColor); if (c[3] < 0.9) continue;
      const [h, sat, l] = hsl(c);
      if (l > 0.88 && sat > 0.25 && h >= 30 && h <= 55) kinds.add('cream');
      if (l < 0.32 && sat > 0.2 && h >= 120 && h <= 200) kinds.add('forest');
      if (l > 0.35 && l < 0.6 && sat > 0.45 && h >= 8 && h <= 28) kinds.add('terracotta');
      if (l < 0.3 && sat > 0.2 && h >= 280 && h <= 335) kinds.add('plum');
      if (l > 0.75 && sat > 0.5 && h >= 15 && h <= 35) kinds.add('peach');
    }
    const accents = [...document.querySelectorAll('a, button, h1, h2, em, strong, span')].slice(0, 400).map(el => hsl(toRGBA(getComputedStyle(el).color))).filter(([h, sat, l]) => sat > 0.45 && l > 0.3 && l < 0.6);
    if (accents.some(([h]) => h >= 8 && h <= 28)) kinds.add('terracotta-accent');
    const fills = [...document.querySelectorAll('a, button, [class*=btn], mark, [class*=chip]')].slice(0, 200).map(el => hsl(toRGBA(getComputedStyle(el).backgroundColor))).filter(([h, sat, l]) => sat > 0.5 && l > 0.4 && l < 0.7);
    if ([...accents, ...fills].some(([h]) => h >= 38 && h <= 52)) kinds.add('mustard');
    const combos = [['cream', 'terracotta'], ['cream', 'terracotta-accent'], ['forest', 'cream'], ['forest', 'mustard'], ['plum', 'peach']].filter(c => c.every(k => kinds.has(k)));
    if (combos.length) f.clichePalette.push(combos.map(c => c.join(' + ')).join(', '));
  }
  // Token drift: a system shows as few distinct values. Count what the page renders, not what the source says.
  if (!phone && !tablet && studio) {
    const sizes = new Set(), off = new Set(), durs = new Set(), radii = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el)) continue;
      const c = getComputedStyle(el);
      if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) sizes.add(Math.round(parseFloat(c.fontSize)));
      for (const k of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap']) { const v = Math.round(parseFloat(c[k]) || 0); if (v >= 4 && v <= 240 && v % 4 !== 0) off.add(v); }
      const r = Math.round(parseFloat(c.borderTopLeftRadius) || 0); if (r > 0 && r < 500) radii.add(r);
      for (const d of `${c.transitionDuration},${c.animationDuration}`.split(',')) { const ms = Math.round(parseFloat(d) * (/ms/.test(d) ? 1 : 1000)); if (ms > 0) durs.add(ms); }
    }
    const notes = [];
    if (sizes.size > 9) notes.push(`${sizes.size} font sizes (${[...sizes].sort((a, b) => a - b).join(' ')}; a scale has 6 to 9)`);
    if (off.size > 2) notes.push(`${off.size} padding or gap values off the 4px scale (${[...off].sort((a, b) => a - b).slice(0, 10).join(' ')})`);
    if (durs.size > 7) notes.push(`${durs.size} motion durations (${[...durs].sort((a, b) => a - b).join(' ')}ms; use the six motion tokens)`);
    if (radii.size > 4) notes.push(`${radii.size} corner radii (${[...radii].sort((a, b) => a - b).join(' ')})`);
    if (notes.length) f.tokenDrift.push(notes.join('; '));
  }
  // Studio pages: editing limits and typographic range. Scroll scenes and drawn layers are no longer required;
  // forcing them produced pinned empty bands and crude diagrams on every page.
  if (studio && !phone) {
    const timelines = document.getAnimations().filter(a => a.timeline && !(a.timeline instanceof DocumentTimeline)).length;
    const triggers = window.ScrollTrigger?.getAll?.().length || 0;
    const pinned = [...document.querySelectorAll('*')].filter(el => getComputedStyle(el).position === 'sticky' && el.parentElement && el.parentElement.getBoundingClientRect().height > innerHeight * 1.5 && el.getBoundingClientRect().height > innerHeight * 0.5).length;
    // A scene is a section where something large transforms with scroll (framing, mask, drawing) or a held stage;
    // filter and opacity shifts alone do not count.
    const scenes = new Set();
    const host = el => el && (el.closest('section, header, footer, main > *') || el);
    for (const a of document.getAnimations()) {
      if (!a.timeline || a.timeline instanceof DocumentTimeline || !a.effect?.target) continue;
      const kf = a.effect.getKeyframes?.() || [], r = a.effect.target.getBoundingClientRect?.();
      const strong = kf.some(k => k.transform || k.clipPath || k['clip-path'] || k.strokeDashoffset || k.maskPosition || k.maskSize || k.translate || k.scale);
      if (strong && (r && r.width * r.height >= innerWidth * innerHeight * 0.12 || a.effect.target instanceof SVGElement)) scenes.add(host(a.effect.target));
    }
    for (const t of window.ScrollTrigger?.getAll?.() || []) if (t.pin || t.vars?.scrub) scenes.add(host(t.trigger || t.pin));
    for (const el of document.querySelectorAll('*')) if (getComputedStyle(el).position === 'sticky' && el.parentElement && el.parentElement.getBoundingClientRect().height > innerHeight * 1.5 && el.getBoundingClientRect().height > innerHeight * 0.5) scenes.add(host(el));
    const drawn = [...document.querySelectorAll('svg')].filter(sv => { const r = sv.getBoundingClientRect(); return r.width >= 120 && r.height >= 80 && sv.querySelector('path,line,polyline,circle,rect') && !sv.closest('nav,button,a,[data-wordmark]'); }).length;
    // Studio editing: one message on the first screen, a page that says it once, captions of one short line.
    const wordsIn = t => t.trim().split(/\s+/).filter(Boolean).length;
    const copy = [...document.querySelectorAll('body *')].filter(el => vis(el) && !el.closest('nav,footer,script,style,[aria-hidden=true]')).map(el => ({el, t: ownText(el)})).filter(x => x.t);
    const heroWords = copy.filter(x => { const r = x.el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && !(h => h && !h.parentElement.closest('main,article,section,aside'))(x.el.closest('header')); }).reduce((a, x) => a + wordsIn(x.t), 0);
    const pageWords = copy.reduce((a, x) => a + wordsIn(x.t), 0);
    if (heroWords > 110) f.denseHero.push(`${heroWords} words in the first screen (target 12–55 marketing copy, <=110 with live staged UI)`);
    // v5.0: removed the 700-word total page cap (punished thorough real production content).
    for (const p of document.querySelectorAll('p')) {
      if (!vis(p) || p.closest('article,blockquote,[data-transcript]')) continue;
      if (wordsIn(p.textContent) > 95) f.tooMuchCopy.push(`${wordsIn(p.textContent)} words in a single paragraph: ${p.textContent.trim().slice(0, 50)}`);
    }
    for (const c of document.querySelectorAll('figcaption, [class*=caption i]')) if (vis(c) && wordsIn(c.textContent) > 18) f.heavyCaption.push(`${wordsIn(c.textContent)} words: ${c.textContent.trim().slice(0, 50)}`);
    // Typographic range below the first screen: allow disciplined Swiss/editorial systems (3-4 clean sizes or explicit
    // monoscale) and only flag genuinely flat unhierarchized walls where every section below the fold uses one size.
    const below = els.filter(el => el.getBoundingClientRect().top + scrollY > innerHeight && !el.closest('nav,footer,button,a,label,table,[role=tablist]'));
    const belowPx = below.map(el => parseFloat(getComputedStyle(el).fontSize)).filter(v => v >= 10.5);
    const sizes = new Set(belowPx.map(v => Math.round(v / 2) * 2));
    const sectionsBelow = [...document.querySelectorAll('section, main > *')].filter(sc => sc.getBoundingClientRect().top + scrollY > innerHeight && sc.getBoundingClientRect().height > 300);
    const flatSections = sectionsBelow.filter(sc => { const own = below.filter(el => sc.contains(el)); const lv = new Set(own.map(el => Math.round(parseFloat(getComputedStyle(el).fontSize) / 4) * 4)); return own.length >= 4 && lv.size < 2; }).length;
    const rangeRatio = belowPx.length >= 2 ? Math.max(...belowPx) / Math.max(1, Math.min(...belowPx)) : 2;
    if (!explicitMonoscale && sectionsBelow.length >= 2 && (sizes.size < 2 || rangeRatio < 1.35 || (sectionsBelow.length >= 3 && flatSections / sectionsBelow.length > 0.6))) f.typeFlat.push(`${sizes.size} text sizes below the first screen (${rangeRatio.toFixed(2)}× range); ${flatSections} of ${sectionsBelow.length} sections have no type hierarchy`);
  }
  // Second-generation tells: the house look generated pages converge on once the classic tells are banned.
  {
    const lumOf = c => { const [r, g, b] = toRGBA(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    let twoTone = 0;
    for (const h of headings) {
      if (parseFloat(getComputedStyle(h).fontSize) < 24) continue;
      const base = lumOf(getComputedStyle(h).color);
      const muted = [...h.querySelectorAll('span,em,small')].some(sp => sp.textContent.trim().split(/\s+/).length >= 2 && Math.abs(lumOf(getComputedStyle(sp).color) - base) > 40);
      if (muted) { twoTone++; if (twoTone > 1) f.twoToneHead.push(label(h)); }
    }
    const mono = els.filter(el => {
      const st = getComputedStyle(el), sz = parseFloat(st.fontSize), tx = ownText(el);
      return isMonoFont(st.fontFamily) && !el.closest('pre,code,kbd,samp,table,[role=table],[data-seenry-device]') && tx.length > 2 && !isArchivalMonoMeta(el, st, tx, sz, !!el.closest('[data-seenry-product]'), false);
    });
    if (mono.length > 6) f.monoGarnish.push(`${mono.length} non-archival monospace text elements outside code and tables (${mono.slice(0, 3).map(label).join(', ')})`);
    if (!phone) {
      let split = 0;
      for (const h of document.querySelectorAll('section h2, main > * h2')) {
        if (!vis(h)) continue;
        const hr = h.getBoundingClientRect(), sec = h.closest('section, main > *');
        const note = [...sec.querySelectorAll('p')].find(p => { if (!vis(p) || p.contains(h)) return false; const r = p.getBoundingClientRect(); return r.left > hr.right + 24 && Math.abs(r.top - hr.top) < Math.max(80, hr.height) && parseFloat(getComputedStyle(p).fontSize) < parseFloat(getComputedStyle(h).fontSize) / 1.6; });
        if (note) split++;
      }
      if (split >= 3) f.splitHeader.push(`${split} sections open with the same header (title left, small note right)`);
    }
    for (const el of document.querySelectorAll('span,div,figure,i,li')) {
      const bx = el.getBoundingClientRect(); if (!bx.width || getComputedStyle(el).visibility === 'hidden' || el.closest('svg')) continue;
      const t = el.textContent.trim(), r = el.getBoundingClientRect(), st = getComputedStyle(el);
      if (/^[A-Z]{1,2}$/.test(t) && r.width >= 16 && r.width <= 64 && Math.abs(r.width - r.height) < 4 && (parseFloat(st.borderTopLeftRadius) >= r.width / 2 - 1 || st.borderTopLeftRadius.includes('%'))) f.initialsAvatar.push(label(el));
    }
  }
  const devices = {};
  for (const el of document.querySelectorAll('[data-seenry-device]')) if (vis(el) && el.getBoundingClientRect().height < 40) devices[el.dataset.seenryDevice] = (devices[el.dataset.seenryDevice] || 0) + 1;
  for (const [name, n] of Object.entries(devices)) if (n < 3) f.deviceOnce.push(`${name} used ${n}×`);
  for (const [name, n] of hits) if (n >= 3) f.defaultColor.push(`Tailwind ${name} used on ${n} elements; derive the accent from the brand and correct it in OKLCH`);
  // Colored status dots are allowed natively inside status cells, badges, role=status, and status lists (v5.0: drop secret data-seenry-dot requirement).
  const STATUS_WORD_RE = /\b(active|online|live|offline|idle|synced|ready|pending|approved|rejected|flagged|cleared|draft|paused|healthy|degraded|error|failed|warning|open|closed|done|complete|running|queued|verified|in stock|available|shipped|processing|paid|overdue|due|scheduled)\b/i;
  const dotLike = (st, w, h) => w > 0 && w <= 12 && h > 0 && h <= 12 && (parseFloat(st.borderTopLeftRadius) >= Math.min(w, h) / 2 - 0.5 || st.borderTopLeftRadius.includes('%'))
    && toRGBA(st.backgroundColor)[3] > 0.5;
  for (const el of document.body.querySelectorAll('*')) {
    if (!vis(el) || el.closest('[data-seenry-dot],[data-seenry-device],[data-seenry-product],[role="status"],td,th,[class*="status" i],[class*="badge" i],[class*="legend" i],[class*="leg" i],figure,[role="img"]')) continue;
    const text = (el.textContent || '').trim();
    if (text.length < 2) continue;
    if (el.closest('li,tr,[role="row"]') && STATUS_WORD_RE.test(text)) continue;
    if (STATUS_WORD_RE.test(text) && text.length <= 36) continue;
    const b = getComputedStyle(el, '::before');
    if (b.content && b.content !== 'none' && dotLike(b, parseFloat(b.width), parseFloat(b.height))) { f.dotText.push(label(el)); continue; }
    const c = el.firstElementChild;
    if (c && !(c.textContent || '').trim() && !c.querySelector('img,svg') && c.tagName !== 'IMG' && c.tagName !== 'svg') {
      const r = c.getBoundingClientRect();
      if (dotLike(getComputedStyle(c), r.width, r.height)) f.dotText.push(label(el));
    }
  }
  // "Many" drawn as a cloud of tiny chips or domains, and production notes left on the page.
  for (const el of document.body.querySelectorAll('*')) {
    if (!vis(el) || el.closest('nav,footer,table,form,select,[role=listbox],[role=menu],[role=tablist]')) continue;
    const kids = [...el.children].filter(k => vis(k) && (k.textContent || '').trim().length > 0 && (k.textContent || '').trim().length < 32);
    const chips = kids.filter(k => { const r = k.getBoundingClientRect(), st = getComputedStyle(k);
      return r.height <= 40 && r.width <= 260 && (parseFloat(st.borderTopWidth) > 0 || toRGBA(st.backgroundColor)[3] > 0.05); });
    if (chips.length >= 12) f.tokenCloud.push(`${chips.length} small chips in ${label(el)}`);
  }
  // Separation by lines: allow intentional 1px architectural hairline grids (RXK, Spiral, Vercel: crisp <=1.25px rules,
  // sharp <=4px corners, zero drop shadows). Still catch heavy/mixed divider clutter over rounded or shadowed cards.
  { let rules = 0, messyRules = 0, pageDropShadows = 0; const lim = innerHeight * 2;
    const lineW = (st, side) => st[`border${side}Style`] !== 'none' && toRGBA(st[`border${side}Color`])[3] > 0.04 ? parseFloat(st[`border${side}Width`]) : 0;
    for (const el of document.body.querySelectorAll('*')) {
      if (!vis(el) || el.closest('table,[role=grid],[role=table],input,textarea,select,button')) continue;
      const st = getComputedStyle(el);
      if (st.boxShadow !== 'none' && !/^inset\s+0px\s+0px\s+0px\s+1px/.test(st.boxShadow)) pageDropShadows++;
      const r = el.getBoundingClientRect(); if (r.top > lim || r.width < 120) continue;
      const topW = lineW(st, 'Top'), botW = lineW(st, 'Bottom');
      const insetLine = /inset[^,]*0px -?1px 0px|0px -?1px 0px [^,]*inset/.test(st.boxShadow);
      if (el.tagName === 'HR' || topW >= 0.5 || botW >= 0.5 || insetLine) {
        rules++;
        const rad = parseFloat(st.borderTopLeftRadius) || 0;
        const architectural = !el.closest('[data-seenry-grid],[data-hairline-grid]')
          ? (Math.max(topW, botW) <= 1.25 && rad <= 4 && st.boxShadow === 'none')
          : true;
        if (!architectural) messyRules++;
      }
    }
    if (rules > 10 && (messyRules >= 4 || pageDropShadows > 0)) f.dividers.push(`${rules} divider lines in the first two screens (${messyRules} heavy/rounded or combined with drop shadows)`); }
  // Typed symbols standing in for icons or a logo: arrows, stars, sparkles, check marks or emoji as text.
  { const GLYPH = /[\u2190-\u21FF\u2794\u2799-\u27BF\u2713-\u2717\u2605\u2606\u2726-\u274B\u2B50\u2728]|\p{Extended_Pictographic}/u;
    const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('');
    for (const el of document.body.querySelectorAll('a,button,[role=button],[role=link]')) {
      if (!vis(el)) continue;
      const t = ownText(el) + [...el.querySelectorAll(':scope > span, :scope > i')].filter(c => !c.querySelector('svg,img')).map(c => c.textContent).join('');
      if (GLYPH.test(t)) f.glyphIcon.push(`"${el.textContent.trim().slice(0, 40)}"`);
    }
    // Asterisks, sparkles, stars and bursts are the default AI brand mark, typed or drawn: anywhere in a logo, as
    // an SVG named like one, or scattered as standalone decoration.
    const STAR = /[*\u2726-\u274B\u2605\u2606\u2728\u2731\u2042\u204E\u2051\u2055]/u, STAR_NAME = /star|spark|asterisk|burst|twinkle/i;
    const logos = [...document.querySelectorAll('header a, header [class*=logo i], nav a:first-child, [class*=logo i], [class*=brand i], [class*=wordmark i], footer [class*=logo i], footer [class*=brand i]')].filter(vis);
    for (const logo of new Set(logos)) {
      if (logo.textContent.trim().length > 40) continue;
      const svgStar = [...logo.querySelectorAll('svg, svg *, img')].some(n => STAR_NAME.test([n.getAttribute('class'), n.id, n.getAttribute('aria-label'), n.getAttribute('alt'), n.getAttribute('src'), n.querySelector?.('title')?.textContent].join(' ')));
      if (STAR.test(logo.textContent) || GLYPH.test(logo.textContent) || svgStar) { f.glyphIcon.push(`logo "${logo.textContent.trim().slice(0, 30)}" uses an asterisk, sparkle or star as its mark`); break; }
    }
    for (const el of document.body.querySelectorAll('span,div,i,b,em,p')) {
      if (!vis(el) || el.children.length || el.closest('a,button,code,pre,label,sup,[aria-hidden=false]')) continue;
      const t = el.textContent.trim();
      if (t.length && t.length <= 2 && (/^[\u2726-\u274B\u2605\u2606\u2728\u2731\u2042\u204E]+$/u.test(t) || /^\*$/.test(t) && !el.closest('form,fieldset,[class*=required i]'))) { f.glyphIcon.push(`decorative "${t}" in ${label(el.parentElement || el)}`); }
    } }
  // A short decorative rule or a literal dash leading a label ("— A notebook that thinks with you").
  for (const el of document.body.querySelectorAll('*')) {
    if (!vis(el) || el.children.length) continue;
    const r = el.getBoundingClientRect(), st = getComputedStyle(el);
    const bar = r.width >= 8 && r.width <= 48 && r.height > 0 && r.height <= 3 && !el.textContent.trim() && (toRGBA(st.backgroundColor)[3] > 0.1 || parseFloat(st.borderTopWidth) > 0);
    // Chart legends draw a line swatch before each series name; that is information, not decoration.
    const legend = el.closest('[class*=legend i],[aria-label*=legend i],[role=img],figure,svg') || /legend/i.test(el.parentElement?.className || '');
    // A line between two boxes is a connector in a diagram, not a dash in front of a label.
    const boxed = n => { if (!n) return false; const q = n.getBoundingClientRect(), c = getComputedStyle(n); return q.height >= 32 && (toRGBA(c.backgroundColor)[3] > 0.1 || c.boxShadow !== 'none' || parseFloat(c.borderTopWidth) > 0); };
    const connector = bar && boxed(el.previousElementSibling) && boxed(el.nextElementSibling);
    if (bar && !legend && !connector) { const next = el.nextSibling && (el.nextSibling.textContent || '').trim(); if (next) f.dashLabel.push(`rule before "${next.slice(0, 40)}"`); }
    else if (/^\s*[—–]\s+\S/.test(el.textContent) && el.textContent.trim().length < 70) f.dashLabel.push(`"${el.textContent.trim().slice(0, 40)}"`);
  }
  for (const el of document.body.querySelectorAll('p,span,div,small,a,li,h1,h2,h3,h4,h5,h6')) {
    if (!vis(el) || !el.textContent.trim() || el.textContent.trim().length > 70) continue;
    const b = getComputedStyle(el, '::before');
    if (b.content && b.content !== 'none' && /^["']?["']?$/.test(b.content.replace(/\s/g, '')) && parseFloat(b.width) >= 8 && parseFloat(b.width) <= 48 && parseFloat(b.height) <= 3 && toRGBA(b.backgroundColor)[3] > 0.1) f.dashLabel.push(`::before rule on "${el.textContent.trim().slice(0, 40)}"`);
  }
  // A one-sided border on a rounded box bends up at the corners (the "smile" under a selected tab or link). Draw
  // indicators as their own straight element instead.
  { const sides = ['Top', 'Right', 'Bottom', 'Left'], corners = {Top: ['TopLeft', 'TopRight'], Bottom: ['BottomLeft', 'BottomRight'], Left: ['TopLeft', 'BottomLeft'], Right: ['TopRight', 'BottomRight']};
    for (const el of document.body.querySelectorAll('*')) {
      if (!vis(el)) continue;
      const st = getComputedStyle(el);
      const width = k => st[`border${k}Style`] !== 'none' && toRGBA(st[`border${k}Color`])[3] > 0.04 ? parseFloat(st[`border${k}Width`]) : 0;
      const w = Object.fromEntries(sides.map(k => [k, width(k)]));
      const drawn = sides.filter(k => w[k] >= 1);
      // One side drawn alone, or one side clearly heavier than a hairline frame (a 3px left edge on a 1px card).
      const side = drawn.length === 1 ? drawn[0] : sides.find(k => w[k] >= 2 && sides.every(o => o === k || w[k] >= 2 * w[o]));
      // The same edge drawn as a hard inset shadow (inset 0 3px 0 accent) is the same tell.
      const insetEdge = (st.boxShadow || '').split(/,(?![^(]*\))/).some(sh => {
        if (!/inset/.test(sh) || /rgba?\([^)]*,\s*0\)/.test(sh)) return false;
        const [x = 0, y = 0, blur = 0] = (sh.replace(/rgba?\([^)]*\)|#[0-9a-f]+/gi, '').match(/-?[\d.]+px/g) || []).map(parseFloat);
        return blur === 0 && ((x === 0 && Math.abs(y) >= 2) || (y === 0 && Math.abs(x) >= 2));
      });
      if (insetEdge) { f.curvedUnderline.push(label(el)); continue; }
      if (!side) continue;
      const rail = (side === 'Left' || side === 'Right') && w[side] >= 2 && parseFloat(st[`padding${side}`]) >= 8;
      if (rail || corners[side].some(c => parseFloat(st[`border${c}Radius`]) >= 1)) f.curvedUnderline.push(label(el));
    } }
  // Washed palettes: large panels filled with pale tints in a hue (mint, lavender, peach) instead of neutral surfaces
  // and one committed brand color.
  { const oklch = c => { const [r, g, b] = toRGBA(c).slice(0, 3).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
      const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
      return {L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360}; };
    const panels = [];
    for (const el of document.body.querySelectorAll('section,div,article,aside,li')) {
      if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < innerWidth * 0.25 || r.height < 160) continue;
      const bg = getComputedStyle(el).backgroundColor, a = toRGBA(bg)[3]; if (!(a === undefined || a > 0.9)) continue;
      const c = oklch(bg); if (c.L > 0.88 && c.C > 0.018 && c.C < 0.11) panels.push({el, h: Math.round(c.H / 30)});
    }
    const outer = panels.filter(p => !panels.some(q => q !== p && q.el.contains(p.el)));
    const hues = new Set(outer.map(p => p.h));
    if (outer.length >= 3 && hues.size >= 2) f.washed.push(`${outer.length} pale tinted panels in ${hues.size} hues, for example ${label(outer[0].el)}`); }
  // Too much text: marketing and app screens are scanned, not read. Long paragraphs outside an article and a first
  // screen crowded with words both read as unfinished copy.
  { const words = t => (t.match(/[\p{L}\p{N}'’-]+/gu) || []).length;
    for (const p of document.body.querySelectorAll('p,li')) {
      if (!vis(p) || p.closest('article,[class*=prose i],[class*=legal i],[class*=terms i],[class*=privacy i],footer,details,dialog')) continue;
      const n = words(p.innerText || ''); if (n > 70) f.textWall.push(`${n} words in ${label(p)}`);
    }
    if (!phone) { let n = 0; for (const el of document.body.querySelectorAll('h1,h2,h3,p,li,a,button,span,label')) { if (!vis(el) || el.children.length) continue; const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) n += words(el.innerText || ''); }
      if (n > 110) f.textWall.push(`${n} words on the first screen`); } }
  // The same photograph shown twice on one screen (a hero image reused in the grid below it).
  // One image may return down the page as a motif: as a ground in each section, in a different crop each time. What
  // stays blocked is the picture pasted twice: two figures of one source, a figure showing the crop a ground already
  // shows, and one crop in sibling tiles. Two copies stacked on one box are a single layered image.
  { const seen = new Map();
    for (const img of document.body.querySelectorAll('img')) {
      const r = img.getBoundingClientRect(); if (!vis(img) || r.width < 120 || r.height < 90) continue;
      const src = (img.currentSrc || img.src || '').split('?')[0]; if (!src || /\.svg$|^data:image\/svg/i.test(src)) continue;
      const me = {img, r, crop: cropOf(img), ground: isGround(img)}, list = seen.get(src) || seen.set(src, []).get(src);
      if (list.some(o => Math.abs(o.r.left - r.left) < 2 && Math.abs(o.r.top - r.top) < 2 && Math.abs(o.r.width - r.width) < 2 && Math.abs(o.r.height - r.height) < 2)) continue;
      const tiles = o => { const a = img.parentElement, b = o.img.parentElement; return a && b && a !== b && a.parentElement === b.parentElement; };
      const hit = list.find(o => { const same = sameCrop(o.crop, me.crop); return (!o.ground && !me.ground) || (o.ground !== me.ground && same >= 0.6) || (tiles(o) && same >= 0.85); });
      if (hit) f.repeatedPhoto.push(`${label(img)} repeats ${label(hit.img)}${hit.ground && me.ground ? ' at the same crop in a sibling tile' : ''}`);
      list.push(me);
    } }
  // Data disclosures belong beside the figures. Flag unfinished copy and explicit
  // claims of invented proof, even when the same paragraph also labels demo data.
  const draftCopy = /\b(?:lorem ipsum|(?:placeholder|dummy) (?:text|copy|content|headline|image|logo)|replace (?:this|with your(?: own)?) (?:text|copy|content|headline|image|logo)|(?:text|copy|content|headline|image|logo) (?:goes here|to come|tbd))\b|^(?:placeholder|missing content|content missing|replace this)[.!]?$/i;
  const proof = '(?:(?:customer|client|patient|user) )?(?:testimonials?|endorsements?|reviews?|quotes?|logos?|case stud(?:y|ies)|social proof)';
  const fabricated = '(?:invented|fictional|fabricated|made[- ]up|placeholder|not real)';
  const inventedProof = new RegExp('\\b(?:' + fabricated + ' ' + proof + '|' + proof + ' (?:is|are|was|were) ' + fabricated + ')\\b', 'i');
  for (const el of document.body.querySelectorAll('p,span,small,figcaption,blockquote,li,div')) {
    if (!vis(el) || el.children.length > 2 || el.closest('footer')) continue;
    const t = (el.textContent || '').trim().replace(/\s+/g, ' ');
    if (t.length < 200 && (draftCopy.test(t) || inventedProof.test(t))) f.processNote.push(`"${t.slice(0, 60)}"`);
  }
  const controls = [...document.querySelectorAll('button,input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,a[class*=btn],a[class*=button],[role=button]')].filter(vis);
  const radii = [];
  for (const el of controls) {
    const r = el.getBoundingClientRect(), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    if (r.height < 24 || r.height > 72) continue;
    const ratio = Math.min(rad, r.height / 2) / r.height;
    if (ratio > 0.26 && ratio < 0.49) f.radiusAwkward.push(`${Math.round(rad)}px on ${Math.round(r.height)}px ${label(el)}`);
    if (ratio < 0.49 && r.height >= 34) radii.push(Math.round(rad));
  }
  const controlRadii = [...new Set(radii)].sort((a, b) => a - b);
  if (controlRadii.length > 2) f.radiusMixed.push(`controls 34–72px tall use ${controlRadii.join('/')}px; give neighbouring controls one radius`);
  const interactive = [...document.querySelectorAll('a[href],button,[role=tab],input,select,summary')].filter(vis);
  const animated = interactive.filter(el => getComputedStyle(el).transitionDuration.split(',').some(d => parseFloat(d) > 0));
  const motion = {interactive: interactive.length, withTransition: animated.length, pressState: active, reducedMotion: reduced, keyframes, viewTransitions: 'startViewTransition' in document && /startViewTransition/.test([...document.scripts].map(x => x.textContent).join(''))};
  // The page itself wider than the screen: on a phone it scrolls sideways and screenshots shrink it to half width.
  f.pageOverflow = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) {
    const wide = [...document.body.querySelectorAll('*')].filter(el => { const r = el.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !el.closest('[aria-hidden="true"]') && getComputedStyle(el).position !== 'fixed'; });
    const outer = wide.filter(el => !wide.includes(el.parentElement));
    f.pageOverflow.push(...(outer.length ? outer : wide).slice(0, 4).map(el => `${label(el)} reaches ${Math.round(el.getBoundingClientRect().right)}px of ${innerWidth}px`));
    if (!f.pageOverflow.length) f.pageOverflow.push(`page is ${document.documentElement.scrollWidth}px wide at ${innerWidth}px`);
  } else {
    // The page hides horizontal scroll, but content still runs past the screen edge and is cut off. An element clipped
    // by its own scroller or carousel is intentional; only report what nothing but the page itself would clip.
    const cut = [...document.body.querySelectorAll('*')].filter(el => {
      const r = el.getBoundingClientRect(); if (!r.width || r.right <= innerWidth + 2 || r.left >= innerWidth || !vis(el)) return false;
      if (getComputedStyle(el).position === 'fixed') return false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const st = getComputedStyle(a); if (st.overflowX !== 'visible' && a.getBoundingClientRect().right <= innerWidth + 2) return false; }
      return true;
    });
    const outer = cut.filter(el => !cut.includes(el.parentElement));
    f.pageOverflow.push(...outer.slice(0, 4).map(el => `${label(el)} runs to ${Math.round(el.getBoundingClientRect().right)}px of ${innerWidth}px and is cut off`));
  }
  // Check the line break itself. Action reach and title fit are measured separately.
  f.orphan = [];
  const firstScreen = el => { const r = el.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0 && vis(el); };
  for (const h of [...document.querySelectorAll('h1,h2')].filter(firstScreen).slice(0, 3)) {
    const words = [], walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) for (const m of n.textContent.matchAll(/\S+/g)) {
      const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
      const r = range.getBoundingClientRect(); if (r.width) words.push({text: m[0], top: Math.round(r.top)});
    }
    const lines = [...new Set(words.map(w => w.top))].sort((a, b) => a - b);
    if (lines.length > 1 && words.filter(w => Math.abs(w.top - lines.at(-1)) < 4).length === 1) f.orphan.push(`${label(h)}: "${words.at(-1).text}" alone on the last line (rebalance with text-wrap: balance or a deliberate break)`);
  }
  return {findings: f, weights: [...weights].sort(), motion, hasCssTokens, hasDarkCss};
}

// Letters cut by their own box: a line-reveal mask (overflow hidden) on a headline set tighter than its glyphs slices
// descenders and accents (the tail of a g, the top of an É). Compares each text run's glyph box with the clipping box.
async function clippedText(page) {
  return page.evaluate(() => {
    const clipper = el => { for (let e = el, k = 0; e && k < 4; e = e.parentElement, k++) { const c = getComputedStyle(e); if (/hidden|clip/.test(c.overflowX + c.overflowY) || c.clipPath !== 'none') return e; } return null; };
    const found = [];
    for (const t of document.querySelectorAll('h1,h2,h3,h4,p,a,span,strong,em,li,button,label')) {
      if (![...t.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      const s = getComputedStyle(t);
      if (s.webkitLineClamp !== 'none' && s.webkitLineClamp || s.textOverflow === 'ellipsis' || s.visibility === 'hidden') continue;
      const c = clipper(t); if (!c) continue;
      const r = document.createRange(); r.selectNodeContents(t);
      const ink = r.getBoundingClientRect(), box = c.getBoundingClientRect();
      if (!ink.width || !box.width || ink.bottom < 0 || ink.top > document.documentElement.scrollHeight) continue;
      const over = Math.max(box.top - ink.top, ink.bottom - box.bottom);
      if (over > 2 && over < ink.height * 0.6) found.push(`"${t.textContent.trim().slice(0, 30)}" loses ${Math.round(over)}px of its letters to ${c.tagName.toLowerCase()}${c.className ? '.' + String(c.className).split(' ')[0] : ''} (overflow ${getComputedStyle(c).overflowY}): give the mask room for descenders and accents (padding-block 0.15em with a matching negative margin, or line-height of at least 1.1), or drop the mask once the line has entered`);
    }
    return found.slice(0, 6);
  });
}

// Type set on a photograph or painting: hide the glyphs, sample the pixels behind each text block and compare the text
// color with the busiest tenth of them. Scrims, shades and text shadows stay in the sample. Runs one viewport at a time
// down the whole page, since images behind type in the middle of a page fail as often as the hero.
async function textOverImage(page) {
  const found = [], done = new Set();
  const total = await page.evaluate(() => document.documentElement.scrollHeight), step = await page.evaluate(() => innerHeight);
  for (let y = 0; y < total && done.size < 40; y += step) {
    await page.evaluate(top => scrollTo(0, top), y);
    await page.waitForTimeout(120);
    for (const x of await textOverImageView(page, done)) found.push(x);
  }
  await page.evaluate(() => scrollTo(0, 0));
  return found;
}

async function textOverImageView(page, done) {
  const blocks = (await page.evaluate(() => {
    const imageLike = el => /^(IMG|VIDEO|CANVAS|PICTURE|svg)$/.test(el.tagName) || /url\(/.test(getComputedStyle(el).backgroundImage);
    const paint = Object.assign(document.createElement('canvas'), {width: 1, height: 1}).getContext('2d', {willReadFrequently: true});
    const out = [];
    for (const el of document.querySelectorAll('h1,h2,h3,p,a,button,span,small,time,strong')) {
      let r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      if (!r.width || !r.height || r.top >= innerHeight || r.bottom <= 0 || s.visibility === 'hidden' || +s.opacity === 0) continue;
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      if (/rgba?\(\d+, \d+, \d+, 0\)/.test(s.backgroundColor) === false && s.backgroundColor !== 'transparent') continue;
      const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const i = stack.indexOf(el);
      if (i < 0) continue;
      // The first painted layer under the text decides: an opaque card or panel between the text and a photo means the
      // text sits on the card, which the plain contrast check already measures.
      const under = stack.slice(i + 1).find(e => !el.contains(e) && (imageLike(e) || !/rgba?\(\d+, \d+, \d+, 0\)|transparent/.test(getComputedStyle(e).backgroundColor)));
      if (!under || !imageLike(under)) continue;
      // Sample only the glyphs' own box, not icons or marks inside the same element.
      const range = document.createRange(), runs = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
      range.setStartBefore(runs[0]); range.setEndAfter(runs[runs.length - 1]);
      const tr = range.getBoundingClientRect();
      if (tr.width && tr.height) r = tr;
      const size = parseFloat(s.fontSize), bold = parseInt(s.fontWeight) >= 700;
      // The computed colour can be oklch(), lab() or color(); reading its digits as RGB made white read as black.
      paint.clearRect(0, 0, 1, 1); paint.fillStyle = '#000'; paint.fillStyle = s.color; paint.fillRect(0, 0, 1, 1);
      const m = [...paint.getImageData(0, 0, 1, 1).data];
      out.push({label: (el.textContent || '').trim().slice(0, 40), rect: {x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(r.width, innerWidth - Math.max(0, r.left)), height: Math.min(r.height, innerHeight - Math.max(0, r.top))}, color: m.slice(0, 3), large: size >= 24 || (bold && size >= 18.66), size, weight: s.fontWeight});
      el.setAttribute('data-seenry-glyph', '');
    }
    const style = document.createElement('style'); style.id = 'seenry-glyph-hide';
    style.textContent = '[data-seenry-glyph]{color:transparent!important;-webkit-text-fill-color:transparent!important}';
    document.head.append(style);
    return out.slice(0, 24);
  })).filter(b => { const k = b.label + '|' + b.size; if (done.has(k)) return false; done.add(k); return true; });
  const found = [];
  for (const b of blocks) {
    if (b.rect.width < 4 || b.rect.height < 4) continue;
    const png = (await page.screenshot({clip: b.rect})).toString('base64');
    const worst = await page.evaluate(async ({png, color}) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const lum = ([r, gr, bl]) => [r, gr, bl].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, k) => s + v * [0.2126, 0.7152, 0.0722][k], 0);
      const lt = lum(color), ratios = [];
      for (let k = 0; k < d.length; k += 16) { const lb = lum([d[k], d[k + 1], d[k + 2]]); ratios.push((Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05)); }
      ratios.sort((a, b) => a - b);
      return ratios[Math.floor(ratios.length * 0.1)] || 21;
    }, {png, color: b.color});
    const need = b.large ? 3 : 4.5;
    if (worst < need) found.push(`"${b.label}" (${Math.round(b.size)}px/${b.weight}) reaches only ${worst.toFixed(1)}:1 over the busiest tenth of the image behind it (needs ${need}:1): move it onto a calm part of the image, add a scrim or shade under it, or use a heavier weight with a shadow`);
  }
  await page.evaluate(() => { document.getElementById('seenry-glyph-hide')?.remove(); document.querySelectorAll('[data-seenry-glyph]').forEach(e => e.removeAttribute('data-seenry-glyph')); });
  return found;
}

const DEFAULT_VIEWPORTS = [[1440, 900], [1024, 768], [390, 844], [320, 844]];
const heightFor = w => (w < 768 ? 844 : w <= 1024 ? 768 : w === 1280 ? 720 : 900);
const requestedWidths = flag('widths', '')
  ? flag('widths', '').split(',').map(Number).filter(Boolean).map(w => [w, heightFor(w)])
  : DEFAULT_VIEWPORTS;
// Select only screenshots from this invocation, even if --out contains older boards.
const widths = requestedWidths.map(([w]) => w);
const refWidth = args.includes('--ref-width') ? Number(flag('ref-width')) : widths.includes(1440) ? 1440 : widths[0];
if (!widths.includes(refWidth)) {
  console.error('--ref-width must be one of the widths being rendered.');
  process.exit(2);
}

const chromium = ((m) => m.chromium || m.default?.chromium)(await loadPlaywright());
let browser;
try { browser = await openBrowser({chromium}, 'chromium', {args: ['--allow-file-access-from-files']}); }
catch (e) {
  console.error(`The browser could not start, so nothing was checked: ${String(e.message || e).split('\n')[0].slice(0, 200)}. Set SEENRY_CHROME_PATH to an installed Chrome or Chromium, or run where launching a browser is allowed (a sandbox that blocks it cannot run the gate).`);
  process.exit(2);
}

async function checkTextFit(page, telemetry) {
  if (!observations) return;
  Object.assign(telemetry.layout ??= {}, await page.evaluate(measureDecisions));
  const fit = await page.evaluate(measureLargeText);
  if (fit) Object.assign(telemetry.layout ??= {}, fit);
}

const explicitThemes = flag('themes', args.includes('--dark') ? 'light,dark' : '');
const requestedThemes = explicitThemes ? explicitThemes.split(',').map(s => s.trim()).filter(Boolean) : ['light'];
const archetypeFlag = flag('archetype', '').toLowerCase();
const lineageFlag = flag('lineage', '').toLowerCase();
const appMode = args.includes('--app') || archetypeFlag === 'dashboard' || archetypeFlag === 'crm';

const report = {url, widths: {}, darkWidths: {}, hasCssTokens: false};
for (const [w, h] of requestedWidths) {
  const isPrimaryDesktop = w === 1440 || (w === requestedWidths[0][0] && w >= 1200);
  const page = await browser.newPage({viewport: {width: w, height: h}, colorScheme: 'light'});
  await page.goto(url, {waitUntil: 'networkidle'});
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(800);
  if (w === refWidth || w === 1440) await page.screenshot({path: join(out, `first-${w}.png`)});
  report.widths[w] = await page.evaluate(inspect, {phone: w < 768, tablet: w >= 768 && w < 1200, studio: args.includes('--studio'), quiet: args.includes('--quiet'), software: args.includes('--software'), app: appMode});
  report.widths[w].warnings = [];
  if (report.widths[w].hasCssTokens) report.hasCssTokens = true;
  const rawTelemetry = await page.evaluate(collectStudioTelemetry, {darkScheme: false, app: appMode, archetype: archetypeFlag, lineage: lineageFlag});
  const {_diagnostics: diag, ...cleanTelemetry} = rawTelemetry;
  report.widths[w].telemetry = cleanTelemetry;
  report.widths[w].examples = {contrastFailures: diag.contrastIssues || [], clipped: diag.clippedExamples || []};

  // Merge alpha-composited WCAG 2.1 contrast failures (catching translucent text & gradient contrast too).
  for (const ci of diag.contrastIssues || []) {
    if (!report.widths[w].findings.faint.some(existing => existing.includes(ci.slice(-24)))) {
      report.widths[w].findings.faint.push(ci);
    }
  }
  // Calibrated Studio Anti-Slop findings (evaluated once at primary desktop width, plus mobile ergonomics at <=480px).
  const resolvedArchAtWidth = (archetypeFlag || diag.archetype || 'landing').toLowerCase();
  if (w <= 480) {
    const mob = cleanTelemetry.mobile || {};
    const wf = report.widths[w].findings;
    // v7.5.0 UX_TOUCH_TARGET: enforce >=44×44px touch targets on EVERY <=480px render across ALL archetypes!
    if ((mob.touchTargetFailures || 0) >= 3 || ((mob.touchTargetFailures || 0) >= 1 && (mob.minTouchTargetPx || 44) < 36)) {
      wf.uxTouchTarget.push(`mobile ${w}px touch targets under 44×44px (${mob.touchTargetFailures} failure(s), min=${mob.minTouchTargetPx}px${diag.touchTargetFailureExamples?.length ? `: ${diag.touchTargetFailureExamples.slice(0, 3).join('; ')}` : ''})`);
    } else if ((mob.touchTargetFailures || 0) >= 1) {
      report.widths[w].warnings.push(`[UX_TOUCH_TARGET] mobile ${w}px has ${mob.touchTargetFailures} touch target(s) under 44×44px (min=${mob.minTouchTargetPx}px)`);
    }
    if (resolvedArchAtWidth === 'mobile-app') {
      const t4m = cleanTelemetry.tier4 || {};
      if (mob.mobileWebShrink) {
        const mParts = [];
        if (mob.desktopWebLeakageCount >= 1) mParts.push(`desktopWebLeakage=${mob.desktopWebLeakageCount}`);
        if (mob.touchTargetFailures >= 3) mParts.push(`touchTargetFailures=${mob.touchTargetFailures} (min=${mob.minTouchTargetPx}px)`);
        if (mob.safeAreaRespected === false) mParts.push('safeAreaRespected=false');
        if (mob.hasHorizontalOverflow390) mParts.push('horizontalOverflow390=true');
        wf.mobileWebShrink.push(`shrunk desktop web layout on mobile (${mParts.join(', ')})`);
      }
      if (t4m.tier4SpecSheetSlop) {
        wf.tier4SpecSheetSlop.push(`Tier-4 spec-sheet slop on mobile (boneVermilion=${t4m.isBoneVermilionSpecSheet}, coldJargon=${t4m.coldSpecJargonCount})`);
      }
    }
  }
  if (isPrimaryDesktop) {
    const wf = report.widths[w].findings;
    const resolvedArch = resolvedArchAtWidth;
    const isDash = appMode || resolvedArch === 'dashboard' || resolvedArch === 'crm';
    if (diag.purpleGradients.length) wf.purpleGradient.push(...diag.purpleGradients);
    else if (cleanTelemetry.color.gradientCount >= 3) wf.gradientSlop.push(`${cleanTelemetry.color.gradientCount} CSS gradients (${diag.gradientEls.slice(0, 3).join(', ')})`);
    if (diag.iconCardGridExamples.length) wf.iconCardGrid.push(...diag.iconCardGridExamples);
    else if (cleanTelemetry.layout.iconCircleCount >= 3) wf.iconCardGrid.push(`${cleanTelemetry.layout.iconCircleCount} icon-in-circle feature badges`);
    if (diag.glassCards.length >= 2 || (cleanTelemetry.surfaces.glassmorphismCount >= 2 && diag.glassCards.length >= 1)) wf.glassmorphism.push(...diag.glassCards);
    if (cleanTelemetry.surfaces.nestedCardDepth >= 2) {
      wf.nestedCards.push(...(diag.nestedCardExamples.length ? diag.nestedCardExamples : [`nested card depth ${cleanTelemetry.surfaces.nestedCardDepth}`]));
    }
    if (cleanTelemetry.surfaces.nestedCardDepth >= 2 || cleanTelemetry.surfaces.nestedBorderDepth >= 2) {
      const parts = [];
      if (cleanTelemetry.surfaces.nestedCardDepth >= 2) parts.push(`nestedCardDepth=${cleanTelemetry.surfaces.nestedCardDepth}`);
      if (cleanTelemetry.surfaces.nestedBorderDepth >= 2) parts.push(`nestedBorderDepth=${cleanTelemetry.surfaces.nestedBorderDepth}`);
      wf.cardSoupNesting.push(`${parts.join(', ')}${diag.nestedCardExamples?.length ? ` (${diag.nestedCardExamples.slice(0, 3).join('; ')})` : ''}`);
    }
    // v6.0 Tier-3 v0 / Tailwind / Tremor Anti-Template live gates (zero false positives on 0-shadow studio builds!)
    const t3 = cleanTelemetry.tier3 || {};
    if (!isDash && (t3.heroAnnouncementPillCount || 0) >= 1) {
      wf.tier3AnnouncementPill.push(...(diag.tier3AnnouncementPillExamples?.length ? diag.tier3AnnouncementPillExamples : [`${t3.heroAnnouncementPillCount} announcement pill(s) directly above hero H1`]));
    }
    if ((t3.fakeMacOsChromeCount || 0) >= 1) {
      wf.tier3FakeWindowChrome.push(...(diag.tier3FakeWindowChromeExamples?.length ? diag.tier3FakeWindowChromeExamples : [`${t3.fakeMacOsChromeCount} fake macOS traffic-light window chrome bar(s)`]));
    }
    if ((cleanTelemetry.surfaces.iconBoxCardCount || 0) >= 2 || (t3.tintedIconBoxCount || 0) >= 3) {
      wf.tier3IconBoxBento.push(`${t3.tintedIconBoxCount || 0} tinted icon box(es) across ${cleanTelemetry.surfaces.iconBoxCardCount || 0} card(s)${diag.tier3TintedIconBoxExamples?.length ? ` (${diag.tier3TintedIconBoxExamples.slice(0, 3).join('; ')})` : ''}`);
    }
    if (t3.saasPricingClone === true) {
      wf.tier3SaasPricingClone.push(...(diag.tier3PricingCloneExamples?.length ? diag.tier3PricingCloneExamples : [`SaaS pricing clone (${t3.pricingCheckmarkCount || 0} checkmarks)`]));
    }
    if ((cleanTelemetry.surfaces.maxBadgesInSingleCard || 0) >= 3 || (!isDash && (t3.badgeSoupCount || 0) >= 8)) {
      const detail = [];
      if ((cleanTelemetry.surfaces.maxBadgesInSingleCard || 0) >= 3) detail.push(`${cleanTelemetry.surfaces.maxBadgesInSingleCard} badges inside one card`);
      if (!isDash && (t3.badgeSoupCount || 0) >= 8) detail.push(`${t3.badgeSoupCount} pill/badge occurrences across page`);
      wf.tier3BadgeSoup.push(`${detail.join(', ')}${diag.tier3BadgeSoupExamples?.length ? ` (${diag.tier3BadgeSoupExamples.slice(0, 2).join('; ')})` : ''}`);
    }
    if (cleanTelemetry.typography.timidDisplayTension === true) {
      wf.timidDisplayTension.push('Check whether the page title can be found among the labels.');
    }
    if ((cleanTelemetry.surfaces.distinctStructuralRadii || 0) > 4) {
      wf.radiusSprawl.push(`${cleanTelemetry.surfaces.distinctStructuralRadii} distinct structural radii (${(cleanTelemetry.surfaces.structuralRadiiValues || []).join('px, ')}px; cap <= 3–4)`);
    }
    if ((t3.chunkyBiChartCount || 0) >= 1) {
      wf.chunkyBiChart.push(...(diag.tier3ChunkyChartExamples?.length ? diag.tier3ChunkyChartExamples : [`${t3.chunkyBiChartCount} chunky BI bar/donut chart(s)`]));
    }
    if ((t3.repeatedSolidRowActionCount || 0) >= 2) {
      wf.repeatedSolidRowAction.push(...(diag.tier3RepeatedRowActionExamples?.length ? diag.tier3RepeatedRowActionExamples : [`${t3.repeatedSolidRowActionCount} repeated solid saturated row action slab(s)`]));
    }
    if (Array.isArray(t3.llmPersonaClicheHits) && t3.llmPersonaClicheHits.length >= 1) {
      wf.llmPersonaCliche.push(`recycled LLM/DACH personas/brands: ${t3.llmPersonaClicheHits.join(', ')}`);
    }
    // v7.0 Tier-4 Otherkind Taste, Positive Art-Direction & CRM Ergonomics gates
    const t4 = cleanTelemetry.tier4 || {};
    if (t4.tier4SpecSheetSlop) {
      const parts = [];
      if (t4.isBoneVermilionSpecSheet) parts.push('unprompted #F5F4F0 bone + #E8491D vermilion');
      if (t4.hasSyntheticCanvasWithoutRealMedia) parts.push('synthetic <canvas> with 0 commissioned media');
      if (t4.coldSpecJargonCount >= 1) parts.push(`${t4.coldSpecJargonCount} cold telemetry/colophon hit(s): ${(t4.coldSpecJargonHits || []).slice(0, 3).join(', ')}`);
      wf.tier4SpecSheetSlop.push(`Tier-4 Tech-Brutalist spec-sheet slop (score=${t4.signalScore}: ${parts.join('; ')})`);
    }
    if (t4.syntheticCanvasCrutch) {
      wf.syntheticCanvasCrutch.push(`procedural <canvas> standing in for hero art on ${resolvedArch} with 0 real <img>/<video> plates`);
    }
    if (t4.artDirectionDeficit) {
      wf.artDirectionDeficit.push(`${resolvedArch} uses a procedural canvas without supporting imagery. Check whether it shows the subject (mediaPlates=${cleanTelemetry.richness?.mediaPlateCount || 0}, heroCommissionedMedia=${!!cleanTelemetry.heroHasCommissionedMedia}, artRichness=${t4.artDirectionRichness})`);
    }
    const crmTel = cleanTelemetry.crm || {};
    if (resolvedArch === 'crm' && crmTel.crmTableSlop) {
      const cParts = [];
      if (!crmTel.hasViewSwitcher && !crmTel.hasContactDrawer) cParts.push('bare static table with 0 view switcher and 0 contact drawer');
      if (crmTel.initialsCircleCount >= 4 && crmTel.avatarPhotoCount === 0) cParts.push(`${crmTel.initialsCircleCount} bare initials circles with 0 photographic avatars`);
      if (crmTel.maxRelationChipsPerRow >= 4) cParts.push(`${crmTel.maxRelationChipsPerRow} chips in one row (cap <=2)`);
      wf.crmTableSlop.push(`CRM table slop (${cParts.join('; ')})`);
    }
    // v7.5.0 Empirical UX-Science Gates (Hick/Von Restorff, Baymard, Fitts, Bringhurst, Doherty/CLS, Gestalt Proximity)
    const uxTel = cleanTelemetry.ux || {};
    const layTel = cleanTelemetry.layout || {};
    const motTel = cleanTelemetry.motion || {};
    const typTel = cleanTelemetry.typography || {};
    if (!isDash && resolvedArch !== 'docs' && resolvedArch !== 'mobile-app') {
      const maxNav = resolvedArch === 'vsl' ? 3 : 6;
      const choiceParts = [];
      if ((layTel.navLinkCount || 0) > maxNav) choiceParts.push(`navLinkCount=${layTel.navLinkCount} (cap <=${maxNav})`);
      if (uxTel.mobileCrowdedNav) choiceParts.push('mobileCrowdedNav=true (>=4 visible non-brand header links at <=480px)');
      if ((uxTel.heroCompetingPrimaryCtas || 0) >= 3) choiceParts.push(`heroCompetingPrimaryCtas=${uxTel.heroCompetingPrimaryCtas} (cap 1 solid primary CTA)`);
      else if ((uxTel.heroCompetingPrimaryCtas || 0) === 2 && resolvedArch !== 'pricing') {
        report.widths[w].warnings.push(`[UX_CHOICE_OVERLOAD] 2 competing solid primary CTAs in viewport 1 (keep 1 primary + <=1 quiet secondary)`);
      }
      if (choiceParts.length > 1) wf.uxChoiceOverload.push(choiceParts.join('; '));
      else if (choiceParts.length) report.widths[w].warnings.push(`[UX_CHOICE_OVERLOAD] Test finding and comparing options. ` + choiceParts[0]);
      if (['landing', 'marketing', 'vsl', 'pricing', 'ecommerce'].includes(resolvedArch) && layTel.aboveFoldPrimaryCtaVisible === false) {
        report.widths[w].warnings.push('[UX_CHOICE_OVERLOAD] no primary CTA visible above the fold in viewport 1');
      }
    }
    if ((uxTel.unlabeledInputsCount || 0) >= 1) {
      wf.uxFormNoLabel.push(`${uxTel.unlabeledInputsCount} unlabeled/placeholder-only form input(s)${diag.unlabeledInputExamples?.length ? ` (${diag.unlabeledInputExamples.slice(0, 3).join('; ')})` : ''}`);
    }
    if ((uxTel.formMaxVisibleFields || 0) > 8) {
      report.widths[w].warnings.push(`[UX_FORM_NO_LABEL] single-step form exposes ${uxTel.formMaxVisibleFields} visible fields (Baymard ceiling <=8)`);
    }
    if ((uxTel.desktopUndersizedControls || 0) >= 3) {
      report.widths[w].warnings.push(`[UX_TOUCH_TARGET] ${uxTel.desktopUndersizedControls} desktop interactive control(s) under 24×24px (WCAG 2.2 SC 2.5.8)`);
    }
    {
      const readBlockers = [];
      const bodyLh = typTel.bodyLineHeight;
      const bodyCh = typTel.bodyMeasureCh || 0;
      if (typeof bodyLh === 'number' && bodyLh > 0 && bodyLh < 1.25) {
        readBlockers.push(`cramped body line-height ${bodyLh} (<1.25; target 1.45–1.65)`);
      } else if (typeof bodyLh === 'number' && bodyLh > 0 && (bodyLh < 1.35 || bodyLh > 1.95)) {
        report.widths[w].warnings.push(`[UX_READABILITY_MEASURE] body line-height ${bodyLh} outside 1.35–1.95 ideal range`);
      }
      if (bodyCh > 90) readBlockers.push(`body measure ${bodyCh}ch (>90ch; clamp <p> to max-width: 65ch)`);
      else if (bodyCh > 76) report.widths[w].warnings.push(`[UX_READABILITY_MEASURE] body measure ${bodyCh}ch exceeds 45–75ch Bringhurst range`);
      if (readBlockers.length) wf.uxReadabilityMeasure.push(readBlockers.join('; '));
    }
    {
      const motParts = [];
      if ((motTel.layoutPropertyAnimations || 0) >= 1) {
        motParts.push(`${motTel.layoutPropertyAnimations} layout-thrashing CSS animation(s)${diag.layoutPropertyAnimationExamples?.length ? ` (${diag.layoutPropertyAnimationExamples.slice(0, 3).join('; ')})` : ''}`);
      }
      if (motTel.respectsReducedMotion === false) motParts.push('missing @media (prefers-reduced-motion: reduce)');
      if ((uxTel.unsizedImagesCount || 0) >= 2) {
        motParts.push(`${uxTel.unsizedImagesCount} unsized <img> missing width/height/aspect-ratio${diag.unsizedImageExamples?.length ? ` (${diag.unsizedImageExamples.slice(0, 3).join('; ')})` : ''}`);
      } else if ((uxTel.unsizedImagesCount || 0) === 1) {
        report.widths[w].warnings.push(`[UX_MOTION_CLS_SAFETY] 1 <img> missing explicit width/height or aspect-ratio`);
      }
      if (motParts.length) wf.uxMotionClsSafety.push(motParts.join('; '));
    }
    if (!isDash && resolvedArch !== 'docs' && resolvedArch !== 'mobile-app' && typeof uxTel.proximityRatio === 'number' && uxTel.proximityRatio > 0) {
      if (uxTel.proximityRatio < 1.0) {
        wf.uxGestaltProximity.push(`outer section separation tighter than inner card padding (proximityRatio=${uxTel.proximityRatio}; keep >=2.0)`);
      } else if (uxTel.proximityRatio < 1.35) {
        report.widths[w].warnings.push(`[UX_GESTALT_PROXIMITY] section-to-card proximityRatio=${uxTel.proximityRatio} (<1.35; target >=2.0)`);
      }
    }
    if (!isDash && resolvedArch !== 'docs' && !cleanTelemetry.surfaces.isLedger) {
      if (cleanTelemetry.surfaces.fullWidthRuleCount >= 8) wf.dividers.push(`${cleanTelemetry.surfaces.fullWidthRuleCount} full-width horizontal divider rules (separate sections with whitespace or borderless tonal shifts first)`);
      if (cleanTelemetry.surfaces.sectionDividerShare > 0.4) wf.dividers.push(`${Math.round(cleanTelemetry.surfaces.sectionDividerShare * 100)}% of sections carry top/bottom borders (cap <= 40%)`);
    }
    if (!isDash && (cleanTelemetry.surfaces.heroSecondaryUnderline || cleanTelemetry.surfaces.decorativeUnderlineCount > 2)) {
      wf.decorativeUnderline.push(...(diag.decorativeUnderlineExamples?.length ? diag.decorativeUnderlineExamples : [`${cleanTelemetry.surfaces.decorativeUnderlineCount} standalone decorative underlines`]));
    }
    if (!isDash && resolvedArch !== 'docs' && cleanTelemetry.surfaces.sideStripeBorderCount >= 1) {
      wf.sideStripe.push(`${cleanTelemetry.surfaces.sideStripeBorderCount} thick single-sided accent border stripe(s)`);
    }
    if (cleanTelemetry.typography.italicAccentWordInHeading && !wf.italicAccent.length) {
      wf.italicAccent.push('single italic/swapped accent word inside heading (0/25 real 5-star studios)');
    }
    for (const eb of diag.eyebrowExamples || []) {
      if (!wf.eyebrow.some(x => x.slice(0, 20) === eb.slice(0, 20))) wf.eyebrow.push(eb);
    }
    const maxBadges = isDash ? 10 : resolvedArch === 'ecommerce' ? 8 : 6;
    if (cleanTelemetry.layout.badgeChipCount >= maxBadges) wf.pillBadgeSpam.push(`${cleanTelemetry.layout.badgeChipCount} pill/chip badges across the page`);
    const minScale = 1.6;
    if (!isDash && cleanTelemetry.typography.h1Size > 0 && cleanTelemetry.hierarchy === 'unclear' && !cleanTelemetry.typography.isMonoscale && cleanTelemetry.typography.displayToBodyRatio < minScale) {
      wf.flatScale.push(`h1 ${cleanTelemetry.typography.h1Size}px / body ${cleanTelemetry.typography.bodySize}px = ${cleanTelemetry.typography.displayToBodyRatio}× (compare position, spacing and emphasis with nearby labels)`);
    }
    if (isDash && diag.dashboardMarketingHero) {
      wf.dashboardMarketingSlop.push(`dashboard h1 is ${cleanTelemetry.typography.h1Size}px (>48px marketing hero inside operational app shell)`);
    }
    if (diag.untunedGenericHeading) {
      wf.genericFont.push(`${cleanTelemetry.typography.headingFont} on h1 (${cleanTelemetry.typography.h1Size}px, tracking ${cleanTelemetry.typography.h1TrackingEm}em) at default spacing`);
    }
    if (cleanTelemetry.copy.buzzwordHits.length) {
      wf.aiBuzzwords.push(...cleanTelemetry.copy.buzzwordHits.map(word => `"${word}"`));
    }
    if (cleanTelemetry.copy.scamHits?.length && (resolvedArch === 'vsl' || resolvedArch === 'pricing' || resolvedArch === 'ecommerce')) {
      wf.vslScamSlop.push(...cleanTelemetry.copy.scamHits.map(hit => `"${hit}"`));
    }
    if (cleanTelemetry.layout.hoverLiftCount > 0) {
      wf.hoverLift.push(...(diag.hoverLiftExamples.length ? diag.hoverLiftExamples : [`${cleanTelemetry.layout.hoverLiftCount} hover translateY(-...) rule(s)`]));
    }
    if (cleanTelemetry.color.usesDefaultBlue && !wf.defaultColor.length) {
      wf.defaultColor.push(...(diag.defaultBlueHits.length ? diag.defaultBlueHits : ['default Tailwind blue/indigo accent']));
    }
    // v5.0 Calibrated Production Craft checks (allow 400–700 weights, <=0.24α control rims, tasteful layered stage/popover elevation)
    const isBrutalist = args.includes('--brutalist') || await page.evaluate(() => document.documentElement.hasAttribute('data-seenry-brutalist') || document.documentElement.hasAttribute('data-seenry-poster'));
    if (!isBrutalist) {
      const ty = cleanTelemetry.typography;
      const obesity = ty.weightObesityRatio ?? 0;
      if (obesity > 0.35 || ty.uiLabelWeight >= 800 || ty.heavyHeadingWeight >= 800) {
        const parts = [];
        if (ty.heavyHeadingWeight >= 800) parts.push(`heading ${ty.heavyHeadingWeight}`);
        if (ty.uiLabelWeight >= 800) parts.push(`ui label ${ty.uiLabelWeight}`);
        if (obesity > 0.35) parts.push(`weight 700+ obesity ${(obesity * 100).toFixed(1)}% (>35%)`);
        wf.heavyBoldSlop.push(`${parts.join(', ')}${diag.heavyBoldExamples?.length ? ` (${diag.heavyBoldExamples.slice(0, 3).join('; ')})` : ''}`);
      }
      const sf = cleanTelemetry.surfaces;
      if (sf.thickBorderCount >= 4 || sf.harshBorderCount >= 12) {
        const detail = [];
        if (sf.thickBorderCount >= 4) detail.push(`${sf.thickBorderCount} harsh thick border(s) >=1.5px`);
        if (sf.harshBorderCount >= 12) detail.push(`${sf.harshBorderCount} harsh border(s) across page`);
        const ex = [...(diag.thickBorderExamples || []), ...(diag.harshBorderExamples || [])].slice(0, 3);
        wf.harshBorderSlop.push(`${detail.join(', ')}${ex.length ? ` (${ex.join('; ')})` : ''}`);
      }
    }
    const restingShadows = cleanTelemetry.surfaces.restingCardShadowCount ?? cleanTelemetry.surfaces.cardDropShadowCount;
    if (restingShadows >= 3 || (restingShadows >= 2 && cleanTelemetry.surfaces.dropShadowBlurSum > 140) || (cleanTelemetry.surfaces.cardDropShadowCount >= 5 && cleanTelemetry.surfaces.dropShadowBlurSum > 140)) {
      wf.dropShadowSlop.push(`${restingShadows} resting in-flow card drop shadow(s), blur sum ${cleanTelemetry.surfaces.dropShadowBlurSum}px${diag.cardShadowExamples?.length ? ` (${diag.cardShadowExamples.slice(0, 3).join('; ')})` : ''}`);
    }
    if (cleanTelemetry.surfaces.borderedRowButtonCount >= 5) {
      wf.borderedActionSpam.push(`${cleanTelemetry.surfaces.borderedRowButtonCount} resting 4-sided bordered table row button(s)${diag.borderedRowButtonExamples?.length ? ` (${diag.borderedRowButtonExamples.slice(0, 3).join('; ')})` : ''}`);
    }
    if (cleanTelemetry.surfaces.rowWashCount >= 2) {
      wf.rowWashSlop.push(`${cleanTelemetry.surfaces.rowWashCount} garish pastel row/KPI wash(es) (C>=0.045)${diag.rowWashExamples?.length ? ` (${diag.rowWashExamples.slice(0, 3).join('; ')})` : ''}`);
    }
    // v5.0 Positive-Craft & Tier-2 Anti-Clone blockers
    const br = cleanTelemetry.brand || {};
    const sec = cleanTelemetry.sections || {};
    const hr = cleanTelemetry.hero || {};
    const rich = cleanTelemetry.richness || {};
    const clr = cleanTelemetry.color || {};
    const isSoftwareLanding = resolvedArch === 'landing' && (rich.chartCount > 0 || rich.interactiveWidgetCount > 0 || /\b(api|sdk|dashboard|workflow|saas|platform|analytics|automation|customs|treasury|workspace|pipeline|cli|deploy|audit|console|ledger|crm|billing)\b/i.test(await page.evaluate(() => document.body.innerText || '')));

    if (clr.isBeigeCharcoalMonochrome) {
      wf.aiBeigeSlop.push(`2026 warm-paper/charcoal monochrome clone (L=${clr.canvasOklch?.L}, C=${clr.canvasOklch?.C}, H=${clr.canvasOklch?.H}°, accent C=${clr.accentChroma}, serif=${cleanTelemetry.typography?.headingFont}, monoNonCode=${cleanTelemetry.typography?.monoNonCodeCount})`);
    }
    if (br.demoMarkCount > 0) report.widths[w].warnings.push('A demo company avatar appears in the product identity. Compare the supplied mark or the name on its own.');
    if (!['studio'].includes(resolvedArch) && !br.hasCustomWordmark && !br.hasTextWordmark && !br.hasImageMark) {
      wf.brandIdentityThin.push('check whether the name or mark identifies the product');
    } else if ((br.iconStrokeVariance || 0) > 0.35) {
      report.widths[w].warnings.push(`[BRAND_IDENTITY_THIN] icon stroke-width variance ${br.iconStrokeVariance} (>0.35); standardize on one icon library (lucide/phosphor)`);
    }
    if ((sec.maxRepeatedSkeletonCount || 0) >= 3 || (sec.consecutiveClonedSections || 0) >= 2) {
      wf.sectionRhythmMonotony.push(`${sec.maxRepeatedSkeletonCount || 0} sections share an identical skeleton, ${sec.consecutiveClonedSections || 0} consecutive cloned pair(s) (unique ratio ${sec.sectionRhythmUniqueRatio})`);
    }
    if (hr.isFullBleedBottomLeftClone) {
      wf.heroTemplateCliche.push(`cloned full-bleed photo + bottom-left white text hero (media ${Math.round((hr.mediaAreaRatio || 0) * 100)}% of fold, zero product UI/interactive control)`);
    }
    if (!isDash && ['landing', 'marketing', 'vsl', 'ecommerce', 'pricing'].includes(resolvedArch)) {
      const noDepthArtifacts = (rich.mediaPlateCount || 0) === 0 && (rich.chartCount || 0) === 0 && !rich.hasBespokeCanvasOrSvgViz && !diag.hasStagedProductWindow;
      const flatBareWireframe = (rich.nonTextFlatShare ?? 0) > 0.72 && (rich.tonalStepCount || 0) <= 1 && (rich.interactiveWidgetCount || 0) === 0 && !rich.hasBespokeCanvasOrSvgViz;
      if (noDepthArtifacts || flatBareWireframe) {
        wf.visualRichnessDeficit.push(`sparse wireframe prototype (media=${rich.mediaPlateCount || 0}, charts=${rich.chartCount || 0}, bespokeViz=${!!rich.hasBespokeCanvasOrSvgViz}, tones=${rich.tonalStepCount || 0}, flatShare=${Math.round((rich.nonTextFlatShare || 0) * 100)}%)`);
      }
    }
    if (isDash && rich.interactiveStateVerified === false && (rich.interactiveWidgetCount || 0) < 2) {
      wf.productDepthMissing.push('Check a real change to a record or a filter and verify the resulting state.');
    } else if (isSoftwareLanding && !diag.hasStagedProductWindow && (rich.chartCount || 0) === 0 && (rich.interactiveWidgetCount || 0) < 2) {
      wf.productDepthMissing.push(`software landing lacks live interactive product UI (staged=no, charts=${rich.chartCount || 0}, widgets=${rich.interactiveWidgetCount || 0})`);
    }
    if (w === 1440) {
      report.productionCraft = {
        brand: br,
        hero: hr,
        sections: {count: sec.list?.length || 0, uniqueRatio: sec.sectionRhythmUniqueRatio, consecutiveCloned: sec.consecutiveClonedSections, maxRepeated: sec.maxRepeatedSkeletonCount},
        richness: rich,
        color: {canvasOklch: clr.canvasOklch, accentChroma: clr.accentChroma, isBeigeCharcoalMonochrome: clr.isBeigeCharcoalMonochrome, hasSemanticStatusTokens: clr.hasSemanticStatusTokens},
        typography: {monoNonCodeCount: cleanTelemetry.typography?.monoNonCodeCount, weightObesityRatio: cleanTelemetry.typography?.weightObesityRatio},
      };
    }
    // v5.0 Calibrated First-Screen Restraint (architecture-aware: permits 40–110w on staged UI/workbench heroes)
    const firstScreenApplies = !isDash && ['landing', 'marketing', 'vsl', 'studio', 'ecommerce', 'pricing'].includes(resolvedArch);
    if (firstScreenApplies) {
      const hw = cleanTelemetry.heroWordCount ?? 0;
      const hh = cleanTelemetry.heroHeadlineWords ?? 0;
      const hwc = cleanTelemetry.heroWidgetCount ?? 0;
      const hnbd = cleanTelemetry.heroNestedBorderDepth ?? 0;
      const hmw = cleanTelemetry.heroMediaWordCount ?? 0;
      const hasRealMedia = !!cleanTelemetry.heroHasRealMedia;
      const mediaHits = diag.heroMediaFindings || [];
      const isInteractiveOrStagedHero = !!diag.hasStagedProductWindow || !!hr.hasInteractiveHeroControl || hr.architectureGuess === 'terminal-sdk';
      const effectiveHeroWords = isInteractiveOrStagedHero ? (diag.heroCopyWordCount ?? hw) : hw;
      report.widths[w].firstScreen = {staged: isInteractiveOrStagedHero, words: hw, copyWords: effectiveHeroWords, widgets: hwc, nestedDepth: hnbd};
      const wordBlockerLimit = isInteractiveOrStagedHero ? 110 : 75;
      const wordWarnLimit = isInteractiveOrStagedHero ? 75 : 55;
      if (effectiveHeroWords > wordBlockerLimit || hh > 14) {
        const parts = [];
        if (effectiveHeroWords > wordBlockerLimit) parts.push(`${effectiveHeroWords} visible words above the fold (blocker >${wordBlockerLimit})`);
        if (hh > 14) parts.push(`h1 is ${hh} words (blocker >14; crisp headlines are 4–9 words)`);
        wf.firstScreenWordBloat.push(parts.join(', '));
      } else if (effectiveHeroWords > wordWarnLimit || hh > 10) {
        const parts = [];
        if (effectiveHeroWords > wordWarnLimit) parts.push(`${effectiveHeroWords} visible words above the fold (warn >${wordWarnLimit})`);
        if (hh > 10) parts.push(`h1 is ${hh} words (warn >10; target 4–9 words)`);
        report.widths[w].warnings.push(`[FIRST_SCREEN_WORD_BLOAT] ${parts.join(', ')}`);
      }
      if ((!isInteractiveOrStagedHero && hwc > 3) || hnbd >= 3) {
        const parts = [];
        if (!isInteractiveOrStagedHero && hwc > 3) parts.push(`${hwc} visual widgets/sub-panels above the fold (blocker >3)`);
        if (hnbd >= 3) parts.push(`hero nested border depth ${hnbd} (blocker >=3; flatten boxes inside boxes)`);
        wf.heroElementClutter.push(`${parts.join(', ')}${diag.heroWidgetExamples?.length ? ` (${diag.heroWidgetExamples.slice(0, 4).join('; ')})` : ''}`);
      } else if (!isInteractiveOrStagedHero && hwc > 2) {
        report.widths[w].warnings.push(`[HERO_ELEMENT_CLUTTER] ${hwc} visual widgets/sub-panels above the fold (warn >2)`);
      }
      const fakeHits = mediaHits.filter((m) => (!m.hasRealAsset && m.words >= 15) || m.words >= 25);
      if (fakeHits.length) {
        wf.fakeTextMedia.push(...fakeHits.slice(0, 3).map((m) => `${m.label}: ${m.words} visible words inside media frame (${m.hasRealAsset ? 'overlaid >=25 words on real asset' : 'no real <img>/<video> >=15 words'})`));
      } else if (hmw >= 25 || (!hasRealMedia && hmw >= 15)) {
        wf.fakeTextMedia.push(`hero media container holds ${hmw} visible words (${hasRealMedia ? 'overlaid >=25' : 'no real <img>/<video> >=15'})`);
      }
    }
  }

  report.widths[w].findings.textOverImage = await textOverImage(page);
  report.widths[w].findings.clippedText = await clippedText(page);
  {
    const {floatingImage, premium} = judgeImageLayout(await page.evaluate(collectImageLayout));
    report.widths[w].findings.floatingImage = floatingImage;
    report.widths[w].premium = premium;
  }
  Object.assign(report.widths[w].findings, judgeCharts(await page.evaluate(collectChartGeometry)));
  // The execution bar is measured once, at desktop: archetype-aware so editorial/studio headlines (>80px) never false-positive.
  if (w === 1440) {
    const execution = judgeExecution(await page.evaluate(collectExecution), {
      archetype: archetypeFlag,
      allow: String((args.includes('--allow') ? args[args.indexOf('--allow') + 1] : '') || '').split(',').map(s => s.trim()),
    });
    report.widths[w].findings.thinProduct = execution.thinProduct;
    report.widths[w].findings.sameCrop = execution.template;
    report.widths[w].findings.offGrid = execution.offGrid;
    // One idea held to the footer: the hero image, or the element marked as its motif, comes back below the first screen.
    report.widths[w].findings.noReturn = judgeHero(await page.evaluate(collectHero), {full: true}).noReturn;
    report.widths[w].premium.push(...execution.notes);
    report.execution = {archetype: execution.archetype, families: execution.families};
  }
  // The full-page still shows the composition, not the motion: pinned scenes leave a screen of blank travel and
  // scroll-drawn layers render empty, so it is taken in the reduced-motion version (every scene in its final state).
  {
    const still = await browser.newPage({viewport: {width: w, height: h}, reducedMotion: 'reduce', colorScheme: 'light'});
    await still.goto(url, {waitUntil: 'networkidle'});
    await still.evaluate(async () => { await document.fonts?.ready; const s = innerHeight * 0.7; for (let y = 0; y < document.documentElement.scrollHeight; y += s) { scrollTo({top: y, behavior: 'instant'}); await new Promise(r => setTimeout(r, 120)); } scrollTo({top: 0, behavior: 'instant'}); await new Promise(r => setTimeout(r, 400)); });
    await still.screenshot({path: join(out, `full-${w}.png`), fullPage: true});
    await still.close();
  }
  if (!observations && w === 1440) report.interactions = await page.evaluate(async () => {
    const controls = [...document.querySelectorAll('input[type=radio],[role=tab],[role=radio],[aria-pressed],button:not([type=submit])')]
      .filter(el => { const r = el.getBoundingClientRect(); return r.width && r.height && !el.closest('a[href],form[action],nav,footer') && !(h => h && !h.parentElement.closest('main,article,section,aside'))(el.closest('header')) && !el.disabled; }).slice(0, 10);
    const out = [];
    for (const el of controls) {
      const before = document.body.innerText;
      const target = el.tagName === 'INPUT' ? (el.labels && el.labels[0]) || el : el;
      target.click();
      await new Promise(r => setTimeout(r, 60));
      const animated = document.getAnimations().some(a => a.playState === 'running');
      await new Promise(r => setTimeout(r, 400));
      const changed = document.body.innerText !== before;
      out.push({control: (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().slice(0, 30), changed, animated});
      if (document.querySelector('dialog[open],[aria-modal=true]')) document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    }
    return out;
  });
  // States the stills never show: a tooltip at the edge of its chart, a select the browser draws, a dialog that
  // opens with a focus ring, a pinned header over a rounded panel. Each was shipped once and caught only by eye.
  if (!observations && w === 1440) {
    // The interaction probe above leaves dialogs and selections changed; start the sweep from a fresh load.
    await page.reload({waitUntil: 'networkidle'}); await page.waitForTimeout(600);
    const gaps = [];
    gaps.push(...await page.evaluate(() => {
      const out = [];
      const selects = [...document.querySelectorAll('select')].filter(sel => getComputedStyle(sel).appearance !== 'none' && !sel.closest('[hidden]'));
      if (selects.length) out.push(`${selects.length} select(s) drawn by the browser (style them like the fields, with the project's chevron)`);
      for (const el of document.querySelectorAll('th,thead,[role=columnheader]')) {
        const c = getComputedStyle(el); if (c.position !== 'sticky') continue;
        if (parseFloat(c.borderBottomWidth) > 0 && /0px 1px 0px/.test(c.boxShadow)) { out.push('pinned table header draws two rules (a border and a shadow)'); break; }
        let a = el.parentElement; while (a && !(parseFloat(getComputedStyle(a).borderTopLeftRadius) > 0)) a = a.parentElement;
        if (a && getComputedStyle(a).overflow === 'visible' && c.backgroundColor !== 'rgba(0, 0, 0, 0)') { out.push('pinned table header paints square corners over its rounded panel (clip the panel with overflow: clip)'); break; }
      }
      return out;
    }));
    const tipSel = '[role=tooltip],[class*=tooltip],[id*=tooltip]';
    const triggers = await page.evaluate(() => { const els = [...document.querySelectorAll('[aria-describedby],[data-tooltip],[data-tip],svg [tabindex],[role=img][tabindex]')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; }); els.forEach((el, i) => el.setAttribute('data-seenry-tip', String(i))); return els.length; });
    for (const i of triggers ? [0, triggers - 1] : []) {
      const loc = page.locator(`[data-seenry-tip="${i}"]`);
      await loc.scrollIntoViewIfNeeded().catch(() => {}); await loc.hover({force: true}).catch(() => {}); await page.waitForTimeout(450);
      const bad = await page.evaluate(({i, tipSel}) => {
        const tip = [...document.querySelectorAll(tipSel)].find(t => { const st = getComputedStyle(t), r = t.getBoundingClientRect(); return st.visibility !== 'hidden' && +st.opacity > 0.5 && r.width > 8; });
        if (!tip) return null;
        const r = tip.getBoundingClientRect();
        let clip = document.querySelector(`[data-seenry-tip="${i}"]`); while (clip && clip !== document.body && !/hidden|clip/.test(getComputedStyle(clip).overflow)) clip = clip.parentElement;
        const box = clip && clip !== document.body ? clip.getBoundingClientRect() : {left: 0, top: 0, right: innerWidth, bottom: innerHeight};
        const cut = r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1;
        const overflow = [...tip.querySelectorAll('*')].some(n => n.scrollWidth > n.clientWidth + 1 && n.clientWidth > 0);
        return cut || overflow ? 'tooltip is cut off at the edge of its container (shift it inside and keep its pointer on the anchor)' : null;
      }, {i, tipSel});
      if (bad) { gaps.push(bad); break; }
    }
    await page.mouse.move(2, 2);
    const openers = await page.evaluate(() => { const els = [...document.querySelectorAll('button')].filter(b => /^\W*(new|add|create|invite|edit)\b/i.test((b.textContent || '').trim()) && b.getBoundingClientRect().width > 0 && !b.closest('nav')).slice(0, 3); els.forEach((b, i) => b.setAttribute('data-seenry-open', String(i))); return els.length; });
    for (let i = 0; i < openers; i++) {
      const box = await page.locator(`[data-seenry-open="${i}"]`).boundingBox().catch(() => null); if (!box) continue;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(450);
      const ring = await page.evaluate(() => { const d = document.querySelector('dialog[open],[aria-modal=true]'); const a = document.activeElement; return !!d && a && a !== d && d.contains(a) && a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none'; });
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      if (ring) { gaps.push('a dialog opens with a focus ring on its first field after a mouse click (focus the dialog, ring on keyboard focus only)'); break; }
    }
    report.stateGaps = gaps;
  }
  await checkTextFit(page, cleanTelemetry);
  await page.close();
}

// Dark polarity verification when requested (--themes light,dark / --dark) or when the page declares dark CSS.
const runDark = requestedThemes.includes('dark') || (!explicitThemes && Object.values(report.widths).some(r => r.hasDarkCss));
if (runDark) {
  for (const [w, h] of requestedWidths) {
    const darkPage = await browser.newPage({viewport: {width: w, height: h}, colorScheme: 'dark', reducedMotion: 'reduce'});
    await darkPage.goto(url, {waitUntil: 'networkidle'});
    await darkPage.evaluate(() => document.fonts && document.fonts.ready);
    await activateDarkThemeIfDeclared(darkPage);
    await darkPage.waitForTimeout(300);
    const rawDark = await darkPage.evaluate(collectStudioTelemetry, {darkScheme: true, app: appMode});
    const {_diagnostics: darkDiag, ...darkTelemetry} = rawDark;
    const darkFindings = {
      faint: darkDiag.contrastIssues || [],
      pageOverflow: darkTelemetry.overflow > 1 ? [`dark mode page is ${w + darkTelemetry.overflow}px wide at ${w}px`] : [],
    };
    report.darkWidths[w] = {telemetry: darkTelemetry, findings: darkFindings, examples: {contrastFailures: darkDiag.contrastIssues || [], clipped: darkDiag.clippedExamples || []}};
    if (w === 1440) await darkPage.screenshot({path: join(out, 'dark-1440.png'), fullPage: true});
    await checkTextFit(darkPage, darkTelemetry);
    await darkPage.close();
  }
}

const uri = p => `data:image/${({'.png':'png','.webp':'webp'})[extname(p).toLowerCase()] || 'jpeg'};base64,${readFileSync(p).toString('base64')}`;
const shot = async (html, file, width) => {
  const page = await browser.newPage({viewport: {width, height: 400}});
  // Only the contact sheet has a fixed canvas. An extra gutter here
  // wraps the second frame below the first, invalidating the comparison.
  await page.setContent(`<style>html{scrollbar-width:none}::-webkit-scrollbar{display:none}</style><body style="margin:0;background:#c8c8c8;font:13px system-ui">${html}</body>`, {waitUntil: 'load'});
  const broken = await page.evaluate(async () => {
    for (const [i,img] of Array.from(document.images).entries()) {
      try { await img.decode(); } catch { return i; }
    }
    return -1;
  });
  if (broken !== -1) {
    await browser.close();
    console.error(file === 'first.png' && broken ? 'Cannot decode reference ' + broken + '.' : 'Cannot decode the rendered screenshot.');
    process.exit(2);
  }
  await page.screenshot({path: join(out, file), fullPage: true});
  await page.close();
};
const clip = (src, w, maxH) => `<div style="width:${w}px;max-height:${maxH}px;overflow:hidden;background:#fff"><img src="${src}" style="max-width:100%;display:block"></div>`;
// The whole page, never clipped: a long page is cut into side-by-side columns so the critic sees every section down to
// the footer (clipping at 5200px made critics report missing footers and sections).
const pngHeight = p => readFileSync(p).readUInt32BE(20), pngWidth = p => readFileSync(p).readUInt32BE(16);
const columns = (p, w, maxH) => {
  const h = Math.ceil(pngHeight(p) * w / pngWidth(p)), src = uri(p);
  return Array.from({length: Math.max(1, Math.ceil(h / maxH))}, (_, k) =>
    `<div style="width:${w}px;height:${Math.min(maxH, h - k * maxH)}px;overflow:hidden;background:#fff"><img src="${src}" style="width:${w}px;display:block;margin-top:${-k * maxH}px"></div>`);
};
const desktop = widths.includes(1440) ? 1440 : Math.max(...widths.filter(w => w >= 768));
const phone = widths.includes(390) ? 390 : Math.max(...widths.filter(w => w < 768));
const boardDesktop = Number.isFinite(desktop) ? columns(join(out, `full-${desktop}.png`), 720, 2600) : [];
const boardPhone = Number.isFinite(phone) ? columns(join(out, `full-${phone}.png`), 280, 2600) : [];
const cols = [...boardDesktop, ...boardPhone];
if (cols.length) await shot(`<div style="display:flex;gap:16px;padding:16px;align-items:flex-start">${cols.join('')}</div>`, 'board.png', 16 + boardDesktop.length * 736 + boardPhone.length * 296);
const cells = [[`This page · ${refWidth}px`, join(out, `first-${refWidth}.png`)], ...refs.map((r,i) => ['Reference ' + (i+1), r])];
const frame = Math.min(refWidth,720);
const frameHeight = Math.round(requestedWidths.find(([w]) => w===refWidth)[1] * frame / refWidth);
await shot(`<div style="display:flex;flex-wrap:wrap;gap:16px;padding:16px">${cells.map(([n, p]) => `<figure style="margin:0"><figcaption style="padding:0 0 6px">${n}</figcaption>${clip(uri(p), frame, frameHeight)}</figure>`).join('')}</div>`, 'first.png', 16 + Math.min(2,cells.length) * (frame+16));
report.comparison = {width:refWidth, references:refs.length, file:'first.png'};
await browser.close();

// --allow numbered,italicAccent: tells the named reference itself uses, listed in .seenry/refs/patterns.md. Craft checks
// (contrast, clipping, small text) can never be allowed.
const craftKeys = new Set(['thinProduct', 'sameCrop', 'offGrid', 'bareChart', 'chartCollision', 'clippedText', 'textOverImage', 'small', 'desktopSmall', 'faint', 'fallback', 'fixed', 'phoneHero']);
const antiSlopCodeMap = {
  tier4SpecSheetSlop: 'TIER4_SPEC_SHEET_SLOP',
  syntheticCanvasCrutch: 'SYNTHETIC_CANVAS_CRUTCH',
  artDirectionDeficit: 'ART_DIRECTION_DEFICIT',
  crmTableSlop: 'CRM_TABLE_SLOP',
  mobileWebShrink: 'MOBILE_WEB_SHRINK',
  uxChoiceOverload: 'UX_CHOICE_OVERLOAD',
  uxFormNoLabel: 'UX_FORM_NO_LABEL',
  uxTouchTarget: 'UX_TOUCH_TARGET',
  uxReadabilityMeasure: 'UX_READABILITY_MEASURE',
  uxMotionClsSafety: 'UX_MOTION_CLS_SAFETY',
  uxGestaltProximity: 'UX_GESTALT_PROXIMITY',
  tier3AnnouncementPill: 'TIER3_ANNOUNCEMENT_PILL',
  tier3FakeWindowChrome: 'TIER3_FAKE_WINDOW_CHROME',
  tier3IconBoxBento: 'TIER3_ICON_BOX_BENTO',
  tier3SaasPricingClone: 'TIER3_SAAS_PRICING_CLONE',
  tier3BadgeSoup: 'TIER3_BADGE_SOUP',
  cardSoupNesting: 'CARD_SOUP_NESTING',
  timidDisplayTension: 'TIMID_DISPLAY_TENSION',
  radiusSprawl: 'RADIUS_SPRAWL',
  chunkyBiChart: 'CHUNKY_BI_CHART',
  repeatedSolidRowAction: 'REPEATED_ROW_ACTION_SLAB',
  llmPersonaCliche: 'LLM_PERSONA_CLICHE',
  visualRichnessDeficit: 'VISUAL_RICHNESS_DEFICIT',
  sectionRhythmMonotony: 'SECTION_RHYTHM_MONOTONY',
  heroTemplateCliche: 'HERO_TEMPLATE_CLICHE',
  brandIdentityThin: 'BRAND_IDENTITY_THIN',
  productDepthMissing: 'PRODUCT_DEPTH_MISSING',
  aiBeigeSlop: 'AI_BEIGE_SLOP',
  heavyBoldSlop: 'HEAVY_BOLD_SLOP',
  harshBorderSlop: 'HARSH_BORDER_SLOP',
  dropShadowSlop: 'DROP_SHADOW_SLOP',
  borderedActionSpam: 'BORDERED_ACTION_SPAM',
  rowWashSlop: 'ROW_WASH_SLOP',
  firstScreenWordBloat: 'FIRST_SCREEN_WORD_BLOAT',
  heroElementClutter: 'HERO_ELEMENT_CLUTTER',
  fakeTextMedia: 'FAKE_TEXT_MEDIA',
  purpleGradient: 'AI_PURPLE_GRADIENT',
  gradientSlop: 'AI_GRADIENT_SLOP',
  iconCardGrid: 'AI_ICON_CARD_GRID',
  glassmorphism: 'AI_GLASSMORPHISM_SPAM',
  nestedCards: 'AI_NESTED_CARDS',
  eyebrow: 'AI_EYEBROW_SPAM',
  pillBadgeSpam: 'AI_BADGE_CHIP_SPAM',
  flatScale: 'AI_FLAT_TYPE_SCALE',
  genericFont: 'AI_GENERIC_FONT_DEFAULT',
  aiBuzzwords: 'AI_BUZZWORD_COPY',
  vslScamSlop: 'VSL_SCAM_SLOP',
  dashboardMarketingSlop: 'DASHBOARD_MARKETING_SLOP',
  decorativeUnderline: 'DECORATIVE_UNDERLINE_SLOP',
  sideStripe: 'AI_SIDE_STRIPE_BORDER',
  hoverLift: 'AI_HOVER_LIFT',
  defaultColor: 'AI_DEFAULT_TAILWIND_BLUE',
  clichePalette: 'AI_CLICHE_PALETTE',
  dotText: 'AI_DOT_LABEL',
  numbered: 'AI_NUMBERED_EYEBROW',
};
const allow = new Set(String((args.includes('--allow') ? args[args.indexOf('--allow') + 1] : '') || '').split(',').map(s => s.trim()).filter(k => k && !craftKeys.has(k)));
const names = {tier4SpecSheetSlop: '[TIER4_SPEC_SHEET_SLOP] unprompted warm-stone #F5F4F0 + vermilion #E8491D + synthetic <canvas> or cold telemetry/colophon cosplay (commit to 1 of 12 domain-true Studio Lineages; vermilion is hardware-only)', syntheticCanvasCrutch: '[SYNTHETIC_CANVAS_CRUTCH] procedural sine-wave/oscilloscope <canvas> substituting for hero art on marketing, VSL or e-commerce (replace with commissioned photography, tactile 3D, film frame, or bespoke illustration)', artDirectionDeficit: '[ART_DIRECTION_DEFICIT] decorative canvas may displace the actual subject', crmTableSlop: '[CRM_TABLE_SLOP] bare static gray CRM table lacking view switcher/contact drawer, using bare initials circles instead of portraits, or >=4 chips per row', mobileWebShrink: '[MOBILE_WEB_SHRINK] shrunk desktop web layout on mobile-app (web header/footer, hamburger primary nav, <44pt touch targets, missing iOS 26 safe areas, or horizontal overflow at 390px)', uxChoiceOverload: '[UX_CHOICE_OVERLOAD] Hick–Hyman / Von Restorff choice overload (>6 top-nav links, >3 VSL, or >=3 competing solid primary CTAs above the fold)', uxFormNoLabel: '[UX_FORM_NO_LABEL] Baymard / NN/g form friction (placeholder-only inputs lacking visible top-aligned <label for="...">)', uxTouchTarget: '[UX_TOUCH_TARGET] Fitts / WCAG 2.2 touch target violation (interactive controls <44×44px at <=480px on any archetype)', uxReadabilityMeasure: '[UX_READABILITY_MEASURE] Bringhurst readability violation (body <p> prose >90ch or cramped body line-height <1.25)', uxMotionClsSafety: '[UX_MOTION_CLS_SAFETY] Doherty / Core Web Vitals violation (layout-thrashing width/height/top/left CSS animations, missing prefers-reduced-motion, or unsized <img> frames)', uxGestaltProximity: '[UX_GESTALT_PROXIMITY] Gestalt Law of Proximity collapse (outer section separation tighter than inner card padding, proximityRatio <1.0)', tier3AnnouncementPill: '[TIER3_ANNOUNCEMENT_PILL] rounded announcement pill or pulsing-dot badge directly above hero H1 (let the headline open the page; a real announcement can be a plain link)', tier3FakeWindowChrome: '[TIER3_FAKE_WINDOW_CHROME] fake macOS traffic-light dots or browser titlebar wrapping a product mockup (put the working product in a plain frame with its own navigation)', tier3IconBoxBento: '[TIER3_ICON_BOX_BENTO] the same icon tile on every bento or KPI card (keep a tile that identifies a company, file type or category; replace the rest with a small working piece of the product)', tier3SaasPricingClone: '[TIER3_SAAS_PRICING_CLONE] generic SaaS pricing cards with Most popular pill and/or checkmark bullet walls (compare what changes between plans in plain values)', tier3BadgeSoup: '[TIER3_BADGE_SOUP] too many pastel badges (>=3 inside one card or >=8 across a landing/VSL page; keep one status per record and write the rest as text)', cardSoupNesting: '[CARD_SOUP_NESTING] cards nested inside cards (nestedCardDepth >= 2 or nestedBorderDepth >= 2; keep one inset panel for a part that works on its own and group the rest with space)', timidDisplayTension: '[TIMID_DISPLAY_TENSION] check the title against nearby labels and give the work room', radiusSprawl: '[RADIUS_SPRAWL] border-radius sprawl (>4 distinct structural radii; commit to <=2–3 concentric radii plus pills)', chunkyBiChart: '[CHUNKY_BI_CHART] untouched chart library defaults (style the chart for its question: a scale and units, one series that matters, the rest quiet)', repeatedSolidRowAction: '[REPEATED_ROW_ACTION_SLAB] repeated bright solid saturated action buttons inside cards/rows (use ghost-first hover controls or tactile hold-to-authorize)', llmPersonaCliche: '[LLM_PERSONA_CLICHE] recycled AI persona/startup names (Maya Chen, David Okafor, Kitepay, Vektor, etc.; use domain-authentic entities)', visualRichnessDeficit: '[VISUAL_RICHNESS_DEFICIT] sparse wireframe prototype lacking media plates, charts, icons, tonal stepping, or product UI depth', sectionRhythmMonotony: '[SECTION_RHYTHM_MONOTONY] repeated identical section grid skeletons or consecutive cloned sections (rotate layout grammar, column ratio, polarity, and proof)', heroTemplateCliche: '[HERO_TEMPLATE_CLICHE] cloned full-bleed photo + bottom-left white text hero with zero product UI or interactive control (rotate across 10 hero architectures)', brandIdentityThin: '[BRAND_IDENTITY_THIN] verify the product identity in the header', productDepthMissing: '[PRODUCT_DEPTH_MISSING] verify that a change produces a visible result in the product', aiBeigeSlop: '[AI_BEIGE_SLOP] 2026 warm-paper/stone + charcoal monochrome + serif + mono clone (commit to a domain-authentic brand hue and semantic status tokens)', firstScreenWordBloat: '[FIRST_SCREEN_WORD_BLOAT] exceeds architecture-calibrated first-screen word or headline budget', heroElementClutter: '[HERO_ELEMENT_CLUTTER] excessive unrelated non-product clutter widgets or nested border depth >=3 inside y<900', fakeTextMedia: '[FAKE_TEXT_MEDIA] fake text-stuffed media/player container (>=15 words without a real <img>/<video>, or >=25 overlaid words even with an image; replace with a real cinematic 16:9 poster/video + 1 quiet play button)', heavyBoldSlop: '[HEAVY_BOLD_SLOP] weight obesity (800–900 on headings/UI chrome or >35% text at >=700; use a disciplined 400–700 scale with 500–600 UI labels)', harshBorderSlop: '[HARSH_BORDER_SLOP] harsh thick/opaque borders stamped across resting content cards (use <=0.24α crisp control rims and reserve 1.5–2px for active states)', dropShadowSlop: '[DROP_SHADOW_SLOP] muddy heavy card drop-shadow spam (use refined 0 1px 2px + 0 8px 24–32px rgba(0,0,0,<=0.10) elevation on stages/overlays)', borderedActionSpam: '[BORDERED_ACTION_SPAM] repeated resting 4-sided bordered table row buttons (use ghost-first actions revealed on row hover)', rowWashSlop: '[ROW_WASH_SLOP] garish pastel alert row washes or saturated KPI slabs (C>=0.045; use a 6px dot + muted AA semantic word)', decorativeUnderline: '[DECORATIVE_UNDERLINE_SLOP] permanent standalone underline on button, hero secondary CTA, heading, or nav link (remove underline; reserve underlines strictly for inline <p> prose links)', sideStripe: '[AI_SIDE_STRIPE_BORDER] thick single-sided colored border stripe on card/callout (use subtle tonal shift or indentation instead)', vslScamSlop: '[VSL_SCAM_SLOP] scammy countdown timer, fake scarcity, or inflated bonus-value hype (replace with verifiable proof, ruled deliverables, and an honest risk-reversal guarantee)', dashboardMarketingSlop: '[DASHBOARD_MARKETING_SLOP] oversized marketing hero (>48px H1) inside an operational dashboard shell (use a compact 20–28px decision header so KPIs and working ledger fit viewport 1)', purpleGradient: '[AI_PURPLE_GRADIENT] purple/indigo SaaS gradient mesh slop (use calm paper/ink surfaces and at most one razor accent)', gradientSlop: '[AI_GRADIENT_SLOP] excessive decorative CSS gradients (3+ gradients; replace with crisp tonal surfaces or real photography)', iconCardGrid: '[AI_ICON_CARD_GRID] 3-column centered icon-in-circle feature card grid (replace with varied architectural sections, hairline index rows, or real product proof)', glassmorphism: '[AI_GLASSMORPHISM_SPAM] over-rounded glassmorphism card spam (use matte opaque paper/charcoal surfaces and 1px hairlines)', nestedCards: '[AI_NESTED_CARDS] nested card-inside-card boxing (flatten hierarchy with space, alignment, and 1px hairline rules)', pillBadgeSpam: '[AI_BADGE_CHIP_SPAM] decorative pill/chip badge spam (6+ badges; cut badges and let typography carry hierarchy)', flatScale: '[AI_FLAT_TYPE_SCALE] unclear reading order between the title and body', genericFont: '[AI_GENERIC_FONT_DEFAULT] Inter or a system face at its default spacing on large headings (load the real file and tighten large sizes; one well-set family is enough)', aiBuzzwords: '[AI_BUZZWORD_COPY] AI buzzword marketing copy (replace vague hype like Elevate/Seamless/Supercharge/Unlock with concrete domain facts)', hoverLift: '[AI_HOVER_LIFT] card hover-lift (translateY(-...) on :hover; use crisp tone, hairline, or pointer-intent state instead)', noReturn: 'the idea stops at the hero (one idea carries the page to the footer)', offGrid: 'a section off the page grid (one grid: every width difference needs a reason)', sameCrop: 'the same image at the same crop in sibling tiles (it reads as one picture pasted three times: each tile needs its own crop or image and its own mini UI; see execution-bar.md)', thinProduct: 'a product view thinner than the references (one chart in a box reads as a drawing of a product: build the app around it with real interface density; see execution-bar.md)', floatingImage: 'a small boxed image alone in an empty band (a stock photo dropped into the layout: let one image own the section, set type or product UI over a calm field, cut the subject out in front of the type, or blend its edge into the ground; see image-composition.md)', bareChart: 'a chart with no labelled value axis (a bare line or bars in an empty field reads as decoration: add tick labels with units on the value axis, gridlines, a legend for more than one series and the state, such as now, past and planned)', chartCollision: 'a chart label sitting on its line or on another label (move it clear of the series)', clippedText: 'letters cut off by their own box (descenders or accents sliced by an overflow mask)', textOverImage: 'text set on a photograph or painting without enough contrast against the image behind it', repeatedVisual: 'the same chart, diagram or image shown twice on the page (each visual appears once; show something different in the second place)', heroNoImage: 'quiet page whose first screen is not led by imagery (put a photograph or painting at large size in the hero, with the product on or beside it)', fewImages: 'too few image moments for the quiet register (the hero and at least two more sections carry a photograph or painting)', brandBand: 'a full-width band of saturated brand color in the quiet register (keep surfaces off-white and ink; let imagery carry color)', clichePalette: '[AI_CLICHE_PALETTE] a palette the skill lists as generated (cream with terracotta, forest green with cream or mustard, plum with peach): use warm off-white or white with ink and let imagery carry color, or a brand color that is not on that list', tokenDrift: 'token drift: values typed one at a time instead of picked from the token scale (define the type scale, 4px space scale, radii and motion durations once and use only those; snap near values to the nearest step)', denseHero: 'crowded first screen (one message: headline, one supporting line and one action; move facts, captions and secondary links below)', tooMuchCopy: 'too much copy (cut every section to one message and the page by about a third; studios say it once)', heavyCaption: 'caption longer than one short line (keep captions to one line of 18 words or fewer, or cut them)', typeFlat: 'flat typography in the middle (use the identity\'s type scale: two or more levels per section and a different lead move in neighbouring sections, such as a large pull quote in the text face, a captioned grid, a measured number with its annotation or a margin note)', noMaterial: 'no real material (a page made only of type, rules and drawn shapes reads as a sketch: show the product\'s own interface on a stage, art-directed photography or video at real size, at least twice)', repeatedMotif: 'one visual motif repeated in three or more sections (a device used everywhere becomes a tic; use it once where it explains most)', twoToneHead: 'two-tone headline used more than once (a grey second sentence in a headline is a generated tell; one color per headline, and say it in one sentence)', monoGarnish: 'monospace used as texture (prose captions in mono read as generated; keep mono for code, aligned figures, and tabular archival indices)', splitHeader: 'the same section header on three or more sections (title left, small note right): open each section the way its content needs', initialsAvatar: 'initials in a circle standing in for a person (use a real photo, or the name alone)', phoneHero: 'phone first screen shows no hero visual (bring the product, photograph or monumental display type into the first 844px: shorten the copy, drop the announcement bar and secondary button above it, or mark type-as-image with data-seenry-hero-visual)', deviceOnce: 'a declared identity device used fewer than three times (a device is a system across sections; otherwise it is decoration: use it consistently or remove it)', washed: 'washed palette: pale tinted panels in several hues (use neutral surfaces and one committed brand color at full strength)', textWall: 'too much text (cut paragraphs to two sentences and the first screen to a headline, one line of support and an action)', repeatedPhoto: 'the same photograph pasted twice (an image may return as a ground in a new crop in each section; two pictures of it in flow, a picture repeating the crop a ground shows, or one crop in sibling tiles reads as one image reused: give each its own image or crop)', dividers: 'divider lines everywhere (separate with space and surface tone; or commit to a clean zero-shadow 1px architectural hairline grid)', dotText: '[AI_DOT_LABEL] colored dot in front of text (use the word alone; mark a real live, presence or unread dot with data-seenry-dot)', defaultColor: '[AI_DEFAULT_TAILWIND_BLUE] framework default color as the accent', radiusAwkward: 'control radius between 26% and 49% of its height (use at most 25% or a full pill)', radiusMixed: 'mixed control radii', small: 'text under 13px (outside tabular archival mono indices), or readable text under 14px on phone', desktopSmall: 'desktop text under 15px (short labels 14px, outside tabular archival mono indices), or paragraph under 16px (reads as faint at review scale)', faint: 'text contrast under WCAG AA (4.5:1 normal / 3:1 large)', caps: 'uppercase letter-spaced label (sentence case instead)', eyebrow: '[AI_EYEBROW_SPAM] eyebrow label or pill badge above a title (drop it and let the heading carry the section)', numbered: '[AI_NUMBERED_EYEBROW] numbered label', heavy: 'weight 700+', italicAccent: 'italic accent word in a headline', fallback: 'font not loaded or glyphs missing (renders in a fallback)', tabularPunct: 'tabular figures space out , and . (use proportional figures for single values, tabular only in columns, or a font with proportional punctuation)', clipped: 'clipped horizontal row on phone', pageOverflow: 'content wider than the screen: the page scrolls sideways or cuts it off (put wide tables and rows in their own overflow-x:auto container, or recompose them as stacked rows on phone)', fixed: 'fixed bar over content', tokenCloud: 'a claim of "many" drawn as a cloud of tiny chips (show three to five readable instances and the one result)', processNote: 'unfinished copy or invented social proof (complete the copy or verify the endorsement)', curvedUnderline: 'one-sided border on a rounded element: an accent rail down a card or a tab underline that bends at its ends (separate cards by tone and space; draw indicators as a straight ::after bar)', dashLabel: 'short rule or dash in front of a label (let the label stand alone, or cut it)', orphan: 'a word stranded alone on a headline\'s last line', glyphIcon: 'typed symbol used as an icon or logo (arrows, stars, sparkles, check marks or emoji as text; use a wordmark or SVG mark and icons from one real icon set)'};
const named = args.includes('--named');
// A <header> inside main, an article or a section is that section's header, not site navigation, so its buttons count.
// App screens (dashboards, settings, tools) are not landing pages: a hero visual, image moments, a word budget or a
// product stage do not apply, and tables, dividers and initials avatars are normal there.
const appSkip = appMode ? new Set(['noReturn', 'thinProduct', 'phoneHero', 'heroNoImage', 'fewImages', 'floatingImage', 'noMaterial', 'tooMuchCopy', 'splitHeader', 'denseHero', 'brandBand', ...(archetypeFlag === 'crm' ? [] : ['initialsAvatar']), 'dividers', 'repeatedVisual', 'flatScale', 'genericFont', 'firstScreenWordBloat', 'heroElementClutter', 'fakeTextMedia']) : new Set();
// Use the same measurements for each requested theme. Keep every stylistic
// finding available in board.json without letting it decide the default result.
const measuredFindings = (telemetry, findings, examples = {}) => {
  const problems = {};
  for (const [key, name] of Object.entries({
    overflow: 'page overflow in pixels', clipped: 'clipped elements', overlaps: 'overlapping controls',
    inertActions: 'inert controls', missingFonts: 'missing fonts', contrastFailures: 'contrast failures',
  })) {
    // Name the elements. A bare count sends people hunting.
    if (telemetry[key] > 0) problems[key] = [name + ' (' + telemetry[key] + ')' + (examples[key]?.length ? ': ' + examples[key].slice(0, 3).join('; ') : '')];
  }
  const extra = telemetry.layout?.enlargedOverflowPx;
  if (extra > 1) problems.enlargedOverflowPx = [`${extra}px more page overflow at double root text size`];
  const {panelOverflowPx, enlargedPanelOverflowPx} = telemetry.layout ?? {};
  if (panelOverflowPx > 1) problems.panelOverflowPx = [`${panelOverflowPx}px of dialog overflow at the default text size`];
  if (enlargedPanelOverflowPx > 1) problems.enlargedPanelOverflowPx = [`${enlargedPanelOverflowPx}px of dialog overflow at double root text size`];
  if (telemetry.media === 'fail') problems.media = ['a visible image failed to load'];
  if (telemetry.ux?.unlabeledInputsCount > 0) problems.labels = ['inputs without a label (' + telemetry.ux.unlabeledInputsCount + ')'];
  for (const k of ['clippedText', 'chartCollision']) if (findings[k]?.length) problems[k] = findings[k];
  return problems;
};
function observationItems(r, label) {
  const problems = measuredFindings(r.telemetry, r.findings, r.examples);
  r.measuredFindings = problems;
  if (r.telemetry.layout?.splitNumberCount) report.pending.push(label + ' inspect numbers split across lines');
  if (r.telemetry.layout?.pairedControlWrapCount) report.pending.push(label + ' inspect previous and next controls on separate rows');
  if (r.telemetry.layout?.enlargedClippedCount) report.pending.push(label + ' inspect clipped controls and labels at double root text size');
  if (r.telemetry.layout?.enlargedOverflowPx === 1) report.pending.push(label + ' inspect 1px extra overflow at double root text size for edge clipping or rounding');
  if (r.telemetry.layout?.enlargedSplitCount) report.pending.push(label + ' inspect split words at double root text size');
  if (r.telemetry.unresolvedLinks) report.pending.push(label + ' verify ' + r.telemetry.unresolvedLinks + ' unresolved link destination(s)');
  for (const [key, list] of Object.entries(problems)) {
    const text = label + ' ' + list[0];
    items.push({rank: 1, key, text});
    blockers++;
    console.log('  ' + text);
  }
}
if (observations) report.pending = ['Check the task result, error recovery, keyboard path and media crop in the running project.'];
let blockers = 0;
const antiSlopCodes = new Set();
// Each blocker as one ranked line, so check.mjs can print the few that matter (blockers.mjs).
const items = [];
for (const [w, r] of Object.entries(report.widths)) {
  console.log(`\n■ ${w}px  weights ${r.weights.join('/')}${r.weights.length > 5 ? '  (warn: >5)' : ''}`);
  if (observations) { observationItems(r, w + 'px'); continue; }
  if (r.weights.length > 5) {
    (r.warnings ||= []).push(`font weights (${r.weights.join('/')}) exceed 5; keep a disciplined scale of 3–5 weights`);
  }
  // What decides whether the page is at the references' level prints first; the small tidy-ups follow.
  const first = ['tier4SpecSheetSlop', 'syntheticCanvasCrutch', 'artDirectionDeficit', 'crmTableSlop', 'mobileWebShrink', 'uxChoiceOverload', 'uxFormNoLabel', 'uxTouchTarget', 'uxReadabilityMeasure', 'uxMotionClsSafety', 'uxGestaltProximity', 'tier3AnnouncementPill', 'tier3FakeWindowChrome', 'tier3IconBoxBento', 'tier3SaasPricingClone', 'tier3BadgeSoup', 'cardSoupNesting', 'timidDisplayTension', 'radiusSprawl', 'chunkyBiChart', 'repeatedSolidRowAction', 'llmPersonaCliche', 'visualRichnessDeficit', 'sectionRhythmMonotony', 'heroTemplateCliche', 'brandIdentityThin', 'productDepthMissing', 'aiBeigeSlop', 'firstScreenWordBloat', 'heroElementClutter', 'fakeTextMedia', 'heavyBoldSlop', 'harshBorderSlop', 'dropShadowSlop', 'borderedActionSpam', 'rowWashSlop', 'purpleGradient', 'vslScamSlop', 'dashboardMarketingSlop', 'iconCardGrid', 'glassmorphism', 'nestedCards', 'aiBuzzwords', 'flatScale', 'genericFont', 'hoverLift', 'thinProduct', 'noReturn', 'sameCrop', 'offGrid', 'bareChart', 'chartCollision', 'floatingImage', 'textOverImage'];
  for (const [k, list] of Object.entries(r.findings).sort(([a], [b]) => (first.includes(b) ? 1 : 0) - (first.includes(a) ? 1 : 0))) {
    if (!list.length) continue;
    if (appSkip.has(k)) continue;
    if (allow.has(k)) { console.log(`  allowed by the pattern map: ${names[k]} ×${list.length}`); continue; }
    if (antiSlopCodeMap[k]) antiSlopCodes.add(antiSlopCodeMap[k]);
    if (k === 'brandIdentityThin') { r.warnings.push(names[k]); continue; }
    blockers++;
    items.push({rank: first.includes(k) ? 1 : craftKeys.has(k) ? 2 : 3, text: `${w}px: ${names[k]} ×${list.length}${list[0] ? `: ${list[0]}` : ''}`});
    console.log(`  ${names[k]} ×${list.length}${named && !craftKeys.has(k) ? `  [${k}: if the named site does this on purpose, add it to the Allow line in patterns.md]` : ''}`);
    for (const x of [...new Set(list)].slice(0, 4)) console.log(`    ${x}`);
  }
  for (const x of (r.warnings || [])) console.log(`  WARN  ${x}`);
  for (const x of (r.premium || []).slice(0, 4)) console.log(`  premium (not a blocker): ${x}`);
}
for (const [w, dr] of Object.entries(report.darkWidths || {})) {
  if (observations) { observationItems(dr, w + 'px (dark)'); continue; }
  const darkEntries = Object.entries(dr.findings || {}).filter(([, list]) => list.length);
  if (!darkEntries.length) continue;
  console.log(`\n■ ${w}px (dark)`);
  for (const [k, list] of darkEntries) {
    blockers++;
    items.push({rank: 2, text: `${w}px (dark): ${names[k]} ×${list.length}${list[0] ? `: ${list[0]}` : ''}`});
    console.log(`  ${names[k]} ×${list.length}`);
    for (const x of [...new Set(list)].slice(0, 4)) console.log(`    ${x}`);
  }
}
if (!observations) {
  const primaryReport = report.widths[1440] || Object.values(report.widths)[0];
  const m = primaryReport.motion;
  const motionGaps = [];
  const still = (report.interactions || []).filter(x => x.changed && !x.animated);
  if (still.length) motionGaps.push(`state changes with no motion after clicking: ${still.map(x => '"' + x.control + '"').slice(0, 5).join(', ')} (animate changed values with SeenryMotion.number, list changes with SeenryMotion.swap, feedback with pop/toast)`);
  if (m.interactive && m.withTransition / m.interactive < 0.6) motionGaps.push(`only ${m.withTransition}/${m.interactive} interactive elements have a transition`);
  if (!m.pressState) motionGaps.push('no :active press state');
  if (!m.reducedMotion) motionGaps.push('no prefers-reduced-motion handling');
  console.log(`\n■ motion  transitions ${m.withTransition}/${m.interactive} · press ${m.pressState ? 'yes' : 'no'} · reduced-motion ${m.reducedMotion ? 'yes' : 'no'} · keyframes ${m.keyframes}`);
  if (report.productionCraft) {
    const pc = report.productionCraft;
    console.log(`■ production craft  logo:${pc.brand.hasSvgLogoMark ? `svg(${pc.brand.logoPrimitiveCount})` : (pc.brand.hasTextWordmark || pc.brand.hasImageMark || pc.brand.hasCustomWordmark ? 'wordmark' : 'unchecked')} · icons:${pc.brand.iconCount}(Δ${pc.brand.iconStrokeVariance}) · proof:${pc.brand.hasAvatarOrPartnerProof ? 'yes' : 'no'} · hero:${pc.hero.architectureGuess} · sections:${pc.sections.count}(unique ${pc.sections.uniqueRatio}, maxRep ${pc.sections.maxRepeated}, consec ${pc.sections.consecutiveCloned}) · media:${pc.richness.mediaPlateCount} · charts:${pc.richness.chartCount} · widgets:${pc.richness.interactiveWidgetCount} · tones:${pc.richness.tonalStepCount} · elev:${pc.richness.elevationLayerCount} · tokens:${pc.richness.semanticTokenCount} · accentC:${pc.color.accentChroma}${pc.color.isBeigeCharcoalMonochrome ? ' [AI_BEIGE_SLOP]' : ''}`);
  }
  for (const g of motionGaps) console.log(`  ${g}`);
  blockers += motionGaps.length;
  for (const g of motionGaps) items.push({rank: 4, text: `motion: ${g}`});
  for (const g of report.stateGaps || []) console.log(`  state: ${g}`);
  blockers += (report.stateGaps || []).length;
  for (const g of report.stateGaps || []) items.push({rank: 3, text: `state: ${g}`});
}
// The direct CLI has no check.mjs wrapper to show pending observations.
if (observations) for (const note of report.pending) console.log('  Unchecked • ' + note);
report.antiSlopCodes = [...antiSlopCodes].sort();
report.blockers = blockers;
report.items = items;
writeFileSync(join(out, 'board.json'), JSON.stringify(report, null, 2));
console.log(`\n${blockers} blocker(s). Look at ${join(out, 'board.png')} and ${join(out, 'first.png')} to check the result.`);
if (args.includes('--strict') && blockers) process.exit(1);
