#!/usr/bin/env node
/** Audit any rendered page: system drift, ink-level alignment and optical alignment, at several widths.
 *
 *  node audit_page.mjs <url | file.html> [--widths 1440,1280,390,320] [--height 844] [--browser chromium|webkit] [--root body] [--components "[data-component]"]
 *                      [--json report.json] [--grid 2|4|8] [--all] [--shots dir] [--crop CSS ...] [--activate CSS --after CSS ...] [--playwright <folder or index.mjs>] [--strict]
 *
 *  Works on any project: a dev server URL, a deployed page or a local HTML file. Needs Playwright: from the project, a
 *  global install, or --playwright <its folder>. It uses the Chrome on this computer when Playwright has no browser of
 *  its own. Faults come first, then values that drifted off one scale with the value each should join, then small
 *  alignment candidates to confirm on a 2x screenshot (--all lists every one). Spacing is checked on a 2px grid; pass
 *  --grid 4 for a project that keeps to 4.
 *  --strict exits 1 when any candidate remains, for CI in the user's project. */
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadPlaywright, openBrowser} from './browser.mjs';
import {measureDecisions, decisionChecks} from './decision-check.mjs';
import {measureLargeText} from './text-fit.mjs';
import {collectSystemAudit} from './system_audit.mjs';
import {collectOpticalAudit} from './optical_audit.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const target = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['--strict', '--all'].includes(args[i - 1])));
if (!target) { console.error('Usage: node audit_page.mjs <url | file.html> [--widths 1440,1280,390,320] [--height 844] [--browser chromium|webkit] [--json out.json] [--shots dir]'); process.exit(2); }
const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const widths = (flag('widths', '1440,1280,390,320') || '').split(',').map(Number);
if (!widths.every(w => Number.isSafeInteger(w) && w > 0)) {
  console.error('Expected positive integer viewport widths, e.g. --widths 320,390,1440');
  process.exit(2);
}

const height = args.includes('--height') ? Number(flag('height')) : null;
if (height !== null && (!Number.isSafeInteger(height) || height < 1)) {
  console.error('Expected a positive viewport height, e.g. --widths 844 --height 390');
  process.exit(2);
}
const shots = flag('shots');
const selectors = name => args.flatMap((arg, i) => {
  if (arg !== '--' + name) return [];
  const value = args[i + 1];
  if (!value?.trim() || value.startsWith('--')) throw new Error(`Expected a CSS selector after --${name}`);
  return ['css=' + value];
});
const before = selectors('crop'), after = selectors('after'), activate = selectors('activate');
if ((before.length || after.length || activate.length) && (!shots || shots.startsWith('--'))) {
  throw new Error('Provide --shots DIR to save component crops.');
}
if ((after.length && !activate.length) || activate.length > 1 || (activate.length && !before.length && !after.length)) {
  throw new Error('Use one --activate CSS with --crop or --after.');
}
// Interactive capture is only for local fixtures. A fresh offline context per
// width keeps the action away from production and isolates the initial state.
if (activate.length && new URL(url).protocol !== 'file:') throw new Error('--activate requires a local HTML file');

