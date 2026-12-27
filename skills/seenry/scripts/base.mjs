#!/usr/bin/env node
/** Write a finished starting kit: tokens, ordinary parts and working moves, tuned to this product.
 *
 *  node base.mjs --out src/base --accent "#1f7a5c" --theme dark --mode app
 *  node base.mjs --format shadcn --accent "#1f7a5c" --theme both        # variables for an existing shadcn/Tailwind project
 *  node base.mjs --marks "Northgate Dairy" "Lume" --out public/marks    # company marks as SVG files
 *  node base.mjs --people "Ada Osei" "Tomas Lind" --out public/people   # illustrated portraits as SVG files
 *
 *  --accent   the product's own colour; without one the interface stays neutral
 *  --mode     app (12-28px type, 32px controls) | site (13-80px type, 40px controls)
 *  --theme    dark | light | both
 *  --tone     neutral | cool | warm | accent      the tint of the greys
 *  --radius   tight | soft | round                round uses pill controls
 *  --surface  tonal | line | open                 how a card separates from the page
 *  --density  compact | regular | roomy
 *  --primary  ink | accent                        what fills the one main button
 *  --font     "Inter"                             one family; load its real file (see the printed note)
 *  --icons    house,search,bell                   keep only these icons in icons.js (default: all)
 *
 *  Use it for a new product or a standalone page. In an existing project its own components and tokens win; take the
 *  variables with --format shadcn or --format tokens, or copy a single part. Every colour pair is measured and the
 *  command fails if one misses its contrast target. Node 18+, no dependencies. */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KIT = join(HERE, '../assets/base');

export const CHOICES = {
  mode: ['app', 'site'], theme: ['dark', 'light', 'both'], tone: ['neutral', 'cool', 'warm', 'accent'],
  radius: ['tight', 'soft', 'round'], surface: ['tonal', 'line', 'open'], density: ['compact', 'regular', 'roomy'],
  primary: ['ink', 'accent'], format: ['css', 'tokens', 'shadcn'],
};

// --- colour ----------------------------------------------------------------------------------------------
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = c => Math.min(1, Math.max(0, c));

export function parseHex(value) {
  let v = String(value).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(v)) v = [...v].map(c => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(v)) throw new TypeError(`Not a hex colour: ${value}`);
  return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
}
const toHex = rgb => '#' + rgb.map(c => Math.round(clamp(c) * 255).toString(16).padStart(2, '0')).join('');

