#!/usr/bin/env node
/** Audit any rendered page: system drift, ink-level alignment and optical alignment, at several widths.
 *
 *  node audit_page.mjs <url | file.html> [--widths 1440,1280,390,320] [--browser chromium|webkit] [--height CSS_PX] [--print] [--root body] [--components "[data-component]"]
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
import {collectTouchEvidence} from './touch_evidence.mjs';
import {collectFontEvidence} from './font_evidence.mjs';
import {collectTextCollisions, collectScaledTextCollisions, collectMirroredText} from './text_collisions.mjs';
import {measureLargeText} from './text-fit.mjs';
import {collectSystemAudit} from './system_audit.mjs';
import {collectOpticalAudit} from './optical_audit.mjs';
import {collectContrastEvidence,collectGraphicContrastEvidence} from './measure.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const target = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['--strict', '--all', '--print'].includes(args[i - 1])));
if (!target) { console.error('Usage: node audit_page.mjs <url | file.html> [--widths 1440,1280,390,320] [--browser chromium|webkit] [--json out.json] [--shots dir]'); process.exit(2); }
const url = /^https?:|^file:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const widths = flag('widths', '1440,1280,390,320').split(',').map(Number).filter(Boolean);

const heightOverride = flag('height');
if (heightOverride !== undefined && (!Number.isInteger(Number(heightOverride)) || Number(heightOverride) < 1)) throw new TypeError('Give --height as a positive CSS pixel height');
const shots = flag('shots');
const selectors = name => args.flatMap((arg, i) => {
  if (arg !== '--' + name) return [];
  const value = args[i + 1];
  if (!value?.trim() || value.startsWith('--')) throw new Error(`Expected a CSS selector after --${name}`);
  return ['css=' + value];
});
const before = selectors('crop'), after = selectors('after'), activate = selectors('activate');
const fontRoles=selectors('font-role').map(selector=>selector.slice(4));
const touchRoles=selectors('touch-role').map(selector=>selector.slice(4));
const contrastRoles=selectors('contrast-role').map(selector=>selector.slice(4));
const graphicContrastRoles=args.flatMap((arg,i)=>{
  if(arg!=='--graphic-contrast-role')return [];
  const value=args[i+1];
  if(!value||value.startsWith('--'))throw Error('Expected a JSON graphic role after --graphic-contrast-role');
  return [JSON.parse(value)];
});
const textIntegrityRoles=args.flatMap((arg,i)=>{
  if(arg!=='--text-integrity-role')return [];
  const value=args[i+1];
  if(!value||value.startsWith('--'))throw Error('Expected a JSON text role after --text-integrity-role');
  return [JSON.parse(value)];
});
const readIntegrity=page=>page.evaluate(collectTextCollisions,{integrityRoles:textIntegrityRoles});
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
const print = args.includes('--print');
const report = {url, engine, media:print?'print':'screen', widths: {}};
let problems = 0;
try {
  for (const width of widths) {
    const height = Number(heightOverride) || (width < 768 ? 844 : width === 1280 ? 720 : 900);
    const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: 2, offline: !!activate.length});
    if (print) await page.emulateMedia({media:'print'});
    await page.goto(url, {waitUntil: 'networkidle'});
    const missingFonts = await page.evaluate(async () => {
      if (!document.fonts) return null;
      await document.fonts.ready;
      return [...document.fonts].filter(f => f.status === 'error').length;
    });
    const options = {root: flag('root', 'body'), components: flag('components', '[data-component]')};
    const system = await page.evaluate(collectSystemAudit, {...options, base: Number(flag('grid', '2')) || 2});
    const optical = await page.evaluate(collectOpticalAudit, {root: options.root});
    if (shots) await page.screenshot({path: join(shots, `page-${width}.png`), fullPage: true});
    // Keep the ordinary capture intact. A font request can fail on file: even
    // when its HTTP preview looks correct, particularly with cross-origin preloads.
    const decisions = await page.evaluate(measureDecisions);
    const layout = await page.evaluate(measureLargeText);
    if (layout) Object.assign(layout, decisions);
    const integrity=textIntegrityRoles.length?{normal:await readIntegrity(page)}:null;
    const textCollisions = {normal:await page.evaluate(collectTextCollisions),
      enlarged:await collectScaledTextCollisions(page, shots||integrity ? async()=>{if(integrity)integrity.enlarged=await readIntegrity(page);if(shots)await page.screenshot({path:join(shots, `page-${width}-enlarged.png`),fullPage:true})} : undefined)};
    const labelChecks = {before: await page.evaluate(checkNames, options.root)}; let skipped;
    const entry = report.widths[width] = {height, system, optical, missingFonts, layout, labelChecks, textCollisions};
    if(integrity){
      if(!integrity.enlarged)integrity.enlarged=textIntegrityRoles.map(role=>({...role,status:'unchecked',reason:'Enlarged scale unavailable'}));
      entry.textIntegrityRoles=integrity;
    }
    if (fontRoles.length) entry.fontRoles={before:await collectFontEvidence(page,fontRoles)};
    if (touchRoles.length) entry.touchRoles={before:await page.evaluate(collectTouchEvidence,touchRoles)};
    if (contrastRoles.length) entry.contrastRoles={before:await collectContrastEvidence(page,contrastRoles)};
    if (graphicContrastRoles.length) entry.graphicContrastRoles={before:await collectGraphicContrastEvidence(page,graphicContrastRoles)};
    if (print) entry.printOrientation = await page.evaluate(collectMirroredText);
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
        if(integrity){integrity.after=await readIntegrity(page);await collectScaledTextCollisions(page,async()=>{integrity.afterEnlarged=await readIntegrity(page)});if(!integrity.afterEnlarged)integrity.afterEnlarged=textIntegrityRoles.map(role=>({...role,status:'unchecked',reason:'Enlarged scale unavailable'}))}
        if (fontRoles.length) entry.fontRoles.after=await collectFontEvidence(page,fontRoles);
        if (touchRoles.length) entry.touchRoles.after=await page.evaluate(collectTouchEvidence,touchRoles);
        if (contrastRoles.length) entry.contrastRoles.after=await collectContrastEvidence(page,contrastRoles);
        if (graphicContrastRoles.length) entry.graphicContrastRoles.after=await collectGraphicContrastEvidence(page,graphicContrastRoles);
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
    for(const [state,roles] of Object.entries(entry.textIntegrityRoles||{}))for(const role of roles){
      if(role.status==='unchecked')unchecked.push(`Text integrity role ${role.selector} (${state}): ${role.reason}`);
      else if(role.status==='fail'){
        if(role.lines>1)fault(`wrap       ${role.selector} (${state}): declared token occupies ${role.lines} lines`);
        else fault(`order      ${role.selector} (${state}): declared ${role.visualOrder} identifier renders ${role.observedOrder}`);
      }
    }
    for(const [state,roles] of Object.entries(entry.contrastRoles||{}))for(const role of roles){
      if(role.status==='unchecked') unchecked.push(`Contrast role ${role.selector} (${state}): ${role.reason||'Text backdrop or state needs separate evidence'}`);
      else for(const sample of role.samples.filter(sample=>sample.status==='fail')) fault(`contrast   ${role.selector} (${state}): ${sample.ratio}:1 needs ${sample.minimum}:1`);
    }
    for(const [state,roles] of Object.entries(entry.graphicContrastRoles||{}))for(const role of roles){
      if(role.status==='unchecked')unchecked.push(`Graphic contrast role ${role.selector} (${state}): ${role.reason}`);
      else if(role.status==='fail')fault(`contrast   ${role.selector} (${state}): ${role.ratio}:1 needs ${role.minimum}:1 against declared backing`);
    }
    for(const [state,roles] of Object.entries(entry.touchRoles||{}))for(const role of roles){
      if(role.status==='unchecked')unchecked.push(`Touch role ${role.selector} (${state}): ${role.reason}`);
      else if(role.status==='fail')fault(`touch      ${role.selector} (${state}) has ${role.hitWidthPx}×${role.hitHeightPx}px sampled hit span`);
    }
    if (system.horizontalOverflow) fault('layout     Horizontal page overflow at the default size');
    if (missingFonts) fault(`fonts      ${missingFonts} failed face(s). Check actual URLs in the delivered file, including font preloads.`);
    if (layout?.splitNumberCount) fault(`layout     Check ${layout.splitNumberCount} numbers split across lines`);
    if (layout?.pairedControlWrapCount) fault(`layout     Check ${layout.pairedControlWrapCount} wrapped previous/next pairs`);
    if (layout?.enlargedOverflowPx > 1) fault(`layout     ${layout.enlargedOverflowPx}px more overflow at double text size`);
    if (layout?.enlargedClippedCount) fault(`layout     Check ${layout.enlargedClippedCount} clipped controls at double text size`);
    if (layout?.enlargedSplitCount) fault(`layout     Inspect ${layout.enlargedSplitCount} split words at double text size`);
    if (!layout || missingFonts === null) unchecked.push('Font loading or enlarged text could not be measured.');
    // A label that breaks is a fault. A long name in a row of several facts may need its second line.
    for (const w of system.wrappedControls) if (w.content) look(`wrap       "${w.text}" has a text on ${w.lines} lines. Keep it when the whole name has to show.`); else fault(`wrap       "${w.text}" wraps onto ${w.lines} lines`);
    const unit = v => (typeof v === 'number' ? `${v}px` : v);
    for (const c of system.scaleChecks) {
      const joins = c.merges.slice(0, 8).map(m => `${unit(m.from)} → ${unit(m.into)} (${m.example}${m.count > 1 ? `, ${m.count} uses` : ''})`);
      drift(`scale      ${c.values.length} ${c.kind}: ${c.values.map(v => (typeof v === 'number' ? v : unit(v))).join(', ')}.${joins.length ? ` Merge ${joins.join('; ')}.` : ` Keep ${c.limit} or fewer.`}`);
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
    for (const f of optical.iconOnly) look(`optical    ${f.control} (${f.shape}): ${f.fix}`);
    for (const f of optical.iconText) look(`optical    icon beside "${f.control}": ${f.fix}`);
    for (const f of optical.controlText) look(`optical    "${f.control}": ${f.issue}${f.fix ? ' → ' + f.fix : f.insets ? ` ${JSON.stringify(f.insets)}, expected ${f.expected}` : ''}`);
    for (const f of optical.sideBearing) look(`optical    "${f.text}": ${f.fix}`);
    // A generous submit button or a poster can be right. Keep these out of --strict.
    const questions = Object.entries(decisionChecks).filter(([key]) => decisions[key]).map(([key, tip]) => tip + ' (' + decisions[key] + ')');
    for (const [state, report] of Object.entries(textCollisions)) {
      if (!report || report.truncated) unchecked.push(`Text collision coverage incomplete (${state}).`);
      if (report?.candidates.length || report?.textAgainstPaint.length) {
        questions.push(`Inspect ${report.candidates.length} text and ${report.textAgainstPaint.length} text/paint intersections (${state}).`);
      }
    }
    if (entry.printOrientation?.truncated) unchecked.push('Print orientation coverage incomplete.');
    if (entry.printOrientation?.candidates.length) questions.push(`Inspect ${entry.printOrientation.candidates.length} potentially mirrored print text boxes.`);
    for (const [state, roles] of Object.entries(entry.fontRoles || {})) {
      for (const role of roles) {
        const used=role.platformFonts?.map(f=>`${f.familyName} (${f.glyphCount} glyphs${f.isCustomFont?', custom':''})`).join(', ');
        if (role.status==='unchecked') unchecked.push(`Font role ${role.selector} (${state}) unavailable.`);
        else if (!used) unchecked.push(`Font role ${role.selector} (${state}) declares ${role.family}; actual glyph face unavailable.`);
        else questions.push(`Typeface ${role.selector} (${state}): declares ${role.family}; rendered ${used}.`);
      }
    }
    entry.questions = questions;
    entry.findings = {faults, scale, close};
    const times = text => { const n = seen.get(text); return `  ${text}${n > 1 ? ` (×${n})` : ''}`; }, shown = args.includes('--all') ? close.length : 8;
    const lines = [`\n■ ${width}×${height}px  sizes ${t.fontSizes} · weights ${t.fontWeights} · families ${t.families} · radii ${t.radii} · shadows ${t.shadows} · colors ${t.colors}${system.horizontalOverflow ? ' · HORIZONTAL OVERFLOW' : ''}`];
    for (const text of unchecked) lines.push(`  unchecked  ${text}`);
    if (faults.length) lines.push(' Fix', ...faults.map(times));
    if (scale.length) lines.push(' One scale', ...scale.map(times));
    if (close.length) lines.push(' Look closely', ...close.slice(0, shown).map(times), ...(close.length > shown ? [`  … ${close.length - shown} more with --all or in the JSON report`] : []));
    if (args.includes('--all')) for (const text of notes) lines.push('  ' + text);
    if (questions.length) lines.push(' Compare', ...questions.map(s => '  ' + s));
    if (!questions.length && !faults.length && !scale.length && !close.length) lines.push('  Nothing to fix.');
    console.log(lines.join('\n'));
  }
} finally { await browser.close(); }
const out = flag('json');
if (out) writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
console.log(`\n${problems} candidate issue(s). Fix faults and scale first. Confirm the rest on a 2x screenshot before changing it.${out ? ` Full report: ${out}` : ''}`);
if (args.includes('--strict') && problems) process.exit(1);
