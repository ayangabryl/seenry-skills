#!/usr/bin/env node
/** Local measurement and Studio Craft Telemetry for any localhost URL or built HTML file (framework-agnostic).
 *  Local project only. No uploads.
 *
 *  node measure.mjs <local-url | file.html> [expected.json] [--widths 390,1024,1440] [--themes light|light,dark]
 *                   [--outcomes checks.json] [--out .seenry/review] [--playwright /path/to/playwright/index.mjs] [--json]
 *
 *  Computes real WCAG 2.1 contrast ratios (with ancestor alpha compositing), keyboard Tab
 *  reachability + focus visibility, font loading, visual hierarchy, and structured Studio Craft
 *  Telemetry compatible with Seenry MCP `design_review`. */
import {needsTouch, probeInteractions, sameAssertionValue, validateProbe} from './interaction_probe.mjs';
import {sameRasterSamplePoints} from './raster_samples.mjs';
import {observeFieldFocus, observeInteraction} from './interaction_layout.mjs';
import {inspectHeroes} from './adaptive.mjs';
import {printedIssues} from './printed-text.mjs';
import {checkBrief} from './brief-check.mjs';
import {measureDecisions} from './decision-check.mjs';
import {measureLargeText} from './text-fit.mjs';
import {applyRootEnlargement,readRootEnlargement} from './enlarged_root.mjs';
import {measureScrollbar} from './scrollbar.mjs';
import {measurePhotoText, validatePhotoText} from './photo-text.mjs';
import {probeMotion, validateMotion} from './motion-probe.mjs';
import {loadPlaywright, openBrowser} from './browser.mjs';
import {existsSync, realpathSync} from 'node:fs';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const BUZZWORD_LIST = [
  'Elevate',
  'Seamless',
  'Supercharge',
  'Unlock',
  'Transform',
  'Next-gen',
  'All-in-one',
  'Crafted for modern teams',
  'Built for modern teams',
  'Streamline your workflow',
  'Revolutionize',
  'Delve into',
];

export const DEFAULT_BLUE_HEX = ['#3b82f6', '#2563eb', '#2b62e3', '#6366f1', '#4f46e5', '#1d4ed8'];

export {loadPlaywright};