export function toOklch(hex) {
  const [r, g, b] = parseHex(hex).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, C: Math.hypot(a, bb), H: (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360};
}
function linearRgb(L, C, H) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** OKLCH to hex, reducing chroma until the colour fits sRGB. */
export function oklch(L, C, H) {
  const fits = c => linearRgb(L, c, H).every(v => v >= -1e-4 && v <= 1 + 1e-4);
  let c = C;
  if (!fits(c)) { let lo = 0, hi = C; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } c = lo; }
  return toHex(linearRgb(L, c, H).map(v => gam(Math.max(0, v))));
}
const lum = hex => { const [r, g, b] = parseHex(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const over = (top, alpha, under) => { const a = parseHex(top), b = parseHex(under); return toHex(a.map((c, i) => c * alpha + b[i] * (1 - alpha))); };

/** Move lightness away from the backgrounds until the colour reads at `ratio` on every one of them. */
function solve(L, C, H, backs, ratio) {
  const dark = backs.reduce((n, b) => n + lum(b), 0) / backs.length < 0.18;
  for (let l = L; l >= 0 && l <= 1; l += dark ? 0.005 : -0.005) {
    const hex = oklch(l, C, H);
    if (backs.every(b => contrast(hex, b) >= ratio)) return hex;
  }
  return dark ? '#ffffff' : '#000000';
}

const TONES = {neutral: () => [0, 0], cool: () => [0.007, 265], warm: () => [0.006, 75], accent: a => (a.C < 0.02 ? [0, 0] : [0.009, a.H])};
const STATUS = {good: 158, warn: 75, bad: 25, info: 248};

/** Role colours for one theme. Planes sit close together, as they do in finished product interfaces. */
export function palette({theme, accent: given, tone = 'neutral', surface, primary = 'ink'}) {
  // Without a brand colour the interface stays neutral. A borrowed default accent is how pages start to look alike.
  const dark = theme === 'dark', accent = given || (dark ? '#e8e8e8' : '#2a2a2a'), a = toOklch(accent), [nc, nh] = TONES[tone](a), n = l => oklch(l, nc, nh);
  const style = surface || (dark ? 'tonal' : 'line');
  const planes = dark
    ? {rail: n(0.176), bg: n(0.205), surface: style === 'tonal' ? n(0.24) : n(0.205), raised: n(0.272)}
    : {rail: n(0.971), bg: n(1), surface: style === 'tonal' ? n(0.976) : n(1), raised: style === 'tonal' ? n(1) : n(0.966)};
  const ink = dark ? '#ffffff' : '#000000', alpha = dark ? {hover: 0.05, active: 0.085, line: 0.085, strong: 0.16} : {hover: 0.04, active: 0.065, line: 0.09, strong: 0.16};
  // Resting planes and hover carry every text role. Active rows carry text and secondary text only.
  const rest = [planes.rail, planes.bg, planes.surface, planes.raised, over(ink, alpha.hover, planes.surface), over(ink, alpha.hover, planes.bg)];
  const backs = [...rest, over(ink, alpha.active, planes.bg), over(ink, alpha.active, planes.rail), over(ink, alpha.active, planes.surface)];
  const text = n(dark ? 0.968 : 0.195);
  const c = {
    'bg-rail': planes.rail, bg: planes.bg, 'bg-surface': planes.surface, 'bg-raised': planes.raised,
    'bg-sunken': dark ? n(0.176) : n(0.971), 'bg-float': dark ? n(0.262) : n(1), 'bg-control': dark ? n(0.285) : n(1),
    'bg-hover': `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.hover})`, 'bg-active': `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.active})`,
    text, 'text-secondary': solve(dark ? 0.74 : 0.44, nc, nh, backs, 5.2), 'text-tertiary': solve(dark ? 0.6 : 0.6, nc, nh, rest, 4.5),
    'text-disabled': n(dark ? 0.48 : 0.7),
    border: `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.line})`, 'border-strong': `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.strong})`,
    'border-field': n(dark ? 0.385 : 0.845),
    'border-control': solve(dark ? 0.45 : 0.74, nc, nh, [planes.bg, planes.surface, planes.raised], 3), separator: `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.line})`,
  };
  // The main fill keeps the brand's own lightness when a label reads on it.
  const label = hex => (contrast('#ffffff', hex) >= 4.5 ? '#ffffff' : contrast(n(0.16), hex) >= 4.5 ? n(0.16) : null);
  let solid = accent.toLowerCase(), L = a.L;
  for (let i = 0; !label(solid) && i < 40; i++) { L -= 0.01; solid = oklch(L, a.C, a.H); }
  if (contrast(solid, planes.surface) < 1.6) solid = oklch(dark ? 0.62 : 0.5, a.C, a.H);
  const s = toOklch(solid);
  c['accent-solid'] = solid; c['on-accent'] = label(solid) || '#ffffff';
  // Hover moves away from the label colour, so the label only gets easier to read.
  c['accent-solid-hover'] = oklch(clamp(s.L + (c['on-accent'] === '#ffffff' ? -0.035 : 0.035)), s.C, s.H);
  c['accent-subtle'] = oklch(dark ? 0.285 : 0.955, Math.min(a.C, dark ? 0.034 : 0.028), a.H);
  c['accent-border'] = oklch(dark ? 0.42 : 0.84, Math.min(a.C, 0.08), a.H);
  c['accent-text'] = solve(dark ? 0.74 : 0.52, Math.min(a.C, 0.15), a.H, [...backs, c['accent-subtle']], 4.5);
  c.focus = solve(dark ? 0.68 : 0.6, Math.max(Math.min(a.C, 0.16), a.C < 0.02 ? 0 : 0.08), a.H, backs, 3);
  c.primary = primary === 'accent' ? solid : (dark ? n(0.965) : n(0.21));
  c['primary-hover'] = primary === 'accent' ? c['accent-solid-hover'] : (dark ? n(0.89) : n(0.32));
  c['on-primary'] = primary === 'accent' ? c['on-accent'] : (dark ? n(0.195) : '#ffffff');
  for (const [name, hue] of Object.entries(STATUS)) {
    c[`${name}-subtle`] = oklch(dark ? 0.285 : 0.955, 0.03, hue);
    c[name] = solve(dark ? 0.75 : 0.5, 0.115, hue, [...backs, c[`${name}-subtle`]], 4.5);
    c[`${name}-solid`] = oklch(dark ? 0.7 : 0.62, 0.16, hue);
  }
  // Series colours: the brand first, then hues at least 40 degrees apart at one lightness, so none shouts.
  const hues = [a.C < 0.03 ? 250 : a.H];
  for (const h of [62, 158, 248, 285, 345, 200, 25, 110]) if (hues.length < 6 && hues.every(x => Math.min(Math.abs(x - h), 360 - Math.abs(x - h)) >= 38)) hues.push(h);
  for (const h of [300, 130, 225, 45, 180, 330]) if (hues.length < 6 && hues.every(x => Math.min(Math.abs(x - h), 360 - Math.abs(x - h)) >= 26)) hues.push(h);
  hues.forEach((h, i) => { c[`data-${i + 1}`] = oklch(dark ? 0.71 : 0.62, 0.135, h); });
  return {theme, colors: c, planes, backs, rest, style};
}

/** Every pair a part can produce, measured. */
export function measurePairs({theme, colors: c, backs, rest}) {
  const rows = [], add = (name, fg, list, need) => rows.push({theme, name, need, ratio: Math.min(...list.map(b => contrast(fg, b)))});
  for (const k of ['text', 'text-secondary']) add(k, c[k], backs, 4.5);
  add('text-tertiary', c['text-tertiary'], rest, 4.5);
  add('accent-text', c['accent-text'], [...backs, c['accent-subtle']], 4.5);
  for (const k of Object.keys(STATUS)) add(k, c[k], [...backs, c[`${k}-subtle`]], 4.5);
  add('on-accent', c['on-accent'], [c['accent-solid'], c['accent-solid-hover']], 4.5);
  add('on-primary', c['on-primary'], [c.primary, c['primary-hover']], 4.5);
  add('border-control', c['border-control'], [c.bg, c['bg-surface'], c['bg-raised']], 3);
  add('focus', c.focus, backs, 3);
  return rows.map(r => ({...r, ok: r.ratio >= r.need - 0.005}));
}

// --- everything that is not colour -----------------------------------------------------------------------
const SCALES = {
  app: {'text-xs': '12px', 'text-sm': '13px', 'text-base': '14px', 'text-md': '16px', 'text-lg': '20px', 'text-xl': '28px', 'text-2xl': '40px', 'text-display': 'clamp(32px, 4vw, 48px)', 'text-body': '13px'},
  site: {'text-xs': '13px', 'text-sm': '14px', 'text-base': '16px', 'text-md': '18px', 'text-lg': '22px', 'text-xl': 'clamp(26px, 2.6vw, 34px)', 'text-2xl': 'clamp(32px, 4vw, 52px)', 'text-display': 'clamp(42px, 5.9vw, 80px)', 'text-body': '16px'},
};
const RADII = {tight: [4, 6, 8, 12, '6px'], soft: [6, 8, 12, 16, '8px'], round: [8, 12, 16, 22, '999px']};
const DENSITY = {
  compact: {'control-sm': 24, 'control-md': 28, 'control-lg': 36, row: 36, inset: 12, gap: 8},
  regular: {'control-sm': 28, 'control-md': 32, 'control-lg': 40, row: 44, inset: 16, gap: 12},
  roomy: {'control-sm': 32, 'control-md': 36, 'control-lg': 44, row: 52, inset: 20, gap: 16},
};

export function scaleTokens({mode = 'app', radius = 'soft', density = 'regular', font = 'Inter'}) {
  const r = RADII[radius], d = {...DENSITY[density]};
  if (mode === 'site') { d['control-md'] += 8; d['control-lg'] += 8; }
  const px = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v + 'px']));
  return {
    'font-sans': `"${font} Variable", "${font}", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`,
    'font-mono': 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    ...SCALES[mode], 'weight-regular': 400, 'weight-medium': 500,
    'space-1': '4px', 'space-2': '8px', 'space-3': '12px', 'space-4': '16px', 'space-5': '24px', 'space-6': '32px', 'space-7': '48px', 'space-8': '64px', 'space-9': '96px', 'space-10': '128px',
    'radius-xs': '4px', 'radius-sm': r[0] + 'px', 'radius-md': r[1] + 'px', 'radius-lg': r[2] + 'px', 'radius-xl': r[3] + 'px', 'radius-full': '999px', 'radius-control': r[4],
    ...px, 'rail-width': '232px', 'content-max': mode === 'site' ? '1200px' : '1360px', gutter: 'clamp(16px, 3vw, 32px)',
    'ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)', 'ease-move': 'cubic-bezier(0.4, 0, 0.2, 1)', 'ease-fade': 'cubic-bezier(0.2, 0, 0.2, 1)',
    'dur-1': '120ms', 'dur-2': '180ms', 'dur-3': '240ms', 'dur-sheet': '320ms', 'dur-4': '480ms',
  };
}
const elevation = dark => ({
  ring: 'inset 0 0 0 1px var(--color-border)',
  'shadow-control': dark ? 'inset 0 1px 0 rgb(255 255 255 / 0.05)' : '0 0 0 1px rgb(0 0 0 / 0.1), 0 1px 2px rgb(0 0 0 / 0.05)',
  'shadow-float': dark ? '0 0 0 1px rgb(255 255 255 / 0.1), 0 4px 12px rgb(0 0 0 / 0.28), 0 18px 44px rgb(0 0 0 / 0.4)' : '0 0 0 1px rgb(0 0 0 / 0.07), 0 4px 12px rgb(0 0 0 / 0.05), 0 18px 44px rgb(0 0 0 / 0.12)',
  scrim: dark ? 'rgb(0 0 0 / 0.56)' : 'rgb(0 0 0 / 0.32)',
});
const block = (vars, pad = '  ') => Object.entries(vars).map(([k, v]) => `${pad}--${k}: ${v};`).join('\n');
const colorVars = p => ({...Object.fromEntries(Object.entries(p.colors).map(([k, v]) => [`color-${k}`, v])), ...elevation(p.theme === 'dark'), 'card-ring': p.style === 'line' ? 'var(--ring)' : 'none', 'card-inset': p.style === 'open' ? '0px' : 'var(--inset)', 'card-gap': p.style === 'open' ? '32px' : 'var(--gap)', 'card-pull': p.style === 'open' ? -1 : 0});

