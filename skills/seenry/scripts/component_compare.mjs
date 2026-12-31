#!/usr/bin/env node
/** Compare named, rendered parts of a local project. Screenshots only with --board.
 *  node component_compare.mjs settings.html --against profile.html --match 'save=footer .primary' --states rest,hover,focus
 *  Use --save before.json in place of --against, then --against before.json after editing.
 *  Exit 0 for equal or saved, 1 for differences, 2 for an incomplete comparison. */
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {basename, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {loadPlaywright, openBrowser} from './browser.mjs';
import {activateDarkThemeIfDeclared, serveFolder} from './measure.mjs';
import {createBoard} from './component_board.mjs';
import {runDirectly} from './workdir.mjs';

const usage = "Usage: node component_compare.mjs <local-url | file.html> (--against <page | before.json> | --save before.json) --match 'name=CSS' [--match ...] [--widths 390,1440] [--themes light,dark] [--states rest,hover,focus] [--also page ...] [--board new-folder] [--playwright path]";
class Incomplete extends Error {}

function options(args) {
  let parsed;
  const value = {type: 'string'};
  try {
    parsed = parseArgs({args, allowPositionals: true, options: {
      against: value, save: value, also: {...value, multiple: true}, board: value, match: {...value, multiple: true}, widths: value, themes: value, states: value, playwright: value,
    }});
  } catch { throw new Incomplete(usage); }
  const {positionals, values: v} = parsed;
  if (positionals.length !== 1 || !!v.save === !!v.against || (v.save && !/\.json$/i.test(v.save)) || !v.match?.length)
    throw new Incomplete(usage);
  if (v.save && (v.also || v.board) || v.board === '' || v.also?.some(page => !page))
    throw new Incomplete(usage);
  const targets = [...positionals, ...(v.also || [])];
  for (const target of [...targets, v.against]) if (/^https?:/i.test(target)) {
    const url = URL.canParse(target) && new URL(target);
    if (!url || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || url.username || url.password)
      throw new Incomplete('Use a local development URL without credentials or a local HTML file.');
  }
  const matches = v.match.map(arg => {
    const m = arg.match(/^([a-z][\w-]{0,47})=(.+)$/i);
    if (!m?.[2].trim()) throw new Incomplete(usage);
    return {name: m[1], selector: m[2].trim()};
  });
  const widths = (v.widths ?? '390,1440').split(',').map(Number);
  const themes = (v.themes ?? 'light').split(',').map(s => s.trim());
  if (widths.some(w => !Number.isInteger(w) || w < 1 || w > 8192) || themes.some(t => !['light', 'dark'].includes(t))
    || [widths, themes, matches.map(m => m.name)].some(list => new Set(list).size !== list.length))
    throw new Incomplete('Use distinct match names, pixel widths and light or dark themes.');
  const states = (v.states ?? 'rest').split(',').map(s => s.trim());
  if (states.some(s => !['rest', 'hover', 'focus'].includes(s)) || new Set(states).size !== states.length)
    throw new Incomplete('Use distinct states from rest, hover and focus.');
  return {...v, targets, matches, widths, themes, states};
}

// Browser side. Select the part with the style (e.g. the label as well as its button).
// No content, accessible names, values, links, class names or positions are read.
function sample({matches, mode, forInput}) {
  const visible = el => el.checkVisibility({opacityProperty: true, visibilityProperty: true})
    && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const transitions = s => {
    const times = (s.transitionDuration + ',' + s.transitionDelay).split(',');
    if (s.transitionProperty === 'none' || times.every(value => !parseFloat(value))) return 'none';
    // Keep timing functions intact. Don't retain author-defined property names.
    const list = s.transition.split(/, (?![^()]*\))/).map(part => part.replace(/^[a-z-][\w-]*/i, prop =>
      !prop.startsWith('--') && CSS.supports(prop, 'initial') ? prop : 'custom'));
    return (s.transitionProperty.includes('all') ? list : list.sort()).join(', ');
  };
  let moving = false;
  const rows = matches.map(({name, selector}) => {
    let found;
    try { found = [...document.querySelectorAll(selector)]; }
    catch { return {name, error: 'invalid CSS selector'}; }
    for (const el of found.filter(el => el.checkVisibility({visibilityProperty: true}))) for (let node = el; node; node = node.parentElement) {
      if (node.getAnimations().some(a => a.playState === 'running')) moving = true;
    }
    found = found.filter(visible);
    if (found.length !== 1) return {name, error: 'expected one visible match, found ' + found.length};
    const [el] = found;
    if (forInput) return el;
    if (mode === 'focus' && document.activeElement !== el) return {name, error: 'did not retain keyboard focus'};
    if (mode === 'hover' && !el.matches(':hover')) return {name, error: 'did not retain pointer hover'};
    const s = getComputedStyle(el);
    const aria = key => {
      const value = el.getAttribute('aria-' + key);
      return value === null ? '-' : ['true', 'false', 'mixed', 'page', 'step', 'location', 'date', 'time'].includes(value) ? value : 'set';
    };
    const interactive = el.matches('button,input,select,textarea,a[href],[role],[tabindex]');
    const native = el.matches('a[href]') ? 'link' : el.matches('button') ? 'button' : el.matches('select') ? 'combobox'
      : el.matches('textarea,input:is([type=text],:not([type]))') ? 'textbox' : el.matches('input') ? el.type : 'other';
    const role = el.getAttribute('role');
    const state = {
      role: /^(button|link|radio|checkbox|switch|tab|menuitem|option|combobox|textbox|slider|searchbox|spinbutton|heading|navigation|dialog|alert|status)$/.test(role) ? role : native,
      disabled: String(el.matches(':disabled') || aria('disabled') === 'true'),
      inert: String(!!el.closest('[inert]')), tabIndex: String(el.tabIndex), pointerEvents: s.pointerEvents,
      readOnly: String(el.readOnly === true || aria('readonly') === 'true'),
      checked: el.indeterminate === true ? 'mixed' : el.matches('input:is([type=checkbox],[type=radio])') ? String(el.checked) : aria('checked'),
      required: String(el.required === true || aria('required') === 'true'),
      invalid: aria('invalid'), busy: aria('busy'), hidden: String(!!el.closest('[aria-hidden="true"]')),
      focused: String(el.matches(':focus')), focusVisible: String(el.matches(':focus-visible')), hovered: String(el.matches(':hover')),
      pressed: aria('pressed'), selected: aria('selected'), expanded: aria('expanded'), current: aria('current'),
    };
    // Avoid content widths, auto heights and positions. Keep declared control height,
    // normalize equivalent pills and omit invisible borders and inactive gaps.
    const radius = s.borderRadius;
    const pill = /^\d+(?:\.\d+)?px$/.test(radius) && parseFloat(radius) >= Math.min(el.offsetWidth, el.offsetHeight) / 2;
    const family = s.fontFamily.match(/^(?:"([^"]+)"|'([^']+)'|([^,]+))/);
    const layout = /flex|grid/.test(s.display);
    const style = {
      fontFamily: (family?.[1] || family?.[2] || family?.[3] || '').trim().toLowerCase(),
      fontSize: s.fontSize, fontWeight: s.fontVariationSettings.match(/["']wght["']\s+(\d+(?:\.\d+)?)/)?.[1] ?? s.fontWeight,
      lineHeight: s.lineHeight, fontStyle: s.fontStyle, letterSpacing: s.letterSpacing, textTransform: s.textTransform,
      color: s.color, backgroundColor: s.backgroundColor, opacity: s.opacity, boxShadow: s.boxShadow,
      textAlign: s.textAlign, whiteSpace: s.whiteSpace, accentColor: s.accentColor,
      textDecoration: s.textDecorationLine === 'none' ? '-' : s.textDecoration,
      outline: s.outlineStyle === 'none' || s.outlineWidth === '0px' ? '-' : s.outline + ' ' + s.outlineOffset,
      transform: s.transform, translate: s.translate, scale: s.scale, rotate: s.rotate,
      padding: s.padding, gap: layout ? s.gap.replaceAll('normal', '0px') : '-',
      alignItems: layout ? s.alignItems : '-', justifyContent: layout ? s.justifyContent : '-',
      flexDirection: /flex/.test(s.display) ? s.flexDirection : '-',
      borderRadius: pill ? 'pill' : radius, borderWidth: s.borderWidth,
      borderColor: s.borderWidth === '0px' ? '-' : s.borderColor, borderStyle: s.borderStyle,
      height: interactive ? String(el.computedStyleMap().get('height')) : '-',
      minHeight: interactive ? String(el.computedStyleMap().get('min-height')) : '-',
      transition: transitions(s),
      animation: s.animationName === 'none' ? 'none'
        : [s.animationDuration, s.animationTimingFunction, s.animationDelay, s.animationIterationCount].join(' '),
    };
    return {name, state, style};
  });
  if (moving || document.fonts.status !== 'loaded') return null;
  return forInput ? rows[0] : rows;
}

// Use the same visible element resolution as the sample, including responsive duplicates.
// Real Tab input catches missing tab stops and triggers :focus-visible without scripting focus.
async function resolvePart(page, match, label) {
  const handle = await page.waitForFunction(sample, {matches: [match], forInput: true}, {timeout: 4000});
  const element = handle.asElement();
  if (!element) throw new Incomplete(label + ' ' + (await handle.jsonValue()).error);
  return element;
}

async function interact(page, match, mode, label) {
  const element = await resolvePart(page, match, label);
  if (mode === 'hover') {
    try { await element.hover({timeout: 3000}); }
    catch { throw new Incomplete(label + ' could not receive pointer hover. Check visibility and overlays.'); }
  } else {
    for (let i = 0; i < 100; i++) {
      await page.keyboard.press('Tab');
      if (await element.evaluate(el => document.activeElement === el)) return;
    }
    throw new Incomplete(label + ' was not reached within 100 Tab presses. Check keyboard order or isolate the component.');
  }
}

async function capture(browser, target, {widths, themes, matches, states, board}, side) {
  const samples = {};
  // Isolate every interaction so hover popovers and focus handlers cannot affect the next part.
  const runs = states.flatMap(mode => mode === 'rest' ? [{mode, parts: matches}] : matches.map(match => ({mode, parts: [match]})));
  let server, url;
  try {
    if (/^https?:/i.test(target)) {
      url = new URL(target);
    } else {
      const file = /^file:/i.test(target) ? fileURLToPath(target) : resolve(target);
      if (!/\.html?$/i.test(file)) throw new Incomplete('Use a local development URL or a local HTML file.');
      server = await serveFolder(dirname(file));
      url = new URL('/' + encodeURIComponent(basename(file)), server.origin);
    }
    for (const width of widths) for (const theme of themes) for (const {mode, parts} of runs) {
      const height = width < 768 ? 844 : width <= 1024 ? 768 : width === 1280 ? 720 : 900;
      const view = width + 'x' + height + '/' + theme + (mode === 'rest' ? '' : '/' + mode);
      const context = await browser.newContext({viewport: {width, height}, colorScheme: theme, serviceWorkers: 'block'});
      try {
        await context.route('**/*', route => {
          const req = route.request();
          return new URL(req.url()).origin === url.origin && ['GET', 'HEAD'].includes(req.method()) ? route.continue() : route.abort();
        });
        const page = await context.newPage();
        await page.mouse.move(-1, -1);
        let failedAsset = false;
        const essential = req => ['stylesheet', 'font', 'script'].includes(req.resourceType()) || (board && req.resourceType() === 'image');
        page.on('requestfailed', req => { if (essential(req)) failedAsset = true; });
        page.on('response', res => { if (res.status() >= 400 && essential(res.request())) failedAsset = true; });
        const response = await page.goto(url.href, {waitUntil: 'networkidle', timeout: 15000});
        await page.waitForLoadState('domcontentloaded', {timeout:15000});
        if (!response?.ok() || page.url() !== url.href) throw new Incomplete(side + ' ' + view + ' failed or redirected.');
        if (theme === 'dark') await activateDarkThemeIfDeclared(page);
        if (mode !== 'rest') await interact(page, parts[0], mode, side + ' ' + parts[0].name + '@' + view);
        const rows = await page.waitForFunction(sample, {matches: parts, mode}, {timeout: 4000}).then(handle => handle.jsonValue());
        if (page.url() !== url.href) throw new Incomplete(side + ' ' + view + ' navigated during comparison.');
        for (const {name, state, style, error} of rows) {
          const key = name + '@' + view;
          if (error) throw new Incomplete(side + ' ' + key + ' ' + error);
          // The first declared family may itself be a project-specific name.
          style.fontFamily = createHash('sha256').update(style.fontFamily).digest('hex');
          samples[key] = {state, style};
        }
        if (board) {
          await board.capture(page, view, parts, mode, match => resolvePart(page, match, side + ' ' + match.name + '@' + view));
          if (page.url() !== url.href) throw new Incomplete(side + ' ' + view + ' navigated during capture.');
        }
        if (failedAsset || await page.evaluate(() => [...document.fonts].some(face => face.status === 'error')))
          throw new Incomplete(side + ' ' + view + ' could not load a required asset. Use a self-contained local fixture.');
      } finally { await context.close(); }
    }
    return {schema: 'seenry-components-2', samples};
  } catch (e) {
    if (e instanceof Incomplete) throw e;
    throw new Incomplete(side + ' could not be rendered. Check the local page, assets and running animations.');
  } finally { await server?.close(); }
}

/** Only compare the same roles at the same viewports. A different state explains
 *  different paint, so report that first and request a like-for-like rerun. */
export function compareComponents(before, after) {
  const invalid = new Incomplete('Incomplete or incompatible snapshot. Save a new baseline with the same version, names, widths, themes and states.');
  const keys = Object.keys(after?.samples || {});
  if (!keys.length || after.schema !== 'seenry-components-2' || before?.schema !== after.schema
    || Object.keys(before.samples || {}).length !== keys.length) throw invalid;
  const changes = [];
  for (const key of keys) {
    const a = before.samples[key], b = after.samples[key];
    const diff = group => {
      const fields = Object.keys(b[group]);
      if (Object.keys(a?.[group] || {}).length !== fields.length) throw invalid;
      return fields.flatMap(field => {
        const old = a[group][field], current = b[group][field];
        if (typeof old !== 'string' || /[\u0000-\u001f]/.test(old)) throw invalid;
        if (old === current) return [];
        return [field === 'fontFamily' ? 'fontFamily changed' : field + ' ' + old + ' → ' + current];
      });
    };
    const state = diff('state'), style = diff('style');
    if (state.length) changes.push(key + ' state differs (' + state.join(', ') + '). Check the state before comparing styles.');
    else if (style.length) changes.push(key + ' ' + style.join(', '));
  }
  return changes;
}

async function main() {
  const spec = options(process.argv.slice(2));
  let before;
  if (spec.against && !/^https?:/i.test(spec.against) && /\.json$/i.test(spec.against)) {
    if (spec.board) throw new Incomplete('A board needs a local reference page. Snapshots contain no images.');
    try { before = JSON.parse(await readFile(spec.against, 'utf8')); }
    catch { throw new Incomplete('Could not read the local snapshot JSON.'); }
  }
  const browser = await loadPlaywright(spec.playwright).then(pw => openBrowser(pw)).catch(() => {
    throw new Incomplete('Could not open Chromium. Check Playwright, --playwright and SEENRY_CHROME_PATH.');
  });
  try {
    if (spec.board) {
      try { spec.board = await createBoard(spec.board); }
      catch { throw new Incomplete('Use a new board folder in a writable directory.'); }
    }
    if (spec.against && before === undefined) before = await capture(browser, spec.against, spec, 'Reference');
    const diffs = [], messages = [];
    for (const [index, target] of spec.targets.entries()) {
      const label = spec.targets.length > 1 ? 'View ' + (index + 1) : 'Target';
      const after = await capture(browser, target, spec, label);
      const count = Object.keys(after.samples).length;
      if (spec.save) {
        try { await writeFile(spec.save, JSON.stringify(after, null, 2) + '\n', {flag: 'wx', mode: 0o600}); }
        catch { throw new Incomplete('Could not save. Choose a new JSON filename in a writable directory.'); }
        console.log('Saved ' + count + ' component samples.');
        return;
      }
      const changes = compareComponents(before, after);
      diffs.push(changes);
      if (spec.targets.length > 1) messages.push(label);
      messages.push(...(changes.length ? changes : ['Matched ' + count + ' component samples.']));
    }
    if (spec.board) {
      await spec.board.finish(diffs);
      messages.push('Open index.html in the board folder. Screenshots may contain private data.');
    }
    console.log(messages.join('\n'));
    if (diffs.some(changes => changes.length)) process.exitCode = 1;
  } finally { await browser.close(); }
}

if (runDirectly(import.meta.url)) main().catch(error => {
  // Browser errors can contain private paths, selectors, query strings and markup.
  console.error(error instanceof Incomplete ? error.message : 'Component comparison could not run.');
  process.exitCode = 2;
});