// Flag overrides for inspection. This is a narrow check of explicit labels,
// not an accessible-name implementation. Ignore icon-only controls, hidden
// text and names supplied by aria-labelledby. Keep text out of this report.
function checkNames(root) {
  const scope = document.querySelector(root);
  if (!scope) return null;
  const clean = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const query = ':is(button,a[href],[role=button],[role=link],[role=tab])[aria-label]:not([aria-labelledby])';
  const controls = [...scope.querySelectorAll(query)];
  if (scope.matches(query)) controls.unshift(scope);
  const issues = [];
  for (const el of controls) {
    if (el.closest('[inert],[aria-hidden=true],[data-audit-ignore]')) continue;
    const bounds = el.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let visible = '';
    while (walker.nextNode()) {
      const node = walker.currentNode, parent = node.parentElement;
      if (!node.data.trim() || parent.closest('svg,script,style,[aria-hidden=true]')) continue;
      if (parent.checkVisibility && !parent.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue;
      const box = parent.getBoundingClientRect();
      if (box.width <= 2 && box.height <= 2 && getComputedStyle(parent).display !== 'contents') continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (r.width && r.height && r.right > bounds.left && r.left < bounds.right && r.bottom > bounds.top && r.top < bounds.bottom) visible += node.data;
    }
    const words = clean(visible);
    if (words.length > 1 && !clean(el.getAttribute('aria-label')).includes(words))
      issues.push(el.id ? '#' + el.id : el.tagName.toLowerCase() + ' (labeled control ' + (controls.indexOf(el) + 1) + ')');
  }
  return issues;
}

// A page can fit the viewport while a single row cuts off its last word.
// Compare actual text fragments with clipping boxes, not scrollWidth, which
// can include decorative art. Keep the copy out of these diagnostics.
function checkClipping(root) {
  const scope = document.querySelector(root);
  if (!scope) return null;
  const describe = el => el.id ? '#' + el.id : el.localName + [...el.classList].slice(0, 2).map(c => '.' + c).join('');
  const nodes = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  const range = document.createRange(), issues = new Map();
  let scanned = 0, truncated = false;
  while (nodes.nextNode()) {
    if (++scanned > 3000 || issues.size >= 40) { truncated = true; break; }
    const node = nodes.currentNode, el = node.parentElement;
    if (!el || issues.has(el) || !node.data.trim() ||
        el.closest('script,style,noscript,svg,select,textarea,[hidden],[inert],[aria-hidden="true"],[data-audit-ignore]')) continue;
    if (el.checkVisibility && !el.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue;
    const boxes = [];
    for (let p = el; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.visibility !== 'visible' || Number(s.opacity) === 0 || s.writingMode !== 'horizontal-tb' ||
          parseInt(s.webkitLineClamp) > 0 || s.clipPath !== 'none' || s.clip !== 'auto') {
        boxes.length = 0;
        break;
      }
      const x = ['clip', 'hidden'].includes(s.overflowX), y = ['clip', 'hidden'].includes(s.overflowY);
      // Stop at a scrollport. Its descendants can be brought into view.
      if (!x && !y && /auto|scroll/.test(s.overflowX + s.overflowY)) break;
      if ((x || y) && s.display !== 'inline' && s.display !== 'contents') {
        if (s.textOverflow.includes('ellipsis') || parseFloat(s.overflowClipMargin) > 0) break;
        const rect = p.getBoundingClientRect();
        // Exclude visually hidden text and transformed coordinate systems.
        if (p.clientWidth <= 2 || p.clientHeight <= 2 || Math.abs(rect.width - p.offsetWidth) > 1 ||
            Math.abs(rect.height - p.offsetHeight) > 1) break;
        const left = rect.left + p.clientLeft, top = rect.top + p.clientTop;
        boxes.push({p, x, y, left, top, right:left + p.clientWidth, bottom:top + p.clientHeight});
      }
      // A positioned descendant can escape an ancestor's overflow bounds.
      if (s.position === 'absolute' || s.position === 'fixed') break;
    }
    if (!boxes.length) continue;
    range.setStart(node, node.data.search(/\S/));
    range.setEnd(node, node.data.trimEnd().length);
    const lines = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1);
    for (const b of boxes) {
      // Require some of this same text to be visible. Offstage slides and
      // collapsed panels should not count. Allow space for tight type leading.
      if (!lines.some(r => r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom)) continue;
      for (const r of lines) {
        const dx = b.x ? Math.max(b.left - r.left, r.right - b.right) : 0;
        const dy = b.y ? Math.max(b.top - r.top, r.bottom - b.bottom) : 0;
        const horizontal = dx > Math.max(3, r.height * .15);
        if (!horizontal && dy <= Math.max(3, r.height * .25)) continue;
        issues.set(el, {element:describe(el), container:describe(b.p), axis:horizontal ? 'x' : 'y',
          overflowPx:Math.round(horizontal ? dx : dy)});
        break;
      }
      if (issues.has(el)) break;
    }
  }
  // Native hints have no text node and clientWidth includes padding reserved
  // for icons. Estimate only shown hints. Never read a field's value.
  const hints = 'input:placeholder-shown';
  const inputs = [...scope.querySelectorAll(hints)];
  if (scope.matches(hints)) inputs.unshift(scope);
  const ctx = inputs.length && document.createElement('canvas').getContext('2d');
  for (const el of inputs) {
    if (++scanned > 3000 || issues.size >= 40 || !ctx) { truncated = true; break; }
    if (!el.clientWidth || !el.clientHeight || el.closest('[inert],[aria-hidden="true"],[data-audit-ignore]') ||
        el.checkVisibility && !el.checkVisibility({opacityProperty:true, visibilityProperty:true})) continue;
    const field = getComputedStyle(el), hint = getComputedStyle(el, '::placeholder');
    if (field.writingMode !== 'horizontal-tb' || field.textOverflow === 'ellipsis' || hint.textOverflow === 'ellipsis' ||
        hint.visibility !== 'visible' || Number(hint.opacity) === 0 || hint.textTransform !== 'none') continue;
    const available = el.clientWidth - parseFloat(field.paddingLeft) - parseFloat(field.paddingRight);
    ctx.font = [hint.fontStyle, hint.fontWeight, hint.fontSize, hint.fontFamily].join(' ');
    ctx.letterSpacing = hint.letterSpacing === 'normal' ? '0px' : hint.letterSpacing;
    ctx.wordSpacing = hint.wordSpacing === 'normal' ? '0px' : hint.wordSpacing;
    const dx = ctx.measureText(el.placeholder).width - available;
    if (dx > 3) issues.set(el, {element:describe(el), container:describe(el), axis:'x',
      kind:'placeholder', overflowPx:Math.round(dx)});
  }
  return {issues:[...issues.values()], truncated};
}