export function tokensCss(options) {
  const theme = options.theme || 'dark', light = palette({...options, theme: 'light'}), dark = palette({...options, theme: 'dark'}), [first, other] = theme === 'dark' ? [dark, light] : [light, dark];
  const auto = ':root:not([data-theme="light"])', set = (selector, p, pad = '') => `${pad}${selector} {\n${pad}  color-scheme: ${p.theme};\n${block(colorVars(p), pad + '  ')}\n${pad}}\n`;
  let css = `:root {\n  color-scheme: ${theme === 'both' ? 'light dark' : theme};\n${block(scaleTokens(options))}\n${block(colorVars(first))}\n}\n`;
  // A product shown inside a public page keeps product sizes.
  if (options.mode === 'site') css += `.frame, [data-scale="app"] {\n${block(Object.fromEntries(Object.entries(scaleTokens({...options, mode: 'app'})).filter(([k]) => /^(text|control|gutter|content)/.test(k))))}\n}\n`;
  if (theme === 'both') css += `@media (prefers-color-scheme: dark) {\n${set(auto, dark, '  ')}${set(auto + ' [data-invert]', light, '  ')}}\n`;
  // data-theme fixes the theme of a page or a section. data-invert flips one element against whatever surrounds it.
  css += set(`[data-theme="${other.theme}"], [data-invert], [data-theme="${first.theme}"] [data-invert]`, other) + set(`[data-theme="${first.theme}"], [data-theme="${other.theme}"] [data-invert]`, first);
  return {css, pairs: [light, dark].flatMap(measurePairs), made: theme === 'both' ? [light, dark] : [first]};
}