/** Runs inside the browser via page.evaluate(collectStudioTelemetry, opts). Must stay 100% self-contained. */
export function collectStudioTelemetry(opts = {}) {
  const darkScheme = typeof opts.darkScheme === 'boolean'
    ? opts.darkScheme
    : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const vw = window.innerWidth, vh = window.innerHeight;
  // A classic scrollbar takes its width out of the page. Edges and overflow are judged on what the page can fill.
  const pageW = document.documentElement.clientWidth || vw;
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = paintCanvas.height = 1;
  const pctx = paintCanvas.getContext('2d', {willReadFrequently: true});
  const textCanvas = document.createElement('canvas').getContext('2d');
  const rgbaCache = new Map();

  const toRGBA = (color) => {
    if (!color || color === 'none' || color === 'transparent') return [0, 0, 0, 0];
    const key = String(color).trim();
    if (rgbaCache.has(key)) return rgbaCache.get(key);
    pctx.clearRect(0, 0, 1, 1);
    pctx.fillStyle = 'rgba(0, 0, 0, 0)';
    pctx.fillStyle = key;
    pctx.fillRect(0, 0, 1, 1);
    const d = pctx.getImageData(0, 0, 1, 1).data;
    const out = [d[0], d[1], d[2], d[3] / 255];
    rgbaCache.set(key, out);
    return out;
  };

  const compositeOver = ([fr, fg, fb, fa], [br, bg, bb, ba = 1]) => {
    const a = fa + ba * (1 - fa);
    if (a <= 0.0001) return [0, 0, 0, 0];
    return [
      (fr * fa + br * ba * (1 - fa)) / a,
      (fg * fa + bg * ba * (1 - fa)) / a,
      (fb * fa + bb * ba * (1 - fa)) / a,
      a,
    ];
  };

  const relLum = ([r, g, b]) => {
    const lin = (v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };

  const contrastRatio = (fg, bg) => {
    const l1 = relLum(fg), l2 = relLum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };

  // Explicit non-text SVG marks with a project-declared solid SVG viewport
  // backing. Compare shared paint colors without inferring arbitrary layers.
  if (opts.graphicContrastOnly) {
    const roles=opts.graphicContrastRoles;
    if(!Array.isArray(roles)||!roles.length||roles.length>12||roles.some(role=>
      !role||Object.keys(role).some(k=>!['selector','backing','paint'].includes(k))||
      typeof role.selector!=='string'||!role.selector.trim()||typeof role.backing!=='string'||!role.backing.trim()||
      !['stroke','fill'].includes(role.paint))||new Set(roles.map(role=>JSON.stringify([role.selector,role.paint,role.backing]))).size!==roles.length){
      throw new TypeError('Provide 1–12 distinct graphic roles with selector, solid SVG backing and stroke or fill');
    }
    return {graphicContrastRoles:roles.map(role=>{
      const unchecked=reason=>({...role,status:'unchecked',reason});
      const targets=document.querySelectorAll(role.selector),backings=document.querySelectorAll(role.backing);
      if(targets.length!==1||backings.length!==1)return unchecked('Expected one mark and one declared backing');
      const mark=targets[0],backing=backings[0];
      if(backing.localName!=='svg'||mark.ownerSVGElement!==backing||!['path','circle','ellipse','rect','line','polyline','polygon'].includes(mark.localName))
        return unchecked('Expected a non-text SVG shape in its declared SVG viewport');
      const css=getComputedStyle(mark),bgStyle=getComputedStyle(backing);
      if(css.visibility!=='visible')return unchecked('Mark is not rendered');
      for(let ancestor=mark;ancestor;ancestor=ancestor.parentElement){
        const style=getComputedStyle(ancestor);
        if(style.display==='none'||Number(style.opacity)<.995||style.contentVisibility==='hidden'||style.filter!=='none'||style.mixBlendMode!=='normal'||
           [style.backdropFilter,style.maskImage,style.webkitMaskImage,style.clipPath].some(value=>value&&value!=='none')){
          return unchecked('Hidden, filtered, clipped or composited graphic needs visual evidence');
        }
      }
      if(bgStyle.backgroundImage!=='none'||bgStyle.backgroundClip==='text')return unchecked('Backing is not a solid SVG background');
      const bg=toRGBA(bgStyle.backgroundColor);
      if(bg[3]<.995)return unchecked('Declared backing must be opaque');
      const box=mark.getBoundingClientRect(),surface=backing.getBoundingClientRect();
      if(Math.max(box.width,box.height)<=.5||box.right<=0||box.bottom<=0||box.left>=vw||box.top>=vh||
         box.left<surface.left-1||box.right>surface.right+1||box.top<surface.top-1||box.bottom>surface.bottom+1||
         (role.paint==='fill'&&(!box.width||!box.height)))return unchecked('Mark has no visible geometry within its backing');
      const paint=css[role.paint],opacity=Number(css[role.paint+'Opacity']);
      if(!CSS.supports('color',paint)||!Number.isFinite(opacity)||opacity<=0||(role.paint==='stroke'&&!(parseFloat(css.strokeWidth)>0)))
        return unchecked('Declared paint is absent or not a solid color');
      const fg=[...toRGBA(paint)];fg[3]*=opacity;
      if(fg[3]<=0)return unchecked('Declared paint is transparent');
      const ratio=contrastRatio(compositeOver(fg,bg),bg);
      return {...role,status:ratio<3?'fail':'pass',ratio:Math.floor(ratio*1000)/1000,minimum:3,method:'declared-solid-svg-backing'};
    })};
  }

  const toHSL = ([r, g, b]) => {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), l = (max + min) / 2, d = max - min;
    let h = 0;
    if (d) h = max === rn ? ((gn - bn) / d) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
    const s = d ? d / (1 - Math.abs(2 * l - 1) || 1) : 0;
    return [((h * 60) + 360) % 360, s, l];
  };

  const toOKLCH = ([r, g, b]) => {
    const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const R = lin(r), G = lin(g), B = lin(b);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const Bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return {L, C: Math.hypot(A, Bk), H: (Math.atan2(Bk, A) * 180 / Math.PI + 360) % 360};
  };

  const hiddenVisCache = new WeakMap();
  const isAncestorHidden = (el) => {
    const chain = [];
    let hidden = false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (hiddenVisCache.has(n)) { hidden = hiddenVisCache.get(n); break; }
      chain.push(n);
      const ns = getComputedStyle(n);
      if (ns.display === 'none' || ns.visibility === 'hidden' || ns.visibility === 'collapse' || Number(ns.opacity) <= 0.01) {
        hidden = true;
        break;
      }
    }
    for (const n of chain) hiddenVisCache.set(n, hidden);
    return hidden;
  };

  const isPaintedVis = (el) => {
    if (!el || el.nodeType !== 1) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0.5 || r.height <= 0.5) return false;
    if (isAncestorHidden(el)) return false;
    if (el.closest('[hidden], [inert], template, script, style, noscript')) return false;
    return true;
  };

  const isVisuallyHidden = (el) => {
    if (!el || el.nodeType !== 1) return true;
    const er = el.getBoundingClientRect();
    if (er.width <= 2 && er.height <= 2) return true;
    for (let n = el; n && n.nodeType === 1 && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      const ns = getComputedStyle(n);
      if (/^rect\(\s*0(?:px)?[,\s]+0(?:px)?[,\s]+0(?:px)?[,\s]+0(?:px)?\s*\)$/i.test(ns.clip || '')) return true;
      if (/^inset\(\s*(?:50|100)%/i.test(ns.clipPath || '')) return true;
      const nr = n.getBoundingClientRect();
      if (nr.width <= 2 && nr.height <= 2 && (ns.overflow === 'hidden' || ns.overflow === 'clip' || ns.position === 'absolute' || ns.position === 'fixed')) return true;
    }
    return false;
  };

  const isVis = (el) => {
    if (!isPaintedVis(el)) return false;
    if (el.closest('[aria-hidden="true"]')) return false;
    if (isVisuallyHidden(el)) return false;
    return true;
  };

  const isOffscreenOverlay = (el) => {
    const r = el.getBoundingClientRect();
    if (r.right <= 1 || r.left >= vw - 1 || r.bottom <= 1) return true;
    for (let n = el; n && n.nodeType === 1 && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (n.matches('dialog:not([open])')) return true;
      const ns = getComputedStyle(n);
      if (ns.position === 'fixed' && (r.top >= vh - 1 || r.bottom <= 1 || r.left >= vw - 1 || r.right <= 1)) return true;
    }
    return false;
  };

  const hasPointerEventsNone = (el) => {
    for (let n = el; n && n.nodeType === 1 && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (getComputedStyle(n).pointerEvents === 'none') return true;
    }
    return false;
  };

  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
  const shortLabel = (el) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''} "${(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 36)}"`;
  const clsStr = (el) => (typeof el.className === 'string' ? el.className : el.className?.baseVal || '');
  const isReticleOverlay = (el) => !!(el && el.nodeType === 1 && el.closest('[data-reticle-cursor], [data-craft-toy="coordinate-reticle-cursor"]'));
  const primaryFont = (ff) => String(ff || '').split(',')[0].trim().replace(/^["']|["']$/g, '');

  const extractGradientColors = (bgImg) => {
    if (!bgImg || bgImg === 'none' || !/gradient\(/i.test(bgImg)) return [];
    const tokens = bgImg.match(/(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\((?:[^()]|\([^()]*\))*\)|#[0-9a-f]{3,8}\b|\b(?:purple|indigo|violet|rebeccapurple|blueviolet|mediumpurple|slateblue|fuchsia|magenta|blue|royalblue|dodgerblue|cornflowerblue|cyan|pink|hotpink)\b/gi) || [];
    return tokens.map((t) => ({raw: t, rgba: toRGBA(t)})).filter((x) => x.rgba[3] > 0.05);
  };

  const allNodes = [...document.body.querySelectorAll('*')].slice(0, 5000);
  const visNodes = allNodes.filter(isVis);
  const textNodes = visNodes.filter((el) => !el.closest('svg') && ownText(el).length > 0);
  const headings = visNodes.filter((el) => el.matches('h1,h2,h3,[role=heading]'));
  const mediaRects = [...document.body.querySelectorAll('img,video,canvas,picture')]
    .filter((el) => isPaintedVis(el) && !isVisuallyHidden(el))
    .map((m) => [m, m.getBoundingClientRect()])
    .filter(([, q]) => q.width > 80 && q.height > 48);

  // Root canvas fallback color (respecting color-scheme).
  const rootScheme = getComputedStyle(document.documentElement).colorScheme || '';
  const rootCanvas = (darkScheme && /\bdark\b/.test(rootScheme)) ? [18, 18, 18, 1] : [255, 255, 255, 1];

  const resolveEffectiveBg = (el) => {
    const chain = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      chain.push(n);
    }
    chain.reverse(); // outermost (html) -> innermost (el)
    let bg = [...rootCanvas];
    let imageBacked = false;
    let gradientStops = null;
    for (const n of chain) {
      const cs = getComputedStyle(n);
      const op = Math.max(0, Math.min(1, Number(cs.opacity)));
      // CSS paint order: background-color paints UNDERNEATH background-image on the same box.
      const c = toRGBA(cs.backgroundColor);
      if (c[3] > 0.005) {
        const effA = c[3] * op;
        bg = compositeOver([c[0], c[1], c[2], effA], bg);
        if (effA >= 0.995) {
          imageBacked = false;
          gradientStops = null;
        } else if (gradientStops) {
          gradientStops = gradientStops.map((stopBg) => compositeOver([c[0], c[1], c[2], effA], stopBg));
        }
      }
      const bgImg = cs.backgroundImage;
      if (bgImg && bgImg !== 'none') {
        if (/url\(/i.test(bgImg) && (opts.contrastOnly || !/data:image\/svg\+xml/i.test(bgImg))) {
          imageBacked = true;
          gradientStops = null;
        } else if (/gradient\(/i.test(bgImg)) {
          const stops = extractGradientColors(bgImg);
          if (stops.length) {
            imageBacked = false;
            gradientStops = stops.map((st) => compositeOver([st.rgba[0], st.rgba[1], st.rgba[2], st.rgba[3] * op], bg));
          }
        }
      }
    }
    return {bg, imageBacked, gradientStops};
  };

  // Effective opacity chain for foreground text.
  const effectiveOpacity = (el) => {
    let op = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const v = Number(getComputedStyle(n).opacity);
      if (Number.isFinite(v)) op *= Math.max(0, Math.min(1, v));
    }
    return op;
  };

  // 1. Core mechanical metrics (backwards-compatible with design_review)
  const checkEls = [...document.querySelectorAll('button,a[href],input,select,h1,h2,h3,p')]
    .filter((e) => e.getClientRects().length && isVis(e) && !isOffscreenOverlay(e));
  // An ellipsis is a decision about a long name. Text cut off without one is a fault.
  const clippedEls = checkEls.filter((e) => {
    if (e.closest('[role=dialog],[aria-modal=true],dialog,.drawer,.modal') && hasPointerEventsNone(e)) return false;
    const cs = getComputedStyle(e);
    return e.clientWidth > 2 && e.scrollWidth > e.clientWidth + 1 && ['hidden', 'clip'].includes(cs.overflowX) && cs.textOverflow !== 'ellipsis';
  });
  const clipped = clippedEls.length;
  const controlBoxes = checkEls
    .filter((e) => e.matches('button,input,select') && !hasPointerEventsNone(e))
    .slice(0, 150)
    .map((e) => e.getBoundingClientRect())
    .filter((b) => b.width > 2 && b.height > 2);
  let overlaps = 0;
  for (let i = 0; i < controlBoxes.length; i++) {
    const a = controlBoxes[i];
    for (let j = i + 1; j < controlBoxes.length; j++) {
      const b = controlBoxes[j];
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) overlaps++;
    }
  }
  // A styled label can delegate to a native control. Keep this predicate in sync
  // with the separately serialized keyboard probe. Opacity alone does not prevent Tab.
  const nativeLabel = el => {
    const control = el?.matches('label:not([role=button])') && el.control;
    return control && control.matches('input:enabled,select:enabled,textarea:enabled') && control.tabIndex >= 0
      && !control.closest('[inert],[aria-hidden="true"]') && control.getClientRects().length > 0
      && getComputedStyle(control).visibility === 'visible';
  };
  const inertActions = [...document.querySelectorAll('.cta,.btn,[role=button]')]
    .filter((el) => el.getClientRects().length && !el.closest('button,a[href]') && !el.querySelector('button,a[href]') && el.tabIndex < 0 && !nativeLabel(el)).length;
  // A script may handle a fragment. Report the missing static target as a question, never
  // assume a broken control or mark an action as working from the markup alone.
  const unresolvedLinks = [...document.querySelectorAll('a[href]')].filter((a) => {
    if (!isVis(a) || a.closest('[inert]') || a.hasAttribute('download')) return false;
    const href = a.getAttribute('href').trim();
    if (!href || href === '#') return true;
    if (!href.startsWith('#') || /^#(?:top$|[!/]|:~:text=)/i.test(href)) return false;
    let id;
    try { id = decodeURIComponent(href.slice(1)); } catch { return true; }
    return !document.getElementById(id) && ![...document.getElementsByName(id)].some(el => el.tagName === 'A');
  }).length;
  const brokenImage = [...document.images].some(i => isVis(i) && i.complete && i.naturalWidth === 0 &&
    (i.currentSrc || i.getAttribute('src') || i.getAttribute('srcset')));
  const overflow = Math.max(0, Math.round(document.documentElement.scrollWidth - pageW));

  // 2. Real WCAG 2.1 contrast audit across visible text nodes
  const contrastIssues = [];
  // A sliding thumb or a wash can sit behind a label as its sibling. The colour under the letters is that element's.
  const paintedBehind = el => {
    const rects = [...el.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>{
      const range=document.createRange(); range.selectNode(n); return range.getBoundingClientRect();
    });
    if (!rects.length) return null;
    const r = {left:Math.min(...rects.map(b=>b.left)),right:Math.max(...rects.map(b=>b.right)),
      top:Math.min(...rects.map(b=>b.top)),bottom:Math.max(...rects.map(b=>b.bottom))};
    const level = css => css.zIndex === 'auto' ? 0 : Number(css.zIndex);
    let branch = el;
    const above=[];
    for (let host = el.parentElement, hops = 0; host && hops < 3; branch=host,host=host.parentElement,hops++) {
      const branchCss = getComputedStyle(branch), hostCss = getComputedStyle(host);
      // An opaque intervening fill covers a wash outside that branch. Simple
      // translucent fills can be composited above the sibling in paint order.
      const branchColor=toRGBA(branchCss.backgroundColor);
      if (branchColor[3] >= .995 || branchCss.backgroundImage !== 'none' || effectiveOpacity(branch)<.995) return null;
      above.push(branchColor);
      const candidates = [];
      const isolated = hostCss.isolation === 'isolate' || hostCss.zIndex !== 'auto' || hostCss.transform !== 'none';
      for (const sib of host.children) {
        if (sib === branch || sib.contains(el) || (sib.textContent || '').trim()) continue;
        const cs = getComputedStyle(sib), b = sib.getBoundingClientRect(), c = toRGBA(cs.backgroundColor);
        if (cs.position !== 'absolute' || c[3]*Number(cs.opacity) <= .05 || effectiveOpacity(host) < .995 || cs.backgroundImage !== 'none' || cs.mixBlendMode !== 'normal' || cs.filter !== 'none') continue;
        const z = level(cs), branchZ=level(branchCss);
        // Only promote a solid sibling when its simple stacking order puts it
        // behind the text. A negative z-index needs an isolated host.
        if (z < 0 && !isolated) continue;
        const earlier = !!(sib.compareDocumentPosition(branch) & Node.DOCUMENT_POSITION_FOLLOWING);
        const behind = z < branchZ || (z === branchZ && earlier && (branchCss.position !== 'static' || branchCss.zIndex !== 'auto'));
        if (!behind || b.left > r.left+2 || b.right < r.right-2 || b.top > r.top+2 || b.bottom < r.bottom-2) continue;
        candidates.push({sib,z,c:[c[0],c[1],c[2],c[3]*Number(cs.opacity)]});
      }
      if (candidates.length) {
        const backdrop=resolveEffectiveBg(host);
        if (backdrop.imageBacked || backdrop.gradientStops) return null;
        candidates.sort((a,b)=>a.z-b.z || ((a.sib.compareDocumentPosition(b.sib)&Node.DOCUMENT_POSITION_FOLLOWING)?-1:1));
        let painted=backdrop.bg;
        for (const {c} of candidates) painted=compositeOver(c,painted);
        for (const c of above.slice().reverse()) painted=compositeOver(c,painted);
        return painted;
      }
    }
    return null;
  };
  const roleSelectors=opts.contrastRoles ?? [];
  if (opts.contrastOnly && (!Array.isArray(roleSelectors)||!roleSelectors.length||roleSelectors.length>12||
      new Set(roleSelectors).size!==roleSelectors.length||roleSelectors.some(s=>typeof s!=='string'||!s.trim()))) {
    throw new TypeError('Provide 1–12 distinct contrast role selectors');
  }
  const roleTargets = opts.contrastOnly ? roleSelectors.map(selector=> {
    const matches=document.querySelectorAll(selector);
    if(matches.length!==1||!isVis(matches[0]))return null;
    const box=matches[0].getBoundingClientRect();
    return box.right>0&&box.left<vw&&box.bottom>0&&box.top<vh?matches[0]:null;
  }) : [];
  const samples=new Map();
  const record=(el,sample)=>{if(opts.contrastOnly)samples.set(el,sample)};
  let photoTextCandidates = 0;
  for (const el of textNodes) {
    if (isReticleOverlay(el)) continue;
    const text = ownText(el);
    if (text.length < 2 && !el.closest('button,a[href],input,[role=button],[role=switch],[role=tab]') &&
      !roleTargets.some(target=>target?.contains(el))) continue;
    if (el.closest('button:disabled,input:disabled,select:disabled,textarea:disabled,[aria-disabled="true"],[aria-busy="true"],del,s')) {
      record(el,{status:'unchecked',reason:'Disabled, busy or struck-through text'});continue;
    }
    if (opts.contrastOnly) {
      let complex=false;
      for(let ancestor=el;ancestor;ancestor=ancestor.parentElement){
        const css=getComputedStyle(ancestor);
        if(css.filter!=='none'||css.mixBlendMode!=='normal'||(css.backdropFilter&&css.backdropFilter!=='none')){complex=true;break}
      }
      if(complex){record(el,{status:'unchecked',reason:'Blend or filter needs pixel evidence'});continue}
    }
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize) || 16;
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const large = size >= 24 || (weight >= 700 && size >= 18.66);
    const minRatio = large ? 3.0 : 4.5;

    const {bg, imageBacked, gradientStops} = resolveEffectiveBg(el);
    if (imageBacked) { photoTextCandidates++; record(el,{status:'unchecked',reason:'Image-backed text needs pixel evidence'});continue; }

    // Skip transparent-backed text physically layered over a raster photo/video
    const ownBg = toRGBA(cs.backgroundColor);
    if (ownBg[3] < 0.85) {
      const tr = el.getBoundingClientRect();
      const cx = tr.left + tr.width / 2, cy = tr.top + tr.height / 2;
      const onMedia = mediaRects.some(([m, q]) => !el.contains(m) && q.width >= tr.width * 0.8 && q.left <= cx && q.right >= cx && q.top <= cy && q.bottom >= cy);
      if (onMedia) { photoTextCandidates++; record(el,{status:'unchecked',reason:'Text over media needs pixel evidence'});continue; }
    }

    const rawFg = toRGBA(cs.color);
    const fgAlpha = rawFg[3] * effectiveOpacity(el);
    let ratio, method='solid';
    if (gradientStops && gradientStops.length) {
      method='gradient-stops';
      // Evaluate against the worst-contrast gradient stop so faint text on gradients is caught.
      ratio = Math.min(...gradientStops.map((stopBg) => {
        const effFg = compositeOver([rawFg[0], rawFg[1], rawFg[2], fgAlpha], stopBg);
        return contrastRatio(effFg, stopBg);
      }));
    } else {
      const behind = ownBg[3]<.995 ? paintedBehind(el) : null, actualBg = behind || bg;
      if (behind) method='painted-sibling';
      const effFg = compositeOver([rawFg[0], rawFg[1], rawFg[2], fgAlpha], actualBg);
      ratio = contrastRatio(effFg, actualBg);
    }
    record(el,{status:ratio<minRatio?'fail':'pass',ratio:Math.floor(ratio*1000)/1000,minimum:minRatio,method});
    if (ratio < minRatio - 0.05) {
      contrastIssues.push(`${ratio.toFixed(2)}:1 (needs ${minRatio}:1) ${shortLabel(el)}`);
    }
  }
  if (opts.contrastOnly) return {contrastRoles:roleSelectors.map((selector,i)=>{
    const target=roleTargets[i];
    const selected=target?[...samples].filter(([el])=>target.contains(el)).map(([,sample])=>sample):[];
    const status=selected.some(sample=>sample.status==='fail')?'fail':
      selected.length&&selected.every(sample=>sample.status==='pass')?'pass':'unchecked';
    return {selector,status,samples:selected,...(!selected.length?{reason:'No unique rendered text role in the viewport'}:{})};
  })};

  // 3. Fonts & Typography telemetry
  const loadedFontsSet = new Set();
  let missingFonts = 0;
  if (document.fonts) {
    for (const f of document.fonts) {
      if (f.status === 'error') missingFonts++;
      else if (f.status === 'loaded') loadedFontsSet.add(f.family.replace(/^["']|["']$/g, ''));
    }
  }
  const loadedFonts = [...loadedFontsSet].sort();

  const h1 = [...document.querySelectorAll('h1')].find(isVis) || headings[0] || null;
  const h1Style = h1 ? getComputedStyle(h1) : null;
  const h1Size = h1Style ? +(parseFloat(h1Style.fontSize) || 0).toFixed(1) : 0;
  const h1TrackingPx = h1Style && h1Style.letterSpacing !== 'normal' ? (parseFloat(h1Style.letterSpacing) || 0) : 0;
  const h1TrackingEm = h1Size > 0 ? +(h1TrackingPx / h1Size).toFixed(4) : 0;
  const h1LineHeightPx = h1Style ? (h1Style.lineHeight === 'normal' ? h1Size * 1.2 : (parseFloat(h1Style.lineHeight) || h1Size * 1.2)) : 0;
  const h1LineHeight = h1Size > 0 ? +(h1LineHeightPx / h1Size).toFixed(2) : 0;
  const headingFont = h1Style ? primaryFont(h1Style.fontFamily) : '';

  const proseNodes = visNodes.filter((el) => el.matches('p') && ownText(el).length >= 30 && !el.closest('nav,footer,header,table,[role=table],[data-seenry-index],[data-seenry-colophon]'));
  const bodySizeSamples = (proseNodes.length ? proseNodes : textNodes.filter((el) => !el.matches('h1,h2,h3,h4,h5,h6') && !el.closest('nav,footer'))).map((el) => parseFloat(getComputedStyle(el).fontSize) || 16).sort((a, b) => a - b);
  const bodyEl = proseNodes[0] || document.body;
  const bodyStyle = getComputedStyle(bodyEl);
  const bodySize = bodySizeSamples.length ? +bodySizeSamples[Math.floor(bodySizeSamples.length / 2)].toFixed(1) : +(parseFloat(getComputedStyle(document.body).fontSize) || 16).toFixed(1);
  const bodyFont = primaryFont(bodyStyle.fontFamily);
  const displayToBodyRatio = bodySize > 0 && h1Size > 0 ? +(h1Size / bodySize).toFixed(2) : 0;

  let bodyMeasureCh = 0;
  const sampleChars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  for (const p of proseNodes.slice(0, 40)) {
    const cs = getComputedStyle(p);
    const rect = p.getBoundingClientRect();
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const contentW = Math.max(0, rect.width - padX);
    if (contentW < 80) continue;
    textCanvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const avgChar = textCanvas.measureText(sampleChars).width / sampleChars.length || (parseFloat(cs.fontSize) * 0.52);
    const ch = Math.round(contentW / avgChar);
    if (ch > bodyMeasureCh) bodyMeasureCh = ch;
  }

  // v7.5.0: Median computed body line-height ratio on multi-line <p> prose (>= 60 chars)
  const bodyLineHeightSamples = [];
  for (const p of visNodes) {
    if (p.tagName !== 'P') continue;
    if (p.closest('nav,footer,header,table,[role=table],[data-seenry-index],[data-seenry-colophon],figcaption,button,a')) continue;
    const fullText = (p.textContent || '').replace(/\s+/g, ' ').trim();
    if (fullText.length < 60) continue;
    const cs = getComputedStyle(p);
    const fz = parseFloat(cs.fontSize) || 0;
    if (fz < 12 || fz > 24) continue;
    const lhPx = cs.lineHeight === 'normal' ? fz * 1.2 : (parseFloat(cs.lineHeight) || fz * 1.2);
    const rect = p.getBoundingClientRect();
    if (rect.height < lhPx * 1.45) continue;
    const ratio = lhPx / fz;
    if (Number.isFinite(ratio) && ratio > 0.5 && ratio < 4.0) bodyLineHeightSamples.push(ratio);
  }
  bodyLineHeightSamples.sort((a, b) => a - b);
  const bodyLineHeight = bodyLineHeightSamples.length
    ? +bodyLineHeightSamples[Math.floor(bodyLineHeightSamples.length / 2)].toFixed(2)
    : null;

  // Archetype, workspace shell, and early v11 Otherkind monograph geometry (needed by monoscale, hierarchy, and dotted-link rules)
  const foldBottom = Math.min(vh, 900);
  const navAside = [...document.querySelectorAll('aside')].find((a) =>
    !a.closest('main,article,section')
    && !a.matches('[role="dialog"],[aria-modal="true"],.drawer,.modal')
    && (isVis(a) || !!a.querySelector('nav,[role="navigation"],[data-nav]'))
  );
  const mainWorkspace = [...document.querySelectorAll('main')].find((m) => isVis(m));
  const hasAsideMainShell = !!(navAside && mainWorkspace && !mainWorkspace.contains(navAside) && (
    navAside.parentElement === mainWorkspace.parentElement
    || (isVis(navAside) && navAside.getBoundingClientRect().height >= Math.min(vh, 600) * 0.5 && navAside.getBoundingClientRect().width <= 380)
    || !!navAside.querySelector('nav,[role="navigation"],[data-nav]')
  ));
  const docArchetype = String(opts.archetype || document.documentElement.getAttribute('data-seenry-archetype') || document.body.getAttribute('data-seenry-archetype') || '').trim().toLowerCase();
  const docLineage = String(opts.lineage || document.documentElement.getAttribute('data-seenry-lineage') || document.body.getAttribute('data-seenry-lineage') || '').trim().toLowerCase();
  const appSurface = !!(opts.app || docArchetype === 'dashboard' || docArchetype === 'crm' || document.querySelector('[data-seenry-surface="app"]') || (!docArchetype && hasAsideMainShell));

  const isSvgVis = (el) => {
    if (!el || el.nodeType !== 1) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0.5 || r.height <= 0.5) return false;
    if (isAncestorHidden(el)) return false;
    if (el.closest('template, script, style, noscript')) return false;
    return true;
  };
  const isInLogoWall = (sv) => !!sv.closest('[data-proof], .logo-wall, .logo-row, .logo-grid, .logo-item, .logo-strip, .logo-marquee, .partners, .partner-logos, .merchant-badge, .brand-badge, [class*="logo-wall" i], [class*="logo-row" i], [class*="partner-logo" i]');
  const topHeader = [...document.querySelectorAll('header')].find((h) => isVis(h) && !h.closest('main,article,section,aside'));

  // v11: Fixed bottom utility / timezone dock
  const COOKIE_DOCK_RE = /cookie|consent|gdpr|privacy-banner|onetrust/i;
  const fixedBottomDockEls = visNodes.filter((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' || isReticleOverlay(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.bottom < vh - 12 || r.top > vh - 20) return false;
    if (r.height < 28 || r.height > 80 || r.width < vw * 0.45) return false;
    if (docArchetype === 'mobile-app' && el.matches('[role="tablist"], .tab-bar, .bottom-tabs, .capsule-tabs')) return false;
    const meta = `${el.id || ''} ${clsStr(el)} ${el.getAttribute('aria-label') || ''} ${(el.textContent || '').slice(0, 120)}`;
    if (COOKIE_DOCK_RE.test(meta)) return false;
    const hasClock = !!el.querySelector('time, [data-clock]')
      || el.matches('[data-timezone-dock]')
      || !!el.querySelector('[data-timezone-dock]')
      || /\b\d{1,2}:\d{2}\b/.test(el.textContent || '');
    const utilLinks = [...el.querySelectorAll('a[href], button')].filter(isVis).length;
    return hasClock || utilLinks >= 2;
  });
  const hasFixedBottomDock = fixedBottomDockEls.length > 0;

  // v11: Narrow centered editorial monograph column (vw >= 1024, non-app)
  let narrowEditorialColumn = false;
  if (vw >= 1024 && !appSurface) {
    const topHeaderLinks = topHeader
      ? [...topHeader.querySelectorAll('a[href]')].filter((a) => isVis(a) && !isOffscreenOverlay(a)).length
      : 0;
    if (!topHeader || topHeaderLinks <= 2) {
      const colRoot = mainWorkspace || document.body;
      const hasFixedAnc = (el) => {
        for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
          if (getComputedStyle(n).position === 'fixed') return true;
        }
        return false;
      };
      const editorialBlocks = [...colRoot.querySelectorAll('h1,h2,h3,h4,p,img,video,canvas,svg,figure,article,form,table,ul,ol,blockquote,[data-craft-toy]')].filter((el) => {
        if (!isSvgVis(el)) return false;
        if (el.closest('header, nav, footer, [data-timezone-dock], [data-reticle-cursor], [data-craft-toy="coordinate-reticle-cursor"], [aria-hidden="true"]')) return false;
        if (fixedBottomDockEls.some((d) => d === el || d.contains(el))) return false;
        if (hasFixedAnc(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 40 && r.height >= 12;
      });
      if (editorialBlocks.length >= 2) {
        let minL = Infinity, maxR = -Infinity;
        for (const el of editorialBlocks) {
          const r = el.getBoundingClientRect();
          if (r.left < minL) minL = r.left;
          if (r.right > maxR) maxR = r.right;
        }
        const colW = maxR - minL;
        const colCenter = (minL + maxR) / 2;
        if (colW >= 280 && colW <= 620 && Math.abs(colCenter - vw / 2) <= 64) {
          narrowEditorialColumn = true;
        }
      }
    }
  }

  // v11: Colossal interactive inline SVG wordmark in fold (wired into brand.hasCustomWordmark & monoscale)
  const interactiveWordmarkSvgs = [...document.querySelectorAll('svg')].filter((sv) => {
    if (!isSvgVis(sv)) return false;
    if (sv.closest('footer') || isInLogoWall(sv)) return false;
    if (sv.querySelectorAll('text').length >= 4) return false;
    const r = sv.getBoundingClientRect();
    if (r.top >= foldBottom || r.bottom <= 0) return false;
    if (r.width < 140 || r.height < 36) return false;
    const prims = sv.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse').length;
    if (prims < 2) return false;
    const hasHook = sv.matches('[data-wordmark],[data-bezier-wordmark],[data-craft-toy="bezier-wordmark-inspector"],.wordmark')
      || !!sv.closest('[data-bezier-wordmark],[data-craft-toy="bezier-wordmark-inspector"],[data-wordmark],.wordmark');
    const hasBezierChildren = !!sv.querySelector('.anchor,.handle,[data-anchor],[data-handle],.bezier-overlay,[data-bezier-overlay]');
    return hasHook || hasBezierChildren || (narrowEditorialColumn && !topHeader);
  });
  const hasInteractiveSvgWordmark = interactiveWordmarkSvgs.length > 0;

  // Detect deliberate Swiss / Otherkind quiet-monograph monoscale (e.g. The New Company 13px, Are.na 12.5px, Otherkind 14px)
  const explicitMonoscale = !!(document.documentElement.hasAttribute('data-seenry-monoscale')
    || document.body.hasAttribute('data-seenry-monoscale')
    || document.querySelector('[data-seenry-monoscale],[data-scale="monoscale"]'));
  let hairlineRulesTotal = 0;
  for (const el of visNodes) {
    const cs = getComputedStyle(el);
    const hasHairline = ['Top', 'Right', 'Bottom', 'Left'].some((side) => {
      const bw = parseFloat(cs[`border${side}Width`]) || 0;
      return bw >= 0.5 && bw <= 1.25 && cs[`border${side}Style`] !== 'none' && toRGBA(cs[`border${side}Color`])[3] > 0.04;
    });
    if (el.tagName === 'HR' || hasHairline) hairlineRulesTotal++;
  }
  const allHeadingSizes = headings.map((h) => parseFloat(getComputedStyle(h).fontSize) || 0).filter(Boolean);
  const maxHeadingSize = allHeadingSizes.length ? Math.max(...allHeadingSizes) : h1Size;
  const quietMonographMonoscale = narrowEditorialColumn
    && !topHeader
    && (hasInteractiveSvgWordmark || hasFixedBottomDock)
    && h1Size > 0
    && h1Size <= 22
    && maxHeadingSize <= 24
    && displayToBodyRatio >= 0.9
    && displayToBodyRatio <= 1.45;
  const inferredMonoscale = (h1Size > 0 && h1Size <= 16 && maxHeadingSize <= 18 && displayToBodyRatio >= 0.9 && displayToBodyRatio <= 1.25 && hairlineRulesTotal >= 3)
    || quietMonographMonoscale;
  const isMonoscale = explicitMonoscale || inferredMonoscale;

  // Hierarchy check ("clear" vs "unclear") — calibrated to archetype so dense dashboards never false-positive
  const minRatioForWidth = appSurface ? 1.35 : 1.6;
  const h2 = [...document.querySelectorAll('h2')].find(isVis);
  const h2Size = h2 ? parseFloat(getComputedStyle(h2).fontSize) || 0 : 0;
  const dashboardMarketingHero = appSurface && h1Size > 48;
  // A compact page title can introduce a programme or a live specimen.
  // Keep actual H1 measurements intact. Only credit an identifiable display
  // in the opening, never an arbitrary large heading later down the page.
  let contentDisplaySize = 0;
  if (h1?.matches('h1') && mainWorkspace && !appSurface && ['','landing','marketing','ecommerce','studio'].includes(docArchetype)) {
    const openingSize = (el, minWidth = vw * .2) => {
      if (!isVis(el) || !el.textContent.trim() || el.closest('nav,footer,aside,dialog,[hidden]')) return 0;
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.top >= vh * .8 || r.left >= vw || r.right <= 0 || r.width < minWidth) return 0;
      return parseFloat(getComputedStyle(el).fontSize) || 0;
    };
    if (topHeader?.contains(h1) && h2 && mainWorkspace.contains(h2)) {
      const item = h2.closest('article,li');
      const repeated = item && [...item.parentElement.children].some(sibling => {
        if (sibling === item || sibling.tagName !== item.tagName) return false;
        const title = sibling.querySelector('h2');
        return title && isVis(title) && title.textContent.trim() && parseFloat(getComputedStyle(title).fontSize) === h2Size;
      });
      // A short film name can be prominent in a narrow text column on a
      // wide image. Keep the width guard for tiny labels and lone headings.
      if (repeated) contentDisplaySize = openingSize(h2, Math.min(vw * .2, 3 * h2Size));
    }
    for (const el of mainWorkspace.querySelectorAll('[contenteditable][role="textbox"]')) {
      if (el.isContentEditable && el.matches('[aria-label],[aria-labelledby]') && !el.closest('form')) {
        contentDisplaySize = Math.max(contentDisplaySize, openingSize(el));
      }
    }
  }
  const contentLeads = contentDisplaySize > h1Size && contentDisplaySize >= h2Size && contentDisplaySize >= bodySize * minRatioForWidth;
  const hierarchyClear = !!h1 && !dashboardMarketingHero && (isMonoscale || contentLeads || (displayToBodyRatio >= minRatioForWidth && (!h2Size || h1Size >= h2Size)));
  const hierarchy = hierarchyClear ? 'clear' : 'unclear';

  // 4. Color telemetry: distinct saturated hues, default Tailwind blue/indigo, polarity, gradients
  const DEFAULT_BLUES = [
    [59, 130, 246, '#3b82f6'],
    [37, 99, 235, '#2563eb'],
    [43, 98, 227, '#2b62e3'],
    [99, 102, 241, '#6366f1'],
    [79, 70, 229, '#4f46e5'],
    [29, 78, 216, '#1d4ed8'],
  ];
  const isDefaultBlueRGBA = (rgba) => {
    if (rgba[3] < 0.4) return null;
    for (const [dr, dg, db, hex] of DEFAULT_BLUES) {
      if (Math.hypot(rgba[0] - dr, rgba[1] - dg, rgba[2] - db) < 14) return hex;
    }
    return null;
  };

  let usesDefaultBlue = false;
  const defaultBlueHits = [];
  const satHueSamples = [];
  let gradientCount = 0;
  const purpleGradients = [];
  const gradientEls = [];

  const bodyBg = resolveEffectiveBg(document.body).bg;
  const backgroundPolarity = relLum(bodyBg) < 0.35 ? 'dark' : 'light';

  for (const el of visNodes) {
    const tag = el.tagName.toLowerCase();
    if (['img', 'video', 'canvas', 'picture', 'iframe'].includes(tag)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const area = Math.min(r.width * r.height, vw * vh);

    // Check default blue on bg, color, border
    for (const cStr of [cs.backgroundColor, cs.color, cs.borderTopColor]) {
      const rgba = toRGBA(cStr);
      const hit = isDefaultBlueRGBA(rgba);
      if (hit) {
        usesDefaultBlue = true;
        if (defaultBlueHits.length < 8) defaultBlueHits.push(`${hit} on ${shortLabel(el)}`);
      }
      if (rgba[3] >= 0.45) {
        const lch = toOKLCH(rgba);
        if (lch.C >= 0.065 && lch.L > 0.14 && lch.L < 0.92) {
          const w = cStr === cs.backgroundColor ? area : cStr === cs.color ? area * 0.15 : Math.max(40, (r.width + r.height) * 2);
          satHueSamples.push([Math.round(lch.H), Math.max(1, Math.round(w))]);
        }
      }
    }

    // Gradients (exclude tiny <20px elements and mask-image fades)
    const bgImg = cs.backgroundImage;
    if (bgImg && bgImg !== 'none' && /gradient\(/i.test(bgImg) && r.width >= 20 && r.height >= 20) {
      gradientCount++;
      gradientEls.push(shortLabel(el));
      const stops = extractGradientColors(bgImg);
      let hasPurpleStop = false;
      let hasBlueIndigoStop = false;
      for (const st of stops) {
        const dbHit = isDefaultBlueRGBA(st.rgba);
        if (dbHit) {
          usesDefaultBlue = true;
          hasBlueIndigoStop = true;
          if (defaultBlueHits.length < 8) defaultBlueHits.push(`${dbHit} gradient on ${shortLabel(el)}`);
        }
        const [h, sat, l] = toHSL(st.rgba);
        const lch = toOKLCH(st.rgba);
        if (lch.C >= 0.065 && lch.L > 0.14 && lch.L < 0.92) {
          satHueSamples.push([Math.round(lch.H), Math.max(1, Math.round(area / Math.max(1, stops.length)))]);
        }
        if (sat >= 0.30 && l >= 0.14 && l <= 0.86) {
          if (h >= 240 && h <= 305) hasPurpleStop = true;
          if (h >= 210 && h < 245) hasBlueIndigoStop = true;
        }
      }
      if (hasPurpleStop && (stops.length >= 2 || hasBlueIndigoStop || area >= 8000)) {
        purpleGradients.push(`${shortLabel(el)}`);
      }
    }

    // Also catch blurred radial mesh blobs (filter: blur >= 20px on colored div)
    const blurMatch = (cs.filter || '').match(/blur\(\s*([\d.]+)px\s*\)/i);
    if (blurMatch && parseFloat(blurMatch[1]) >= 20 && r.width >= 80 && r.height >= 80) {
      const c = toRGBA(cs.backgroundColor);
      const [h, sat] = toHSL(c);
      if (c[3] > 0.1 && sat >= 0.3) {
        gradientCount++;
        if (h >= 225 && h <= 310) purpleGradients.push(`blur-blob ${shortLabel(el)}`);
      }
    }
  }

  // Merge saturated hue families within 40 degrees keeping >= 3% share
  let distinctSaturatedHues = 0;
  {
    const totalW = satHueSamples.reduce((acc, [, w]) => acc + w, 0);
    if (totalW > 0) {
      const sorted = [...satHueSamples].sort((a, b) => a[0] - b[0]);
      const groups = [];
      for (const [h, w] of sorted) {
        const g = groups[groups.length - 1];
        if (g && h - g.last <= 40) { g.sum += h * w; g.weight += w; g.last = h; }
        else groups.push({sum: h * w, weight: w, first: h, last: h});
      }
      if (groups.length > 1 && groups[0].first + 360 - groups[groups.length - 1].last <= 40) {
        const tail = groups.pop();
        groups[0].weight += tail.weight;
        groups[0].sum += tail.sum - 360 * tail.weight;
      }
      distinctSaturatedHues = groups.filter((g) => g.weight / totalW >= 0.03).length;
    }
  }

  // 5. Surfaces telemetry: shadows, nested cards, distinct radii, glassmorphism
  let shadowCount = 0;
  let glassmorphismCount = 0;
  const glassCards = [];
  const radiiSet = new Set();

  const hasDropShadow = (bs) => {
    if (!bs || bs === 'none') return false;
    const parts = bs.split(/,(?![^(]*\))/);
    return parts.some((sh) => {
      if (/rgba?\([^)]*,\s*0\)/.test(sh)) return false;
      const isInset = /\binset\b/i.test(sh);
      const nums = (sh.replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]+/gi, '').match(/-?[\d.]+px/g) || []).map(parseFloat);
      const [x = 0, y = 0, blur = 0, spread = 0] = nums;
      // Exclude pure 1px inset hairline borders (inset 0 0 0 1px)
      if (isInset && blur === 0 && Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(spread) <= 1.5) return false;
      return blur > 0 || Math.abs(x) > 1 || Math.abs(y) > 1 || Math.abs(spread) > 1.5;
    });
  };

  const hasAll4Borders = (cs) => ['Top', 'Right', 'Bottom', 'Left'].every((side) =>
    parseFloat(cs[`border${side}Width`]) >= 0.5 && cs[`border${side}Style`] !== 'none' && toRGBA(cs[`border${side}Color`])[3] > 0.04
  );

  const isArchitecturalHairlineCell = (el, cs) => {
    if (el.closest('[data-seenry-grid],[data-hairline-grid]')) return true;
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    if (rad > 4 || hasDropShadow(cs.boxShadow)) return false;
    const parent = el.parentElement;
    if (!parent) return false;
    const pcs = getComputedStyle(parent);
    // CSS grid with 0-2px hairline gap or collapsed border cells
    const gap = Math.max(parseFloat(pcs.columnGap) || 0, parseFloat(pcs.rowGap) || 0);
    if ((pcs.display === 'grid' || pcs.display === 'inline-grid') && gap <= 2) return true;
    // Partial border (only top/bottom/right/left rules, not a 4-sided floating card)
    if (!hasAll4Borders(cs)) return true;
    return false;
  };

  const isCardBox = (el) => {
    const tag = el.tagName.toLowerCase();
    if (['html', 'body', 'main', 'section', 'header', 'footer', 'nav', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'ul', 'ol', 'form', 'dialog', 'a', 'button', 'input', 'select', 'textarea', 'img', 'svg', 'picture', 'video', 'figure'].includes(tag)) return false;
    if (el.closest('table,[role=table]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 140 || r.height < 64 || r.width >= vw * 0.96) return false;
    const cs = getComputedStyle(el);
    if (isArchitecturalHairlineCell(el, cs)) return false;
    const shadow = hasDropShadow(cs.boxShadow);
    const all4 = hasAll4Borders(cs);
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const ownBg = toRGBA(cs.backgroundColor);
    const parentBg = el.parentElement ? resolveEffectiveBg(el.parentElement).bg : bodyBg;
    const distinctBg = ownBg[3] >= 0.35 && Math.hypot(ownBg[0] - parentBg[0], ownBg[1] - parentBg[1], ownBg[2] - parentBg[2]) >= 12;
    const glass = /blur\(/i.test(cs.backdropFilter || cs.webkitBackdropFilter || '') && ownBg[3] > 0.02 && ownBg[3] < 0.92;
    return shadow || glass || (all4 && (rad >= 4 || distinctBg || parseFloat(cs.paddingTop) >= 12)) || (distinctBg && rad >= 6 && parseFloat(cs.paddingTop) >= 12);
  };

  const cardNodes = new Set();
  for (const el of visNodes) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (hasDropShadow(cs.boxShadow)) shadowCount++;

    const bf = cs.backdropFilter || cs.webkitBackdropFilter || '';
    const bgA = toRGBA(cs.backgroundColor)[3];
    if (/blur\(\s*[1-9]/i.test(bf) && bgA > 0.01 && bgA < 0.93 && r.width >= 60 && r.height >= 28) {
      glassmorphismCount++;
      const isCompactNavOrDock = (el.closest('nav,header') || r.height <= 64) && r.width <= vw && (r.top <= 96 || r.bottom >= vh - 96);
      if (!isCompactNavOrDock || (parseFloat(cs.borderTopLeftRadius) || 0) >= 16) {
        glassCards.push(shortLabel(el));
      }
    }

    const rad = Math.round(parseFloat(cs.borderTopLeftRadius) || 0);
    if (rad > 0) {
      const isCircle = Math.abs(r.width - r.height) <= 4 && rad >= Math.min(r.width, r.height) / 2 - 1;
      if (!isCircle) {
        const isPill = rad >= 500 || (r.height > 0 && rad >= r.height / 2 - 1 && r.width > r.height * 1.15);
        radiiSet.add(isPill ? 999 : rad);
      }
    }

    if (isCardBox(el)) cardNodes.add(el);
  }

  let nestedCardDepth = 0;
  const nestedCardExamples = [];
  for (const card of cardNodes) {
    let depth = 1;
    for (let a = card.parentElement; a && a !== document.body; a = a.parentElement) {
      if (cardNodes.has(a)) depth++;
    }
    if (depth > nestedCardDepth) nestedCardDepth = depth;
    if (depth >= 2 && nestedCardExamples.length < 4) nestedCardExamples.push(`${shortLabel(card)} (depth ${depth})`);
  }
  const distinctRadii = [...radiiSet].sort((a, b) => a - b);

  // 5b. Rendered text and separators. Counts prompt inspection, not a grade.
  const hasVisibleSide = (cs, side) => {
    const bw = parseFloat(cs[`border${side}Width`]) || 0;
    return bw >= 0.75 && cs[`border${side}Style`] !== 'none' && toRGBA(cs[`border${side}Color`])[3] >= 0.04;
  };

  // Count painted words and numbers, not inherited styles on wrappers, icon
  // glyphs, closed menus or the range of weights declared by a variable font.
  // aria-hidden duplicates can still be visible (a price or a row number).
  const weights = new Set(), interfaceFamilies = new Set();
  // A product shown inside a page keeps its own scale, so the two are counted apart (the audit does the same).
  const pageSizes = new Set(), productSizes = new Set();
  let smallTextCount = 0;
  let subtitleDashCount = 0;
  let glyphIconCount = 0;
  // Inspect action text only. Leave dimensions, keyboard hints, prices,
  // supplied prose, and ordinary mathematical operators inside labels alone.
  const glyph = /^(?:[+\-−＋×✕✖✓✔‹›«»▶◀▸▾▲▼☰⋮⋯]|[\u2190-\u21ff]|\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f)\ufe0f?$/u;
  const symbolIcon = text => glyph.test(text) ||
    /(?:^|\s)(?:[＋↗↙←↑→↓↘↖×✕✓✔▾›‹☰]|\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f)\ufe0f?(?:\s|$)/u.test(text);
  let textRuleCount = 0;
  let sectionRuleCount = 0;
  const subtitleSelector = [
    '.subtitle,.subhead,.subheading,.kicker,.eyebrow,.dek,.tagline,.lead,.lede,[data-subtitle]',
    '[class*="-subtitle"],[class*="__subtitle"],[class*="-eyebrow"],[class*="__eyebrow"],[class*="-lede"]',
    ':is(h1,h2,h3,[role=heading]) + p,p:has(+ h1)',
  ].join(',');
  const labelSelector = 'h1,h2,h3,h4,h5,h6,[role=heading],figcaption,caption,legend,label,button,[role=button],a';
  const structuredRows = 'table,[role=table],[role=grid],[role=row],[role=listbox],[role=menu],[data-seenry-ledger],[data-seenry-grid],[data-hairline-grid]';
  const sectionSelector = [
    'main,header,footer,article,section,aside,details,dl,fieldset,[role=region],.section,.divider',
    // A page band can contain a nested heading or a group of controls.
    // Ignore the edges of individual fields, selected rows and buttons.
    ':is(main,[role=main],article) > div:not([role],[aria-selected],[aria-pressed]):has(:is(h1,h2,h3), > button ~ button)',
    'div:has(> :is(h1,h2,h3,[role=heading],button[aria-expanded][aria-controls]))',
  ].join(',');
  const isTextRule = (s, width, height) => {
    if (width < 12 || width > 160 || height > 3 || s.display === 'none' || s.visibility !== 'visible' || Number(s.opacity) === 0) return false;
    return (height >= 0.5 && toRGBA(s.backgroundColor)[3] >= 0.04) || hasVisibleSide(s, 'Top') || hasVisibleSide(s, 'Bottom');
  };
  for (const el of allNodes) {
    if (el.closest('svg,option,script,style,template,noscript,[data-audit-ignore],details:not([open]) > :not(summary:first-of-type)')) continue;
    const hasWords = !el.matches('details:not([open])') && /[\p{L}\p{N}]/u.test(ownText(el));
    const control = el.matches('input:not([type=hidden],[type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=image]),textarea')
      ? !!(el.value || el.placeholder) : el.matches('select') && !!el.selectedOptions.length;
    const subtitle = el.matches(subtitleSelector);
    if (!(hasWords || control || subtitle || el.matches(labelSelector))) continue;
    if (!isPaintedVis(el) || isVisuallyHidden(el) || isOffscreenOverlay(el)) continue;
    const cs = getComputedStyle(el);
    if (el.matches('button,a[href],[role=button]') && !el.querySelector('kbd,code,pre')) {
      const label = el.innerText?.trim() || '';
      if (label.length <= 100 && (symbolIcon(label) && !/\d\s*×\s*\d/.test(label) ||
          ['::before','::after'].some(side => {
            const s = getComputedStyle(el, side);
            return s.display !== 'none' && s.visibility === 'visible' && Number(s.opacity) > 0 &&
              glyph.test(s.content.replace(/^["']|["']$/g, '').trim());
          }))) glyphIconCount++;
    }
    if ((hasWords || control) && parseFloat(cs.fontSize) > 0) {
      const axis = cs.fontVariationSettings?.match(/["']wght["']\s+(\d+(?:\.\d+)?)/);
      const weight = Number(axis?.[1] ?? cs.fontWeight);
      if (Number.isFinite(weight) && weight > 0) weights.add(weight);
      (el.closest('.frame,.piece,.phone,[data-scale]') ? productSizes : pageSizes).add(Math.round(parseFloat(cs.fontSize) * 10) / 10);
      // First declared family only. A loaded font may serve a single glyph
      // or a code sample. No family names are needed in this observation.
      if (!el.closest('pre,code,kbd,samp')) {
        const family = cs.fontFamily.match(/^(?:"([^"]+)"|'([^']+)'|([^,]+))/);
        const name = (family?.[1] || family?.[2] || family?.[3] || '').trim().toLowerCase();
        if (name) interfaceFamilies.add(name);
        if (parseFloat(cs.fontSize) < 12) smallTextCount++;
      }
    }
    if (!(subtitle || el.matches(labelSelector)) || el.closest('blockquote,q,pre,code,samp,kbd') || el.querySelector('q,code,kbd,samp')) continue;
    const text = el.innerText?.trim();
    if (!text || text.length > 180) continue;
    let dash = text.includes('\u2014') && !/^[“«"]/.test(text);
    let ruled = false;
    for (const side of ['::before', '::after']) {
      const s = getComputedStyle(el, side);
      if (!s.content || s.content === 'none' || s.display === 'none' || s.visibility !== 'visible' || Number(s.opacity) === 0) continue;
      if (s.content.includes('\u2014')) dash = true;
      // Ignore underlines, selected-tab indicators and progress tracks.
      if (s.position === 'absolute' && s.bottom !== 'auto' && parseFloat(s.bottom) <= 2) continue;
      if (isTextRule(s, parseFloat(s.width) || 0, parseFloat(s.height) || 0)) ruled = true;
    }
    if (subtitle && dash && !el.parentElement?.closest(subtitleSelector)) subtitleDashCount++;
    for (const child of el.children) {
      if (!child.matches('i,span,b,hr') || child.childElementCount || child.textContent.trim() || child.matches('[role=progressbar]')) continue;
      const r = child.getBoundingClientRect();
      if (!isTextRule(getComputedStyle(child), r.width, r.height)) continue;
      const box = el.getBoundingClientRect();
      if (r.top > box.top + 2 && r.bottom < box.bottom - 2) ruled = true;
    }
    if (ruled) textRuleCount++;
  }
  const weightsUsed = [...weights].sort((a,b) => a - b);

  // 5c. Legacy studio metrics
  const MARK_SEL = 'header a[href="/"], [data-wordmark], .logo, .wordmark';
  const FLOATING_SEL = '[role=dialog],[role=menu],[role=listbox],[role=tooltip],[data-floating],[data-popover],dialog';
  const resolveParentBg = (el) => {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const c = toRGBA(getComputedStyle(n).backgroundColor);
      if (c[3] > 0.9) return c;
    }
    return bodyBg;
  };
  const perceivedAlpha = (fg, bg) => {
    const a = fg[3] ?? 1;
    const delta = Math.max(Math.abs(fg[0] - bg[0]), Math.abs(fg[1] - bg[1]), Math.abs(fg[2] - bg[2])) / 255;
    return a * delta;
  };
  const splitShadowLayers = (shadow) => {
    if (!shadow || shadow === 'none') return [];
    return shadow.split(/,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean);
  };
  const parseShadowLayer = (layer) => {
    const isInset = /\binset\b/i.test(layer);
    const colorMatch = layer.match(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]{3,8}\b/i);
    const rgba = colorMatch ? toRGBA(colorMatch[0]) : [0, 0, 0, 1];
    const cleaned = layer.replace(/\binset\b/gi, ' ').replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi, ' ').trim();
    const nums = (cleaned.match(/(?:^|\s)(-?[\d.]+(?:px|rem|em)?)(?=\s|$)/g) || []).map((tok) => parseFloat(tok.trim()));
    const [x = 0, y = 0, blur = 0, spread = 0] = nums;
    return {isInset, x, y, blur, spread, alpha: rgba[3]};
  };
  const isMicroRingLayer = (l) => {
    if (l.alpha <= 0.005) return true;
    // 1px hairline ring: 0 0 0 1px rgba(..., <=0.14) (inset or outer)
    if (l.blur === 0 && Math.abs(l.x) <= 0.5 && Math.abs(l.y) <= 0.5 && Math.abs(l.spread) <= 1.25 && l.alpha <= 0.14) return true;
    // Whisper 1px floor sheen: 0 1px [0-2]px rgba(..., <=0.06)
    if (!l.isInset && Math.abs(l.x) <= 0.5 && l.y >= 0 && l.y <= 1.5 && l.blur <= 2 && Math.abs(l.spread) <= 0.5 && l.alpha <= 0.06) return true;
    // Top subtle inset bevel on dark controls: inset 0 1px 0 rgba(255,255,255,<=0.08)
    if (l.isInset && Math.abs(l.x) <= 0.5 && Math.abs(l.y) <= 1 && l.blur === 0 && Math.abs(l.spread) <= 0.5 && l.alpha <= 0.08) return true;
    return false;
  };

  let heavyHeadingWeight = 0;
  let kpiWeight = 0;
  let uiLabelWeight = 0;
  let totalWeightText = 0;
  let weightLe500Text = 0;
  let heavyBoldText = 0;
  const heavyBoldExamples = [];
  let harshBorderCount = 0;
  let thickBorderCount = 0;
  const harshBorderExamples = [];
  const thickBorderExamples = [];
  let cardDropShadowCount = 0;
  let restingCardShadowCount = 0;
  let layeredElevationCount = 0;
  let dropShadowBlurSum = 0;
  const cardShadowExamples = [];
  let microRingOnly = true;
  let borderedRowButtonCount = 0;
  const borderedRowButtonExamples = [];
  let rowWashCount = 0;
  const rowWashExamples = [];

  for (const el of visNodes) {
    if (el.closest(MARK_SEL)) continue;
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const w = parseInt(cs.fontWeight, 10) || 400;
    const fz = parseFloat(cs.fontSize) || 16;
    const txt = ownText(el);

    // Weight discipline metrics (v6.0: heavyBoldElementRatio counts >= 700, NOT >= 600; pctWeightLe500 tracks <= 500 share)
    if (txt && !el.closest('svg')) {
      totalWeightText++;
      if (w <= 500) weightLe500Text++;
      const inlineEmph = (el.tagName === 'STRONG' || el.tagName === 'B') && !!el.closest('p,li');
      if (w >= 700 && !inlineEmph) heavyBoldText++;

      if (el.matches('h1,h2,h3,[role=heading]')) {
        if (w > heavyHeadingWeight) heavyHeadingWeight = w;
        if (w >= 700 && heavyBoldExamples.length < 8) heavyBoldExamples.push(`heading ${w} ${shortLabel(el)}`);
      }
      const inKpi = el.matches('[data-kpi],.kpi,.stat,.metric') || (el.closest('[data-kpi],.kpi,.stat,.metric') && fz >= 16);
      const bigStandaloneNum = fz >= 22 && /^[$€£¥+\-−]?[\d,]+(?:\.\d+)?[%kKmMbBxX+]?$/.test(txt);
      if (inKpi || bigStandaloneNum) {
        if (w > kpiWeight) kpiWeight = w;
        if (w >= 700 && heavyBoldExamples.length < 8) heavyBoldExamples.push(`kpi ${w} ${shortLabel(el)}`);
      }
      if (el.matches('nav a,nav button,button,[role=tab],th,label')) {
        if (w > uiLabelWeight) uiLabelWeight = w;
        if (w >= 700 && heavyBoldExamples.length < 8) heavyBoldExamples.push(`ui ${el.tagName.toLowerCase()} ${w} ${shortLabel(el)}`);
      }
    }

    // Harsh borders (>=1.5px stroke OR perceived alpha >=0.24 on controls / >=0.18 on passive containers) & thick borders
    const tag = el.tagName.toLowerCase();
    const isFocusOrSelected = el.matches(':focus-visible,[aria-selected="true"],[aria-checked="true"],input:focus,textarea:focus,select:focus');
    if (!isFocusOrSelected && !['html', 'body', 'svg', 'path', 'circle', 'rect', 'line', 'hr'].includes(tag) && r.width >= 16 && r.height >= 16) {
      const pbg = resolveParentBg(el);
      const ownBg = toRGBA(cs.backgroundColor);
      let isHarsh = false;
      let isThick = false;
      let harshReason = '';
      const sides = ['Top', 'Right', 'Bottom', 'Left'];
      const visibleSides = sides.filter((side) => (parseFloat(cs[`border${side}Width`]) || 0) >= 0.5 && cs[`border${side}Style`] !== 'none' && cs[`border${side}Style`] !== 'dotted' && cs[`border${side}Style`] !== 'dashed' && toRGBA(cs[`border${side}Color`])[3] >= 0.04);
      const isSingleBottomUnderline = visibleSides.length === 1 && visibleSides[0] === 'Bottom' && el.matches('[role=tab],nav a,a[href],button,[data-scrub]');
      const isQuoteLeftRule = tag === 'blockquote' && visibleSides.length === 1 && visibleSides[0] === 'Left';
      if (!isSingleBottomUnderline && !isQuoteLeftRule) {
        for (const side of visibleSides) {
          const bw = parseFloat(cs[`border${side}Width`]) || 0;
          const bc = toRGBA(cs[`border${side}Color`]);
          // Skip border whose color matches its own opaque fill (solid button edge)
          if (ownBg[3] > 0.9 && Math.hypot(bc[0] - ownBg[0], bc[1] - ownBg[1], bc[2] - ownBg[2]) < 6) continue;
          const ea = perceivedAlpha(bc, pbg);
          if (bw >= 1.5 && ea >= 0.04) {
            isThick = true;
            isHarsh = true;
            harshReason = `${side.toLowerCase()} ${bw}px (α=${ea.toFixed(2)})`;
            break;
          }
          if (ea > 0.245) {
            isHarsh = true;
            harshReason = `${side.toLowerCase()} ${bw}px (α=${ea.toFixed(2)})`;
          }
        }
      }
      if (isThick) {
        thickBorderCount++;
        if (thickBorderExamples.length < 6) thickBorderExamples.push(`${shortLabel(el)} ${harshReason}`);
      }
      if (isHarsh) {
        harshBorderCount++;
        if (harshBorderExamples.length < 6) harshBorderExamples.push(`${shortLabel(el)} ${harshReason}`);
      }
    }

    // In-flow card drop shadows, refined layered elevation (floating overlays / focal stages) & microRingOnly
    const isFloating = !!el.closest(FLOATING_SEL) || ((cs.position === 'fixed' || cs.position === 'absolute') && ((parseInt(cs.zIndex, 10) || 0) >= 20 || el.matches('[data-seenry-overlay]')));
    const isFocalStage = el.matches('[data-seenry-product],.product-stage,.video-stage,[data-stage]');
    if (cs.boxShadow && cs.boxShadow !== 'none') {
      const layers = splitShadowLayers(cs.boxShadow).map(parseShadowLayer);
      const outer = layers.filter((l) => !l.isInset && l.blur > 0 && l.alpha > 0.005);
      const maxBlur = outer.reduce((m, l) => Math.max(m, l.blur), 0);
      const maxAlpha = outer.reduce((m, l) => Math.max(m, l.alpha), 0);
      const sumBlur = outer.reduce((a, l) => a + l.blur, 0);
      const isRefinedOverlayElev = (isFloating || isFocalStage) && outer.length >= 1 && maxAlpha <= 0.14 && maxBlur <= 40;
      if (isRefinedOverlayElev) layeredElevationCount++;
      if (!isFloating) {
        if (layers.some((l) => !isMicroRingLayer(l))) microRingOnly = false;
        dropShadowBlurSum += sumBlur;
        if (maxBlur >= 6 && r.width >= 120 && r.height >= 60) {
          cardDropShadowCount++;
          if (!isFocalStage || maxAlpha > 0.12) {
            restingCardShadowCount++;
          }
          if (cardShadowExamples.length < 6) cardShadowExamples.push(`${shortLabel(el)} blur=${Math.round(maxBlur)}px`);
        }
      }
    }

    // Ghost-first table action check: repeated resting 4-sided bordered buttons inside table rows
    if (el.matches('button,[role=button],a') && el.closest('tbody tr,[role=row]') && r.width >= 20 && r.height >= 16) {
      const ownBg = toRGBA(cs.backgroundColor);
      const rowBg = resolveParentBg(el);
      const all4Bordered = ['Top', 'Right', 'Bottom', 'Left'].every((side) => {
        const bw = parseFloat(cs[`border${side}Width`]) || 0;
        if (bw < 0.5 || cs[`border${side}Style`] === 'none') return false;
        const bc = toRGBA(cs[`border${side}Color`]);
        if (ownBg[3] > 0.9 && Math.hypot(bc[0] - ownBg[0], bc[1] - ownBg[1], bc[2] - ownBg[2]) < 6) return false;
        return perceivedAlpha(bc, rowBg) > 0.05;
      });
      if (all4Bordered) {
        borderedRowButtonCount++;
        if (borderedRowButtonExamples.length < 6) borderedRowButtonExamples.push(shortLabel(el));
      }
    }

    // Full-width pastel alert row washes (#fbecec) or saturated KPI slabs (v5.0 chroma floor 0.045 allows subtle semantic tints)
    if (el.matches('tbody tr,[role=row],[data-kpi],.kpi,.kpi-card') && r.width >= 120 && r.height >= 28) {
      const ownBg = toRGBA(cs.backgroundColor);
      if (ownBg[3] >= 0.5) {
        const lch = toOKLCH(ownBg);
        const tintedLight = backgroundPolarity === 'light' && lch.C >= 0.045 && lch.L > 0.85;
        const tintedDark = backgroundPolarity === 'dark' && lch.C >= 0.06 && lch.L < 0.32;
        if (tintedLight || tintedDark) {
          rowWashCount++;
          if (rowWashExamples.length < 6) rowWashExamples.push(`${shortLabel(el)} (C=${lch.C.toFixed(3)}, L=${lch.L.toFixed(2)})`);
        }
      }
    }
  }
  const heavyBoldElementRatio = totalWeightText ? +(heavyBoldText / totalWeightText).toFixed(4) : 0;
  const pctWeightLe500 = totalWeightText ? +(weightLe500Text / totalWeightText).toFixed(4) : 1;
  const pctAtOrBelow500 = pctWeightLe500;
  // A pixel size alone says nothing about prominence.
  const timidScale = !hierarchyClear && displayToBodyRatio < 1.25;
  const timidDisplayTension = !appSurface && docArchetype !== 'docs' && docArchetype !== 'mobile-app' && !isMonoscale && vw >= 1024 && h1Size > 0 && timidScale;
  const structuralRadiiValues = distinctRadii.filter((rad) => rad > 0 && rad < 500);
  const structuralRadiiCount = structuralRadiiValues.length;
  const distinctStructuralRadii = structuralRadiiCount;
  dropShadowBlurSum = Math.round(dropShadowBlurSum);
  let fullWidthRuleCount = 0;
  let decorativeUnderlineCount = 0;
  let heroSecondaryUnderline = false;
  let sideStripeBorderCount = 0;
  let listRowRuleClusters = 0;
  const decorativeUnderlineExamples = [];
  const borderedContainers = new Set();
  let visibleBlockTotal = 0;
  let visibleBlockBordered = 0;
  const isLedgerSurface = !!(document.querySelector('[data-seenry-ledger="true"],[data-seenry-grid],[data-hairline-grid]'));

  for (const el of visNodes) {
    const tag = el.tagName.toLowerCase();
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (tag === 'hr') {
      if (r.width >= 120 && !el.closest(structuredRows) && !isOffscreenOverlay(el)) sectionRuleCount++;
      if (r.width >= vw * 0.6) fullWidthRuleCount++;
      continue;
    }
    const topVis = hasVisibleSide(cs, 'Top');
    const botVis = hasVisibleSide(cs, 'Bottom');
    const leftVis = hasVisibleSide(cs, 'Left');
    const rightVis = hasVisibleSide(cs, 'Right');
    const isFourSidedBox = topVis && botVis && leftVis && rightVis;
    // Include rules within narrow columns, even on wide screens. Keep table
    // rows, form outlines and the edges of painted boxes out of this count.
    if ((topVis || botVis) && !leftVis && !rightVis && r.width >= 120 &&
        el.matches(sectionSelector) &&
        !el.closest(structuredRows) && !isOffscreenOverlay(el)) sectionRuleCount += Number(topVis) + Number(botVis);
    const isGridTableRow = cs.display === 'grid' && cs.gridTemplateColumns && cs.gridTemplateColumns.trim().split(/\s+/).length >= 3;
    if (r.width >= vw * 0.6 && (topVis || botVis) && !isFourSidedBox && !isGridTableRow && !el.closest('table,[role=table],[data-seenry-product]')) {
      fullWidthRuleCount++;
    }
    if (r.width >= 80 && r.height >= 48 && !['html', 'body', 'main', 'img', 'svg', 'video', 'canvas', 'input', 'select', 'textarea'].includes(tag)) {
      visibleBlockTotal++;
      if (topVis && botVis && leftVis && rightVis) {
        visibleBlockBordered++;
        if (r.width >= 100 && r.height >= 40) borderedContainers.add(el);
      }
    }
    // Single-sided thick colored accent stripe on a card/callout
    const lw = parseFloat(cs.borderLeftWidth) || 0, rw = parseFloat(cs.borderRightWidth) || 0;
    if (!el.closest('table,[role=table],pre,code') && r.height >= 36 && ((lw >= 2 && !topVis && !botVis && !rightVis && toOKLCH(toRGBA(cs.borderLeftColor)).C >= 0.06) || (rw >= 2 && !topVis && !botVis && !leftVis && toOKLCH(toRGBA(cs.borderRightColor)).C >= 0.06))) {
      sideStripeBorderCount++;
    }
    // Permanent decorative underlines on buttons, headings, nav links, or standalone non-prose links (v11: exempt dotted editorial links & fixed bottom docks)
    if (el.matches('button,[role=button],h1,h2,h3,h4,nav a,a[href]') && !el.closest('[data-seenry-product]')) {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const parentP = el.tagName === 'A' ? el.closest('p') : null;
      const isInlineProseLink = !!(parentP && (parentP.textContent || '').replace(/\s+/g, ' ').trim().length > text.length + 12);
      const isDottedEditorialLink = el.tagName === 'A' && (
        cs.textDecorationStyle === 'dotted'
        || (botVis && cs.borderBottomStyle === 'dotted')
      );
      const inFixedDock = fixedBottomDockEls.some((d) => d.contains(el));
      if (!isInlineProseLink && !isDottedEditorialLink && !inFixedDock && text.length >= 2) {
        const hasTextUnderline = (cs.textDecorationLine || '').includes('underline');
        const hasTightBottomRule = botVis && !topVis && !leftVis && !rightVis && r.height <= 44 && r.width <= 320 && !el.closest('header,footer,nav');
        if (hasTextUnderline || hasTightBottomRule) {
          decorativeUnderlineCount++;
          if (decorativeUnderlineExamples.length < 6) decorativeUnderlineExamples.push(shortLabel(el));
          if (r.top + window.scrollY < vh * 1.05 && el.matches('a[href],button,[role=button]') && !el.closest('nav,header')) {
            heroSecondaryUnderline = true;
          }
        }
      }
    }
  }
  let nestedBorderDepth = 0;
  for (const box of borderedContainers) {
    let depth = 1;
    for (let a = box.parentElement; a && a !== document.body; a = a.parentElement) {
      if (borderedContainers.has(a)) depth++;
    }
    if (depth > nestedBorderDepth) nestedBorderDepth = depth;
  }
  const boxBorderRatio = visibleBlockTotal ? +(visibleBlockBordered / visibleBlockTotal).toFixed(3) : 0;

  // Non-table sibling stacks with >=4 consecutive bottom/top ruled rows
  for (const el of visNodes) {
    if (el.closest('table,[role=table],[data-seenry-product],[data-seenry-ledger],[data-seenry-grid]')) continue;
    const kids = [...el.children].filter(isVis);
    if (kids.length < 4) continue;
    const ruled = kids.filter((k) => {
      const kcs = getComputedStyle(k);
      return (hasVisibleSide(kcs, 'Bottom') || hasVisibleSide(kcs, 'Top')) && !hasAll4Borders(kcs);
    });
    if (ruled.length >= 4 && ruled.length >= kids.length * 0.75) listRowRuleClusters++;
  }

  // Top-level section divider share
  const dividerSections = [...document.querySelectorAll('main > section, body > section, main > div')]
    .filter((el) => isVis(el) && el.getBoundingClientRect().height >= 120 && !el.matches('nav,header,footer'));
  const borderedSections = dividerSections.filter((sec) => {
    const scs = getComputedStyle(sec);
    return hasVisibleSide(scs, 'Top') || hasVisibleSide(scs, 'Bottom');
  }).length;
  const sectionDividerShare = dividerSections.length ? +(borderedSections / dividerSections.length).toFixed(3) : 0;

  // Single italic accent word inside an h1/h2
  let italicAccentWordInHeading = false;
  for (const h of [...document.querySelectorAll('h1,h2')].filter(isVis)) {
    const hcs = getComputedStyle(h);
    const totalLen = (h.textContent || '').trim().length;
    if (totalLen < 6 || hcs.fontStyle === 'italic') continue;
    for (const child of h.querySelectorAll('em,i,span')) {
      if (!isVis(child)) continue;
      const ccs = getComputedStyle(child);
      const clen = (child.textContent || '').trim().length;
      if (clen > 0 && clen / totalLen < 0.6 && (ccs.fontStyle === 'italic' || primaryFont(ccs.fontFamily) !== primaryFont(hcs.fontFamily))) {
        italicAccentWordInHeading = true;
        break;
      }
    }
    if (italicAccentWordInHeading) break;
  }

  // 6. Layout telemetry: whitespace, equal-column card grids, centered share, eyebrows, icon circles, badge chips, hover-lift
  // Whitespace estimate over up to the first 2.5 viewports using a non-overlapping raster grid
  let whitespaceEstimate = 1;
  {
    const sampleH = Math.min(Math.max(vh, document.documentElement.scrollHeight), Math.round(vh * 2.5));
    const cols = 120, rows = Math.max(60, Math.round(cols * (sampleH / Math.max(1, vw))));
    const grid = new Uint8Array(cols * rows);
    const markRect = (rect) => {
      const top = rect.top + window.scrollY;
      const bottom = rect.bottom + window.scrollY;
      if (bottom <= 0 || top >= sampleH || rect.right <= 0 || rect.left >= vw) return;
      const x0 = Math.max(0, Math.floor((rect.left / vw) * cols));
      const x1 = Math.min(cols - 1, Math.floor((rect.right / vw) * cols));
      const y0 = Math.max(0, Math.floor((top / sampleH) * rows));
      const y1 = Math.min(rows - 1, Math.floor((bottom / sampleH) * rows));
      for (let y = y0; y <= y1; y++) {
        const rowOff = y * cols;
        for (let x = x0; x <= x1; x++) grid[rowOff + x] = 1;
      }
    };

    // Paint actual text glyph boxes
    for (const el of textNodes.slice(0, 600)) {
      const r = el.getBoundingClientRect();
      if (r.top + window.scrollY > sampleH) continue;
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const cr of range.getClientRects()) if (cr.width > 1 && cr.height > 1) markRect(cr);
      }
    }
    // Paint images, videos, canvases, SVGs, filled buttons/inputs
    for (const el of visNodes) {
      const r = el.getBoundingClientRect();
      if (r.top + window.scrollY > sampleH) continue;
      const tag = el.tagName.toLowerCase();
      if (['img', 'video', 'canvas', 'svg', 'input', 'select', 'textarea', 'button'].includes(tag)) {
        // Ignore full-bleed background images covering >90% of viewport width as page paper
        if (!(tag === 'img' && r.width >= vw * 0.92 && /absolute|fixed/.test(getComputedStyle(el).position))) {
          markRect(r);
        }
      }
    }
    let occupied = 0;
    for (let i = 0; i < grid.length; i++) occupied += grid[i];
    whitespaceEstimate = +(1 - occupied / grid.length).toFixed(3);
  }

  // Archival monospace metadata recognizer (prevents studio false positives!)
  const isArchivalMono = (el, cs, text, size) => {
    const isMono = /mono|courier|consolas|menlo|berkeley|geist\s*mono|jetbrains|ibm\s*plex\s*mono|sf\s*mono|fira\s*code/i.test(cs.fontFamily);
    const marked = !!el.closest('[data-seenry-index],[data-seenry-colophon],time,figcaption');
    if (!isMono && !marked) return false;
    if (size < 10.5 || size > 14.5 || text.length > 48) return false;
    if (/^\s*0\d\s*(?:\/|·|•)\s*[A-Za-z]{2,}/.test(text)) return false; // AI slop "01 · Philosophy" / "01 / Overview"
    const r = el.getBoundingClientRect();
    const isFilledPill = parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 2 && toRGBA(cs.backgroundColor)[3] > 0.08;
    if (isFilledPill) return false;
    const tnum = cs.fontVariantNumeric.includes('tabular') || (cs.fontFeatureSettings || '').includes('tnum');
    const codeLike = /^[A-Z]{1,3}[-_]?\d{2,5}\b|^\+?\d[\d,]{0,7}$|episode_|t\+\d|\d{1,2}:\d{2}|°[NSWE]|\d+(\.\d+)?[×x%]|·|©|Est\./.test(text);
    return tnum || marked || codeLike;
  };
  const isEyebrowContainerOf = (el, h) => {
    if (el.parentElement === h.parentElement) return true;
    if (el.parentElement && el.parentElement.contains(h)) return true;
    const p = el.parentElement;
    return !!(p && !p.querySelector('h1,h2,h3,h4,h5,h6,[role=heading]') && p.parentElement && p.parentElement.contains(h));
  };

  // Icon circles / tinted icon wrappers
  let iconCircleCount = 0;
  const iconCircleEls = new Set();
  for (const el of visNodes) {
    if (el.closest('nav,header,footer,button,a[href],[data-seenry-product],[data-wordmark],.logo')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.width > 80 || r.height < 24 || r.height > 80 || Math.abs(r.width - r.height) > 12) continue;
    const cs = getComputedStyle(el);
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const ownBg = toRGBA(cs.backgroundColor);
    const hasBg = ownBg[3] > 0.08 || /gradient\(/i.test(cs.backgroundImage);
    const hasIcon = !!el.querySelector('svg') || (ownText(el).length >= 1 && ownText(el).length <= 2);
    const noCopy = (el.textContent || '').trim().length <= 3;
    if (hasBg && rad >= 8 && hasIcon && noCopy) {
      iconCircleCount++;
      iconCircleEls.add(el);
    }
  }

  // Equal-column card grids & 3-col centered icon-in-circle feature card grids
  let equalColumnCardGrids = 0;
  const iconCardGridExamples = [];
  for (const el of visNodes) {
    if (el.closest('[data-seenry-product],nav,header,footer,table')) continue;
    const kids = [...el.children].filter((k) => {
      if (!isVis(k)) return false;
      const kr = k.getBoundingClientRect();
      return kr.width >= 140 && kr.height >= 80 && kr.width <= vw * 0.45;
    });
    if (kids.length < 3) continue;
    const firstRowTop = kids[0].getBoundingClientRect().top;
    const rowKids = kids.filter((k) => Math.abs(k.getBoundingClientRect().top - firstRowTop) <= 18);
    if (rowKids.length < 3) continue;
    const widths = rowKids.map((k) => k.getBoundingClientRect().width);
    if (Math.max(...widths) - Math.min(...widths) > 10) continue;

    // Exclude unbordered photographic plates and architectural hairline grids
    const boxedKids = rowKids.filter((k) => cardNodes.has(k) || hasDropShadow(getComputedStyle(k).boxShadow) || (hasAll4Borders(getComputedStyle(k)) && !isArchitecturalHairlineCell(k, getComputedStyle(k))));
    if (boxedKids.length >= 3) {
      equalColumnCardGrids++;
    }

    const withIconCircle = rowKids.filter((k) => [...iconCircleEls].some((ic) => k.contains(ic))).length;
    const centeredCards = rowKids.filter((k) => getComputedStyle(k).textAlign === 'center').length;
    if (withIconCircle >= 2 && (boxedKids.length >= 2 || centeredCards >= 2)) {
      iconCardGridExamples.push(`${rowKids.length}-col icon-card grid in ${shortLabel(el)} (${withIconCircle} icon badges)`);
    }
  }

  // Centered block share across top-level sections
  const topSections = [...document.querySelectorAll('main > section, main > div, body > section, body > header, body > article')]
    .filter((el) => isVis(el) && el.getBoundingClientRect().height >= 120 && !el.matches('nav,footer'));
  let centeredBlocks = 0;
  for (const sec of topSections) {
    const h = sec.querySelector('h1,h2,h3') || sec;
    if (getComputedStyle(h).textAlign === 'center' || getComputedStyle(sec).textAlign === 'center') centeredBlocks++;
  }
  const centeredBlockShare = topSections.length ? +(centeredBlocks / topSections.length).toFixed(2) : 0;

  // Eyebrow count (both uppercase tracked AND pill badges directly above a heading!)
  let eyebrowCount = 0;
  let numberedEyebrowCount = 0;
  const eyebrowExamples = [];
  const eyebrowSeen = new Set();
  for (const el of visNodes) {
    if (el.closest('nav,footer,table,[role=table],[data-seenry-product],[data-seenry-device],figcaption,a[href],button')) continue;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2 || text.length > 64) continue;
    if (el.matches('h1,h2,h3,h4,h5,h6') || el.querySelector('h1,h2,h3,h4,h5,h6')) continue;
    // Skip wrapper containers that have multiple text-bearing block children
    if ([...el.children].filter((c) => !c.matches('svg,i,span,b,em,strong')).length > 0) continue;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize) || 16;
    if (size > 15.5) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 44) continue;

    // Must sit directly above a heading in the same container (within 48px vertical gap, horizontally overlapping)
    const below = headings.find((h) => {
      if (h.contains(el) || el.contains(h) || !isEyebrowContainerOf(el, h)) return false;
      const hr = h.getBoundingClientRect();
      const hSize = parseFloat(getComputedStyle(h).fontSize) || 0;
      return hSize >= 24 && hr.top >= r.bottom - 2 && hr.top - r.bottom <= 48 && hr.left < r.right + 16 && hr.right > r.left - 16;
    });
    if (!below) continue;
    // Avoid counting both outer pill span and inner text span
    if ([...eyebrowSeen].some((prev) => prev.contains(el) || el.contains(prev))) continue;

    const letters = text.replace(/[^A-Za-z]/g, '');
    const upper = cs.textTransform === 'uppercase' || (letters.length > 3 && letters === letters.toUpperCase());
    const tracked = (parseFloat(cs.letterSpacing) || 0) / size > 0.03;
    const isPill = parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 2 && (toRGBA(cs.backgroundColor)[3] > 0.04 || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none');
    const isNumberedSlop = /^\s*0\d\s*(?:\/|·|•)\s*\S/.test(text);
    const aligned = Math.abs(below.getBoundingClientRect().left - r.left) <= 8 || Math.abs((below.getBoundingClientRect().left + below.getBoundingClientRect().right) / 2 - (r.left + r.right) / 2) <= 8;

    if (isPill || (upper && tracked) || isNumberedSlop || (aligned && !isArchivalMono(el, cs, text, size))) {
      eyebrowCount++;
      if (isNumberedSlop) numberedEyebrowCount++;
      eyebrowSeen.add(el);
      eyebrowExamples.push(`${shortLabel(el)} above ${shortLabel(below)}`);
    }
  }

  // Badge chip count (pill/chip badges outside nav & primary buttons; v6.0 removes [data-seenry-product] blindspot!)
  let badgeChipCount = 0;
  const badgeSeen = new Set();
  for (const el of visNodes) {
    if (el.closest('nav,header a,footer,button,select,input,textarea,[data-seenry-index],[data-seenry-colophon],kbd')) continue;
    if (el.matches('a[href],button,input,select,textarea,h1,h2,h3,h4,h5,h6,section,main,article,kbd')) continue;
    if ([...badgeSeen].some((prev) => prev.contains(el))) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 16 || r.height > 36 || r.width < 24 || r.width > 240) continue;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text || text.length > 36) continue;
    const cs = getComputedStyle(el);
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const ownBg = toRGBA(cs.backgroundColor);
    const hasSurface = ownBg[3] > 0.05 || (hasAll4Borders(cs) && rad >= 6);
    if (hasSurface && rad >= 6 && (rad >= r.height / 2 - 2 || /inline/.test(cs.display))) {
      badgeChipCount++;
      badgeSeen.add(el);
    }
  }

  // Hover-lift rules, reduced-motion, layout-thrashing animations, dark theme tokens, and responsive media rules in stylesheets
  let hoverLiftCount = 0;
  const hoverLiftExamples = [];
  let hasReducedMotionRule = false;
  let keyframesCount = 0;
  let hasDarkThemeTokens = false;
  let hasResponsiveMediaRules = false;
  let cssClipPathOrReveal = false;
  let cssScrollTimelineOrIndexTransition = false;
  let cssHasCompositeIndexTrans = false;
  let cssTactileHoverOrPress = false;
  let cssCompositeOverlayMotion = false;
  const COMPOSITE_PROP_RE = /\b(?:transform|opacity|clip-path|filter|translate|scale|rotate)\b/i;
  const REVEAL_SEL_RE = /plate-reveal|line-mask|\[data-inview|\[data-ready|\[data-reveal|\.reveal\b|\[data-animate/i;
  const OVERLAY_MOTION_SEL_RE = /\bdialog\b|\[role\s*=\s*["']?dialog["']?\]|\.drawer\b|\.sheet\b|\.modal\b|\[data-drawer\]|\[data-sheet\]|\bdetails\b/i;
  const LAYOUT_PROP_RE = /^(?:width|height|top|left|right|bottom|margin(?:-(?:top|right|bottom|left))?|padding(?:-(?:top|right|bottom|left))?)$/i;
  const LAYOUT_ANIM_SKIP_SEL_RE = /\.skip-link|skip-to-content/i;
  const LAYOUT_KF_PROPS = ['width', 'height', 'top', 'left', 'right', 'bottom', 'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
  const layoutAnimSet = new Set();
  const NEG_Y_RE = /translateY\(\s*-\s*(?!0(?:\.0+)?(?:px|rem|em|%|vh|vw)?\s*\))[\d.]+|translate(?:3d)?\(\s*[^,]+,\s*-\s*(?!0(?:\.0+)?(?:px|rem|em|%|vh|vw)?\s*\))[\d.]+/i;
  const DARK_THEME_SEL_RE = /\[data-theme\s*=\s*["']?dark["']?\]|\[data-color-scheme\s*=\s*["']?dark["']?\]|(?:^|[\s,>~+])(?:html|body|:root)?\.dark\b/i;
  const THEME_TOKEN_DECL_RE = /--[\w-]+\s*:|background(?:-color)?\s*:|color\s*:/i;
  const RESPONSIVE_WIDTH_QUERY_RE = /(?:max-width|min-width)\s*:\s*[\d.]+(?:px|rem|em)|\bwidth\s*(?:<=|>=|<|>)\s*[\d.]+(?:px|rem|em)/i;
  const walkRules = (rules, inReducedMotion = false) => {
    for (const rule of rules) {
      const cssText = rule.cssText || '';
      const isReducedRule = inReducedMotion || (rule.type === 4 && /prefers-reduced-motion/i.test(rule.conditionText || rule.media?.mediaText || ''));
      if (cssText.includes('prefers-reduced-motion')) hasReducedMotionRule = true;
      if (/\blight-dark\s*\(/i.test(cssText)) hasDarkThemeTokens = true;
      if (rule.type === 4) {
        const cond = rule.conditionText || rule.media?.mediaText || '';
        if (/prefers-color-scheme\s*:\s*dark/i.test(cond) && THEME_TOKEN_DECL_RE.test(cssText)) {
          hasDarkThemeTokens = true;
        }
        if (rule.cssRules?.length && !/^\s*print\b/i.test(cond) && RESPONSIVE_WIDTH_QUERY_RE.test(cond)) {
          hasResponsiveMediaRules = true;
        }
      } else if (rule.conditionText && rule.cssRules?.length && RESPONSIVE_WIDTH_QUERY_RE.test(rule.conditionText)) {
        hasResponsiveMediaRules = true;
      }
      if (rule.type === 7) {
        keyframesCount++;
        if (!isReducedRule && rule.cssRules) {
          let kfHasLayout = false;
          let kfHasClip = false;
          let kfHasOp = false;
          let kfHasTf = false;
          for (const kf of rule.cssRules) {
            for (const prop of LAYOUT_KF_PROPS) {
              const v = (kf.style?.[prop] || '').trim();
              if (v && !/^(?:auto|initial|inherit|unset)$/i.test(v)) {
                layoutAnimSet.add(`kf:${rule.name || 'anon'}:${prop}`);
                kfHasLayout = true;
              }
            }
            if ((kf.style?.clipPath || '').trim()) kfHasClip = true;
            if ((kf.style?.opacity || '').trim()) kfHasOp = true;
            if ((kf.style?.transform || '').trim()) kfHasTf = true;
          }
          if (!kfHasLayout && (kfHasClip || (kfHasOp && kfHasTf))) cssClipPathOrReveal = true;
        }
      }
      if (rule.selectorText) {
        if (DARK_THEME_SEL_RE.test(rule.selectorText) && THEME_TOKEN_DECL_RE.test(cssText)) {
          hasDarkThemeTokens = true;
        }
        if (!isReducedRule && !LAYOUT_ANIM_SKIP_SEL_RE.test(rule.selectorText) && rule.style) {
          const tp = (rule.style.transitionProperty || '').trim();
          const td = (rule.style.transitionDuration || '').trim();
          let ruleHasLayout = false;
          let ruleHasComposite = false;
          let ruleHasClip = false;
          if (tp && tp !== 'none') {
            const props = tp.split(',').map((s) => s.trim()).filter(Boolean);
            const durs = td ? td.split(',').map((s) => parseFloat(s) || 0) : [];
            props.forEach((p, idx) => {
              const dur = durs.length ? (durs[idx % durs.length] ?? 0) : (rule.style.transition ? 1 : 0);
              if (dur > 0 && LAYOUT_PROP_RE.test(p)) {
                layoutAnimSet.add(`tr:${rule.selectorText.trim().slice(0, 60)}:${p.toLowerCase()}`);
                ruleHasLayout = true;
              }
              if (dur > 0 && /^all$/i.test(p)) ruleHasLayout = true;
              if (dur > 0 && COMPOSITE_PROP_RE.test(p)) ruleHasComposite = true;
              if (dur > 0 && /^clip-path$/i.test(p)) ruleHasClip = true;
            });
          }
          if (!ruleHasLayout) {
            if (ruleHasClip || (ruleHasComposite && (REVEAL_SEL_RE.test(rule.selectorText) || /clip-path\s*:/i.test(cssText)))) {
              cssClipPathOrReveal = true;
            }
            if (ruleHasComposite) cssHasCompositeIndexTrans = true;
            if (OVERLAY_MOTION_SEL_RE.test(rule.selectorText) && ruleHasComposite) cssCompositeOverlayMotion = true;
          }
          if (/animation-timeline\s*:/i.test(cssText)) cssScrollTimelineOrIndexTransition = true;
          const tfAll = rule.style.transform || '';
          if (/:active\b/.test(rule.selectorText) && /\bscale\(\s*0\.9[4-9]\d*\s*\)/i.test(tfAll)) {
            cssTactileHoverOrPress = true;
          }
        }
        if (/:hover\b/.test(rule.selectorText)) {
          const tf = rule.style?.transform || '';
          const tr = rule.style?.translate || '';
          const trParts = tr.trim().split(/\s+/);
          const negTranslateProp = trParts.length >= 2 && /^-\s*(?!0(?:\.0+)?(?:px|rem|em|%)?$)[\d.]+/.test(trParts[1]);
          if (NEG_Y_RE.test(tf) || negTranslateProp) {
            hoverLiftCount++;
            if (hoverLiftExamples.length < 6) hoverLiftExamples.push(`${rule.selectorText} { ${tf ? `transform: ${tf}` : `translate: ${tr}`} }`);
          } else if (!isReducedRule) {
            if (/\b(?:translateX|scaleX)\s*\(/i.test(tf) || /\bscale\(\s*1\.0[1-9]\d*\s*\)/i.test(tf)) {
              cssTactileHoverOrPress = true;
            } else if (/:not\(:hover\)/i.test(rule.selectorText) && parseFloat(rule.style?.opacity) < 0.95) {
              cssTactileHoverOrPress = true;
            }
          }
        }
      }
      if (rule.cssRules) walkRules(rule.cssRules, isReducedRule);
    }
  };
  for (const sheet of document.styleSheets) {
    try { if (sheet.cssRules) walkRules(sheet.cssRules, false); } catch {}
  }

  let animatedElementsCount = 0;
  for (const el of visNodes) {
    const cs = getComputedStyle(el);
    const hasTrans = cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0);
    const hasAnim = cs.animationName !== 'none' && cs.animationDuration.split(',').some((d) => parseFloat(d) > 0);
    if (hasTrans || hasAnim) animatedElementsCount++;
    const itp = (el.style?.transitionProperty || '').trim();
    const itd = (el.style?.transitionDuration || '').trim();
    if (itp && itp !== 'none' && !el.matches('.skip-link, [class*="skip-link" i]')) {
      const props = itp.split(',').map((s) => s.trim()).filter(Boolean);
      const durs = itd ? itd.split(',').map((s) => parseFloat(s) || 0) : [];
      props.forEach((p, idx) => {
        const dur = durs.length ? (durs[idx % durs.length] ?? 0) : 0;
        if (dur > 0 && LAYOUT_PROP_RE.test(p)) {
          layoutAnimSet.add(`inline:${shortLabel(el)}:${p.toLowerCase()}`);
        }
      });
    }
  }
  const hasCssMotion = animatedElementsCount > 0;
  const respectsReducedMotion = hasReducedMotionRule || (!hasCssMotion && keyframesCount === 0);
  const layoutPropertyAnimations = layoutAnimSet.size;
  const layoutPropertyAnimationExamples = [...layoutAnimSet].slice(0, 6);

  // 7. AI Buzzword Copy Detection (excluding code/pre blocks)
  const BUZZWORDS = [
    ['Elevate', /\belevate(?:s|d|ing)?\b/i],
    ['Seamless', /\bseamless(?:ly)?\b/i],
    ['Supercharge', /\bsupercharge(?:s|d|ing)?\b/i],
    ['Unlock', /\bunlock(?:s|ed|ing)?\b/i],
    ['Transform', /\btransform(?:s|ed|ing)?\b/i],
    ['Next-gen', /\bnext[- ]gen(?:eration)?\b/i],
    ['All-in-one', /\ball[- ]in[- ]one\b/i],
    ['Crafted for modern teams', /\bcrafted for modern teams\b/i],
    ['Built for modern teams', /\bbuilt for modern teams\b/i],
    ['Streamline your workflow', /\bstreamline your workflow\b/i],
    ['Revolutionize', /\brevolutioniz(?:e|es|ed|ing)\b/i],
    ['Delve into', /\bdelve into\b/i],
  ];
  const copyText = textNodes
    .filter((el) => !el.closest('code,pre,kbd,samp,[data-reticle-cursor],[data-craft-toy="coordinate-reticle-cursor"],[aria-hidden="true"]') && !isReticleOverlay(el))
    .map((el) => ownText(el))
    .join(' ');
  const buzzwordHits = [];
  for (const [label, re] of BUZZWORDS) {
    const m = copyText.match(re);
    if (!m) continue;
    // Avoid false-positives on clinical/medical biomarker phrases ("elevated uric acid", "elevated cortisol", etc.)
    if (label === 'Elevate') {
      const CLINICAL_ELEVATED_RE = /\belevated\s+(?:uric\s+acid|cortisol|glucose|insulin|inflammation|blood\s+pressure|cholesterol|triglycerides|homocysteine|ferritin|(?:hs-)?crp|apob|ldl|a1c|hba1c|lipids?|enzymes?|biomarkers?|markers?|tsh|creatinine|bilirubin|heart\s+rate|levels?|risk)\b/gi;
      if (CLINICAL_ELEVATED_RE.test(copyText)) {
        const stripped = copyText.replace(CLINICAL_ELEVATED_RE, '');
        if (!re.test(stripped)) continue;
      }
    }
    // Avoid false-positives on technical "CSS transform" / "Fourier transform" / "data transform"
    if (label === 'Transform' && /\b(css|fourier|linear|matrix|data|view|laplace)\s+transform/i.test(copyText)) {
      const stripped = copyText.replace(/\b(css|fourier|linear|matrix|data|view|laplace)\s+transform(?:s|ed|ing)?\b/gi, '');
      if (!re.test(stripped)) continue;
    }
    buzzwordHits.push(label);
  }
  const VSL_SCAM_RE = /\b(only \d+ spots? left|offer expires in \d+:\d+|act now before|don'?t miss out|wait!\s*don'?t leave|\$[0-9,]+\s*value\s*[—–-]\s*(?:yours\s*)?free|limited time only!|secret hack|instant millions|\d+ people (?:are )?viewing)\b/gi;
  const scamHits = [...new Set([...copyText.matchAll(VSL_SCAM_RE)].map((m) => m[0].trim()))].slice(0, 8);
  const hasFakeTimerDom = docArchetype === 'mobile-app'
    ? !!document.querySelector('[class*="urgency-timer" i], [class*="scarcity" i]')
    : !!document.querySelector('[class*="countdown" i], [id*="countdown" i], [class*="urgency-timer" i], [class*="scarcity" i]');
  if (hasFakeTimerDom && !scamHits.includes('countdown timer')) scamHits.push('countdown timer');

  // 5d. v4.3 First-Screen Agency Restraint telemetry (fold y < 900, excluding chrome <header>/<nav>)
  const isChromeHeader = (el) => {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('nav')) return true;
    const hdr = el.closest('header');
    return !!(hdr && hdr.getBoundingClientRect().height < 220 && !hdr.querySelector('h1'));
  };
  const countWords = (txt) => String(txt || '').trim().split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;
  const isClippedOutOfView = (rect, el) => {
    for (let a = el; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const acs = getComputedStyle(a);
      if (acs.display === 'none' || acs.visibility === 'hidden' || parseFloat(acs.opacity) <= 0.02) return true;
      if (acs.overflowY === 'hidden' || acs.overflow === 'hidden' || acs.overflowY === 'clip' || acs.overflow === 'clip') {
        const ar = a.getBoundingClientRect();
        if (ar.height <= 0 || ar.width <= 0 || rect.bottom <= ar.top + 1 || rect.top >= ar.bottom - 1) return true;
      }
    }
    return false;
  };
  const countNodeWordsInFold = (root, includeSvg = false) => {
    let total = 0;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = tw.nextNode())) {
      const txt = node.nodeValue;
      if (!txt || !/[A-Za-z0-9]/.test(txt)) continue;
      const parent = node.parentElement;
      if (!parent) continue;
      const pTag = parent.tagName.toLowerCase();
      if (['script', 'style', 'noscript', 'template'].includes(pTag)) continue;
      if (!includeSvg && parent.closest('svg')) continue;
      if (isChromeHeader(parent)) continue;
      if (isReticleOverlay(parent)) continue;
      if (!isVis(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= foldBottom || r.right <= 0 || r.left >= vw) continue;
      if (isClippedOutOfView(r, parent)) continue;
      total += countWords(txt);
    }
    return total;
  };

  const heroWordCount = countNodeWordsInFold(document.body, false);
  const hasStagedProductWindow = [...document.querySelectorAll('[data-seenry-product]')].some((el) => {
    if (!isVis(el) || isChromeHeader(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 40 && r.width >= 400 && r.height >= 180;
  });
  let heroProductWords = 0;
  if (hasStagedProductWindow) {
    for (const el of document.querySelectorAll('[data-seenry-product]')) {
      if (!isVis(el) || isChromeHeader(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.top < foldBottom && r.bottom > 40 && r.width >= 400 && r.height >= 180) {
        heroProductWords += countNodeWordsInFold(el, false);
      }
    }
  }
  const heroCopyWordCount = Math.max(0, heroWordCount - heroProductWords);
  const foldH1 = [...document.querySelectorAll('h1')].find((el) => {
    if (!isVis(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 0;
  }) || h1;
  const heroHeadlineWords = foldH1 ? countWords(foldH1.innerText || foldH1.textContent || '') : 0;

  const isHeroCanvasMedia = (el) => {
    if (!el || el.tagName.toLowerCase() !== 'canvas') return false;
    if (!isPaintedVis(el)) return false;
    if (!(el.width > 0 && el.height > 0)) return false;
    const r = el.getBoundingClientRect();
    const iw = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const ih = Math.max(0, Math.min(r.bottom, foldBottom) - Math.max(r.top, 0));
    if (iw < 120 || ih < 48) return false;
    const foldArea = Math.max(1, vw * foldBottom);
    return (iw >= vw * 0.25) || ((iw * ih) >= foldArea * 0.15);
  };
  const isLoadedRealMedia = (el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'canvas') return isHeroCanvasMedia(el);
    if (!isPaintedVis(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 280 || r.height < 120 || r.bottom <= 40 || r.top >= foldBottom) return false;
    if (tag === 'img') return !!(el.complete && el.naturalWidth > 0);
    if (tag === 'video') return el.readyState >= 1 || el.videoWidth > 0 || !!el.getAttribute('poster');
    return false;
  };
  const heroHasCommissionedMedia = [...document.querySelectorAll('img,video')].some(isLoadedRealMedia);
  const heroHasProceduralCanvas = [...document.querySelectorAll('canvas')].some(isHeroCanvasMedia);
  const heroHasRealMedia = heroHasCommissionedMedia || heroHasProceduralCanvas;

  // Count distinct visual sub-panels / tables / forms / lists / KPI-grids inside y < foldBottom
  const inFold = (r) => r.bottom > 0 && r.top < foldBottom && r.left < vw && r.right > 0;
  const isFormCluster = (el) => {
    if (el.tagName.toLowerCase() === 'form') return true;
    const controls = [...el.querySelectorAll('input,select,textarea')].filter((c) => isVis(c) && inFold(c.getBoundingClientRect()) && c.type !== 'range' && c.type !== 'hidden');
    return controls.length >= 2;
  };
  const isKpiGrid = (el) => {
    const kids = [...el.children].filter((c) => isVis(c) && inFold(c.getBoundingClientRect()));
    if (kids.length < 3 || kids.length > 8) return false;
    const kpiKids = kids.filter((c) => {
      if (c.querySelector('[data-kpi],strong,b,.m-val,.kpi-value,.stat-value')) return true;
      const t = (c.innerText || '').trim();
      return t.length > 0 && t.length <= 80 && /\d/.test(t);
    });
    return kpiKids.length >= 3 && kpiKids.length >= kids.length * 0.75;
  };
  const isChapterOrListPanel = (el) => {
    if (isChromeHeader(el)) return false;
    if (el.matches('[role="navigation"],.chapter-col,.chapters,.chapter-list,[data-chapters]')) {
      return el.querySelectorAll('button,a,li').length >= 3;
    }
    if (el.matches('[role="tablist"]') && el.getBoundingClientRect().height >= 120) {
      return el.querySelectorAll('[role="tab"],button').length >= 3;
    }
    if (el.matches('ul,ol') && el.children.length >= 3 && el.getBoundingClientRect().height >= 120) {
      const cs = getComputedStyle(el);
      const pbg = resolveParentBg(el);
      const obg = toRGBA(cs.backgroundColor);
      const bgDist = obg[3] > 0.3 ? Math.hypot(obg[0] - pbg[0], obg[1] - pbg[1], obg[2] - pbg[2]) : 0;
      return hasAll4Borders(cs) || bgDist >= 10;
    }
    return false;
  };
  const hasPanelSurface = (el) => {
    const cs = getComputedStyle(el);
    if (hasAll4Borders(cs)) return true;
    const obg = toRGBA(cs.backgroundColor);
    if (obg[3] >= 0.45) {
      const pbg = resolveParentBg(el);
      const dist = Math.hypot(obg[0] - pbg[0], obg[1] - pbg[1], obg[2] - pbg[2]);
      if (dist >= 18) return true;
    }
    return false;
  };
  const isCleanMediaFrame = (el) => {
    const r = el.getBoundingClientRect();
    const media = [...el.querySelectorAll('img,video,canvas')].find((m) => isLoadedRealMedia(m));
    if (!media) return false;
    const mr = media.getBoundingClientRect();
    return (mr.width * mr.height) >= (r.width * r.height) * 0.5 && countNodeWordsInFold(el, false) < 15;
  };

  const widgetCandidates = [];
  for (const el of visNodes) {
    const tag = el.tagName.toLowerCase();
    if (['html', 'body', 'main', 'section', 'header', 'footer', 'nav', 'img', 'video', 'canvas', 'svg', 'picture', 'a', 'button', 'input', 'select', 'textarea', 'span', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'tr', 'td', 'th', 'thead', 'tbody'].includes(tag)) continue;
    if (isChromeHeader(el)) continue;
    const r = el.getBoundingClientRect();
    if (!inFold(r) || r.width < 160 || r.height < 44) continue;
    if (r.width >= vw * 0.98 && r.height >= foldBottom * 0.85) continue;

    let kind = '';
    if (tag === 'table' && r.width >= 180 && r.height >= 48) kind = 'table';
    else if (isChapterOrListPanel(el) && r.width >= 160 && r.height >= 80) kind = 'list-panel';
    else if (isKpiGrid(el) && r.width >= 220 && r.height >= 44) kind = 'kpi-grid';
    else if (isFormCluster(el) && r.width >= 180 && r.height >= 44 && !el.querySelector('table')) kind = 'form';
    else if (hasPanelSurface(el) && r.width >= 180 && r.height >= 56 && !isCleanMediaFrame(el)) kind = 'panel';
    if (!kind) continue;
    widgetCandidates.push({el, kind, r, area: r.width * r.height});
  }
  // Keep leaf distinct widgets (drop composite wrappers that contain 2+ distinct child widgets or single-child wrappers of nearly equal area)
  const leafWidgets = [];
  for (const cand of widgetCandidates) {
    const nested = widgetCandidates.filter((other) => other !== cand && cand.el.contains(other.el));
    if (cand.kind === 'panel' || cand.kind === 'form') {
      if (nested.length >= 2) continue;
      if (nested.some((other) => ['table', 'kpi-grid', 'list-panel', 'form'].includes(other.kind) && other.area >= cand.area * 0.4)) continue;
      // Avoid counting individual KPI tiles inside an already-counted kpi-grid
      if (widgetCandidates.some((p) => p !== cand && p.el.contains(cand.el) && p.kind === 'kpi-grid')) continue;
      // Avoid counting inner single-child wrapper inside a panel/form/list-panel
      if (widgetCandidates.some((p) => p !== cand && p.el.contains(cand.el) && p.kind === 'list-panel')) continue;
      if (nested.length === 1 && nested[0].area >= cand.area * 0.65) continue;
    }
    if (cand.kind === 'form' && widgetCandidates.some((p) => p !== cand && p.el.contains(cand.el) && p.kind === 'form')) continue;
    leafWidgets.push(cand);
  }
  // Deduplicate exact same ancestor nesting for panels containing another panel
  const heroWidgets = leafWidgets.filter((cand) => !leafWidgets.some((other) => other !== cand && other.el.contains(cand.el) && (other.kind === 'table' || other.kind === 'kpi-grid' || other.kind === 'list-panel' || other.kind === 'form')));
  const heroWidgetCount = heroWidgets.length;
  const heroWidgetExamples = heroWidgets.slice(0, 6).map((w) => `${w.kind}:${shortLabel(w.el)}`);

  // Max nested bordered-box depth inside y < foldBottom (excluding chrome header & form controls)
  const heroBorderedSet = new Set();
  for (const el of visNodes) {
    const tag = el.tagName.toLowerCase();
    if (['html', 'body', 'main', 'section', 'header', 'footer', 'nav', 'a', 'button', 'input', 'select', 'textarea', 'img', 'video', 'canvas', 'svg'].includes(tag)) continue;
    if (isChromeHeader(el)) continue;
    const r = el.getBoundingClientRect();
    if (!inFold(r) || r.width < 60 || r.height < 32) continue;
    const cs = getComputedStyle(el);
    if (hasAll4Borders(cs)) heroBorderedSet.add(el);
  }
  let heroNestedBorderDepth = 0;
  for (const box of heroBorderedSet) {
    let depth = 1;
    for (let a = box.parentElement; a && a !== document.body; a = a.parentElement) {
      if (heroBorderedSet.has(a)) depth++;
    }
    if (depth > heroNestedBorderDepth) heroNestedBorderDepth = depth;
  }

  // Hero media/player container word count (detects fake text-stuffed players & text-in-SVG posters)
  const MEDIA_CONTAINER_SEL = '[data-media], .player, [class*="player"], [class*="video"], [class*="poster"], [class*="theater"], figure, [aria-label*="player" i], [aria-label*="video" i], [aria-label*="briefing" i]';
  const EXPLICIT_MEDIA_FRAME_SEL = '[data-media], .player, [class*="player"], [class*="video"], [class*="poster"], [class*="theater"]';
  let heroMediaWordCount = 0;
  const heroMediaFindings = [];
  const mediaEls = [...document.querySelectorAll(MEDIA_CONTAINER_SEL)].filter((el) => {
    if (!isVis(el) || isChromeHeader(el)) return false;
    if (el.matches('section,main') && el.querySelector('h1') && !el.matches(EXPLICIT_MEDIA_FRAME_SEL)) return false;
    const r = el.getBoundingClientRect();
    return inFold(r) && r.width >= 200 && r.height >= 100;
  });
  // Also include large hero <svg> containing <text> elements
  const heroSvgs = [...document.querySelectorAll('svg')].filter((svg) => {
    if (!isVis(svg) || isChromeHeader(svg)) return false;
    const r = svg.getBoundingClientRect();
    return inFold(r) && r.width >= 240 && r.height >= 120 && svg.querySelector('text');
  });
  for (const el of mediaEls) {
    const words = countNodeWordsInFold(el, true);
    const hasRealAsset = [...el.querySelectorAll('img,video,canvas')].some((m) => {
      const t = m.tagName.toLowerCase();
      if (t === 'canvas') return isHeroCanvasMedia(m) || (isPaintedVis(m) && m.getBoundingClientRect().width >= 200 && m.getBoundingClientRect().height >= 100);
      if (!isPaintedVis(m)) return false;
      const mr = m.getBoundingClientRect();
      if (mr.width < 200 || mr.height < 100) return false;
      if (t === 'img') return !!(m.complete && m.naturalWidth > 0);
      if (t === 'video') return m.readyState >= 1 || m.videoWidth > 0 || !!m.getAttribute('poster');
      return true;
    });
    if (words > heroMediaWordCount) heroMediaWordCount = words;
    if ((!hasRealAsset && words >= 15) || words >= 25) {
      heroMediaFindings.push({label: shortLabel(el), words, hasRealAsset, isSvg: false});
    }
  }
  for (const svg of heroSvgs) {
    const svgWords = [...svg.querySelectorAll('text')].reduce((acc, t) => acc + countWords(t.textContent || ''), 0);
    if (svgWords > heroMediaWordCount) heroMediaWordCount = svgWords;
    if (svgWords >= 10) {
      heroMediaFindings.push({label: shortLabel(svg), words: svgWords, hasRealAsset: false, isSvg: true});
    }
  }
  heroMediaFindings.sort((a, b) => (a.hasRealAsset === b.hasRealAsset ? b.words - a.words : a.hasRealAsset ? 1 : -1));

  // Generic untuned Inter / system-ui check
  const GENERIC_FONTS = new Set(['inter', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'roboto', 'sans-serif']);
  const headingGeneric = GENERIC_FONTS.has(headingFont.toLowerCase());
  const allFontFamilies = new Set(textNodes.map((el) => primaryFont(getComputedStyle(el).fontFamily).toLowerCase()).filter(Boolean));
  const hasDistinctPairing = [...allFontFamilies].some((f) => f !== headingFont.toLowerCase() && !GENERIC_FONTS.has(f));
  const untunedGenericHeading = !appSurface && !!h1 && headingGeneric && !hasDistinctPairing
    && (h1TrackingEm > -0.015 || displayToBodyRatio < 3.0 || loadedFonts.every((f) => GENERIC_FONTS.has(f.toLowerCase())));

  // =========================================================================
  // 8. v5.0 Production Craft Telemetry (brand, sections, hero, richness, color OKLCH, mono garnish)
  // =========================================================================
  const rgbToHex = ([r, g, b]) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const isMonoFamily = (ff) => /mono|courier|consolas|menlo|berkeley|geist\s*mono|jetbrains|ibm\s*plex\s*mono|sf\s*mono|fira\s*code|commit\s*mono/i.test(String(ff || ''));
  const isSerifFamily = (ff) => /serif|garamond|newsreader|fraunces|playfair|cormorant|libre\s*baskerville|hedvig|georgia|times|source\s*serif/i.test(String(ff || ''));

  // 8a. Brand identity & icon parity (real accessible SVG marks & Lucide/Phosphor icons carry aria-hidden="true"!)
  const sideAside = [...document.querySelectorAll('aside')].find((a) => isVis(a) && !a.closest('main,article,section') && !a.matches('[role="dialog"],[aria-modal="true"],.drawer,.modal'));
  // A navigation icon or an avatar is not evidence of product identity.
  // The mark can be a single path, a sprite, lettering or a supplied image.
  const brandSelector = '[data-wordmark],.wordmark,.poster-mark,.logo,.brand,.brand-logo,.brand-mark,.brand-mark-btn,header a[href="/"],header a[href="#top"],aside a[href="/"]';
  const brandSvgs = [...document.querySelectorAll('svg')].filter(sv =>
    sv.closest(brandSelector) && !sv.closest('footer') && !isInLogoWall(sv) && isSvgVis(sv) && sv.getBoundingClientRect().top < foldBottom);
  const demoMarkCount = brandSvgs.filter(sv => sv.matches('[data-seenry-avatar="company"]')).length;
  const logoMarkEl = brandSvgs.find(sv => {
    if (sv.closest('[data-seenry-avatar],.icon,[data-person]') || !sv.querySelector('path,circle,rect,line,polyline,polygon,ellipse,use,text,image')) return false;
    const r = sv.getBoundingClientRect();
    return r.width >= 14 && r.height >= 12 && r.height <= 64;
  });
  const hasSvgLogoMark = !!logoMarkEl;
  const logoPrimitiveCount = logoMarkEl ? logoMarkEl.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse').length : 0;

  const isBrandLogoSvg = sv => !!sv.closest('[data-seenry-avatar]') || (sv.closest(brandSelector) && !sv.closest('.icon'));
  const isStrokedSvg = (node) => {
    const attr = node.getAttribute('stroke');
    if (attr && attr !== 'none' && attr !== 'transparent') return true;
    const cs = getComputedStyle(node);
    return !!(cs.stroke && cs.stroke !== 'none' && toRGBA(cs.stroke)[3] > 0.05);
  };

  const uiIconSvgs = [...document.querySelectorAll('svg')].filter((sv) => {
    if (!isSvgVis(sv) || isBrandLogoSvg(sv) || isInLogoWall(sv)) return false;
    const r = sv.getBoundingClientRect();
    return r.width >= 12 && r.width <= 32 && r.height >= 12 && r.height <= 32;
  });
  const iconCount = uiIconSvgs.length;
  // Measure stroke-width variance strictly across 12-28px inline UI icons (buttons/nav/cards),
  // excluding brand logo marks, partner logo walls, >=48px charts/illustrations, and fill-only SVGs.
  const strokeIconSvgs = uiIconSvgs.filter((sv) => {
    const r = sv.getBoundingClientRect();
    if (r.width > 28 || r.height > 28) return false;
    return !!sv.closest('button, nav, a, [role=tab], [role=button], label, th, td, li, header, aside, [class*="card" i], [class*="panel" i], [class*="badge" i], [class*="chip" i], [class*="stage" i], main');
  });
  const iconStrokes = [];
  for (const sv of strokeIconSvgs) {
    let sw = NaN;
    if (isStrokedSvg(sv)) {
      sw = parseFloat(sv.getAttribute('stroke-width') || getComputedStyle(sv).strokeWidth);
    }
    if (!Number.isFinite(sw) || sw <= 0 || sw > 4) {
      for (const ch of sv.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')) {
        if (!isStrokedSvg(ch)) continue;
        const csw = parseFloat(ch.getAttribute('stroke-width') || getComputedStyle(ch).strokeWidth);
        if (Number.isFinite(csw) && csw > 0 && csw <= 4) { sw = csw; break; }
      }
    }
    if (Number.isFinite(sw) && sw > 0 && sw <= 4) iconStrokes.push(sw);
  }
  const iconStrokeVariance = iconStrokes.length >= 2 ? +(Math.max(...iconStrokes) - Math.min(...iconStrokes)).toFixed(2) : 0;

  const portraitAvatars = [...document.querySelectorAll('img')].filter((img) => {
    if (!isVis(img) || !(img.complete && img.naturalWidth > 0)) return false;
    const r = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    return r.width >= 24 && r.width <= 96 && Math.abs(r.width - r.height) <= 12 && parseFloat(cs.borderTopLeftRadius) >= r.width * 0.4;
  });
  const logoWallCount = [...document.querySelectorAll('section,div')].filter((el) => {
    if (isChromeHeader(el) || !isVis(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.height > 200 || r.width < vw * 0.4) return false;
    const marks = el.querySelectorAll('svg');
    return marks.length >= 4 && marks.length <= 16;
  }).length;
  const hasAvatarOrPartnerProof = portraitAvatars.length >= 2 || logoWallCount >= 1 || !!(document.querySelector('[data-proof],blockquote img,.logo-wall,.partners'));

  // 8b. Section rhythm & skeleton fingerprinting (v6.0: handles SPA dashboard views cleanly so multi-view apps aren't penalized 0!)
  const rawSections = [...document.querySelectorAll('main > section, body > section')].filter((el) => isVis(el) && el.getBoundingClientRect().height >= 80 && !el.matches('header,footer,nav'));
  let sectionEls = rawSections;
  if (rawSections.length === 1 && (appSurface || /\bview-(?:panel|pane)\b/i.test(typeof rawSections[0].className === 'string' ? rawSections[0].className : ''))) {
    const innerBlocks = [...rawSections[0].children].filter((el) => isVis(el) && el.getBoundingClientRect().height >= 64 && !el.matches('header,footer,nav'));
    if (innerBlocks.length >= 2) sectionEls = innerBlocks;
  } else if (rawSections.length < 2) {
    const mainBlocks = [...document.querySelectorAll('main > div, main > article')].filter((el) => isVis(el) && el.getBoundingClientRect().height >= 120 && !el.matches('header,footer,nav'));
    if (mainBlocks.length >= 2) {
      sectionEls = mainBlocks;
    } else if (mainBlocks.length === 1) {
      const innerBlocks = [...mainBlocks[0].children].filter((el) => isVis(el) && el.getBoundingClientRect().height >= 64 && !el.matches('header,footer,nav'));
      sectionEls = innerBlocks.length >= 2 ? innerBlocks : (rawSections.length ? rawSections : mainBlocks);
    }
  }
  const workspacePaneCount = [
    ...(sideAside ? [sideAside] : []),
    ...(topHeader ? [topHeader] : []),
    ...sectionEls,
  ].filter((el, idx, arr) => el && arr.indexOf(el) === idx).length;
  const sectionsList = sectionEls.slice(0, 24).map((sec) => {
    const sr = sec.getBoundingClientRect();
    const scs = getComputedStyle(sec);
    const sBg = resolveEffectiveBg(sec).bg;
    const sPol = toOKLCH(sBg).L < 0.45 ? 'dark' : 'light';
    // Find primary layout grid container inside section (or section itself)
    const gridHost = [sec, ...sec.querySelectorAll('div')].find((d) => {
      const ds = getComputedStyle(d);
      const dr = d.getBoundingClientRect();
      if (dr.width < sr.width * 0.55 || dr.height < 80) return false;
      const gtc = ds.gridTemplateColumns && ds.gridTemplateColumns !== 'none' ? ds.gridTemplateColumns.trim().split(/\s+/).length : 0;
      const flexRow = ds.display === 'flex' && ds.flexDirection === 'row' && d.children.length >= 2;
      return gtc >= 2 || flexRow;
    }) || sec;
    const gs = getComputedStyle(gridHost);
    let gridCols = 1;
    let splitBucket = '1col';
    if (gs.gridTemplateColumns && gs.gridTemplateColumns !== 'none') {
      const tracks = gs.gridTemplateColumns.trim().split(/\s+/).map((t) => parseFloat(t) || 0).filter((n) => n > 0);
      gridCols = tracks.length || 1;
      if (gridCols === 2) {
        const sum = tracks[0] + tracks[1] || 1;
        const pct = Math.round((tracks[0] / sum) * 10) * 10;
        splitBucket = `2col-${pct}/${100 - pct}`;
      } else if (gridCols >= 3) {
        splitBucket = `${Math.min(gridCols, 6)}col`;
      }
    } else if (gs.display === 'flex' && gs.flexDirection === 'row' && gridHost.children.length >= 2) {
      gridCols = Math.min(gridHost.children.length, 6);
      if (gridCols === 2) {
        const w0 = gridHost.children[0].getBoundingClientRect().width;
        const w1 = gridHost.children[1].getBoundingClientRect().width;
        const pct = Math.round((w0 / Math.max(1, w0 + w1)) * 10) * 10;
        splitBucket = `2col-${pct}/${100 - pct}`;
      } else {
        splitBucket = `${gridCols}col`;
      }
    }
    const hasMedia = [...sec.querySelectorAll('img,video,canvas')].some((m) => { const mr = m.getBoundingClientRect(); return isVis(m) && mr.width >= 160 && mr.height >= 90; });
    const hasProductStage = !!sec.querySelector('[data-seenry-product]');
    const hasChart = [...sec.querySelectorAll('canvas,svg')].some((c) => {
      const cr = c.getBoundingClientRect();
      return isSvgVis(c) && cr.width >= 160 && cr.height >= 70 && (c.tagName.toLowerCase() === 'canvas' || c.querySelectorAll('path,rect,polyline,circle').length >= 3);
    });
    const hasTable = sec.matches('table,[role=table],[role=grid]') || !!sec.querySelector('table,[role=table],[role=grid]');
    const hasInteractive = !!sec.querySelector('[role=tablist],[role=tab],form,input,select,details,textarea');
    const hasInteractiveToolbar = !!(
      sec.matches('[role=toolbar],[role=tablist],[role=search]')
      || sec.querySelector('[role=toolbar],[role=tablist],[role=search],[data-filter],[data-view],[aria-pressed],[aria-selected]')
      || [...sec.querySelectorAll('[role=group],[class*="toolbar" i],[class*="filter" i],[class*="view-switch" i]')].some((g) => g.querySelectorAll('button,input,select,[role=tab]').length >= 2)
    );
    const secWords = countWords(sec.innerText || '');
    const layoutGrammar = `${splitBucket}|${hasMedia ? 'M' : ''}${hasProductStage ? 'P' : ''}${hasChart ? 'C' : ''}${hasTable ? 'T' : ''}${hasInteractive || hasInteractiveToolbar ? 'I' : ''}${sPol === 'dark' ? 'D' : 'L'}`;
    return {
      tag: sec.tagName.toLowerCase(),
      gridCols,
      layoutGrammar,
      hasMedia,
      hasProductStage,
      hasChart,
      hasTable,
      hasInteractive,
      hasInteractiveToolbar,
      bgHex: rgbToHex(sBg),
      wordCount: secWords,
      height: Math.round(sr.height),
    };
  });
  // Exclude the first section (hero) when counting repeated body skeletons so hero doesn't dilute clone detection.
  const bodySections = sectionsList.length >= 3 ? sectionsList.slice(1) : sectionsList;
  const grammarCounts = new Map();
  for (const s of bodySections) grammarCounts.set(s.layoutGrammar, (grammarCounts.get(s.layoutGrammar) || 0) + 1);
  const maxRepeatedSkeletonCount = grammarCounts.size ? Math.max(...grammarCounts.values()) : 0;
  let consecutiveClonedSections = 0;
  for (let i = 1; i < sectionsList.length; i++) {
    const a = sectionsList[i - 1], b = sectionsList[i];
    if (a.layoutGrammar === b.layoutGrammar && a.gridCols === b.gridCols) consecutiveClonedSections++;
  }
  const sectionRhythmUniqueRatio = bodySections.length ? +(new Set(bodySections.map((s) => s.layoutGrammar)).size / bodySections.length).toFixed(2) : 1;

  // 8c. Hero architecture & full-bleed bottom-left clone detection
  const foldMediaEls = [...document.querySelectorAll('img,video,canvas')].filter((el) => {
    if (!isPaintedVis(el)) return false;
    if (el.tagName.toLowerCase() === 'canvas' && isHeroCanvasMedia(el)) return true;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 0 && r.width >= 160 && r.height >= 100;
  });
  let maxMediaRect = null;
  let mediaAreaSum = 0;
  for (const el of foldMediaEls) {
    const r = el.getBoundingClientRect();
    const iw = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const ih = Math.max(0, Math.min(r.bottom, foldBottom) - Math.max(r.top, 0));
    const a = iw * ih;
    mediaAreaSum += a;
    if (!maxMediaRect || a > maxMediaRect.area) maxMediaRect = {el, r, area: a, iw, ih};
  }
  const mediaAreaRatio = +Math.min(1, mediaAreaSum / Math.max(1, vw * foldBottom)).toFixed(2);
  const hasInteractiveHeroControl = [...document.querySelectorAll('[role=tablist],input,select,textarea,form,audio')].some((el) => {
    if (!isVis(el) || isChromeHeader(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 0;
  }) || [...document.querySelectorAll('button,[role=tab]')].filter((el) => {
    if (!isVis(el) || isChromeHeader(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 0;
  }).length >= 3;
  const heroPatternAttr = (document.documentElement.getAttribute('data-seenry-hero-pattern') || document.querySelector('[data-seenry-hero-pattern]')?.getAttribute('data-seenry-hero-pattern') || '').toLowerCase();
  const h1Rect = foldH1 ? foldH1.getBoundingClientRect() : null;
  const h1ColorL = foldH1 ? toOKLCH(toRGBA(getComputedStyle(foldH1).color)).L : 0;
  const isFullBleedHeroMedia = !!maxMediaRect && maxMediaRect.iw >= vw * 0.8 && maxMediaRect.ih >= foldBottom * 0.65;
  const h1InBottomLeft = !!h1Rect && h1Rect.top >= foldBottom * 0.38 && h1Rect.left <= vw * 0.18 && h1ColorL >= 0.7;
  const isJustifiedCinemaCampaign = (docLineage === 'warm-cinema-campaign' || docArchetype === 'vsl') && heroHasCommissionedMedia;
  const justifiedCampaignFullbleed = heroPatternAttr === 'campaign-fullbleed' || isJustifiedCinemaCampaign;
  const isFullBleedBottomLeftClone = isFullBleedHeroMedia && h1InBottomLeft && !hasInteractiveHeroControl && !hasStagedProductWindow && !justifiedCampaignFullbleed;
  const hasCodeInFold = [...document.querySelectorAll('pre,code')].some((el) => {
    if (!isVis(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 0 && r.width >= 200;
  });
  let architectureGuess = 'minimal-text';
  if (isFullBleedBottomLeftClone) architectureGuess = 'fullbleed-bottom-left';
  else if (isFullBleedHeroMedia && justifiedCampaignFullbleed) architectureGuess = 'fullbleed-campaign';
  else if (hasCodeInFold && backgroundPolarity === 'dark') architectureGuess = 'terminal-sdk';
  else if (hasInteractiveHeroControl && !hasStagedProductWindow) architectureGuess = 'interactive-workbench';
  else if (hasStagedProductWindow) architectureGuess = (h1Rect && h1Rect.left < vw * 0.3 && maxMediaRect && maxMediaRect.r.left > vw * 0.35) ? 'split-ui' : 'centered-product-stage';
  else if (foldMediaEls.some((el) => el.tagName.toLowerCase() === 'video') || document.querySelector('[class*=player],[class*=video-stage]')) architectureGuess = 'video-stage';
  else if (foldMediaEls.some(isHeroCanvasMedia)) architectureGuess = 'live-canvas';
  else if (h1Size >= 64) architectureGuess = 'editorial-type';
  else if (mediaAreaRatio >= 0.2) architectureGuess = 'split-ui';

  const hasPlayerInFold = [...document.querySelectorAll('video,[class*="player" i],[class*="video-stage" i],[class*="workbench" i],[data-stage]')].some((el) => {
    if (!isVis(el) || isChromeHeader(el)) return false;
    const r = el.getBoundingClientRect();
    return r.top < foldBottom && r.bottom > 40 && r.width >= 280 && r.height >= 160;
  });
  const hasDataSurfaceInFold = [...document.querySelectorAll('table,[role=table],canvas,svg')].some((el) => {
    if (!isSvgVis(el) || isChromeHeader(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.top >= foldBottom || r.bottom <= 40) return false;
    if (el.tagName.toLowerCase() === 'svg') return r.width >= 200 && r.height >= 80 && el.querySelectorAll('path,rect,polyline,circle,line').length >= 3;
    return r.width >= 220 && r.height >= 90;
  });
  const hasProductUiInHero = !isFullBleedBottomLeftClone && (hasStagedProductWindow || hasInteractiveHeroControl || hasPlayerInFold || hasDataSurfaceInFold);

  // Layered depth inside fold (distinct elevated/shadowed or z-indexed layers)
  let layeredDepthCount = 0;
  const foldTonalBgs = new Set();
  for (const el of visNodes) {
    const r = el.getBoundingClientRect();
    if (r.top >= foldBottom || r.bottom <= 0 || r.width < 120 || r.height < 60) continue;
    const cs = getComputedStyle(el);
    const bg = toRGBA(cs.backgroundColor);
    if (bg[3] >= 0.5) foldTonalBgs.add(`${Math.round(bg[0] / 8)}-${Math.round(bg[1] / 8)}-${Math.round(bg[2] / 8)}`);
    if ((cs.boxShadow && cs.boxShadow !== 'none') || ((cs.position === 'relative' || cs.position === 'absolute' || cs.position === 'fixed') && (parseInt(cs.zIndex, 10) || 0) >= 2)) {
      layeredDepthCount++;
    }
  }
  layeredDepthCount = Math.min(20, layeredDepthCount + Math.max(0, foldTonalBgs.size - 1));

  // 8d. Visual richness & craft depth
  const mediaPlateCount = [...document.querySelectorAll('img,video')].filter((m) => {
    if (!isVis(m)) return false;
    const r = m.getBoundingClientRect();
    if (r.width < 220 || r.height < 140) return false;
    return m.tagName.toLowerCase() === 'video' ? (m.readyState >= 1 || !!m.getAttribute('poster')) : !!(m.complete && m.naturalWidth > 0);
  }).length;
  const chartCount = [...document.querySelectorAll('canvas,svg')].filter((el) => {
    if (!isSvgVis(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 160 || r.height < 80) return false;
    if (el.tagName.toLowerCase() === 'canvas') return true;
    return el.querySelectorAll('path,rect,polyline,circle').length >= 3;
  }).length;
  const richVizCount = [...document.querySelectorAll('canvas,svg')].filter((el) => {
    if (!isSvgVis(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 160 || r.height < 80) return false;
    if (el.tagName.toLowerCase() === 'canvas') {
      if (r.width >= vw * 0.92 && r.height >= vh * 0.72) return false;
      const isChartCanvas = el.hasAttribute('_echarts_instance_')
        || el.hasAttribute('data-chart')
        || !!el.closest('[data-chart],[_echarts_instance_],[class*="chart" i],[class*="echart" i],[class*="graph" i],[class*="viz" i],[class*="plot" i]')
        || /chart|graph|trend|cash|revenue|spend|volume|flow|duty|margin|rate/i.test(`${el.id} ${el.className} ${el.getAttribute('aria-label') || ''}`);
      return isChartCanvas || (r.width >= 200 && r.height >= 100);
    }
    if (isBrandLogoSvg(el) || isInLogoWall(el)) return false;
    const dataMarks = el.querySelectorAll('path,rect,polyline,circle,polygon,line').length;
    const textTicks = el.querySelectorAll('text').length;
    return dataMarks >= 3 && textTicks >= 2;
  }).length;
  // v6.0: count real functional UI instruments ONLY (stop counting card & badge spam inside distinctUiKindsCount!)
  const uiKinds = new Set();
  if (visNodes.some((el) => el.matches('nav,[role=navigation]'))) uiKinds.add('nav');
  if (visNodes.some((el) => el.matches('button,[role=button]'))) uiKinds.add('button');
  if (visNodes.some((el) => el.matches('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea'))) uiKinds.add('input');
  if (visNodes.some((el) => el.matches('[role=tablist],[role=tab]'))) uiKinds.add('tabs');
  if (visNodes.some((el) => el.matches('table,[role=table],[role=grid]'))) uiKinds.add('table');
  if (chartCount >= 1 || richVizCount >= 1) uiKinds.add('chart');
  if (portraitAvatars.length >= 1 || visNodes.some((el) => /\bavatar\b/i.test(typeof el.className === 'string' ? el.className : '') && el.getBoundingClientRect().width >= 20)) uiKinds.add('avatar');
  if (document.querySelector('dialog,[role=dialog],[role=tooltip],[role=menu],[role=listbox],[data-drawer],[data-modal],[data-popover],.modal,.drawer,.tooltip,.popover,.nav-dropdown,.command-palette')) uiKinds.add('overlay');
  if (visNodes.some((el) => el.matches('[role=switch],input[type=checkbox],input[type=radio],input[type=range],button[aria-pressed]'))) uiKinds.add('toggle');
  if (visNodes.some((el) => el.matches('progress,meter,[role=progressbar],[role=meter]')) || visNodes.some((el) => /\b(?:progress|scrubber|meter)\b/i.test(typeof el.className === 'string' ? el.className : '') && el.getBoundingClientRect().width >= 60)) uiKinds.add('progress');
  if (visNodes.some((el) => el.matches('form,[role=search]'))) uiKinds.add('form');
  if (visNodes.some((el) => el.matches('[role=slider],[data-scrub],[class*="scrub" i],input[type=range]') || (el.tagName.toLowerCase() === 'canvas' && el.getBoundingClientRect().width >= 160 && el.getBoundingClientRect().height >= 64 && getComputedStyle(el).cursor !== 'default'))) uiKinds.add('scrubber');
  if (document.querySelector('[data-command-palette],[class*="command-palette" i],[class*="cmdk" i],[aria-label*="command" i],kbd')) uiKinds.add('command-palette');
  const distinctUiKindsCount = uiKinds.size;
  const functionalUiKinds = [...uiKinds].sort();
  const clickableControls = visNodes.filter((el) => {
    if (!el.matches('button:not(:disabled),[role=tab]:not([aria-disabled="true"]),[role=switch]:not([aria-disabled="true"]),[role=button]:not([aria-disabled="true"]),input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled),summary')) return false;
    return getComputedStyle(el).pointerEvents !== 'none';
  });
  const interactiveStateVerified = inertActions === 0 && clickableControls.length >= 1;
  const interactiveWidgetCount = document.querySelectorAll('[role=tablist],form,details,[data-seenry-product],input[type=range],select').length;
  const tonalSet = new Set();
  for (const el of visNodes) {
    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 60) continue;
    const bg = toRGBA(getComputedStyle(el).backgroundColor);
    if (bg[3] >= 0.6) tonalSet.add(`${Math.round(bg[0] / 8)}-${Math.round(bg[1] / 8)}-${Math.round(bg[2] / 8)}`);
  }
  const tonalStepCount = tonalSet.size;
  const elevationLayerCount = visNodes.filter((el) => {
    const cs = getComputedStyle(el);
    return cs.boxShadow && cs.boxShadow !== 'none';
  }).length;
  let semanticTokenCount = 0;
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (rule.selectorText && /:root|html/i.test(rule.selectorText)) {
        const matches = (rule.cssText || '').match(/--[a-z0-9-]+(?=\s*:)/gi);
        if (matches) semanticTokenCount += matches.length;
      }
    }
  }
  const totalPageH = Math.max(1, document.documentElement.scrollHeight);
  const richSectionH = sectionsList.filter((s) => s.hasMedia || s.hasProductStage || s.hasChart || s.hasTable || s.hasInteractive || s.hasInteractiveToolbar || (s.bgHex !== rgbToHex(bodyBg))).reduce((sum, s) => sum + s.height, 0);
  const nonTextFlatShare = sectionsList.length ? +Math.max(0, Math.min(1, 1 - richSectionH / totalPageH)).toFixed(2) : 0;

  // 8e. Extended color OKLCH & 2026 AI Beige/Editorial monochrome detection
  const rawCanvasLch = toOKLCH(bodyBg);
  const canvasOklch = {L: +rawCanvasLch.L.toFixed(3), C: +rawCanvasLch.C.toFixed(4), H: Math.round(rawCanvasLch.H)};
  let accentChroma = 0;
  let accentLightness = 1;
  let accentOklch = null;
  let hasChromaticAccent = false;
  let hasSemanticStatusTokens = false;
  const statusHueBuckets = new Set();
  for (const el of visNodes) {
    if (el.matches('button,.btn,.cta,a[class*=btn],a[class*=cta],[data-accent]')) {
      const bg = toRGBA(getComputedStyle(el).backgroundColor);
      if (bg[3] >= 0.7) {
        const lch = toOKLCH(bg);
        const isChromatic = lch.L < 0.36 ? lch.C >= 0.020 : lch.C >= 0.045;
        if (isChromatic) hasChromaticAccent = true;
        const beatsBest = !accentOklch
          || (isChromatic && !(accentOklch.L < 0.36 ? accentOklch.C >= 0.020 : accentOklch.C >= 0.045))
          || (isChromatic === (accentOklch.L < 0.36 ? accentOklch.C >= 0.020 : accentOklch.C >= 0.045) && lch.C > accentOklch.C);
        if (beatsBest) {
          accentOklch = {L: +lch.L.toFixed(3), C: +lch.C.toFixed(4), H: Math.round(lch.H)};
          accentLightness = accentOklch.L;
        }
        if (lch.C > accentChroma) accentChroma = lch.C;
      }
    }
    const cFg = toOKLCH(toRGBA(getComputedStyle(el).color));
    if (cFg.C >= 0.09) {
      if (cFg.H >= 115 && cFg.H <= 175) statusHueBuckets.add('green');
      else if (cFg.H >= 5 && cFg.H <= 42) statusHueBuckets.add('red-amber');
      else if (cFg.H >= 200 && cFg.H <= 275) statusHueBuckets.add('blue');
    }
  }
  accentChroma = +accentChroma.toFixed(4);
  if (statusHueBuckets.size >= 2) hasSemanticStatusTokens = true;
  const hasSerifDisplay = isSerifFamily(headingFont);
  const monoNonCodeCount = textNodes.filter((el) => {
    if (el.closest('pre,code,kbd,samp,table,[role=table],[data-seenry-index],[data-seenry-colophon]')) return false;
    return isMonoFamily(getComputedStyle(el).fontFamily) && ownText(el).length > 2;
  }).length;
  const accentIsMonochrome = !hasChromaticAccent && (accentLightness < 0.36 ? accentChroma < 0.020 : accentChroma < 0.045);
  const isBeigeCharcoalMonochrome = canvasOklch.L >= 0.91 && canvasOklch.C >= 0.004 && canvasOklch.C <= 0.036 && canvasOklch.H >= 45 && canvasOklch.H <= 115 && accentIsMonochrome && hasSerifDisplay && monoNonCodeCount >= 2;
  const weightObesityRatio = totalWeightText ? +(visNodes.filter((el) => ownText(el) && !el.closest('svg') && (parseInt(getComputedStyle(el).fontWeight, 10) || 400) >= 700).length / totalWeightText).toFixed(4) : 0;

  // Layout structure snapshot used across multi-width renders to verify genuine responsive adaptation
  let multiColCount = 0;
  let maxGridCols = 1;
  for (const el of visNodes) {
    if (el.closest('svg,table,[role=table]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < vw * 0.45 || r.height < 40) continue;
    const cs = getComputedStyle(el);
    let cols = 1;
    if ((cs.display === 'grid' || cs.display === 'inline-grid') && cs.gridTemplateColumns && cs.gridTemplateColumns !== 'none') {
      const tracks = cs.gridTemplateColumns.trim().split(/\s+/).map((t) => parseFloat(t) || 0).filter((n) => n > 0);
      cols = tracks.length || 1;
    } else if ((cs.display === 'flex' || cs.display === 'inline-flex') && cs.flexDirection === 'row') {
      const kids = [...el.children].filter((k) => isVis(k) && k.getBoundingClientRect().width >= 40 && k.getBoundingClientRect().height >= 24);
      if (kids.length >= 2) {
        const firstTop = kids[0].getBoundingClientRect().top;
        const sameRow = kids.filter((k) => Math.abs(k.getBoundingClientRect().top - firstTop) <= 16);
        if (sameRow.length >= 2) cols = sameRow.length;
      }
    }
    if (cols >= 2) {
      multiColCount++;
      if (cols > maxGridCols) maxGridCols = cols;
    }
  }
  const hasVisibleAside = !!(sideAside && sideAside.getBoundingClientRect().right > 1 && sideAside.getBoundingClientRect().left < vw - 1);
  const layoutSnapshot = {
    multiColCount,
    maxGridCols,
    hasVisibleAside,
    h1Size,
    docHeight: Math.round(document.documentElement.scrollHeight),
    hasResponsiveMediaRules,
  };

  // =========================================================================
  // 8f. v6.0 Tier-3 v0 / Tailwind / Tremor Anti-Template DOM Detectors
  // =========================================================================

  // 8f-1. Hero Announcement Pill directly above fold H1 (INCLUDING <a>, <button>, <span>, <div>!)
  let heroAnnouncementPillCount = 0;
  const tier3AnnouncementPillExamples = [];
  if (foldH1 && !appSurface) {
    const h1R = foldH1.getBoundingClientRect();
    const pillHits = [];
    for (const el of visNodes) {
      if (el === foldH1 || el.contains(foldH1) || foldH1.contains(el)) continue;
      if (isChromeHeader(el) || el.closest('nav,footer,h1,h2,h3,h4,h5,h6')) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > h1R.top + 8 || r.top >= foldBottom || r.bottom <= 0) continue;
      const vGap = h1R.top - r.bottom;
      if (vGap < -8 || vGap > 100) continue;
      if (r.right < h1R.left - 48 || r.left > h1R.right + 48) continue;
      if (r.height < 16 || r.height > 48 || r.width < 56 || r.width > 540) continue;
      const cs = getComputedStyle(el);
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      const isPillShape = rad >= r.height / 2 - 4 || rad >= 14;
      const ownBg = toRGBA(cs.backgroundColor);
      const hasBorder = ['Top', 'Right', 'Bottom', 'Left'].every((side) => (parseFloat(cs[`border${side}Width`]) || 0) >= 0.5 && cs[`border${side}Style`] !== 'none' && toRGBA(cs[`border${side}Color`])[3] >= 0.04);
      const hasSurface = ownBg[3] > 0.04 || hasBorder || (cs.boxShadow && cs.boxShadow !== 'none');
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (isPillShape && hasSurface && txt.length >= 3 && txt.length <= 96) {
        pillHits.push(el);
      }
    }
    const outerPills = pillHits.filter((el) => !pillHits.some((other) => other !== el && other.contains(el)));
    heroAnnouncementPillCount = outerPills.length;
    for (const p of outerPills.slice(0, 4)) tier3AnnouncementPillExamples.push(`${shortLabel(p)} above h1`);
  }

  // 8f-2. Fake macOS window chrome (••• traffic-light dots in top bar of a mockup/stage, incl. aria-hidden="true"!)
  let fakeMacOsChromeCount = 0;
  const tier3FakeWindowChromeExamples = [];
  {
    const chromeMatches = [];
    const MACOS_DOT_CLASS_RE = /\b(?:chrome-dots|traffic-light|window-dots|macos-dots|browser-dots|titlebar-dots)\b/i;
    const isSmallPaintedCircle = (el) => {
      if (!isPaintedVis(el) || el.querySelector('img,svg')) return false;
      if ((el.textContent || '').trim().length > 0) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 5 || r.width > 18 || r.height < 5 || r.height > 18 || Math.abs(r.width - r.height) > 3) return false;
      const cs = getComputedStyle(el);
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      if (rad < Math.min(r.width, r.height) / 2 - 1.5) return false;
      const bg = toRGBA(cs.backgroundColor);
      return bg[3] > 0.15 || hasAll4Borders(cs);
    };
    for (const el of allNodes) {
      if (!isPaintedVis(el) || el.closest('svg,[role=tablist],nav,footer')) continue;
      const cls = clsStr(el);
      const kids = [...el.children].filter(isPaintedVis);
      if (MACOS_DOT_CLASS_RE.test(cls) && kids.length >= 3) {
        chromeMatches.push(el);
        continue;
      }
      if (kids.length >= 3 && kids.length <= 6) {
        const dots = kids.filter(isSmallPaintedCircle);
        if (dots.length === 3) {
          const rs = dots.map((d) => d.getBoundingClientRect());
          const sameRow = Math.abs(rs[0].top - rs[1].top) <= 4 && Math.abs(rs[1].top - rs[2].top) <= 4;
          const tightGaps = (rs[1].left - rs[0].right) >= -1 && (rs[1].left - rs[0].right) <= 16
            && (rs[2].left - rs[1].right) >= -1 && (rs[2].left - rs[1].right) <= 16;
          if (!sameRow || !tightGaps) continue;
          // Ensure dots sit near top of a panel/stage (>= 220x140), NOT carousel pagination at bottom
          let stageHost = null;
          for (let a = el.parentElement, steps = 0; a && a !== document.body && steps < 5; a = a.parentElement, steps++) {
            const ar = a.getBoundingClientRect();
            if (ar.width >= 220 && ar.height >= 140) { stageHost = a; break; }
          }
          if (stageHost) {
            const sr = stageHost.getBoundingClientRect();
            if (rs[0].top - sr.top <= 76 && rs[0].bottom <= sr.top + sr.height * 0.45) {
              chromeMatches.push(el);
            }
          }
        }
      }
    }
    const dedupChrome = chromeMatches.filter((el) => !chromeMatches.some((other) => other !== el && other.contains(el)));
    fakeMacOsChromeCount = dedupChrome.length;
    for (const c of dedupChrome.slice(0, 4)) tier3FakeWindowChromeExamples.push(shortLabel(c));
  }

  // 8f-3. Tinted icon-in-rounded-square / circle wrappers inside bento or KPI cards (catches BOTH squares rad>=4 & circles, incl. large KPI <button> tiles!)
  let tintedIconBoxCount = 0;
  let iconBoxCardCount = 0;
  const tier3TintedIconBoxExamples = [];
  {
    const iconBoxes = [];
    const iconCardHosts = new Set();
    for (const el of allNodes) {
      if (!isPaintedVis(el)) continue;
      if (el.closest('header,nav,aside,footer,[data-wordmark],.logo,.brand')) continue;
      if (el.matches('button,a[href],input,select,textarea,img,svg')) continue;
      // Exempt compact interactive buttons/links (toolbar buttons, icon buttons), but NOT large KPI/account tile buttons (>=140x56)!
      const btnAncestor = el.closest('button,a[href]');
      if (btnAncestor) {
        const br = btnAncestor.getBoundingClientRect();
        if (br.width < 140 || br.height < 56) continue;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 20 || r.width > 64 || r.height < 20 || r.height > 64 || Math.abs(r.width - r.height) > 12) continue;
      const cs = getComputedStyle(el);
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      if (rad < 4) continue;
      const hasSvg = !!el.querySelector('svg');
      const txtLen = (el.textContent || '').trim().length;
      if (!hasSvg || txtLen > 2) continue;
      const ownBg = toRGBA(cs.backgroundColor);
      const pbg = resolveEffectiveBg(el.parentElement || document.body).bg;
      const rgbDist = ownBg[3] > 0.03 ? Math.hypot(ownBg[0] - pbg[0], ownBg[1] - pbg[1], ownBg[2] - pbg[2]) : 0;
      const hasTintedOrBoxedFill = (ownBg[3] > 0.04 && (toOKLCH(ownBg).C >= 0.015 || rgbDist >= 8 || ownBg[3] >= 0.06))
        || /gradient\(/i.test(cs.backgroundImage)
        || hasAll4Borders(cs);
      if (!hasTintedOrBoxedFill) continue;
      // Find enclosing card/tile (>= 140x56)
      let host = null;
      for (let a = el.parentElement, steps = 0; a && a !== document.body && steps < 6; a = a.parentElement, steps++) {
        const ar = a.getBoundingClientRect();
        if (ar.width >= 140 && ar.width < vw * 0.92 && ar.height >= 56 && ar.height < vh * 0.95) {
          const acs = getComputedStyle(a);
          const aBg = toRGBA(acs.backgroundColor);
          if (cardNodes.has(a) || hasAll4Borders(acs) || hasDropShadow(acs.boxShadow) || (aBg[3] > 0.5 && (parseFloat(acs.borderTopLeftRadius) || 0) >= 4) || a.matches('article,button,.card,.panel,.tile,.bento-card,.bento-tile,.account-pill')) {
            host = a;
            break;
          }
        }
      }
      if (!host) continue;
      iconBoxes.push({el, host});
    }
    const dedupBoxes = iconBoxes.filter((b) => !iconBoxes.some((o) => o !== b && o.el.contains(b.el)));
    tintedIconBoxCount = dedupBoxes.length;
    for (const b of dedupBoxes) {
      iconCardHosts.add(b.host);
      if (tier3TintedIconBoxExamples.length < 6) tier3TintedIconBoxExamples.push(shortLabel(b.el));
    }
    iconBoxCardCount = iconCardHosts.size;
  }

  // 8f-4. SaaS Pricing Clone ("Most popular" pill + rounded bordered pricing cards + checkmark bullet wall)
  let saasPricingClone = false;
  let pricingCheckmarkCount = 0;
  const tier3PricingCloneExamples = [];
  {
    const PRICING_HINT_RE = /\b(pricing|plans?|tiers?)\b/i;
    const MOST_POPULAR_RE = /^(?:most\s+popular|popular|recommended|best\s+value)$/i;
    const PRICE_RE = /[$€£]\s?\d[\d,]*(?:\.\d{2})?/;
    const PERIOD_RE = /\/(?:mo|yr|month|year|seat|user)\b|per\s+(?:month|year|seat)/i;
    const candidateSections = [...document.querySelectorAll('section, main > div, body > div')].filter((el) => {
      if (!isVis(el) || el.getBoundingClientRect().height < 200) return false;
      const meta = `${el.id || ''} ${clsStr(el)} ${el.getAttribute('aria-label') || ''}`;
      if (PRICING_HINT_RE.test(meta)) return true;
      const h = el.querySelector('h1,h2,h3');
      if (h && PRICING_HINT_RE.test(h.textContent || '')) return true;
      return false;
    });
    for (const sec of candidateSections) {
      const cardBoxes = [...sec.querySelectorAll('article, div')].filter((el) => {
        if (!isVis(el)) return false;
        const r = el.getBoundingClientRect();
        if (r.width < 200 || r.width > vw * 0.65 || r.height < 180) return false;
        const txt = el.innerText || '';
        if (!PRICE_RE.test(txt) || !PERIOD_RE.test(txt)) return false;
        const cs = getComputedStyle(el);
        const rad = parseFloat(cs.borderTopLeftRadius) || 0;
        return rad >= 6 && (hasAll4Borders(cs) || hasDropShadow(cs.boxShadow) || cardNodes.has(el));
      });
      const leafPlanCards = cardBoxes.filter((c) => !cardBoxes.some((o) => o !== c && c.contains(o)));
      if (leafPlanCards.length < 2) continue;
      let hasMostPopular = false;
      let checks = 0;
      for (const card of leafPlanCards) {
        for (const badge of card.querySelectorAll('span,div,p,strong,em')) {
          if (!isVis(badge)) continue;
          const t = (badge.textContent || '').replace(/\s+/g, ' ').trim();
          if (MOST_POPULAR_RE.test(t)) { hasMostPopular = true; break; }
        }
        for (const li of card.querySelectorAll('li')) {
          if (!isVis(li)) continue;
          const hasCheckSvg = !!li.querySelector('[data-lucide="check"],.lucide-check,svg polyline,svg path');
          const hasCheckChar = /[✓✔]/.test(li.textContent || '');
          if (hasCheckSvg || hasCheckChar) checks++;
        }
      }
      if (checks > pricingCheckmarkCount) pricingCheckmarkCount = checks;
      if ((hasMostPopular && leafPlanCards.length >= 2) || (leafPlanCards.length >= 2 && checks >= 8)) {
        saasPricingClone = true;
        tier3PricingCloneExamples.push(`${shortLabel(sec)} (${leafPlanCards.length} pricing cards, mostPopular=${hasMostPopular}, checkmarks=${checks})`);
      }
    }
  }

  // 8f-5. Badge Soup (maxBadgesInSingleCard + total pill/badge soup count including colored table pills)
  let maxBadgesInSingleCard = 0;
  const badgeSoupSet = new Set(badgeSeen);
  const tier3BadgeSoupExamples = [];
  // Also catch saturated pill capsules inside table cells (e.g. sable-v5's neon green -86.5% pills)
  for (const el of visNodes) {
    if (badgeSoupSet.has(el) || [...badgeSoupSet].some((prev) => prev.contains(el))) continue;
    if (el.closest('nav,header a,footer,button,select,input,textarea,kbd,[data-seenry-index],[data-seenry-colophon]')) continue;
    if (el.matches('a[href],button,input,select,textarea,h1,h2,h3,h4,h5,h6,section,main,article,table,tr,td,th')) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 16 || r.height > 36 || r.width < 24 || r.width > 240) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 36) continue;
    const cs = getComputedStyle(el);
    const rad = parseFloat(cs.borderTopLeftRadius) || 0;
    const ownBg = toRGBA(cs.backgroundColor);
    const isTintedCapsule = rad >= r.height / 2 - 3 && ownBg[3] > 0.08 && (toOKLCH(ownBg).C >= 0.025 || hasAll4Borders(cs));
    if (isTintedCapsule) badgeSoupSet.add(el);
  }
  const badgeSoupCount = badgeSoupSet.size;
  for (const container of cardNodes) {
    const cr = container.getBoundingClientRect();
    if (cr.width > vw * 0.65) continue;
    const count = [...badgeSoupSet].filter((b) => container.contains(b)).length;
    if (count > maxBadgesInSingleCard) {
      maxBadgesInSingleCard = count;
      if (count >= 3 && tier3BadgeSoupExamples.length < 4) tier3BadgeSoupExamples.push(`${shortLabel(container)} holds ${count} badges`);
    }
  }
  // Also check bento/tile containers not in cardNodes (e.g. .bento-tile with .tile-badges)
  for (const el of visNodes) {
    if (cardNodes.has(el) || el.matches('body,main,section,header,footer,nav,table,tbody,thead')) continue;
    const er = el.getBoundingClientRect();
    if (er.width < 140 || er.width > vw * 0.65 || er.height < 64 || er.height > vh * 0.85) continue;
    if (!/\b(?:tile|card|panel|plan|bento|row|item)\b/i.test(clsStr(el))) continue;
    const count = [...badgeSoupSet].filter((b) => el.contains(b)).length;
    if (count > maxBadgesInSingleCard) {
      maxBadgesInSingleCard = count;
      if (count >= 3 && tier3BadgeSoupExamples.length < 4) tier3BadgeSoupExamples.push(`${shortLabel(el)} holds ${count} badges`);
    }
  }

  // 8f-6. Repeated Solid Saturated Row/Card Action Slabs (e.g. meridian-v5's bright green `✓ Approve` buttons!)
  let repeatedSolidRowActionCount = 0;
  const tier3RepeatedRowActionExamples = [];
  {
    const solidRowBtns = [];
    for (const el of visNodes) {
      if (!el.matches('button,[role=button],a[class*="btn" i]')) continue;
      if (el.closest('header,nav,footer')) continue;
      const host = el.closest('tr,[role=row],li,[class*="approval" i],[class*="item" i],[class*="row" i],[class*="card" i]');
      if (!host || host === document.body) continue;
      const r = el.getBoundingClientRect();
      const hr = host.getBoundingClientRect();
      if (r.width < 48 || r.height < 22 || hr.width < 140) continue;
      const cs = getComputedStyle(el);
      const ownBg = toRGBA(cs.backgroundColor);
      if (ownBg[3] < 0.75) continue;
      const lch = toOKLCH(ownBg);
      if (lch.C < 0.055) continue; // exempt calm monochrome ink buttons
      const labelTxt = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      solidRowBtns.push({el, labelTxt, widthShare: r.width / Math.max(1, hr.width)});
    }
    const labelCounts = new Map();
    for (const b of solidRowBtns) labelCounts.set(b.labelTxt, (labelCounts.get(b.labelTxt) || 0) + 1);
    const flagged = solidRowBtns.filter((b) => (labelCounts.get(b.labelTxt) || 0) >= 2 && (b.widthShare >= 0.25 || b.el.closest('tr,[role=row],[class*="approval" i]')));
    repeatedSolidRowActionCount = flagged.length;
    for (const b of flagged.slice(0, 4)) tier3RepeatedRowActionExamples.push(`${shortLabel(b.el)} (${Math.round(b.widthShare * 100)}% row width)`);
  }

  // 8f-7. Chunky BI Charts vs Bespoke Hairline Canvas/SVG Data Instruments
  let chunkyBiChartCount = 0;
  let hasBoilerplatePieDonut = false;
  let hasBespokeCanvasOrSvgViz = false;
  const tier3ChunkyChartExamples = [];
  {
    const inspectedEcharts = new Set();
    for (const host of document.querySelectorAll('[_echarts_instance_],[class*="echart" i],[class*="chart" i]')) {
      if (!isPaintedVis(host)) continue;
      let opt = null;
      try {
        const inst = window.echarts?.getInstanceByDom?.(host);
        if (inst && !inspectedEcharts.has(inst)) {
          inspectedEcharts.add(inst);
          opt = inst.getOption?.();
        }
      } catch {}
      if (!opt || !Array.isArray(opt.series)) continue;
      let hostChunky = false;
      for (const s of opt.series) {
        const stype = String(s?.type || '').toLowerCase();
        if (stype === 'pie') {
          const dataLen = Array.isArray(s.data) ? s.data.length : 0;
          if (dataLen >= 3) {
            hasBoilerplatePieDonut = true;
            hostChunky = true;
            tier3ChunkyChartExamples.push(`${shortLabel(host)} ECharts pie/donut (${dataLen} slices)`);
          }
        } else if (stype === 'bar') {
          const bw = Number(s.barWidth || s.barMaxWidth || 0);
          const br = s.itemStyle?.borderRadius;
          const hasRoundedBar = Array.isArray(br) ? br.some((v) => Number(v) >= 2) : Number(br || 0) >= 2;
          if (bw >= 14 || hasRoundedBar) {
            hostChunky = true;
            tier3ChunkyChartExamples.push(`${shortLabel(host)} ECharts chunky bar (width=${bw || 'auto'})`);
          }
        }
      }
      if (hostChunky) chunkyBiChartCount++;
    }
    // Also detect bespoke custom <canvas> or hairline data <svg>
    const bespokeCanvas = [...document.querySelectorAll('canvas')].some((c) => {
      if (!isPaintedVis(c)) return false;
      const r = c.getBoundingClientRect();
      if (r.width < 160 || r.height < 56) return false;
      if (c.hasAttribute('_echarts_instance_') || c.closest('[_echarts_instance_]') || c.classList.contains('chartjs-render-monitor')) return false;
      return true;
    });
    const bespokeSvg = [...document.querySelectorAll('svg')].some((sv) => {
      if (!isSvgVis(sv) || isBrandLogoSvg(sv) || isInLogoWall(sv)) return false;
      const r = sv.getBoundingClientRect();
      if (r.width < 160 || r.height < 56) return false;
      const paths = [...sv.querySelectorAll('path,polyline,line')];
      const rects = [...sv.querySelectorAll('rect')];
      const fatRoundedBars = rects.filter((rc) => {
        const rr = rc.getBoundingClientRect();
        return rr.width >= 14 && (parseFloat(rc.getAttribute('rx') || '0') >= 3);
      }).length;
      if (fatRoundedBars >= 3) {
        chunkyBiChartCount++;
        tier3ChunkyChartExamples.push(`${shortLabel(sv)} chunky rounded-bar SVG`);
        return false;
      }
      const thinPaths = paths.filter((p) => {
        const sw = parseFloat(p.getAttribute('stroke-width') || getComputedStyle(p).strokeWidth || '1.5');
        return Number.isFinite(sw) && sw > 0 && sw <= 2.5;
      }).length;
      const hairlineTicks = rects.filter((rc) => {
        const rr = rc.getBoundingClientRect();
        return rr.width >= 1 && rr.width <= 6 && rr.height >= 4;
      }).length;
      return thinPaths >= 2 || hairlineTicks >= 4;
    });
    hasBespokeCanvasOrSvgViz = bespokeCanvas || bespokeSvg;
  }

  // 8f-8. Recycled LLM & Tier-4 DACH Industrial Persona Cliché Blocklist
  const LLM_PERSONA_CLICHES = [
    ['Maya Chen', /\bmaya\s+chen\b/i],
    ['David Okafor', /\bdavid\s+okafor\b/i],
    ['Elena Vance', /\belena\s+vance\b/i],
    ['Marcus Vance', /\bmarcus\s+vance\b/i],
    ['Sarah Jenkins', /\bsarah\s+jenkins\b/i],
    ['Alex Rivera', /\balex\s+rivera\b/i],
    ['Acme Corp', /\bacme\s+corp(?:oration)?\b/i],
    ['Kitepay', /\bkitepay\b/i],
    ['Vektor', /\bvektor\b/i],
    ['NordicLine', /\bnordicline\b/i],
    ['Atlas Hardware', /\batlas\s+hardware\b/i],
    ['Hendrik Vermeer', /\bhendrik\s+vermeer\b/i],
    ['Lukas Brenner', /\blukas\s+brenner\b/i],
    ['Martin Lindqvist', /\bmartin\s+lindqvist\b/i],
    ['Soren Lindholm', /\bsoren\s+lindholm\b/i],
    ['Koning & Van Dijk', /\bkoning\s*&\s*van\s*dijk\b/i],
    ['Heller Precision', /\bheller\s+precision\b/i],
    ['Nordhavn Clearing', /\bnordhavn\s+clearing\b/i],
  ];
  const llmPersonaClicheHits = [];
  for (const [name, re] of LLM_PERSONA_CLICHES) {
    if (re.test(copyText)) llmPersonaClicheHits.push(name);
  }

  // =========================================================================
  // 8g. v7.0 Tier-4 Otherkind Taste, CRM & iOS 26 Native Mobile Telemetry
  // =========================================================================

  // 8g-1. Tier-4 Tech-Brutalist Vermilion Spec-Sheet & Positive Art-Direction Telemetry
  const isWarmStoneBg = (lch) => lch.L >= 0.90 && lch.C >= 0.004 && lch.C <= 0.036 && lch.H >= 45 && lch.H <= 115;
  const isSignalVermilion = (lch) => lch.C >= 0.14 && lch.H >= 15 && lch.H <= 52 && lch.L >= 0.40 && lch.L <= 0.72;
  let hasWarmStoneSurface = isWarmStoneBg(canvasOklch);
  let hasVermilionAccent = false;
  for (const el of visNodes) {
    const cs = getComputedStyle(el);
    const bg = toRGBA(cs.backgroundColor);
    const r = el.getBoundingClientRect();
    if (!hasWarmStoneSurface && bg[3] >= 0.85 && r.width >= vw * 0.5 && r.height >= 200) {
      if (isWarmStoneBg(toOKLCH(bg))) hasWarmStoneSurface = true;
    }
    if (!hasVermilionAccent) {
      if (bg[3] >= 0.75 && isSignalVermilion(toOKLCH(bg))) hasVermilionAccent = true;
      const fg = toRGBA(cs.color);
      if (!hasVermilionAccent && fg[3] >= 0.75 && isSignalVermilion(toOKLCH(fg))) hasVermilionAccent = true;
      const bc = toRGBA(cs.borderTopColor);
      if (!hasVermilionAccent && parseFloat(cs.borderTopWidth) >= 1 && bc[3] >= 0.75 && isSignalVermilion(toOKLCH(bc))) hasVermilionAccent = true;
    }
  }
  if (!hasVermilionAccent) {
    for (const sEl of document.querySelectorAll('svg path, svg rect, svg circle, svg line')) {
      const cs = getComputedStyle(sEl);
      for (const col of [cs.fill, cs.stroke]) {
        if (!col || col === 'none') continue;
        const rgba = toRGBA(col);
        if (rgba[3] >= 0.75 && isSignalVermilion(toOKLCH(rgba))) { hasVermilionAccent = true; break; }
      }
      if (hasVermilionAccent) break;
    }
  }
  const isBoneVermilionSpecSheet = hasWarmStoneSurface && hasVermilionAccent;
  const anyVisibleCanvas = [...document.querySelectorAll('canvas')].some((c) => {
    if (!isPaintedVis(c)) return false;
    const r = c.getBoundingClientRect();
    return r.width >= 160 && r.height >= 64;
  });
  const hasSyntheticCanvasWithoutRealMedia = (heroHasProceduralCanvas || (!appSurface && docArchetype !== 'docs' && anyVisibleCanvas)) && !heroHasCommissionedMedia && mediaPlateCount === 0;
  const TIER4_JARGON_RE = /\b(LAT\s*\d{1,2}\.\d|LON\s*\d{1,3}\.\d|EPOCH\s*[\d./-]+|VERNIER|OSCILLOSCOPE|TELEMETRY\s+CORRIDOR|DATUM\s*\/\/|SPEC\s*\/\/\s*\d+|CALIBRATION\s+INDEX|SIGNAL\s+FLOOR|INSTRUMENT\s+NO\.\s*\d+|REV\.\s*\d+(?:\.\d+)?\s*\/\/|PLATE\s*0\d|TYPESET\s+IN\s+[A-Z]|SET\s+IN\s+(?:NEWSREADER|INSTRUMENT|GEIST|SWITZER|INTER|IBM\s+PLEX)|MONOGRAPH\s+REV\.)\b/gi;
  const coldSpecJargonHits = [...new Set([...copyText.matchAll(TIER4_JARGON_RE)].map((m) => m[0].trim()))].slice(0, 8);
  const coldSpecJargonCount = coldSpecJargonHits.length;

  // 150ms visual entity anchors: photographic avatars + geometric company marks + studio product thumbnails
  const entityThumbs = [...document.querySelectorAll('img')].filter((img) => {
    if (!isVis(img) || !(img.complete && img.naturalWidth > 0)) return false;
    const r = img.getBoundingClientRect();
    return r.width >= 20 && r.width <= 160 && r.height >= 20 && r.height <= 160 && !img.closest('header nav');
  });
  const companyMarkSvgs = [...document.querySelectorAll('table svg, [role="table"] svg, [data-deal-card] svg, .deal-card svg, .kanban-card svg, [data-entity-mark], .company-mark svg')].filter((sv) => {
    if (!isSvgVis(sv)) return false;
    const r = sv.getBoundingClientRect();
    return r.width >= 12 && r.width <= 40 && r.height >= 12 && r.height <= 40 && sv.querySelectorAll('path,rect,circle,polygon,polyline,line,ellipse').length >= 2;
  });
  const entityAnchorCount = new Set([...portraitAvatars, ...entityThumbs, ...companyMarkSvgs]).size;
  const explicitHardwareSwissGrid = docLineage === 'swiss-architectural-grid'
    || document.documentElement.hasAttribute('data-seenry-hardware')
    || document.body.hasAttribute('data-seenry-hardware');
  const effArchForTier4 = docArchetype || (appSurface ? 'dashboard' : 'landing');
  const exemptHardwareSwiss = explicitHardwareSwissGrid
    && ['landing', 'docs', 'studio', 'pricing'].includes(effArchForTier4)
    && coldSpecJargonCount < 2;
  const isArtLedSurface = ['marketing', 'vsl', 'crm', 'ecommerce', 'mobile-app'].includes(effArchForTier4);
  const tier4SignalScore = (isBoneVermilionSpecSheet ? 2 : 0)
    + (hasSyntheticCanvasWithoutRealMedia ? 1 : 0)
    + (coldSpecJargonCount >= 2 ? 1 : 0)
    + (coldSpecJargonCount >= 4 ? 1 : 0)
    + (isArtLedSurface && monoNonCodeCount >= 8 ? 1 : 0);
  const tier4SpecSheetSlop = !exemptHardwareSwiss && ((isArtLedSurface && (tier4SignalScore >= 2 || coldSpecJargonCount >= 2)) || tier4SignalScore >= 3);
  const syntheticCanvasCrutch = !exemptHardwareSwiss && hasSyntheticCanvasWithoutRealMedia && ['marketing', 'vsl', 'ecommerce'].includes(effArchForTier4);
  // A low image count alone says nothing about an intentional type-led page.
  const artDirectionDeficit = syntheticCanvasCrutch && mediaPlateCount === 0;

  let artDirectionRichness = 0;
  artDirectionRichness += Math.min(4, mediaPlateCount * 1.5 + (heroHasCommissionedMedia ? 1 : 0));
  artDirectionRichness += Math.min(2, entityAnchorCount * 0.4);
  artDirectionRichness += Math.min(2, (tonalStepCount >= 3 ? 1 : 0) + (nonTextFlatShare < 0.65 ? 1 : 0));
  artDirectionRichness += (accentChroma >= 0.06 && !isBoneVermilionSpecSheet && !isBeigeCharcoalMonochrome) ? 2 : 0;
  if (hasSyntheticCanvasWithoutRealMedia && !exemptHardwareSwiss) artDirectionRichness = Math.max(0, artDirectionRichness - 3);
  if (isBoneVermilionSpecSheet && !exemptHardwareSwiss) artDirectionRichness = Math.max(0, artDirectionRichness - 3);
  artDirectionRichness = +Math.max(0, Math.min(10, artDirectionRichness)).toFixed(1);

  // 8g-2. CRM Workspace Ergonomics Telemetry (Attio × Folk × Clay standard)
  const viewSwitchControls = visNodes.filter((el) => el.matches('[role="tab"], button, [role="button"]') && /\b(board|kanban|table|list|timeline|graph|pipeline)\b/i.test((el.textContent || '').trim()) && (el.textContent || '').trim().length <= 28);
  const crmHasViewSwitcher = viewSwitchControls.length >= 2;
  const crmHasContactDrawer = !!document.querySelector('[data-drawer],[data-dossier],[data-inspector],[role="dialog"],dialog,aside.drawer,.drawer,.dossier,.inspector,.slide-over');
  const crmAvatarPhotoCount = [...document.querySelectorAll('img')].filter((img) => {
    if (!isVis(img) || !(img.complete && img.naturalWidth > 0)) return false;
    const r = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    const round = parseFloat(cs.borderTopLeftRadius) >= Math.min(r.width, r.height) * 0.35;
    return r.width >= 16 && r.width <= 64 && Math.abs(r.width - r.height) <= 8 && (round || /avatar|portrait|owner|contact|member/i.test(`${img.className} ${img.alt || ''}`));
  }).length;
  const crmInitialsCircleCount = visNodes.filter((el) => {
    if (el.closest('svg') || el.querySelector('img,svg')) return false;
    const t = (el.textContent || '').trim();
    if (!/^[A-Z]{1,2}$/.test(t)) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width >= 16 && r.width <= 64 && Math.abs(r.width - r.height) <= 6 && parseFloat(cs.borderTopLeftRadius) >= r.width * 0.4;
  }).length;
  let crmMaxChipsPerRow = 0;
  for (const row of document.querySelectorAll('tbody tr, [role="row"], [data-deal-card], .deal-card, .kanban-card')) {
    if (!isVis(row)) continue;
    const chips = [...row.querySelectorAll('span, div, a')].filter((el) => {
      if (!isVis(el) || el.children.length > 1) return false;
      const t = (el.textContent || '').trim();
      if (!t || t.length > 28) return false;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      const bg = toRGBA(cs.backgroundColor);
      return r.height >= 16 && r.height <= 32 && r.width <= 180 && rad >= 6 && (bg[3] >= 0.08 || parseFloat(cs.borderTopWidth) >= 1) && /\b(chip|badge|pill|tag|stage|status)\b/i.test(clsStr(el));
    }).length;
    if (chips > crmMaxChipsPerRow) crmMaxChipsPerRow = chips;
  }
  const crmHasInlinePropertyEdit = !!document.querySelector('table select, .drawer select, [data-drawer] select, [data-inline-edit], [contenteditable="true"], .dossier select, .inspector select');
  const crmHasCmdKOrSearch = !!document.querySelector('input[type="search"], input[placeholder*="search" i], input[aria-label*="search" i], [data-command-palette], kbd');
  const crmTableSlop = docArchetype === 'crm' && (
    (document.querySelectorAll('table').length >= 1 && !crmHasViewSwitcher && !crmHasContactDrawer)
    || (crmInitialsCircleCount >= 4 && crmAvatarPhotoCount === 0)
    || crmMaxChipsPerRow >= 4
  );

  // 8g-3. iOS 26 Native Mobile Ergonomics Telemetry
  const mobileTabBars = [...document.querySelectorAll('nav, [role="tablist"], [data-tab-bar], .tab-bar, .bottom-tabs, .bottom-nav, .capsule-tabs')].filter((el) => {
    if (!isVis(el)) return false;
    const r = el.getBoundingClientRect();
    const tabs = [...el.querySelectorAll('a, button, [role="tab"]')].filter(isVis);
    return tabs.length >= 2 && r.height >= 40 && r.height <= 112 && (r.bottom >= vh - 96 || r.top >= vh * 0.68 || /tab-bar|bottom-tab|bottom-nav|capsule-tab/i.test(clsStr(el)));
  });
  const primaryMobileTabBar = mobileTabBars[0] || null;
  const mobileBottomTabCount = primaryMobileTabBar ? [...primaryMobileTabBar.querySelectorAll('a, button, [role="tab"]')].filter(isVis).length : 0;
  const bottomTabBarPresent = mobileBottomTabCount >= 3 && mobileBottomTabCount <= 5;
  const bottomTabBarHeightPx = primaryMobileTabBar ? Math.round(primaryMobileTabBar.getBoundingClientRect().height) : 0;

  let minTouchTargetPx = Infinity;
  let touchTargetFailures = 0;
  let touchTargetHitFailures = 0, touchTargetReachUnchecked = 0;
  const touchTargetFailureExamples = [];
  const interactiveMobileEls = visNodes.filter((el) => {
    if (!el.matches('button:not(:disabled), a[href], [role="tab"], [role="button"], [role="switch"], [role="slider"], [role="checkbox"], [role="radio"], [role="spinbutton"], [role="combobox"], input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)')) return false;
    if (el.closest('[inert]') || el.getAttribute('aria-disabled') === 'true') return false;
    if (isOffscreenOverlay(el) || hasPointerEventsNone(el)) return false;
    if (el.matches('.skip-link, [class*="skip-link" i]')) return false;
    if (el.tagName === 'A' && el.closest('p, li, dd, blockquote, figcaption, small, address') && !el.closest('nav, header, [role="tablist"]')) return false;
    return true;
  });
  // An invisible ::before or ::after that reaches past the control is part of what a finger can hit.
  const reach = (el, r) => {
    let w = r.width, h = r.height;
    for (const part of ['::before', '::after']) {
      const cs = getComputedStyle(el, part);
      if (cs.content === 'none' || cs.position !== 'absolute' || cs.pointerEvents === 'none') continue;
      const [top, right, bottom, left] = [cs.top, cs.right, cs.bottom, cs.left].map(parseFloat);
      if ([left, right].every(Number.isFinite)) w = Math.max(w, r.width - left - right);
      if ([top, bottom].every(Number.isFinite)) h = Math.max(h, r.height - top - bottom);
    }
    // CSS insets only estimate a pseudo-element's reach. A clipped halo or
    // neighboring button may steal its expanded region. Check visible centers
    // without moving scroll owners. Leave offscreen estimates explicitly unchecked.
    const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
    const augmentedX=w>=43.5&&r.width<43.5,augmentedY=h>=43.5&&r.height<43.5;
    if (augmentedX||augmentedY) {
      const hit=(px,py)=>px>=0&&py>=0&&px<innerWidth&&py<innerHeight&&el.contains(document.elementFromPoint(px,py));
      if (r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||!hit(x,y)||(window.visualViewport?.scale??1)!==1) {
        touchTargetReachUnchecked++;
      } else {
        const distance=(dx,dy)=>{
          let reached=0;
          for(let step=1;step<=44;step++){if(!hit(x+dx*step,y+dy*step))break;reached=step}
          return reached;
        };
        let lost=false;
        if(augmentedX){const span=1+distance(-1,0)+distance(1,0);if(span<44){w=span;lost=true}}
        if(augmentedY){const span=1+distance(0,-1)+distance(0,1);if(span<44){h=span;lost=true}}
        if(lost)touchTargetHitFailures++;
      }
    }
    return [w, h];
  };
  for (const el of interactiveMobileEls) {
    const r = el.getBoundingClientRect();
    let [wPx, hPx] = reach(el, r);
    if (el.tagName === 'INPUT' && (el.type === 'checkbox' || el.type === 'radio')) {
      const lbl = el.closest('label') || (el.labels && el.labels[0]);
      if (lbl && isVis(lbl)) {
        const lr = lbl.getBoundingClientRect();
        wPx = Math.max(wPx, lr.width);
        hPx = Math.max(hPx, lr.height);
      }
    }
    const dim = Math.min(wPx, hPx);
    if (dim < minTouchTargetPx) minTouchTargetPx = dim;
    if (dim < 43.5) {
      touchTargetFailures++;
      if (touchTargetFailureExamples.length < 6) {
        touchTargetFailureExamples.push(`${shortLabel(el)} (${Math.round(wPx)}×${Math.round(hPx)}px)`);
      }
    }
  }
  if (!Number.isFinite(minTouchTargetPx)) minTouchTargetPx = 44;
  minTouchTargetPx = Math.round(minTouchTargetPx);

  const thumbZonePrimaryCta = interactiveMobileEls.some((el) => {
    if (el.closest('footer')) return false;
    const r = el.getBoundingClientRect();
    const inThumbArc = r.top >= vh * 0.62 || (r.bottom >= vh * 0.68 && r.height >= 44);
    const isCtaOrAction = el.matches('button, [role="button"], a.cta, a.btn, [data-primary-cta]') || r.height >= 44;
    return inThumbArc && isCtaOrAction;
  });

  // Safe-area clearance: top primary content/interactive chrome should clear status bar / notch (>= 40px) or declare safe-area CSS;
  // bottom interactive actions should not jam flush within 8px of the bottom screen edge without safe-area padding.
  let hasSafeAreaCss = false;
  for (const sheet of document.styleSheets) {
    try {
      for (const r of sheet.cssRules || []) {
        if (/safe-area-inset/i.test(r.cssText || '')) { hasSafeAreaCss = true; break; }
      }
    } catch {}
    if (hasSafeAreaCss) break;
  }
  const topInteractiveOverlap = interactiveMobileEls.some((el) => {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.top < 24 && r.height < 48;
  });
  const bodyPadTop = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
  const mainEl = document.querySelector('main, .app-shell, .phone-screen, [data-mobile-shell]') || document.body;
  const shellPadTop = Math.max(bodyPadTop, parseFloat(getComputedStyle(mainEl).paddingTop) || 0);
  const topStatusBarEl = document.querySelector('.status-bar, .dynamic-island, [data-safe-area-top]');
  const topClearance = topStatusBarEl ? topStatusBarEl.getBoundingClientRect().bottom : shellPadTop;
  const firstVisibleTop = Math.min(...interactiveMobileEls.slice(0, 6).map((el) => el.getBoundingClientRect().top), 999);
  const safeAreaRespected = vw > 480
    ? true
    : (!topInteractiveOverlap && (hasSafeAreaCss || topClearance >= 40 || firstVisibleTop >= 40));

  const hasDetentedSheetOrDrawer = !!document.querySelector('[data-sheet], .sheet, .bottom-sheet, .detent-sheet, [role="dialog"], dialog, .grabber, .sheet-grabber');
  let desktopWebLeakageCount = 0;
  const webFooter = document.querySelector('footer');
  if (webFooter && isVis(webFooter) && webFooter.querySelectorAll('a[href]').length >= 4) desktopWebLeakageCount++;
  const mobileTopHeader = document.querySelector('header');
  if (mobileTopHeader && isVis(mobileTopHeader) && mobileTopHeader.querySelectorAll('nav a[href], a[href]').length >= 4) desktopWebLeakageCount++;
  const hasHamburgerOnly = !!document.querySelector('.hamburger, .menu-toggle, button[aria-label*="menu" i]') && !bottomTabBarPresent;
  if (hasHamburgerOnly) desktopWebLeakageCount++;
  const hasHorizontalOverflow390 = vw <= 430 ? overflow > 1 : false;
  const mobileWebShrink = docArchetype === 'mobile-app' && (
    desktopWebLeakageCount >= 1
    || touchTargetFailures >= 3
    || !safeAreaRespected
    || hasHorizontalOverflow390
  );

  // =========================================================================
  // 8h. v7.5.0 Empirical UX-Science Telemetry (Hick, Fitts, Baymard, Gestalt, CLS)
  // =========================================================================
  const topPrimaryNav = topHeader
    ? [...topHeader.querySelectorAll('nav')].find((n) => isVis(n) && !isOffscreenOverlay(n))
    : [...document.querySelectorAll('nav')].find((n) => {
      if (!isVis(n) || isOffscreenOverlay(n) || n.closest('footer, aside, main') || mobileTabBars.includes(n)) return false;
      return n.getBoundingClientRect().top < 160;
    });
  const isBrandOrSkipLink = (a) => a.matches('[data-wordmark], .logo, .brand, .brand-mark, .brand-lockup, .skip-link, [class*="skip-link" i], [aria-label*="home" i]')
    || !!a.closest('[data-wordmark], .logo, .brand, .brand-mark, .brand-lockup')
    || (!a.closest('nav') && a.getAttribute('href') === '/');
  let navLinkCount = 0;
  if (topPrimaryNav) {
    navLinkCount = [...topPrimaryNav.querySelectorAll('a[href]')].filter((a) => isVis(a) && !isOffscreenOverlay(a) && !isBrandOrSkipLink(a)).length;
  } else if (topHeader) {
    navLinkCount = [...topHeader.querySelectorAll('a[href]')].filter((a) => isVis(a) && !isOffscreenOverlay(a) && !isBrandOrSkipLink(a) && !a.matches('.btn, .cta, [class*="cta" i], [class*="btn" i]')).length;
  }
  const mobileHeaderLinkCount = (vw <= 480 && topHeader)
    ? [...topHeader.querySelectorAll('a[href]')].filter((a) => isVis(a) && !isOffscreenOverlay(a) && !isBrandOrSkipLink(a)).length
    : 0;
  const mobileCrowdedNav = vw <= 480 && mobileHeaderLinkCount >= 4;

  const viewportHeight = Math.round(vh);
  const heroHostEl = sectionEls[0] || foldH1?.closest('section, main > div, article') || null;
  const heroHeightPx = heroHostEl ? Math.round(heroHostEl.getBoundingClientRect().height) : 0;

  const isStyledCta = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 56 || r.height < 28 || r.height > 96) return false;
    if ((el.textContent || '').replace(/\s+/g, ' ').trim().length < 2) return false;
    const cs = getComputedStyle(el);
    const ownBg = toRGBA(cs.backgroundColor);
    const pbg = resolveParentBg(el);
    const bgDist = ownBg[3] >= 0.4 ? Math.hypot(ownBg[0] - pbg[0], ownBg[1] - pbg[1], ownBg[2] - pbg[2]) : 0;
    const hasDistinctFill = (ownBg[3] >= 0.7 && (bgDist >= 32 || Math.abs(relLum(ownBg) - relLum(pbg)) >= 0.14 || toOKLCH(ownBg).C >= 0.05)) || /gradient\(/i.test(cs.backgroundImage);
    const hasBorder = hasAll4Borders(cs);
    const clsCta = el.matches('button:not([aria-label*="menu" i]), [role="button"], .btn, .cta, [class*="btn-" i], [class*="cta" i], [data-primary-cta], [data-reserve]');
    return hasDistinctFill || hasBorder || (clsCta && r.height >= 36);
  };
  const foldActionEls = visNodes.filter((el) => {
    if (!el.matches('button:not(:disabled), a[href], [role="button"]')) return false;
    if (isOffscreenOverlay(el) || hasPointerEventsNone(el)) return false;
    if (el.matches('.skip-link, [class*="skip-link" i], .hamburger, .menu-toggle, .mobile-menu-btn, .mobile-menu-toggle, [aria-label*="menu" i]')) return false;
    const r = el.getBoundingClientRect();
    return r.top >= -4 && r.top < foldBottom - 16 && r.bottom > 16 && r.bottom <= vh + 24;
  });
  const aboveFoldPrimaryCtaVisible = foldActionEls.some((el) => {
    if (isChromeHeader(el)) return !el.closest('nav') && isStyledCta(el);
    return isStyledCta(el);
  });

  const isSolidPrimaryHeroBtn = (el) => {
    if (appSurface || isChromeHeader(el)) return false;
    if (el.closest('footer, [role="tablist"], [role="radiogroup"], [role="group"], [role="toolbar"], [class*="pricing" i], [id*="pricing" i], [class*="plan" i], [class*="tier" i]')) return false;
    if (el.matches('[role="tab"], [role="radio"], [role="switch"], [aria-pressed], [aria-selected]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 64 || r.height < 28 || r.height > 88) return false;
    if ((el.textContent || '').replace(/\s+/g, ' ').trim().length < 2) return false;
    const cs = getComputedStyle(el);
    const ownBg = toRGBA(cs.backgroundColor);
    const pbg = resolveParentBg(el);
    const hasGrad = /gradient\(/i.test(cs.backgroundImage);
    if (!hasGrad && ownBg[3] < 0.8) return false;
    const bgDist = Math.hypot(ownBg[0] - pbg[0], ownBg[1] - pbg[1], ownBg[2] - pbg[2]);
    const lumDiff = Math.abs(relLum(ownBg) - relLum(pbg));
    const chroma = toOKLCH(ownBg).C;
    return hasGrad || bgDist >= 45 || lumDiff >= 0.18 || chroma >= 0.06;
  };
  const heroCompetingPrimaryCtas = foldActionEls.filter(isSolidPrimaryHeroBtn).length;

  const SKIP_INPUT_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio', 'range', 'file', 'color']);
  const isExemptSearchInput = (el) => {
    const aria = (el.getAttribute('aria-label') || '').trim();
    if (!aria) return false;
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (type === 'search' || el.getAttribute('role') === 'searchbox' || !!el.closest('[role="search"]')) return true;
    return /\b(?:search|filter|cmd)\b/i.test(`${el.id || ''} ${clsStr(el)} ${aria}`);
  };
  const hasVisibleLabel = (el) => {
    if (el.labels && [...el.labels].some((lbl) => isVis(lbl) && (lbl.textContent || '').trim().length > 0)) return true;
    const wrapped = el.closest('label');
    if (wrapped && isVis(wrapped) && (wrapped.textContent || '').trim().length > 0) return true;
    const lbIds = (el.getAttribute('aria-labelledby') || '').trim().split(/\s+/).filter(Boolean);
    if (lbIds.some((id) => { const target = document.getElementById(id); return target && isVis(target) && (target.textContent || '').trim().length > 0; })) return true;
    return false;
  };
  let unlabeledInputsCount = 0;
  const unlabeledInputExamples = [];
  for (const el of visNodes) {
    if (!el.matches('input, textarea, select')) continue;
    if (isOffscreenOverlay(el) || el.disabled) continue;
    if (el.tagName === 'INPUT') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      if (SKIP_INPUT_TYPES.has(type)) continue;
    }
    if (isExemptSearchInput(el)) continue;
    if (hasVisibleLabel(el)) continue;
    const hasPlaceholder = !!(el.getAttribute('placeholder') || '').trim();
    const inForm = !!el.closest('form');
    if (!hasPlaceholder && !inForm && (el.getAttribute('aria-label') || '').trim()) continue;
    unlabeledInputsCount++;
    if (unlabeledInputExamples.length < 6) unlabeledInputExamples.push(shortLabel(el));
  }

  let formMaxVisibleFields = 0;
  for (const form of document.querySelectorAll('form')) {
    if (!isVis(form) || form.getAttribute('role') === 'search') continue;
    const seenRadioNames = new Set();
    let fields = 0;
    for (const ctrl of form.querySelectorAll('input, select, textarea')) {
      if (!isVis(ctrl) || ctrl.disabled) continue;
      if (ctrl.tagName === 'INPUT') {
        const type = (ctrl.getAttribute('type') || 'text').toLowerCase();
        if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue;
        if (type === 'radio') {
          const rname = ctrl.getAttribute('name') || '';
          if (rname) {
            if (seenRadioNames.has(rname)) continue;
            seenRadioNames.add(rname);
          }
        }
      }
      fields++;
    }
    if (fields > formMaxVisibleFields) formMaxVisibleFields = fields;
  }

  let desktopUndersizedControls = 0;
  if (vw >= 1024) {
    const desktopInteractive = visNodes.filter((el) => {
      if (!el.matches('button:not(:disabled), a[href], [role="tab"], [role="button"], [role="switch"], input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not(:disabled), select:not(:disabled)')) return false;
      if (isOffscreenOverlay(el) || hasPointerEventsNone(el)) return false;
      if (el.matches('.skip-link, [class*="skip-link" i]')) return false;
      if (el.tagName === 'A' && el.closest('p, li, dd, blockquote, figcaption, small, address, footer') && !el.closest('nav, header, [role="tablist"]')) return false;
      return true;
    });
    const desktopBoxes = desktopInteractive.map((el) => ({el, r: el.getBoundingClientRect()}));
    for (let i = 0; i < desktopBoxes.length; i++) {
      const {el, r} = desktopBoxes[i];
      const minDim = Math.min(r.width, r.height);
      if (minDim >= 23.5) continue;
      if (minDim < 18) {
        desktopUndersizedControls++;
        continue;
      }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const crowded = desktopBoxes.some((other, j) => {
        if (j === i || other.el.contains(el) || el.contains(other.el)) return false;
        const or = other.r;
        const nearestX = Math.max(or.left, Math.min(cx, or.right));
        const nearestY = Math.max(or.top, Math.min(cy, or.bottom));
        return Math.hypot(cx - nearestX, cy - nearestY) < 12;
      });
      if (crowded) desktopUndersizedControls++;
    }
  }

  const cssExplicitSizedImgs = new Set();
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    const walkImgRules = (list) => {
      for (const rule of list) {
        if (rule.type === 4 && rule.media?.mediaText && !window.matchMedia(rule.media.mediaText).matches) continue;
        if (rule.selectorText && rule.style) {
          const hVal = (rule.style.height || '').trim();
          const arVal = (rule.style.aspectRatio || '').trim();
          const explicitH = hVal && hVal !== 'auto' && hVal !== 'initial' && hVal !== 'inherit' && hVal !== 'unset' && !/^100%$/.test(hVal);
          const explicitAr = arVal && arVal !== 'auto' && arVal !== 'initial' && arVal !== 'inherit';
          if (explicitH || explicitAr) {
            try {
              for (const img of document.querySelectorAll(rule.selectorText)) {
                if (img.tagName === 'IMG') cssExplicitSizedImgs.add(img);
              }
            } catch {}
          }
        }
        if (rule.cssRules) walkImgRules(rule.cssRules);
      }
    };
    walkImgRules(rules);
  }
  let unsizedImagesCount = 0;
  const unsizedImageExamples = [];
  for (const img of document.querySelectorAll('img')) {
    if (!isPaintedVis(img) || isOffscreenOverlay(img)) continue;
    const r = img.getBoundingClientRect();
    if (r.width < 48 && r.height < 48) continue;
    const src = img.currentSrc || img.getAttribute('src') || '';
    if (/^data:image\/svg/i.test(src)) continue;
    if (Number(img.getAttribute('width')) > 0 && Number(img.getAttribute('height')) > 0) continue;
    const cs = getComputedStyle(img);
    if (cs.aspectRatio && cs.aspectRatio !== 'auto') continue;
    if (cs.position === 'absolute' || cs.position === 'fixed') continue;
    const inlineH = (img.style?.height || '').trim();
    const inlineAr = (img.style?.aspectRatio || '').trim();
    if ((inlineH && inlineH !== 'auto' && inlineH !== '100%') || (inlineAr && inlineAr !== 'auto')) continue;
    if (cssExplicitSizedImgs.has(img)) continue;
    const p1 = img.parentElement, p2 = p1?.parentElement;
    const p1Cs = p1 ? getComputedStyle(p1) : null;
    const p2Cs = p2 ? getComputedStyle(p2) : null;
    if ((p1Cs && p1Cs.aspectRatio && p1Cs.aspectRatio !== 'auto') || (p2Cs && p2Cs.aspectRatio && p2Cs.aspectRatio !== 'auto')) continue;
    if (p1Cs && (p1Cs.position === 'absolute' || p1Cs.position === 'fixed') && (cs.objectFit === 'cover' || cs.objectFit === 'contain')) continue;
    unsizedImagesCount++;
    if (unsizedImageExamples.length < 6) unsizedImageExamples.push(shortLabel(img));
  }

  let proximityRatio = null;
  if (!appSurface && vw >= 1024 && sectionEls.length >= 2) {
    const sectionSeps = [];
    for (let i = 0; i < sectionEls.length - 1; i++) {
      const a = sectionEls[i], b = sectionEls[i + 1];
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      if (rb.top < ra.bottom - 4) continue;
      const marginGap = Math.max(0, rb.top - ra.bottom);
      const csa = getComputedStyle(a), csb = getComputedStyle(b);
      let padA = parseFloat(csa.paddingBottom) || 0;
      let padB = parseFloat(csb.paddingTop) || 0;
      if (a.children.length === 1 && isVis(a.children[0])) {
        padA = Math.max(padA, parseFloat(getComputedStyle(a.children[0]).paddingBottom) || 0);
      }
      if (b.children.length === 1 && isVis(b.children[0])) {
        padB = Math.max(padB, parseFloat(getComputedStyle(b.children[0]).paddingTop) || 0);
      }
      sectionSeps.push(marginGap + padA + padB);
    }
    const innerCardPads = [];
    for (const sec of sectionEls) {
      for (const el of sec.querySelectorAll('*')) {
        if (el === sec || !isVis(el) || el.matches('header,nav,footer,button,a,input,select,textarea,img,video,canvas,svg,table,tr,td,th')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 140 || r.width > vw * 0.92 || r.height < 60 || r.height > vh * 0.95) continue;
        const cs = getComputedStyle(el);
        const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
        const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
        if (pt < 10 || pb < 10) continue;
        const isCardLike = cardNodes.has(el)
          || hasAll4Borders(cs)
          || /\b(?:card|panel|tile|plan|feature|box)\b/i.test(clsStr(el))
          || el.tagName === 'ARTICLE';
        if (!isCardLike) continue;
        innerCardPads.push((pt + pb + pl + pr) / 4);
      }
    }
    if (sectionSeps.length >= 1 && innerCardPads.length >= 1) {
      sectionSeps.sort((x, y) => x - y);
      innerCardPads.sort((x, y) => x - y);
      const medSep = sectionSeps[Math.floor(sectionSeps.length / 2)];
      const medPad = innerCardPads[Math.floor(innerCardPads.length / 2)];
      if (medPad > 0) proximityRatio = +(medSep / medPad).toFixed(2);
    }
  }

  // =========================================================================
  // 8i. v9.0/v10.0 Iconic Art Direction Telemetry (6 real DOM-measured signals)
  // =========================================================================

  // 1. heroBleedRatio & boxedPhotoUnderHeaderTrap
  const heroMediaCandidates = [];
  for (const el of foldMediaEls) {
    const tag = el.tagName.toLowerCase();
    if (tag !== 'img' && tag !== 'video') continue;
    const loaded = tag === 'img'
      ? !!(el.complete && el.naturalWidth > 0)
      : (el.readyState >= 1 || el.videoWidth > 0 || !!el.getAttribute('poster'));
    if (!loaded) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 200 || r.height < 120) continue;
    const iw = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const ih = Math.max(0, Math.min(r.bottom, foldBottom) - Math.max(r.top, 0));
    if (iw >= 160 && ih >= 100) heroMediaCandidates.push({el, r, area: iw * ih});
  }
  for (const el of document.querySelectorAll('section, div, figure, picture, article')) {
    if (!isPaintedVis(el) || isChromeHeader(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 280 || r.height < 140 || r.top >= foldBottom || r.bottom <= 0) continue;
    const bgImg = getComputedStyle(el).backgroundImage || '';
    if (/url\(/i.test(bgImg) && !/data:image\/svg\+xml/i.test(bgImg)) {
      const iw = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
      const ih = Math.max(0, Math.min(r.bottom, foldBottom) - Math.max(r.top, 0));
      if (iw >= 200 && ih >= 120) heroMediaCandidates.push({el, r, area: iw * ih});
    }
  }
  heroMediaCandidates.sort((a, b) => b.area - a.area);
  const primaryHeroMedia = heroMediaCandidates[0] || null;
  let heroBleedRatio = 0;
  let boxedPhotoUnderHeaderTrap = false;
  if (primaryHeroMedia) {
    const {el, r} = primaryHeroMedia;
    const widthSpan = Math.min(1, r.width / Math.max(1, pageW));
    const touchesLeft = r.left <= 4;
    const touchesRight = (pageW - r.right) <= 4;
    const elCs = getComputedStyle(el);
    const parentEl = el.parentElement;
    const parentCs = parentEl ? getComputedStyle(parentEl) : null;
    const parentMatchesWidth = parentEl ? Math.abs(parentEl.getBoundingClientRect().width - r.width) <= 6 : false;
    const rad = Math.max(
      parseFloat(elCs.borderTopLeftRadius) || 0,
      parentMatchesWidth && parentCs ? (parseFloat(parentCs.borderTopLeftRadius) || 0) : 0,
    );
    if (touchesLeft && touchesRight && widthSpan >= 0.96) {
      heroBleedRatio = 1;
    } else if ((touchesLeft || touchesRight) && rad <= 4 && r.width >= vw * 0.42 && r.height >= Math.min(vh, 900) * 0.55) {
      heroBleedRatio = +Math.max(widthSpan, 0.85).toFixed(2);
    } else {
      heroBleedRatio = +widthSpan.toFixed(2);
    }
    if (vw >= 1024 && !appSurface && !hasStagedProductWindow && topHeader) {
      const hRect = topHeader.getBoundingClientRect();
      const hCs = getComputedStyle(topHeader);
      const hBgRaw = toRGBA(hCs.backgroundColor);
      const hBgEff = hBgRaw[3] >= 0.85
        ? hBgRaw
        : (!['fixed', 'absolute'].includes(hCs.position) ? resolveEffectiveBg(topHeader).bg : [0, 0, 0, 0]);
      const hasOpaqueHeaderAbove = hBgEff[3] >= 0.85 && hRect.height >= 44 && r.top >= hRect.bottom - 4;
      const insetBothSides = r.left >= 24 && (pageW - r.right) >= 24;
      const belowFoldH1 = !!(foldH1 && r.top >= foldH1.getBoundingClientRect().bottom - 4);
      const roundedOrBoxed = rad >= 8 || hasAll4Borders(elCs) || (parentMatchesWidth && parentCs ? hasAll4Borders(parentCs) : false);
      if (hasOpaqueHeaderAbove && insetBothSides && heroBleedRatio < 0.85 && (roundedOrBoxed || belowFoldH1)) {
        boxedPhotoUnderHeaderTrap = true;
      }
    }
  }

  // 2. displayBodyRatio (canonical v9/v10 alias mirroring displayToBodyRatio)
  const displayBodyRatio = displayToBodyRatio;

  // 3. tonalInversionCount & tonalLuminanceSpread (full-width body sections + hero; excludes nav headers & footers)
  const bandCandidates = [];
  const bandSeen = new Set();
  for (const el of [heroHostEl, ...sectionEls]) {
    if (!el || bandSeen.has(el) || !isVis(el) || el.matches('header, footer, nav')) continue;
    const br = el.getBoundingClientRect();
    if (br.width < vw * 0.80 || br.height < 140) continue;
    bandSeen.add(el);
    bandCandidates.push(el);
  }
  const tonalBuckets = new Set();
  let minBandL = Infinity;
  let maxBandL = -Infinity;
  for (const band of bandCandidates) {
    const br = band.getBoundingClientRect();
    const bCs = getComputedStyle(band);
    let effBg = resolveEffectiveBg(band).bg;
    if (toRGBA(bCs.backgroundColor)[3] < 0.2 && band.children.length === 1 && isVis(band.children[0])) {
      const ch = band.children[0];
      const cr = ch.getBoundingClientRect();
      if (cr.width >= br.width * 0.9 && cr.height >= br.height * 0.8 && toRGBA(getComputedStyle(ch).backgroundColor)[3] >= 0.6) {
        effBg = resolveEffectiveBg(ch).bg;
      }
    }
    let effL = toOKLCH(effBg).L;
    const bandArea = Math.max(1, br.width * br.height);
    const fullMedia = [...band.querySelectorAll('img, video')].find((m) => {
      if (!isPaintedVis(m)) return false;
      const mr = m.getBoundingClientRect();
      return (mr.width * mr.height) >= bandArea * 0.80;
    });
    if (fullMedia) {
      const bandHeading = [...band.querySelectorAll('h1, h2, h3, [role="heading"]')].find(isVis);
      if (bandHeading) {
        const hL = toOKLCH(toRGBA(getComputedStyle(bandHeading).color)).L;
        if (hL >= 0.75) effL = 0.18;
        else if (hL <= 0.35) effL = 0.88;
      }
    }
    if (effL < minBandL) minBandL = effL;
    if (effL > maxBandL) maxBandL = effL;
    tonalBuckets.add(effL < 0.38 ? 'dark' : effL > 0.72 ? 'light' : 'mid');
  }
  const tonalLuminanceSpread = bandCandidates.length ? +(maxBandL - minBandL).toFixed(2) : 0;
  const tonalInversionCount = bandCandidates.length === 0 ? 0 : (tonalLuminanceSpread < 0.30 ? 1 : tonalBuckets.size);

  // Look at the name in the rendered header as well as the mark.
  const wordmarkCandidates = [];
  for (const el of document.querySelectorAll(brandSelector)) {
    if (!isVis(el) || el.closest('footer') || isInLogoWall(el)) continue;
    if (el.getBoundingClientRect().top >= foldBottom) continue;
    wordmarkCandidates.push(el);
  }
  const hasTextWordmark = wordmarkCandidates.some(el =>
    el.matches('[data-wordmark], .wordmark, .poster-mark, .logo, .brand') && !!el.innerText?.trim());
  const hasImageMark = [...document.querySelectorAll('header img, nav img, aside img')].some(img =>
    isVis(img) && img.naturalWidth > 0 && !!img.alt.trim() && (img.closest('.logo,.brand,.wordmark,[data-wordmark]') || /logo|wordmark/i.test(img.alt + ' ' + img.src)));
  const hasBespokeTypographicWordmark = wordmarkCandidates.some((el) => {
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt.length < 2 || txt.length > 36) return false;
    const cs = getComputedStyle(el);
    const wFont = primaryFont(cs.fontFamily);
    if (!wFont || GENERIC_FONTS.has(wFont.toLowerCase())) return false;
    const fz = parseFloat(cs.fontSize) || 16;
    const lsPx = cs.letterSpacing !== 'normal' ? (parseFloat(cs.letterSpacing) || 0) : 0;
    const trackingEm = fz > 0 ? lsPx / fz : 0;
    const hasStructuralModifier = !!el.querySelector('sup, small, .wordmark-sup, .poster-reg');
    return wFont.toLowerCase() !== bodyFont.toLowerCase()
      || Math.abs(trackingEm) >= 0.03
      || (cs.textTransform === 'uppercase' && fz >= 13 && trackingEm >= 0.02)
      || (fz >= 18 && trackingEm <= -0.02)
      || hasStructuralModifier;
  });
  const hasCustomWordmark = hasSvgLogoMark || hasBespokeTypographicWordmark || hasInteractiveSvgWordmark;

  // 5. zeroPhotoPosterMode (mirrored on hero.zeroPhotoPosterMode & richness.zeroPhotoPosterMode)
  let emptyHeroPlaceholderCount = 0;
  for (const el of visNodes) {
    const tag = el.tagName.toLowerCase();
    if (!['div', 'figure', 'aside'].includes(tag) || el === heroHostEl || isChromeHeader(el)) continue;
    if (el.querySelector('h1, img, video, canvas, svg, button, a[href], input, select, textarea, [role="tab"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.top >= foldBottom || r.bottom <= 0 || r.width < 200 || r.height < 120 || r.width >= vw * 0.96) continue;
    const wordsInEl = countWords(el.innerText || el.textContent || '');
    const cls = clsStr(el);
    const isExplicitPlaceholder = /\b(?:photo|image|hero|media)-?placeholder\b/i.test(cls) || /\bplaceholder\b/i.test(el.id || '');
    const cs = getComputedStyle(el);
    const hasGrad = /gradient\(/i.test(cs.backgroundImage || '');
    const ownBg = toRGBA(cs.backgroundColor);
    const pbg = resolveParentBg(el);
    const distinctFill = ownBg[3] >= 0.45 && Math.hypot(ownBg[0] - pbg[0], ownBg[1] - pbg[1], ownBg[2] - pbg[2]) >= 16;
    if (isExplicitPlaceholder || (wordsInEl < 3 && (hasGrad || distinctFill))) {
      emptyHeroPlaceholderCount++;
    }
  }
  const hasArchitecturalPosterGrid = hairlineRulesTotal >= 2 || hasBespokeCanvasOrSvgViz || hasInteractiveHeroControl || interactiveWidgetCount >= 1;
  const zeroPhotoPosterMode = !appSurface
    && docArchetype !== 'docs'
    && docArchetype !== 'mobile-app'
    && !heroHasCommissionedMedia
    && mediaPlateCount === 0
    && !heroHasProceduralCanvas
    && emptyHeroPlaceholderCount === 0
    && (vw >= 1024 ? (displayToBodyRatio >= 4.8 || h1Size >= 76) : displayToBodyRatio >= 3.0)
    && hasArchitecturalPosterGrid;

  // 6. motionSignatureCount (4 restrained GPU-composited categories; excludes layout-thrashing & negative translateY lifts)
  const hasStickyStructuralRail = visNodes.some((el) => {
    if (isChromeHeader(el) || el.matches('header, nav')) return false;
    const cs = getComputedStyle(el);
    if (cs.position !== 'sticky') return false;
    const r = el.getBoundingClientRect();
    return r.height >= 120 && r.width >= 120;
  });
  const hasInteractiveIndexSurface = !!document.querySelector('[role="tablist"], [role="tab"], input[type="range"], [data-scrub], [data-chapter], .index-ledger, [data-filter]');
  const hasStickyOrHairlineInteractive = hasStickyStructuralRail
    || cssScrollTimelineOrIndexTransition
    || (hasInteractiveIndexSurface && cssHasCompositeIndexTrans);
  const motionSignatureCount = [
    cssClipPathOrReveal,
    hasStickyOrHairlineInteractive,
    cssTactileHoverOrPress,
    cssCompositeOverlayMotion,
  ].filter(Boolean).length;

  // =========================================================================
  // 8j. v10.0/v11.0 Otherkind Concept, Signature Craft Toy & Brochure Spine Telemetry
  // =========================================================================
  const isCanvasPaintedNonBlank = (c) => {
    if (!c || c.tagName.toLowerCase() !== 'canvas') return false;
    if (!(c.width >= 16 && c.height >= 16)) return false;
    try {
      const ctx2d = c.getContext('2d', {willReadFrequently: true});
      if (!ctx2d) return true;
      const checkRegion = (sx, sy, sw, sh, stride) => {
        const data = ctx2d.getImageData(sx, sy, sw, sh).data;
        let nonZeroAlpha = 0;
        const buckets = new Set();
        for (let i = 0; i < data.length; i += stride) {
          if (data[i + 3] > 8) {
            nonZeroAlpha++;
            buckets.add(`${data[i] >> 3}-${data[i + 1] >> 3}-${data[i + 2] >> 3}`);
          } else {
            buckets.add('T');
          }
          if (nonZeroAlpha >= 6 && buckets.size >= 2) return true;
        }
        return false;
      };
      const sw = Math.min(c.width, 64), sh = Math.min(c.height, 64);
      const sx = Math.max(0, Math.floor((c.width - sw) / 2));
      const sy = Math.max(0, Math.floor((c.height - sh) / 2));
      if (checkRegion(sx, sy, sw, sh, 16)) return true;
      const fullStride = Math.max(4, Math.floor((c.width * c.height) / 512) * 4);
      return checkRegion(0, 0, c.width, c.height, fullStride);
    } catch {
      return true; // Tainted cross-origin canvas
    }
  };

  // Toy 1: bezier-wordmark-inspector
  const bezierToyOk = hasInteractiveSvgWordmark && interactiveWordmarkSvgs.some((sv) => {
    const host = sv.closest('[data-craft-toy="bezier-wordmark-inspector"],[data-bezier-wordmark],figure,section,main') || sv;
    const prims = sv.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse').length;
    const hasBezierOverlay = !!sv.querySelector('.bezier-overlay,[data-bezier-overlay],.anchor,.handle,[data-anchor],[data-handle]');
    const hasReadoutOrCtrl = !!host.querySelector('[data-bezier-readout],[data-bezier-cycle],output,[aria-live],button');
    return prims >= 3 && (hasBezierOverlay || (sv.matches('[data-bezier-wordmark],[data-craft-toy="bezier-wordmark-inspector"]') && hasReadoutOrCtrl));
  });

  // Toy 2: procedural-halftone-canvas
  const halftoneCanvasToyOk = [...document.querySelectorAll('canvas')].some((c) => {
    if (!isPaintedVis(c)) return false;
    if (c.hasAttribute('_echarts_instance_') || c.closest('[_echarts_instance_]') || c.classList.contains('chartjs-render-monitor')) return false;
    const r = c.getBoundingClientRect();
    if (r.width < 180 || r.height < 140) return false;
    if (!isCanvasPaintedNonBlank(c)) return false;
    const hasExplicitHook = c.matches('[data-craft-toy="procedural-halftone-canvas"],[data-halftone-canvas]')
      || !!c.closest('[data-craft-toy="procedural-halftone-canvas"],[data-halftone-stage]');
    const host = c.closest('[data-craft-toy="procedural-halftone-canvas"],[data-halftone-stage],section,article,figure,main,div') || document.body;
    const hasInteractiveCtrl = host.querySelectorAll('[data-reticle-node],[data-node],button,[role="button"],input[type="range"]').length >= 1;
    const hasHalftoneMeta = /bayer|halftone|dither|globe/i.test(`${c.id || ''} ${clsStr(c)} ${c.getAttribute('aria-label') || ''}`);
    return hasExplicitHook || (hasInteractiveCtrl && hasHalftoneMeta);
  });

  // Toy 3: horizontal-exhibition-strip (requires overflow === 0 on documentElement)
  let horizontalExhibitionStripDetected = false;
  if (overflow === 0) {
    const reelTracks = new Set([
      ...document.querySelectorAll('[data-horizontal-reel], [data-craft-toy="horizontal-exhibition-strip"]'),
      ...visNodes.filter((el) => {
        const cs = getComputedStyle(el);
        return (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 80;
      }),
    ]);
    for (const host of reelTracks) {
      if (!isVis(host)) continue;
      const track = (host.scrollWidth > host.clientWidth + 40)
        ? host
        : (host.querySelector('[data-horizontal-reel]') || [...host.querySelectorAll('*')].find((d) => isVis(d) && d.scrollWidth > d.clientWidth + 40) || host);
      const minPlateH = vw >= 1024 ? 320 : 220;
      const plateCandidates = [...track.children].length >= 3
        ? [...track.children]
        : [...track.querySelectorAll('.reel-plate, figure, article, [data-plate]')];
      const validPlates = plateCandidates.filter((p) => {
        if (!isVis(p)) return false;
        const pr = p.getBoundingClientRect();
        if (pr.height < minPlateH || pr.width < 220) return false;
        return !hasDropShadow(getComputedStyle(p).boxShadow);
      });
      if (validPlates.length >= 3 && (track.scrollWidth > track.clientWidth + 80 || track.matches('[data-horizontal-reel]'))) {
        horizontalExhibitionStripDetected = true;
        break;
      }
    }
  }

  // Toy 4: dithered-portrait-grid
  let ditheredPortraitGridToyOk = false;
  {
    const ditherCards = visNodes.filter((el) => {
      if (el.matches('html,body,main,section,header,footer,nav')) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 100 || r.height < 100 || r.width > vw * 0.65) return false;
      const cs = getComputedStyle(el);
      const rad = parseFloat(cs.borderTopLeftRadius) || 0;
      if (rad < 16 || rad > 26 || hasDropShadow(cs.boxShadow)) return false;
      const hasPaintedCanvas = [...el.querySelectorAll('canvas')].some((c) => isPaintedVis(c) && isCanvasPaintedNonBlank(c));
      const hasPixelImg = [...el.querySelectorAll('img')].some((im) => {
        if (!isPaintedVis(im) || !(im.complete && im.naturalWidth > 0)) return false;
        const ir = (getComputedStyle(im).imageRendering || '').toLowerCase();
        return ir === 'pixelated' || ir === 'crisp-edges';
      });
      const inExplicitGrid = !!el.closest('[data-craft-toy="dithered-portrait-grid"]');
      const hasSilhouetteSvg = inExplicitGrid && [...el.querySelectorAll('svg')].some((sv) => isSvgVis(sv) && sv.querySelectorAll('path,circle,rect,polygon,ellipse').length >= 2);
      return hasPaintedCanvas || hasPixelImg || hasSilhouetteSvg;
    });
    const leafDitherCards = ditherCards.filter((c) => !ditherCards.some((o) => o !== c && c.contains(o)));
    if (leafDitherCards.length >= 2) {
      ditheredPortraitGridToyOk = true;
    }
  }

  // Toy 5: live-timezone-dock
  const timezoneDockToyOk = fixedBottomDockEls.some((d) =>
    !!d.querySelector('time, [data-clock]')
    || /\b\d{1,2}:\d{2}\b/.test(d.textContent || '')
  );

  // Toy 6: coordinate-reticle-cursor (respects reducedMotion: 'reduce' where cursor hides cleanly via CSS)
  const prefersReducedNow = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const visibleDataLabelCount = [...document.querySelectorAll('[data-label]')].filter(isVis).length;
  const reticleCursorToyOk = visibleDataLabelCount >= 2 && [...document.querySelectorAll('[data-reticle-cursor], [data-craft-toy="coordinate-reticle-cursor"]')].some((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' || cs.pointerEvents !== 'none') return false;
    if (!prefersReducedNow && vw >= 1024 && cs.display === 'none') return false;
    return true;
  });

  const detectedCraftToys = [];
  if (halftoneCanvasToyOk) detectedCraftToys.push('procedural-halftone-canvas');
  if (horizontalExhibitionStripDetected) detectedCraftToys.push('horizontal-exhibition-strip');
  if (bezierToyOk) detectedCraftToys.push('bezier-wordmark-inspector');
  if (ditheredPortraitGridToyOk) detectedCraftToys.push('dithered-portrait-grid');
  if (timezoneDockToyOk) detectedCraftToys.push('live-timezone-dock');
  if (reticleCursorToyOk) detectedCraftToys.push('coordinate-reticle-cursor');
  const hasSignatureCraftToy = detectedCraftToys.length > 0;
  const signatureCraftToyKind = detectedCraftToys[0] || null;

  // Radiant pigment stage check (non-warm-stone committed pigment canvas/hero stage)
  let heroStagePigmentC = 0;
  const pigmentStageEls = [
    document.body,
    heroHostEl,
    ...[...document.querySelectorAll('main > section, main > div, body > section, [data-halftone-stage]')].slice(0, 6),
  ];
  for (const el of pigmentStageEls) {
    if (!el || !isVis(el)) continue;
    const r = el.getBoundingClientRect();
    if (el !== document.body && (r.width < vw * 0.65 || r.height < 260 || r.top >= foldBottom)) continue;
    const bg = toRGBA(getComputedStyle(el).backgroundColor);
    if (bg[3] < 0.85) continue;
    const lch = toOKLCH(bg);
    if (lch.L >= 0.18 && lch.L <= 0.84 && lch.C > heroStagePigmentC) heroStagePigmentC = lch.C;
  }
  const hasRadiantPigmentStage = ((canvasOklch.C >= 0.06 && canvasOklch.L >= 0.18 && canvasOklch.L <= 0.84) || heroStagePigmentC >= 0.08)
    && !isBoneVermilionSpecSheet;

  // Verified, unspoofable hero.conceptMode (strictly null on exempt Product UI)
  const isExemptConceptSurface = appSurface || ['docs', 'mobile-app', 'pricing'].includes(docArchetype);
  const declaredConcept = String(document.documentElement.getAttribute('data-concept') || document.body.getAttribute('data-concept') || '').trim().toLowerCase();
  let conceptMode = null;
  if (!isExemptConceptSurface) {
    if (narrowEditorialColumn && !topHeader && (hasInteractiveSvgWordmark || hasFixedBottomDock || isMonoscale) && restingCardShadowCount === 0) {
      conceptMode = 'quiet-monograph';
    } else if (horizontalExhibitionStripDetected && overflow === 0 && restingCardShadowCount === 0) {
      conceptMode = 'horizontal-reel';
    } else if (hasRadiantPigmentStage && !isBoneVermilionSpecSheet && coldSpecJargonCount < 2 && restingCardShadowCount === 0 && (halftoneCanvasToyOk || heroHasProceduralCanvas || hasBespokeCanvasOrSvgViz)) {
      conceptMode = 'radiant-pigment';
    } else if ((ditheredPortraitGridToyOk || (declaredConcept === 'tactile-object' && hasSignatureCraftToy)) && !isBoneVermilionSpecSheet && restingCardShadowCount === 0) {
      conceptMode = 'tactile-object';
    } else if (zeroPhotoPosterMode === true) {
      conceptMode = 'zero-photo-poster';
    } else if (heroBleedRatio >= 0.85 && !boxedPhotoUnderHeaderTrap) {
      conceptMode = 'iconic-cinema';
    }
  }

  // sections.hasAgencyFormColophonSpine: generic >=3-input contact <form> + dark giant colophon <footer> with 0 craft toys
  let hasAgencyFormColophonSpine = false;
  if (!isExemptConceptSurface && !hasSignatureCraftToy) {
    const hasMultiInputContactForm = [...document.querySelectorAll('form')].some((form) => {
      if (!isVis(form) || form.getAttribute('role') === 'search') return false;
      const fields = [...form.querySelectorAll('input, textarea')].filter((ctrl) => {
        if (!isVis(ctrl) || ctrl.disabled) return false;
        if (ctrl.tagName === 'TEXTAREA') return true;
        const t = (ctrl.getAttribute('type') || 'text').toLowerCase();
        return ['text', 'email', 'tel', 'url', 'search', 'number', ''].includes(t);
      });
      return fields.length >= 3;
    });
    const hasDarkGiantColophonFooter = [...document.querySelectorAll('footer')].some((ft) => {
      if (!isVis(ft)) return false;
      const fr = ft.getBoundingClientRect();
      if (fr.height < 260) return false;
      const fBg = resolveEffectiveBg(ft).bg;
      if (toOKLCH(fBg).L >= 0.25) return false;
      const hasGiantDisplay = [...ft.querySelectorAll('*')].some((el) => {
        if (!isVis(el)) return false;
        if (!ownText(el)) return false;
        return (parseFloat(getComputedStyle(el).fontSize) || 0) >= 64;
      });
      const hasGiantWordmarkSvg = [...ft.querySelectorAll('svg')].some((sv) => {
        if (!isSvgVis(sv)) return false;
        const sr = sv.getBoundingClientRect();
        return sr.width >= 320 && sr.height >= 64;
      });
      return hasGiantDisplay || hasGiantWordmarkSvg;
    });
    hasAgencyFormColophonSpine = hasMultiInputContactForm && hasDarkGiantColophonFooter;
  }

  return {
    width: vw,
    overflow,
    clipped,
    overlaps,
    inertActions,
    unresolvedLinks,
    // A visible failed image is an observation. A successful image fetch says nothing
    // about required video, backgrounds, font choices or whether the crop is useful.
    media: brokenImage ? 'fail' : 'unchecked',
    task: 'unchecked',
    recovery: 'unchecked',
    missingFonts,
    contrastFailures: contrastIssues.length,
    hierarchy,
    heroWordCount,
    heroHeadlineWords,
    heroWidgetCount,
    heroNestedBorderDepth,
    heroHasRealMedia,
    heroHasCommissionedMedia,
    heroHasProceduralCanvas,
    heroMediaWordCount,
    brand: {
      hasSvgLogoMark,
      demoMarkCount,
      hasCustomWordmark,
      hasTextWordmark,
      hasImageMark,
      logoPrimitiveCount,
      iconCount,
      iconStrokeVariance,
      hasAvatarOrPartnerProof,
    },
    sections: {
      list: sectionsList,
      sectionRhythmUniqueRatio,
      consecutiveClonedSections,
      maxRepeatedSkeletonCount,
      tonalInversionCount,
      tonalLuminanceSpread,
      hasAgencyFormColophonSpine,
    },
    hero: {
      architectureGuess,
      isFullBleedBottomLeftClone,
      justifiedCampaignFullbleed,
      mediaAreaRatio,
      heroBleedRatio,
      boxedPhotoUnderHeaderTrap,
      zeroPhotoPosterMode,
      conceptMode,
      hasFixedBottomDock,
      hasInteractiveSvgWordmark,
      narrowEditorialColumn,
      hasRadiantPigmentStage,
      hasInteractiveHeroControl,
      hasProductUiInHero,
      layeredDepthCount,
      hasAnnouncementPillAboveH1: heroAnnouncementPillCount >= 1,
    },
    richness: {
      mediaPlateCount,
      chartCount,
      richVizCount,
      interactiveWidgetCount,
      distinctUiKindsCount,
      functionalUiKindsCount: distinctUiKindsCount,
      functionalUiKinds,
      workspacePaneCount,
      hasBoilerplatePieDonut,
      hasBespokeCanvasOrSvgViz,
      zeroPhotoPosterMode,
      hasSignatureCraftToy,
      signatureCraftToyKind,
      interactiveStateVerified,
      tonalStepCount,
      elevationLayerCount,
      semanticTokenCount,
      nonTextFlatShare,
      darkLightParity: hasDarkThemeTokens,
      responsiveAdapted: hasResponsiveMediaRules,
    },
    typography: {
      interfaceFamilyCount: interfaceFamilies.size,
      smallTextCount,
      distinctSizesCount: Math.max(pageSizes.size, productSizes.size),
      distinctWeightsCount: weightsUsed.length,
      weightsUsed: weightsUsed.slice(0, 16),
      h1Size,
      bodySize,
      displayToBodyRatio,
      displayBodyRatio,
      h1TrackingEm,
      h1LineHeight,
      bodyMeasureCh,
      bodyLineHeight,
      headingFont,
      bodyFont,
      loadedFonts,
      isMonoscale,
      italicAccentWordInHeading,
      heavyHeadingWeight,
      kpiWeight,
      uiLabelWeight,
      heavyBoldElementRatio,
      pctWeightLe500,
      pctAtOrBelow500,
      timidDisplayTension,
      monoNonCodeCount,
      weightObesityRatio,
    },
    color: {
      ...(photoTextCandidates ? {photoTextCandidates} : {}),
      distinctSaturatedHues,
      usesDefaultBlue,
      backgroundPolarity,
      gradientCount,
      canvasOklch,
      accentChroma,
      accentLightness,
      ...(accentOklch ? {accentOklch} : {}),
      isBeigeCharcoalMonochrome,
      hasSemanticStatusTokens,
    },
    surfaces: {
      shadowCount,
      nestedCardDepth,
      distinctRadii,
      distinctStructuralRadii,
      structuralRadiiCount,
      structuralRadiiValues,
      glassmorphismCount,
      fullWidthRuleCount,
      sectionRuleCount,
      textRuleCount,
      sectionDividerShare,
      decorativeUnderlineCount,
      heroSecondaryUnderline,
      nestedBorderDepth,
      boxBorderRatio,
      sideStripeBorderCount,
      listRowRuleClusters,
      isLedger: isLedgerSurface,
      harshBorderCount,
      thickBorderCount,
      cardDropShadowCount,
      restingCardShadowCount,
      layeredElevationCount,
      dropShadowBlurSum,
      borderedRowButtonCount,
      rowWashCount,
      microRingOnly,
      announcementPillCount: heroAnnouncementPillCount,
      fakeWindowChromeCount: fakeMacOsChromeCount,
      tintedIconBoxCount,
      iconBoxCardCount,
      isSaasPricingClone: saasPricingClone,
      pricingCheckmarkCount,
      maxBadgesInSingleCard,
      badgeSoupCount,
      repeatedSolidRowActionCount,
    },
    layout: {
      whitespaceEstimate,
      equalColumnCardGrids,
      centeredBlockShare,
      eyebrowCount,
      numberedEyebrowCount,
      iconCircleCount,
      badgeChipCount,
      hoverLiftCount,
      navLinkCount,
      aboveFoldPrimaryCtaVisible,
      heroHeightPx,
      viewportHeight,
    },
    copy: {
      subtitleDashCount,
      glyphIconCount,
      buzzwordHits,
      scamHits,
      llmPersonaClicheHits,
    },
    motion: {
      respectsReducedMotion,
      animatedElementsCount,
      layoutPropertyAnimations,
      motionSignatureCount,
    },
    ux: {
      heroCompetingPrimaryCtas,
      mobileCrowdedNav,
      unlabeledInputsCount,
      formMaxVisibleFields,
      desktopUndersizedControls,
      unsizedImagesCount,
      proximityRatio,
    },
    tier3: {
      heroAnnouncementPillCount,
      fakeMacOsChromeCount,
      tintedIconBoxCount,
      iconBoxCardCount,
      saasPricingClone,
      pricingCheckmarkCount,
      badgeSoupCount,
      maxBadgesInSingleCard,
      repeatedSolidRowActionCount,
      chunkyBiChartCount,
      hasBespokeCanvasOrSvgViz,
      llmPersonaClicheHits,
      llmPersonaClicheCount: llmPersonaClicheHits.length,
    },
    tier4: {
      isBoneVermilionSpecSheet,
      hasSyntheticCanvasWithoutRealMedia,
      coldSpecJargonCount,
      coldSpecJargonHits,
      entityAnchorCount,
      artDirectionRichness,
      explicitHardwareSwissGrid,
      signalScore: tier4SignalScore,
      tier4SpecSheetSlop,
      syntheticCanvasCrutch,
      artDirectionDeficit,
    },
    crm: {
      hasViewSwitcher: crmHasViewSwitcher,
      hasContactDrawer: crmHasContactDrawer,
      maxRelationChipsPerRow: crmMaxChipsPerRow,
      avatarPhotoCount: crmAvatarPhotoCount,
      companyMarkCount: companyMarkSvgs.length,
      initialsCircleCount: crmInitialsCircleCount,
      entityAnchorCount: crmAvatarPhotoCount + companyMarkSvgs.length,
      hasInlinePropertyEdit: crmHasInlinePropertyEdit,
      hasCmdKOrSearch: crmHasCmdKOrSearch,
      crmTableSlop,
    },
    mobile: {
      viewportW: vw,
      viewportH: vh,
      mobileBottomTabCount,
      bottomTabBarPresent,
      bottomTabBarHeightPx,
      minTouchTargetPx,
      touchTargetFailures,
      ...(touchTargetHitFailures?{touchTargetHitFailures}:{}),
      ...(touchTargetReachUnchecked?{touchTargetReachUnchecked}:{}),
      thumbZonePrimaryCta,
      safeAreaRespected,
      hasDetentedSheetOrDrawer,
      desktopWebLeakageCount,
      hasHorizontalOverflow390,
      mobileWebShrink,
    },
    // Private diagnostics (not sent to MCP unless stripped, used locally by review_board & stderr)
    _diagnostics: {
      archetype: docArchetype || (appSurface ? 'dashboard' : 'landing'),
      dashboardMarketingHero,
      contrastIssues: contrastIssues.slice(0, 12),
      clippedExamples: clippedEls.slice(0, 6).map(shortLabel),
      defaultBlueHits,
      purpleGradients: purpleGradients.slice(0, 6),
      gradientEls: gradientEls.slice(0, 6),
      glassCards: glassCards.slice(0, 6),
      nestedCardExamples,
      decorativeUnderlineExamples,
      iconCardGridExamples: iconCardGridExamples.slice(0, 6),
      eyebrowExamples: eyebrowExamples.slice(0, 8),
      hoverLiftExamples,
      untunedGenericHeading,
      hasReducedMotionRule,
      hasDarkThemeTokens,
      hasResponsiveMediaRules,
      layoutSnapshot,
      heavyBoldExamples,
      harshBorderExamples,
      thickBorderExamples,
      cardShadowExamples,
      borderedRowButtonExamples,
      rowWashExamples,
      heroMediaFindings: heroMediaFindings.slice(0, 6),
      heroWidgetExamples,
      heroCopyWordCount,
      hasStagedProductWindow,
      tier3AnnouncementPillExamples,
      tier3FakeWindowChromeExamples,
      tier3TintedIconBoxExamples,
      tier3PricingCloneExamples,
      tier3BadgeSoupExamples,
      tier3RepeatedRowActionExamples,
      tier3ChunkyChartExamples,
      layoutPropertyAnimationExamples,
      touchTargetFailureExamples,
      unlabeledInputExamples,
      unsizedImageExamples,
      detectedCraftToys,
    },
  };
}

/** Real keyboard Tab-reachability and visible focus-indicator probe via Playwright. */
export async function probeKeyboard(page) {
  const prep = await page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect(), s = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.05 && !el.closest('[aria-hidden="true"]');
    };
    const nativeLabel = el => {
      const control = el?.matches('label:not([role=button])') && el.control;
      return control && control.matches('input:enabled,select:enabled,textarea:enabled') && control.tabIndex >= 0
        && !control.closest('[inert],[aria-hidden="true"]') && control.getClientRects().length > 0
        && getComputedStyle(control).visibility === 'visible';
    };
    const proxyLabel = el => el.parentElement?.control === el && nativeLabel(el.parentElement) && vis(el.parentElement);
    const interactive = [...document.querySelectorAll('a[href],button:not(:disabled),input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[role=button]:not([aria-disabled=true]),[role=tab],[tabindex]:not([tabindex="-1"])')]
      .filter(el => vis(el) || proxyLabel(el));
    const inert = [...document.querySelectorAll('.cta,.btn,[role=button]')].filter((el) => vis(el) && !el.closest('button,a[href]') && !el.querySelector('button,a[href]') && el.tabIndex < 0 && !nativeLabel(el)).length;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    window.__seenryFocusLog = [];
    // Snapshot unfocused border/shadow/bg for interactive elements to detect focus style changes.
    interactive.slice(0, 20).forEach((el, idx) => {
      const cs = getComputedStyle(el);
      const wrapper = el.parentElement && getComputedStyle(el.parentElement);
      el.dataset.seenryTabIdx = String(idx);
      window.__seenryFocusLog[idx] = {
        proxy: proxyLabel(el),
        wrapperOutline: wrapper?.outline,
        wrapperShadow: wrapper?.boxShadow,
        bg: cs.backgroundColor,
        border: cs.borderColor,
        shadow: cs.boxShadow,
        textDec: cs.textDecorationLine,
      };
    });
    return {interactiveCount: interactive.length, inert};
  });

  if (prep.interactiveCount === 0) {
    return {
      status: prep.inert === 0 ? 'pass' : 'fail',
      interactiveCount: 0,
      reachableCount: 0,
      visibleFocusCount: 0,
      trapped: false,
      issues: prep.inert > 0 ? [`${prep.inert} inert action(s) unreachable by keyboard`] : [],
    };
  }

  const maxTabs = Math.min(prep.interactiveCount + 1, 10);
  const seen = new Set();
  const observations = {};
  let visibleFocusCount = 0;
  let lastKey = null, streak = 0, trapped = false;
  const issues = [];

  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press('Tab');
    const step = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body || el === document.documentElement) return null;
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const visible = r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05;
      const outlineVisible = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && cs.outlineColor !== 'rgba(0, 0, 0, 0)';
      const idx = el.dataset.seenryTabIdx;
      const prev = idx !== undefined ? window.__seenryFocusLog?.[Number(idx)] : null;
      const styleChanged = prev && (cs.boxShadow !== prev.shadow || cs.borderColor !== prev.border || cs.backgroundColor !== prev.bg || cs.textDecorationLine !== prev.textDec);
      const wrapper = el.parentElement && getComputedStyle(el.parentElement);
      const wrapperChanged = prev && (prev.wrapperOutline !== wrapper?.outline || prev.wrapperShadow !== wrapper?.boxShadow);
      const key = `${el.tagName}:${idx ?? ''}:${(el.textContent || '').trim().slice(0, 24)}`;
      // A transparent control's own browser outline is invisible. Only its
      // visible label can provide a focus cue, and only if it changed on Tab.
      return {key, visible: visible || prev?.proxy, wrapperChanged, hasFocusIndicator: visible && (outlineVisible || !!styleChanged)};
    });
    if (!step) continue;
    if (step.key === lastKey) {
      streak++;
      if (streak >= 2 && prep.interactiveCount > 1) { trapped = true; break; }
    } else {
      lastKey = step.key;
      streak = 0;
    }
    if (step.visible && !seen.has(step.key)) {
      seen.add(step.key);
      const focus = await observeFieldFocus(page, observations);
      if (step.hasFocusIndicator || (step.wrapperChanged && focus?.wrapperIndicator)) visibleFocusCount++;
    }
  }

  // Clean up focus & temporary attributes before screenshot
  await page.evaluate(() => {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    document.querySelectorAll('[data-seenry-tab-idx]').forEach((el) => el.removeAttribute('data-seenry-tab-idx'));
    delete window.__seenryFocusLog;
    window.scrollTo({top: 0, behavior: 'instant'});
  });

  if (prep.inert > 0) issues.push(`${prep.inert} inert action(s) missing native button/link or tabindex`);
  if (seen.size === 0) issues.push('Tab key reached 0 visible interactive elements');
  if (seen.size > 0 && visibleFocusCount === 0) issues.push('Focused elements suppress visible focus indicators (outline: none without replacement ring)');
  if (trapped) issues.push('Keyboard focus trap detected while tabbing');

  const pass = prep.inert === 0 && seen.size > 0 && visibleFocusCount > 0 && !trapped;
  return {
    status: pass ? 'pass' : 'fail',
    interactiveCount: prep.interactiveCount,
    reachableCount: seen.size,
    visibleFocusCount,
    ...observations,
    trapped,
    issues,
  };
}

/** Activates [data-theme="dark"] when declared in stylesheets and prefers-color-scheme: dark did not already flip dark. */
export async function activateDarkThemeIfDeclared(page) {
  const flipped = await page.evaluate(() => {
    let declaresDataThemeDark = false;
    const walk = (list) => {
      for (const r of list) {
        if (/\[data-theme\s*=\s*["']?dark["']?\]/i.test(r.selectorText || '')) declaresDataThemeDark = true;
        if (r.cssRules) walk(r.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try { if (sheet.cssRules) walk(sheet.cssRules); } catch {}
    }
    if (!declaresDataThemeDark || document.documentElement.getAttribute('data-theme') === 'dark') return false;
    // Check if body already rendered dark via prefers-color-scheme: dark
    const c = document.createElement('canvas'); c.width = c.height = 1;
    const ctx = c.getContext('2d', {willReadFrequently: true});
    const toRGB = (col) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillStyle = col; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
    const bBg = toRGB(getComputedStyle(document.body).backgroundColor);
    const hBg = toRGB(getComputedStyle(document.documentElement).backgroundColor);
    const px = bBg[3] > 127 ? bBg : hBg[3] > 127 ? hBg : [255, 255, 255, 255];
    const lum = (0.2126 * px[0] + 0.7152 * px[1] + 0.0722 * px[2]) / 255;
    if (lum < 0.35) return false;
    document.documentElement.setAttribute('data-theme', 'dark');
    return true;
  });
  if (flipped) await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return flipped;
}

/** Live Playwright interactivity probe verifying real filter/tab/cart/video-control/drawer DOM state changes. */
export async function probeArchetype(page, archetype = '') {
  const detected = String(archetype || await page.evaluate(() =>
    document.documentElement.getAttribute('data-seenry-archetype')
    || document.body.getAttribute('data-seenry-archetype')
    || ''
  ) || 'landing').trim().toLowerCase();

  const snapshotDom = () => page.evaluate(() => {
    const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
    const pressed = [...document.querySelectorAll('[aria-pressed="true"],[aria-selected="true"],[aria-expanded="true"],dialog[open],[data-open="true"],details[open]')].length;
    const rows = document.querySelectorAll('tbody tr, [role="row"], [data-row], [data-project]').length;
    const inputs = [...document.querySelectorAll('input,select')].map((el) => `${el.name || el.id}:${el.value}`).join('|');
    return {textLen: text.length, text, pressed, rows, inputs};
  });

  const checks = [];
  const observations = {};
  const tryClick = async (name, selectors) => {
    const before = await snapshotDom();
    let clicked = false;
    for (const sel of selectors) {
      const loc = page.locator(sel).filter({visible: true});
      const count = await loc.count().catch(() => 0);
      if (!count) continue;
      // Pick the first control not already active/selected so clicking triggers a real transition.
      let picked = loc.first();
      for (let i = 0; i < Math.min(count, 6); i++) {
        const el = loc.nth(i);
        const already = await el.evaluate((n) => n.getAttribute('aria-selected') === 'true' || n.getAttribute('aria-pressed') === 'true' || n.classList.contains('active')).catch(() => false);
        if (!already) { picked = el; break; }
      }
      await observeInteraction(page, picked, observations, async () => {
        await picked.click({timeout: 1500});
        await page.waitForTimeout(120);
        clicked = true;
      }).catch(() => {});
      break;
    }
    if (!clicked) return {name, tested: false, changed: false};
    const after = await snapshotDom();
    const changed = after.text !== before.text || after.pressed !== before.pressed || after.rows !== before.rows || after.inputs !== before.inputs;
    return {name, tested: true, changed};
  };

  if (detected === 'vsl') {
    checks.push(await tryClick('video-or-chapter', ['[data-chapter]', '[data-video-play]', 'button[aria-label*="play" i]', 'button:has-text("Chapter")', 'button:has-text("00:")', 'button:has-text("03:")', '[role="tab"]']));
    checks.push(await tryClick('transcript-or-faq', ['button:has-text("Transcript")', 'summary', 'button[aria-expanded]', '[data-transcript-toggle]']));
  } else if (detected === 'dashboard') {
    checks.push(await tryClick('filter-or-tab', ['[data-filter]', '[role="tab"]', 'button[aria-pressed]', 'button:has-text("EUR")', 'button:has-text("90D")', 'button:has-text("Active")']));
    const searchLoc = page.locator('input[type="search"], input[placeholder*="search" i], input[aria-label*="search" i]').filter({visible: true}).first();
    if (await searchLoc.count().catch(() => 0)) {
      const before = await snapshotDom();
      await searchLoc.fill('__no_match_zzz__').catch(() => {});
      await page.waitForTimeout(120);
      const after = await snapshotDom();
      checks.push({name: 'search-filter', tested: true, changed: after.text !== before.text || after.rows !== before.rows});
      await searchLoc.fill('').catch(() => {});
    }
    checks.push(await tryClick('row-or-drawer', ['tbody tr button', 'tbody tr[tabindex]', '[data-drawer-open]', '[data-row-select]']));
  } else if (detected === 'crm') {
    checks.push(await tryClick('view-switch', ['[data-view]', '[role="tab"]', 'button:has-text("Board")', 'button:has-text("Kanban")', 'button:has-text("Table")', 'button:has-text("Timeline")']));
    const searchLoc = page.locator('input[type="search"], input[placeholder*="search" i], input[aria-label*="search" i]').filter({visible: true}).first();
    if (await searchLoc.count().catch(() => 0)) {
      const before = await snapshotDom();
      await searchLoc.fill('__no_match_zzz__').catch(() => {});
      await page.waitForTimeout(120);
      const after = await snapshotDom();
      checks.push({name: 'filter-search', tested: true, changed: after.text !== before.text || after.rows !== before.rows});
      await searchLoc.fill('').catch(() => {});
      await page.waitForTimeout(80);
    }
    checks.push(await tryClick('record-drawer-open', ['[data-deal-card]', '.deal-card', '.kanban-card', 'tbody tr[tabindex]', 'tbody tr button', '[data-drawer-open]', '[data-row-select]']));
    const stageSel = page.locator('.drawer select, [data-drawer] select, .dossier select, [role="dialog"] select, select[data-inline-edit]').filter({visible: true}).first();
    if (await stageSel.count().catch(() => 0)) {
      const before = await snapshotDom();
      const opts = await stageSel.locator('option').allTextContents().catch(() => []);
      if (opts.length >= 2) {
        const cur = await stageSel.inputValue().catch(() => '');
        const vals = await stageSel.locator('option').evaluateAll((els) => els.map((e) => e.value));
        const nextVal = vals.find((v) => v !== cur) || vals[0];
        await stageSel.selectOption(nextVal).catch(() => {});
        await page.waitForTimeout(120);
        const after = await snapshotDom();
        checks.push({name: 'inline-property-mutate', tested: true, changed: after.text !== before.text || after.inputs !== before.inputs});
      }
    }
    const noteInput = page.locator('textarea[data-note-input], input[data-note-input], textarea[placeholder*="note" i], input[placeholder*="note" i]').filter({visible: true}).first();
    const noteBtn = page.locator('button[data-note-submit], button:has-text("Log note"), button:has-text("Add note"), button:has-text("Save note")').filter({visible: true}).first();
    if (await noteInput.count().catch(() => 0) && await noteBtn.count().catch(() => 0)) {
      const before = await snapshotDom();
      await noteInput.fill('Follow-up scheduled with design lead').catch(() => {});
      await noteBtn.click({timeout: 1500}).catch(() => {});
      await page.waitForTimeout(120);
      const after = await snapshotDom();
      checks.push({name: 'note-append', tested: true, changed: after.text !== before.text && after.text.includes('Follow-up scheduled')});
    }
  } else if (detected === 'marketing') {
    const heroMediaOk = await page.evaluate(() => [...document.querySelectorAll('img, video')].some((m) => {
      const r = m.getBoundingClientRect();
      return r.width >= 240 && r.height >= 140 && (m.tagName === 'VIDEO' ? (m.readyState >= 1 || !!m.getAttribute('poster')) : (m.complete && m.naturalWidth > 0));
    }));
    checks.push({name: 'hero-media-loaded', tested: true, changed: heroMediaOk});
    checks.push(await tryClick('interactive-moment-state', ['[data-scene]', '[data-solar]', '[data-colorway]', '[data-finish]', '[data-variant]', '[role="radio"]', '[role="tab"]', 'button[aria-pressed]', 'input[type="range"]']));
    checks.push(await tryClick('cta-conversion-path', ['[data-reserve]', '[data-add-to-bag]', 'button:has-text("Reserve")', 'button:has-text("Pre-order")', 'button:has-text("Add to bag")', 'button[aria-expanded]']));
  } else if (detected === 'mobile-app') {
    checks.push(await tryClick('bottom-tab-switch', ['[data-tab-bar] button', '[data-tab-bar] a', '.tab-bar button', '.tab-bar a', '.capsule-tabs button', '[role="tablist"] [role="tab"]']));
    checks.push(await tryClick('detent-sheet-open', ['[data-sheet-open]', 'button:has-text("Boarding")', 'button:has-text("Details")', 'button:has-text("Add Stop")', 'button:has-text("Edit")', '[data-primary-cta]', 'button[aria-expanded]']));
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    checks.push({name: 'mobile-no-overflow', tested: true, changed: noOverflow});
  } else if (detected === 'ecommerce') {
    checks.push(await tryClick('variant-swatch', ['[data-variant]', '[data-finish]', '[role="radio"]', 'button[aria-pressed]', '[role="tab"]']));
    checks.push(await tryClick('add-to-bag-drawer', ['button:has-text("Add to bag")', 'button:has-text("Add to cart")', '[data-add-to-bag]', '[data-add-to-cart]']));
  } else if (detected === 'pricing') {
    checks.push(await tryClick('billing-toggle', ['[role="switch"]', 'button:has-text("Annual")', 'button:has-text("Monthly")', 'button[aria-pressed]', '[role="tab"]']));
    checks.push(await tryClick('faq-disclosure', ['summary', 'button[aria-expanded]']));
  } else if (detected === 'docs') {
    checks.push(await tryClick('sdk-code-tab', ['[role="tab"]', 'button:has-text("Python")', 'button:has-text("cURL")', 'button:has-text("pnpm")']));
    checks.push(await tryClick('copy-or-search', ['button:has-text("Copy")', 'button[aria-label*="search" i]', 'button:has-text("Search")']));
  } else if (detected === 'studio') {
    checks.push(await tryClick('archive-filter', ['[data-filter]', '[role="tab"]', 'button[aria-pressed]', '[data-view]']));
    checks.push(await tryClick('project-or-enquiry', ['[data-project]', 'button:has-text("Enquire")', 'button:has-text("Index")', 'summary', 'button[aria-expanded]']));
  } else {
    checks.push(await tryClick('interactive-control', ['[role="tab"]', 'button[aria-pressed]', '[role="switch"]', 'summary', 'button[aria-expanded]', 'button:not([type="submit"])']));
  }

  const tested = checks.filter((c) => c.tested);
  const passed = tested.filter((c) => c.changed);
  const passRate = tested.length ? Math.round((passed.length / tested.length) * 100) : 100;
  return {
    archetype: detected,
    testedCount: tested.length,
    passedCount: passed.length,
    passRate,
    checks,
    ...observations,
  };
}

/** Measure a local URL across viewports & themes. */
// Only trusted, explicitly supplied local fixtures can assert a product outcome. A changed
// class, incidental animation or successful click from --probe is insufficient evidence.
export async function collectGraphicContrastEvidence(page,roles) {
  return (await page.evaluate(collectStudioTelemetry,{graphicContrastOnly:true,graphicContrastRoles:roles})).graphicContrastRoles;
}

export async function collectContrastEvidence(page,selectors) {
  return (await page.evaluate(collectStudioTelemetry,{contrastOnly:true,contrastRoles:selectors})).contrastRoles;
}

export function outcomeStatus(report) {
  if (report.cases.some(c => c.stability?.status === 'fail' || c.blockingClip?.length || c.actions.some(step=>step.download && !step.download.passed))) return 'fail';
  if (report.cases.some(c => c.status === 'failed-result' && [...c.actions.flatMap(step => step.checks || []), ...c.after, ...(c.reopened || [])].some(a => !a.passed && !a.error))) return 'fail';
  if (report.status !== 'passed' || !report.cases.length) return 'unchecked';
  // A constant assertion can verify preservation, but it cannot demonstrate a transition.
  const changed = report.cases.every(c => c.actions.some(step=>step.download?.passed) || c.after.some(after => {
    // A press, focus ring, selected tab or typed input alone says nothing about
    // what reached the result. Assert the dependent output or a saved state.
    if (['focused','focusWithin','fontFamily','overflowX','textCollisions','labelMarkSeparated','svgTextBounds','svgTextSeparated','svgPathProximity','svgCircleClearance','svgPathWithinFill','svgCircleRing','svgPolygonJoint'].includes(after.property) || c.actions.some(({action}) => action.selector === after.selector)) return false;
    if (after.property === 'attribute' && /^(?:class|style|aria-(?:selected|pressed|expanded|current)|data-state)$/i.test(after.name)) return false;
    return c.before.some(before => before.selector === after.selector && before.property === after.property
      && before.name === after.name && before.children === after.children && before.order === after.order
      && before.against === after.against && before.minGapPx === after.minGapPx
      && (!['trackMarkPosition','trackSegmentPartition','svgTextStrip','svgRectStrip'].includes(after.property)||before.axis===after.axis)
      && (after.property!=='rasterColorSamples'||sameRasterSamplePoints(before.points,after.points))
      && (after.property!=='svgRectBounds'||(before.paint??'fill')===(after.paint??'fill'))
      && (after.property!=='textWhitespace'||before.expected?.minSpaceEm===after.expected?.minSpaceEm)
      && !sameAssertionValue(after.property,before.actual,after.actual));
  }));
  return changed ? 'pass' : 'unchecked';
}

async function testOutcome(browser, url, options, spec, kind, observations, enlarged = false) {
  const touch = kind !== 'motion' && needsTouch(spec);
  const context = await browser.newContext({...options, ...(touch ? {hasTouch:true} : {}), serviceWorkers:'block'});
  try {
    // Keep these probes on a local fixture. Never send an order, sign up or contact a service.
    let blockedAction = false;
    await context.route('**/*', route => {
      const req = route.request();
      if (new URL(req.url()).origin === url.origin && ['GET','HEAD'].includes(req.method())) return route.continue();
      if (req.isNavigationRequest() || !['GET','HEAD'].includes(req.method())) blockedAction = true;
      return route.abort();
    });
    const page = await context.newPage();
    const response = await page.goto(url.href, {waitUntil:'networkidle'});
    if (!response?.ok() || new URL(page.url()).origin !== url.origin) return 'unchecked';
    if (options.colorScheme === 'dark') await activateDarkThemeIfDeclared(page);
    if (kind === 'motion') {
      const result = await probeMotion(page, spec);
      if (blockedAction) return 'unchecked';
      if (options.reducedMotion === 'reduce') {
        if (result.spatial !== undefined) observations.reducedTravel = result.spatial;
      } else if (result.moving !== undefined) observations.reversedWhileMoving = result.moving;
      return result.status;
    }
    // The same enlargement protocol is used by durable evidence and re-applies
    // on each new document, including the explicitly requested reload.
    if (enlarged) {
      await page.addInitScript(applyRootEnlargement);
      await page.evaluate(applyRootEnlargement);
      if ((await page.evaluate(readRootEnlargement)).status !== 'verified') return 'unchecked';
    }
    const reload = async () => {
      if (blockedAction || new URL(page.url()).origin !== url.origin) return false;
      const response = await page.reload({waitUntil:'networkidle',timeout:5000});
      if (!response?.ok() || blockedAction || new URL(page.url()).origin !== url.origin) return false;
      if (options.colorScheme === 'dark') await activateDarkThemeIfDeclared(page);
      return true;
    };
    const report = await probeInteractions(page, spec, {observations, reload, allowDownloads:true,
      onCase:enlarged?async record=>{record.enlargedScale=await page.evaluate(readRootEnlargement)}:undefined});
    if(enlarged && report.cases.some(c=>c.enlargedScale?.status!=='verified')) return 'unchecked';
    if (!blockedAction) {
      for (const c of report.cases) {
        if (!c.actions.some(a => a.action.type === 'back')) continue;
        for (const a of c.after) {
          if (a.property === 'focused' && a.expected && !a.error) {
            observations.focusReturnFailures = (observations.focusReturnFailures ?? 0) + Number(!a.passed);
          }
        }
      }
    }
    const status = blockedAction ? 'unchecked' : outcomeStatus(report);
    if (status !== 'pass') {
      const notes = report.cases.map(c => ({id:c.id,status:c.status,blockingClip:c.blockingClip,downloads:c.actions.flatMap(step=>step.download?[step.download]:[]),after:[...c.actions.flatMap(step=>step.checks||[]),...c.after,...(c.reopened||[])].filter(a=>!a.passed)}));
      console.error(kind+' at '+options.viewport.width+'px (keep private)', {status,blockedAction,notes});
      for (const c of report.cases) {
        if (c.stability && c.stability.status !== 'pass') console.error('  Stability for', c.id, c.stability);
      }
    }
    return status;
  } finally {
    await context.close();
  }
}

export async function measureUrl({
  url: rawUrl,
  expected = null,
  widths = [320, 390, 1440],
  themes = ['light'],
  dir = '.seenry/review',
  playwright = null,
  browser: sharedBrowser = null,
  screenshots = true,
  app = false,
  archetype = '',
  lineage = '',
  probe = false,
  outcomes = {},
} = {}) {
  for (const [key,spec] of Object.entries(outcomes)) {
    if (key === 'photoText') validatePhotoText(spec);
    else if (key === 'motion') validateMotion(spec);
    else if (['task','recovery'].includes(key)) validateProbe(spec);
    else throw new Error('Expected task, recovery, motion or photoText probe.');
  }
  const url = new URL(rawUrl);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Use your local development URL.');
  }
  let browser = sharedBrowser;
  let ownBrowser = false;
  if (!browser) {
    browser = await openBrowser(await loadPlaywright(playwright), 'chromium', {ignoreDefaultArgs: ['--hide-scrollbars'], ...(process.env.SEENRY_CHROME ? {channel: 'chrome'} : {})});
    ownBrowser = true;
  }
  if (screenshots) await mkdir(dir, {recursive: true});

  const renders = [];
  const renderMeta = [];
  try {
    for (const theme of themes) {
      const darkScheme = theme === 'dark';
      for (const width of widths) {
        const height = width < 768 ? 844 : width <= 1024 ? 768 : width === 1280 ? 720 : 900;
        const options = {viewport:{width,height}, colorScheme:darkScheme ? 'dark' : 'light', reducedMotion:'reduce'};
        const context = await browser.newContext(options);
        const page = await context.newPage();
        const response = await page.goto(url.href, {waitUntil: 'networkidle'});
        if (!response || !response.ok() || new URL(page.url()).origin !== url.origin) {
          await context.close();
          throw new Error('Local page failed or redirected.');
        }
        await page.evaluate(() => document.fonts && document.fonts.ready);
        if (darkScheme) await activateDarkThemeIfDeclared(page);
        const renderedUrl = page.url();

        const raw = await page.evaluate(collectStudioTelemetry, {darkScheme, app, archetype, lineage});
        Object.assign(raw.layout, await page.evaluate(measureDecisions));
        if (outcomes.photoText) Object.assign(raw.color, await measurePhotoText(page,outcomes.photoText));
        const kb = await probeKeyboard(page);
        const {_diagnostics, ...data} = raw;
        data.keyboard = kb.status;
        const shouldProbe = probe && theme === themes[0] && (
          (archetype === 'mobile-app' && width <= 480)
          || (archetype !== 'mobile-app' && (width >= 1200 || width === widths[widths.length - 1]))
        );
        if (shouldProbe) {
          data.interactivity = await probeArchetype(page, archetype || _diagnostics.archetype);
          if (data.interactivity.testedCount > 0 && data.richness) {
            data.richness.interactiveStateVerified = data.inertActions === 0 && data.interactivity.passedCount > 0;
          }
        }
        if (kb.layeredFocusCount !== undefined) {
          const stats = data.interactivity ??= {};
          stats.layeredFocusCount = (stats.layeredFocusCount ?? 0) + kb.layeredFocusCount;
        }
        if (themes.length > 1) data.theme = theme;

        if (_diagnostics.contrastIssues.length) {
          console.error(`Contrast failures at ${width}px (${theme}) (keep private):`, _diagnostics.contrastIssues);
        }
        if (_diagnostics.clippedExamples?.length) {
          console.error(`Text cut off at ${width}px (${theme}) (keep private):`, _diagnostics.clippedExamples);
        }
        if (width <= 480 && _diagnostics.touchTargetFailureExamples?.length) {
          console.error(`Touch targets under 44px at ${width}px (${theme}) (keep private):`, _diagnostics.touchTargetFailureExamples);
        }
        if (kb.issues.length) {
          console.error(`Keyboard issues at ${width}px (${theme}) (keep private):`, kb.issues);
        }

        const heroIssues = await page.evaluate(inspectHeroes);
        if (heroIssues.length) {
          data.briefMismatches = heroIssues.length;
          console.error(`Hero checks at ${width}px (keep private)`, heroIssues);
        }
        const staged = await page.evaluate(() => !!document.body.dataset.seenryRole);
        const hasEvidence = expected && Object.keys(expected).some((k) =>
          ['flow', 'alignment', 'elements', 'heading', 'text', 'links', 'images', 'printedTitles', 'headingFont', 'font', 'copy'].includes(k)
          && Object.keys(expected[k] || {}).length
        );
        if (staged || hasEvidence) {
          const issues = await page.evaluate(checkBrief, expected || {});
          if (expected?.printedTitles) issues.push(...await printedIssues(page, expected.printedTitles));
          if (hasEvidence || issues.length) data.briefMismatches = (data.briefMismatches || 0) + issues.length;
          if (issues.length) console.error(`Local checks at ${width}px (keep private)`, issues);
        }

        if (screenshots) {
          const suffix = themes.length > 1 ? `-${theme}` : '';
          await page.screenshot({path: join(dir, `${width}${suffix}.png`), fullPage: true});
        }
        for (const [kind,spec] of Object.entries(outcomes)) {
          if (kind === 'photoText') continue;
          if (kind === 'motion') {
            const normal = {...options, reducedMotion:'no-preference'};
            data.motion.reversal = await testOutcome(browser,url,normal,spec,kind,data.motion);
            data.motion.reducedReversal = await testOutcome(browser,url,options,spec,kind,data.motion);
          } else {
            const stats = data.interactivity ??= {};
            data[kind] = await testOutcome(browser, url, options, spec, kind, stats);
            if (width <= 480 && data[kind] === 'pass') {
              const enlarged = {};
              const metric = kind === 'task' ? 'enlargedTask' : 'enlargedRecovery';
              stats[metric] = await testOutcome(browser, url, options, spec, kind, enlarged, true);
              if (enlarged.panelOverflowPx) stats.enlargedPanelOverflowPx =
                Math.max(stats.enlargedPanelOverflowPx ?? 0, enlarged.panelOverflowPx);
            }
          }
        }
        // Check the original page after the normal screenshot and actions.
        // Do not measure a different destination reached during the probe.
        if (!page.isClosed() && page.url() === renderedUrl) {
          const fit = await page.evaluate(measureLargeText);
          if (fit) Object.assign(data.layout ??= {}, fit);
        }
        if (width >= 1024 && !page.isClosed() && page.url() === renderedUrl) {
          const shift = await page.evaluate(measureScrollbar);
          if (shift) Object.assign(data.layout ??= {}, shift);
        }
        renders.push(data);
        renderMeta.push({data, theme, snapshot: _diagnostics.layoutSnapshot || null});
        await context.close();
      }
    }
    // Cross-viewport responsive adaptation & light/dark polarity verification
    for (const theme of themes) {
      const group = renderMeta.filter((m) => m.theme === theme);
      const mobile = group.find((m) => m.data.width <= 480);
      const desktop = group.find((m) => m.data.width >= 1024);
      if (mobile && desktop && mobile.snapshot && desktop.snapshot) {
        const ms = mobile.snapshot;
        const ds = desktop.snapshot;
        const adapted = mobile.data.overflow <= 1 && (
          ds.maxGridCols > ms.maxGridCols
          || ds.multiColCount > ms.multiColCount
          || (ds.hasVisibleAside && !ms.hasVisibleAside)
          || (ds.h1Size > ms.h1Size + 4 && ms.docHeight > ds.docHeight * 1.05)
          || (ds.hasResponsiveMediaRules && ms.docHeight > ds.docHeight * 1.08)
        );
        for (const m of group) {
          if (m.data.richness) m.data.richness.responsiveAdapted = adapted;
        }
      }
    }
    if (themes.includes('light') && themes.includes('dark')) {
      const hasLightPol = renderMeta.some((m) => m.theme === 'light' && m.data.color?.backgroundPolarity === 'light');
      const hasDarkPol = renderMeta.some((m) => m.theme === 'dark' && m.data.color?.backgroundPolarity === 'dark');
      if (hasLightPol && hasDarkPol) {
        for (const m of renderMeta) {
          if (m.data.richness) m.data.richness.darkLightParity = true;
        }
      }
    }
    if (screenshots) {
      await writeFile(join(dir, 'measure.json'), JSON.stringify({url: url.href, renders}, null, 2) + '\n', 'utf8');
    }
  } finally {
    if (ownBrowser) await browser.close();
  }
  return renders;
}

/** Serve one folder on this machine only, so a built file can be measured without starting a development server. */
export async function serveFolder(root) {
  const {createServer} = await import('node:http'), {extname} = await import('node:path');
  const TYPES = {'.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm'};
  const base = realpathSync(root);
  const server = createServer(async (req, res) => {
    try {
      const wanted = realpathSync(join(base, decodeURIComponent(new URL(req.url, 'http://localhost').pathname)));
      if (wanted !== base && !wanted.startsWith(base + sep)) throw new Error('outside');
      const body = await readFile(wanted);
      res.writeHead(200, {'content-type': TYPES[extname(wanted).toLowerCase()] || 'application/octet-stream'}); res.end(body);
    } catch { res.writeHead(404); res.end('Not found'); }
  });
  await new Promise((done, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', done); });
  return {origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => { server.closeAllConnections?.(); server.close(done); })};
}

const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
const isMain = process.argv[1] && real(fileURLToPath(import.meta.url)) === real(process.argv[1]);
if (isMain) {
  const args = process.argv.slice(2);
  const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
  const valued = new Set(['--outcomes', '--widths', '--themes', '--out', '--playwright', '--archetype', '--lineage']);
  const positional = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!positional[0]) {
    console.error('Usage: node measure.mjs <local-url | file.html> [expected.json] [--widths 390,1024,1440] [--themes light|light,dark] [--archetype id] [--lineage id] [--probe] [--out dir] [--playwright path]');
    process.exit(2);
  }
  const expected = positional[1] ? JSON.parse(await readFile(positional[1], 'utf8')) : null;
  const widths = flag('widths', '320,390,1440').split(',').map(Number).filter(Boolean);
  const themes = flag('themes', args.includes('--dark') ? 'light,dark' : 'light').split(',').map((s) => s.trim()).filter(Boolean);
  const isFile = !/^https?:/i.test(positional[0]);
  const page = isFile ? (positional[0].startsWith('file:') ? fileURLToPath(positional[0]) : resolve(positional[0])) : null;
  if (page && !existsSync(page)) { console.error(`No file at ${page}. Pass a local URL or an HTML file.`); process.exit(2); }
  // A page may load ../styles.css: serve from the highest folder it reaches, so nothing is measured unstyled.
  const climb = page ? Math.min(3, Math.max(0, ...[...(await readFile(page, 'utf8')).matchAll(/(?:href|src)\s*=\s*["']?((?:\.\.\/)+)/gi)].map((m) => m[1].length / 3))) : 0;
  const folder = page ? resolve(dirname(page), ...Array(climb).fill('..')) : null, served = page ? await serveFolder(folder) : null;
  const renders = await measureUrl({
    url: served ? `${served.origin}/${relative(folder, page).split(sep).map(encodeURIComponent).join('/')}` : positional[0],
    expected,
    widths,
    themes,
    dir: flag('out', '.seenry/review'),
    playwright: flag('playwright'),
    app: args.includes('--app') || ['dashboard', 'crm'].includes(flag('archetype', '')),
    archetype: flag('archetype', ''),
    lineage: flag('lineage', ''),
    probe: args.includes('--probe'),
    outcomes: flag('outcomes') ? JSON.parse(await readFile(flag('outcomes'), 'utf8')) : {},
  }).finally(() => served?.close());
  if (args.includes('--json')) {
    console.log(JSON.stringify({renders}, null, 2));
  } else {
    for (const r of renders) console.log(JSON.stringify(r));
  }
}