async function capture(page, width, state, list) {
  const images = [];
  for (const [index, selector] of list.entries()) {
    const element = page.locator(selector);
    const file = `part-${width}-${state}-${index + 1}.png`;
    // Strict matching prevents a close-up of the wrong row from counting.
    await element.screenshot({path: join(shots, file), animations: 'disabled', timeout: 5000});
    images.push({selector: selector.slice(4), file});
  }
  return images;
}

const engine = flag('browser', 'chromium');
if (!['chromium', 'webkit'].includes(engine)) throw new TypeError('Choose --browser chromium or webkit');
const browser = await loadPlaywright(flag('playwright')).then(pw => openBrowser(pw, engine)).catch(error => { console.error(error.message); process.exit(2); });
if (shots) mkdirSync(shots, {recursive: true});
const report = {url, engine, widths: {}};
let problems = 0;
try {
  for (const width of widths) {
    const localAction = activate.length > 0;
    const page = await browser.newPage({
      viewport: {width, height: height ?? (width < 768 ? 844 : width === 1280 ? 720 : 900)}, deviceScaleFactor: 2,
      ...(localAction && {offline: engine !== 'webkit', serviceWorkers:'block'})
    });
    if (localAction) {
      // WebKit's offline emulator refuses file: navigations too. Restrict
      // the whole context, including any page the activated control opens.
      const context = page.context();
      await context.route('**/*', route => {
        const req = route.request(), target = new URL(req.url());
        return target.protocol === 'file:' && !target.host && ['GET','HEAD'].includes(req.method())
          ? route.continue() : route.abort();
      });
      if (engine === 'webkit') {
        if (!context.routeWebSocket) throw new Error('Use Playwright 1.48 or later to isolate WebKit interactions.');
        await context.routeWebSocket(/.*/, socket => socket.close());
      }
    }
    await page.goto(url, {waitUntil: 'networkidle'});
    // With inline artwork or long scripts the network can be idle while
    // the HTML parser is still building the page and discovering fonts.
    await page.waitForLoadState('domcontentloaded');
    const missingFonts = await page.evaluate(async () => {
      if (!document.fonts) return null;
      await document.fonts.ready;
      return [...document.fonts].filter(f => f.status === 'error').length;
    });
    const options = {root: flag('root', 'body'), components: flag('components', '[data-component]')};
    const system = await page.evaluate(collectSystemAudit, {...options, base: Number(flag('grid', '2')) || 2});
    const optical = await page.evaluate(collectOpticalAudit, {root: options.root});
    const clipping = {before: await page.evaluate(checkClipping, options.root)};
    if (shots) await page.screenshot({path: join(shots, `page-${width}.png`), fullPage: true});
    // Keep the ordinary capture intact. A font request can fail on file: even
    // when its HTTP preview looks correct, particularly with cross-origin preloads.
    // Compare the same content in place. Playwright applies these temporary
    // paint-only styles for the capture and restores the page before input.
    const rulePreviews = [];
    const compareRules = async state => {
      const {counts, style} = await page.evaluate(measureDecisions, {root:options.root, preview:true});
      if (shots && style) {
        const stem = `page-${width}${state === 'after' ? '-after' : ''}`;
        if (state === 'after') await page.screenshot({path:join(shots, stem + '.png'), fullPage:true});
        const file = stem + '-without-rules.png';
        await page.screenshot({path:join(shots,file), fullPage:true, style});
        rulePreviews.push({state, original:stem + '.png', comparison:file});
      }
      return counts;
    };
    const decisions = await compareRules('before');
    const layout = await page.evaluate(measureLargeText);
    if (layout) Object.assign(layout, decisions);
    const labelChecks = {before: await page.evaluate(checkNames, options.root)}; let skipped;
    const entry = report.widths[width] = {system, optical, missingFonts, layout, labelChecks, clipping};
    if (before.length || activate.length) {
      // The text probe restores the type scale. Let the layout settle in the
      // same document so the records pictured match the ones just measured.
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      entry.crops = {before: await capture(page, width, 'before', before)};
      if (activate.length && !(await page.locator(activate[0]).first().isVisible())) skipped = `${activate[0].slice(4)} is hidden at this width, so it was not pressed.`;
      else if (activate.length) {
        await page.locator(activate[0]).click({timeout: 5000});
        entry.crops.after = await capture(page, width, 'after', after.length ? after : before);
        labelChecks.after = await page.evaluate(checkNames, options.root);
        clipping.after = await page.evaluate(checkClipping, options.root);
        if (clipping.after) entry.opticalAfter = await page.evaluate(collectOpticalAudit, {root: options.root});
        // The activated panel may never have been visible at the first
        // measurement. Double the text only after capturing the normal crop.
        const afterDecisions = await compareRules('after');
        entry.layoutAfter = await page.evaluate(measureLargeText);
        if (entry.layoutAfter) Object.assign(entry.layoutAfter, afterDecisions);
      }
    }
    await page.close();

    const t = system.totals, seen = new Map(), faults = [], scale = [], close = [];
    const put = (list, text) => { if (seen.has(text)) { seen.set(text, seen.get(text) + 1); return; } seen.set(text, 1); problems++; list.push(text); };
    const fault = text => put(faults, text), drift = text => put(scale, text), look = text => put(close, text);
    const unchecked = skipped ? [skipped] : [], notes = [];
    for (const [state, controls] of Object.entries(labelChecks)) {
      if (!controls) unchecked.push(`Label check (${state}) could not find the audit root.`);
      else for (const control of controls) fault(`label      ${control} (${state}): check that the accessible name includes the visible words in order`);
    }
    for (const [state, sample] of Object.entries(clipping)) {
      if (!sample) unchecked.push(`Clipping check (${state}) could not find the audit root.`);
      else {
        if (sample.truncated) unchecked.push(`Clipping check (${state}) reached its sample limit.`);
        for (const {element, container, axis, overflowPx, kind} of sample.issues) {
          if (kind === 'placeholder') look(`clipping   ${element} (${state}): placeholder may exceed the input by ${overflowPx}px. Check space reserved for icons.`);
          else fault(`clipping   ${element} (${state}): text extends ${overflowPx}px past ${container} on the ${axis} axis. Check the cut edge at 2×.`);
        }
      }
    }
    if (system.horizontalOverflow) fault('layout     Horizontal page overflow at the default size');
    if (missingFonts) fault(`fonts      ${missingFonts} failed face(s). Check actual URLs in the delivered file, including font preloads.`);
    function reportLayout(sample, suffix = '') {
      const problem = text => { if (!suffix || !seen.has(text)) fault(text + suffix); };
      if (sample.splitNumberCount) problem(`layout     Check ${sample.splitNumberCount} numbers split across lines`);
      if (sample.pairedControlWrapCount) problem(`layout     Check ${sample.pairedControlWrapCount} wrapped previous/next pairs`);
      if (sample.enlargedOverflowPx === 1) look('layout     Inspect 1px extra overflow at double text size for edge clipping or rounding' + suffix);
      if (sample.enlargedOverflowPx > 1) problem(`layout     ${sample.enlargedOverflowPx}px more overflow at double text size`);
      if (sample.panelOverflowPx > 1) problem(`layout     Dialog overflows by ${sample.panelOverflowPx}px at the default size`);
      if (sample.enlargedPanelOverflowPx > 1) problem(`layout     Dialog overflows by ${sample.enlargedPanelOverflowPx}px at double text size`);
      if (sample.enlargedClippedCount) problem(`layout     Check ${sample.enlargedClippedCount} clipped controls at double text size`);
      if (sample.enlargedSplitCount) problem(`layout     Inspect ${sample.enlargedSplitCount} split words at double text size`);
    }
    if (layout) reportLayout(layout);
    if (entry.layoutAfter) reportLayout(entry.layoutAfter, ' (after)');
    if (entry.layoutAfter === null) unchecked.push('Enlarged text could not be measured after activation.');
    if (!layout || missingFonts === null) unchecked.push('Font loading or enlarged text could not be measured.');
    // A label that breaks is a fault. A long name in a row of several facts may need its second line.
    for (const w of system.wrappedControls) if (w.content) look(`wrap       "${w.text}" has a text on ${w.lines} lines. Keep it when the whole name has to show.`); else fault(`wrap       "${w.text}" wraps onto ${w.lines} lines`);
    const unit = v => (typeof v === 'number' ? `${v}px` : v);
    for (const c of system.scaleChecks) {
      const joins = c.merges.slice(0, 8).map(m => `${unit(m.from)} → ${unit(m.into)} (${m.example}${m.count > 1 ? `, ${m.count} uses` : ''})`);
      const values = c.values.map(v => typeof v === 'number' ? v : unit(v)).join(', ');
      const type = c.kind.startsWith('text sizes');
      if (type && !joins.length) {
        look(`type       ${c.values.length} ${c.kind}. Check the roles against the project’s scale. Keep distinct reading and display sizes.`);
      } else {
        const tip = type ? `Compare within each role before merging ${joins.join(', ')}.` :
          joins.length ? `Merge ${joins.join(', ')}.` : `Check whether the project needs more than ${c.limit}.`;
        drift(`scale      ${c.values.length} ${c.kind}: ${values}. ${tip}`);
      }
    }
    for (const u of system.unevenControls.slice(0, 6)) drift(`scale      "${u.a}" is ${u.aHeight}px tall beside "${u.b}" at ${u.bHeight}px. Give neighbours one height.`);
    for (const {family, steps} of system.weightChecks) {
      const roles = steps.slice(0, 8).map(s => `${s.value} (${s.examples[0]})`);
      drift(`type       ${family}: ${roles.join(', ')}. Compare roles and merge weights serving the same job.`);
    }
    const typeIsOff = system.weightChecks.length > 0 || system.scaleChecks.some(c => c.kind.startsWith('text sizes'));
    for (const o of system.offGrid.slice(0, 12)) look(`off-grid   ${o.element} ${o.property} ${o.value}`);
    for (const n of system.nestedRadius) look(`radius     ${n.child} r${n.childRadius} inside ${n.parent} r${n.parentRadius} (inset ${n.inset}) → r${n.expected}`);
    for (const c of system.perComponent) {
      if (c.overLimit && typeIsOff) look(`type       ${c.component}: sizes ${c.sizes.join('/')} weights ${c.weights.join('/')}`);
      const a = c.alignment; if (!a) continue;
      for (const an of a.anchors) {
        const centered = an.relation === 'beside' && Math.abs(an.centerOffset) <= 1;
        if (an.relation === 'beside' && !centered && Math.abs(an.topOffset) > 1) look(`anchor     ${c.component}: ${an.topItem} is ${an.topOffset}px from the top of "${an.media}" (and ${an.centerOffset}px off its center)`);
        if (an.relation === 'beside' && !centered && Math.abs(an.bottomOffset) > 1 && Math.abs(an.bottomOffset) < 12) look(`anchor     ${c.component}: ${an.bottomItem} is ${an.bottomOffset}px from the bottom of "${an.media}"`);
        if (an.relation === 'below' && Math.abs(an.leftOffset) > 1 && Math.abs(an.leftOffset) < 12) look(`anchor     ${c.component}: ${an.leftItem} starts ${an.leftOffset}px from the left edge of "${an.media}"`);
      }
      for (const m of a.nearMisses.slice(0, 6)) look(`near-miss  ${c.component}: ${m.a} vs ${m.b} (${m.side}, ${m.off}px)`);
      if (a.insets && a.anchors.length) { const v = Object.values(a.insets); if (Math.max(...v) - Math.min(...v) > 4) notes.push(`inset      ${c.component}: ${JSON.stringify(a.insets)} (confirm the difference is deliberate)`); }
    }
    // An activated menu may be the only place an icon or a second label
    // appears. Keep both samples in JSON and call out new findings once.
    function reportOptical(sample, suffix = '') {
      const note = text => { if (!suffix || !seen.has(text)) look(text + suffix); };
      for (const f of sample.iconFit) note(`icon fit   ${f.control}: ${f.fix}`);
      for (const f of sample.iconOnly) note(`optical    ${f.control} (${f.shape}): ${f.fix}`);
      for (const f of sample.iconText) note(`optical    icon beside "${f.control}": ${f.fix}`);
      for (const f of sample.controlText) note(`optical    "${f.control}": ${f.issue}${f.fix ? ' → ' + f.fix : f.insets ? ` ${JSON.stringify(f.insets)}, expected ${f.expected}` : ''}`);
      for (const f of sample.sideBearing) note(`optical    "${f.text}": ${f.fix}`);
    }
    reportOptical(optical);
    if (entry.opticalAfter) reportOptical(entry.opticalAfter, ' (after)');
    // A generous submit button or a poster can be right. Keep these out of --strict.
    const questions = Object.entries(decisionChecks).filter(([key]) => decisions[key]).map(([key, tip]) => tip + ' (' + decisions[key] + ')');
    if (entry.layoutAfter?.repeatedRuleGroupCount && !decisions.repeatedRuleGroupCount)
      questions.push(decisionChecks.repeatedRuleGroupCount + ' (after opening)');
    if (rulePreviews.length) {
      entry.rulePreviews = rulePreviews;
      for (const pair of rulePreviews) questions.push(`Compare ${pair.original} with ${pair.comparison}`);
    }
    entry.questions = questions;
    entry.findings = {faults, scale, close, unchecked};
    const times = text => { const n = seen.get(text); return `  ${text}${n > 1 ? ` (×${n})` : ''}`; }, shown = args.includes('--all') ? close.length : 8;
    const lines = [`\n■ ${width}px${height ? " × " + height + "px" : ""}  sizes ${t.fontSizes} · weights ${t.fontWeights} · families ${t.families} · radii ${t.radii} · shadows ${t.shadows} · colors ${t.colors}${system.horizontalOverflow ? ' · HORIZONTAL OVERFLOW' : ''}`];
    for (const text of unchecked) lines.push(`  unchecked  ${text}`);
    if (faults.length) lines.push(' Fix', ...faults.map(times));
    if (scale.length) lines.push(' One scale', ...scale.map(times));
    if (close.length) lines.push(' Look closely', ...close.slice(0, shown).map(times), ...(close.length > shown ? [`  … ${close.length - shown} more with --all or in the JSON report`] : []));
    if (args.includes('--all')) for (const text of notes) lines.push('  ' + text);
    if (questions.length) lines.push(' Compare', ...questions.map(s => '  ' + s));
    if (!unchecked.length && !questions.length && !faults.length && !scale.length && !close.length) lines.push('  Nothing to fix.');
    console.log(lines.join('\n'));
  }
} finally { await browser.close(); }
const out = flag('json');
if (out) writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(`\n${problems} candidate issue(s). Fix faults and scale first. Confirm the rest on a 2x screenshot before changing it.${out ? ` Full report: ${out}` : ''}`);
if (args.includes('--strict') && problems) process.exit(1);