/** The same decisions under shadcn/ui names, so its components pick them up unchanged. */
export function shadcnCss(options) {
  const map = c => ({
    background: c.bg, foreground: c.text, card: c['bg-surface'], 'card-foreground': c.text, popover: c['bg-float'], 'popover-foreground': c.text,
    primary: c.primary, 'primary-foreground': c['on-primary'], secondary: c['bg-raised'], 'secondary-foreground': c.text, muted: c['bg-raised'], 'muted-foreground': c['text-secondary'],
    accent: c['bg-active'], 'accent-foreground': c.text, destructive: c['bad-solid'], border: c.border, input: c['border-field'], ring: c.focus,
    'chart-1': c['data-1'], 'chart-2': c['data-2'], 'chart-3': c['data-3'], 'chart-4': c['data-4'], 'chart-5': c['data-5'],
    sidebar: c['bg-rail'], 'sidebar-foreground': c['text-secondary'], 'sidebar-primary': c.primary, 'sidebar-primary-foreground': c['on-primary'], 'sidebar-accent': c['bg-active'], 'sidebar-accent-foreground': c.text, 'sidebar-border': c.border, 'sidebar-ring': c.focus,
  });
  const themes = options.theme === 'both' ? ['light', 'dark'] : [options.theme || 'dark'], made = themes.map(theme => palette({...options, theme}));
  const scale = scaleTokens(options), radius = `  --radius: ${scale['radius-md']};`;
  let css = `:root {\n${radius}\n${block(map(made[0].colors))}\n}\n`;
  if (made[1]) css += `.dark {\n${block(map(made[1].colors))}\n}\n`;
  css += `\n/* Tailwind v4: one type scale, two weights. Use text-xs to text-3xl and font-normal or font-medium only. */\n@theme inline {\n${block({'text-xs': scale['text-xs'], 'text-sm': scale['text-sm'], 'text-base': scale['text-base'], 'text-lg': scale['text-md'], 'text-xl': scale['text-lg'], 'text-3xl': scale['text-xl'], 'font-sans': scale['font-sans']})}\n}\n`;
  return {css, pairs: made.flatMap(measurePairs), made};
}

function readArgs(argv) {
  const o = {names: []}; let list = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--marks' || a === '--people') { list = a.slice(2); o.list = list; continue; }
    if (a.startsWith('--')) {
      const k = a.slice(2), v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) throw new TypeError(`Expected a value after ${a}`);
      if (CHOICES[k] && !CHOICES[k].includes(v)) throw new TypeError(`${a} takes ${CHOICES[k].join(', ')}`);
      if (!CHOICES[k] && !['out', 'accent', 'font', 'icons'].includes(k)) throw new TypeError(`Unknown option ${a}`);
      o[k] = v; i++; continue;
    }
    if (list) o.names.push(a); else throw new TypeError(`Unexpected argument ${a}`);
  }
  return o;
}
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mark';

/** Keep only the icons a page uses. */
export function pickIcons(sprite, names) {
  if (!names) return sprite;
  const keep = names.split(',').map(s => s.trim()).filter(Boolean), have = new Map([...sprite.matchAll(/<symbol id="i-([\w-]+)"[\s\S]*?<\/symbol>/g)].map(m => [m[1], m[0]]));
  const missing = keep.filter(k => !have.has(k));
  if (missing.length) throw new TypeError(`No icon named ${missing.join(', ')}. Available: ${[...have.keys()].join(', ')}`);
  return sprite.replace(/(const sprite = `<svg[^>]*>)[\s\S]*(<\/svg>`)/, (_, open, close) => `${open}\n${keep.map(k => have.get(k)).join('\n')}\n${close}`);
}

async function main(argv) {
  if (!argv.length || argv.includes('--help')) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, '').trim()); return 0; }
  const o = readArgs(argv);
  if (o.list) {
    if (!o.names.length || !o.out) throw new TypeError(`Give names and --out, for example: --${o.list} "Northgate Dairy" --out public/marks`);
    await import(pathToFileURL(join(KIT, 'marks.js')).href);
    const art = globalThis.marks;
    mkdirSync(resolve(o.out), {recursive: true});
    for (const name of o.names) { const file = join(resolve(o.out), slug(name) + '.svg'); writeFileSync(file, (o.list === 'people' ? art.person(name) : art.mark(name)) + '\n'); console.log(file); }
    return 0;
  }
  const options = {mode: 'app', theme: 'dark', font: 'Inter', ...o};
  const made = options.format === 'shadcn' ? shadcnCss(options) : tokensCss(options);
  const failed = made.pairs.filter(p => !p.ok);
  if (options.format === 'shadcn' || options.format === 'tokens') {
    if (o.out) { mkdirSync(dirname(resolve(o.out)), {recursive: true}); writeFileSync(resolve(o.out), made.css); console.error(`Wrote ${resolve(o.out)}`); } else console.log(made.css);
  } else {
    if (!o.out) throw new TypeError('Add --out <folder> for base.css, base.js, marks.js and icons.js');
    const dir = resolve(o.out), parts = readFileSync(join(KIT, 'base.css'), 'utf8').replace(/\/\* tokens:start \*\/[\s\S]*?\/\* tokens:end \*\//, `/* tokens:start */\n${made.css.trimEnd()}\n/* tokens:end */`);
    mkdirSync(dir, {recursive: true});
    const files = {'base.css': parts, 'base.js': readFileSync(join(KIT, 'base.js'), 'utf8'), 'marks.js': readFileSync(join(KIT, 'marks.js'), 'utf8'), 'icons.js': pickIcons(readFileSync(join(KIT, 'icons.js'), 'utf8'), o.icons)};
    const kept = Object.keys(files).filter(f => existsSync(join(dir, f)));
    if (kept.length) throw new Error(`${dir} already has ${kept.join(', ')}. Choose another folder, or remove them to start again.`);
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    console.log(`Wrote ${Object.keys(files).join(', ')} to ${dir}`);
    if (!o.accent) console.log('No --accent given, so the interface is neutral. Pass the product\'s own colour for selection, links and the first chart series.');
    console.log(`Markup for every part: ${join(HERE, '../references/base.md')}`);
    console.log(`Font: node ${join(HERE, '../../seenry-identity/scripts/identity.mjs')} fetch "${options.font}" --variable --out ${join(dir, 'fonts')} writes the real font. Load its fonts.css before base.css.`);
  }
  console.error(`${made.pairs.length - failed.length} of ${made.pairs.length} colour pairs meet their contrast target${failed.length ? ': ' + failed.map(f => `${f.theme} ${f.name} ${f.ratio.toFixed(2)} (needs ${f.need})`).join(', ') : ''}.`);
  return failed.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(e => { console.error(e.message); process.exitCode = 2; });
}
