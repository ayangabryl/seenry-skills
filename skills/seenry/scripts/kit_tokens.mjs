/** The decisions behind the parts in assets/base: colour roles, type, spacing and radius for one product. No files, no
 *  dependencies, so base.mjs, the hosted kit and the tests share one source. */

export const CHOICES = {
  mode: ['app', 'site', 'phone'], theme: ['dark', 'light', 'both'], tone: ['neutral', 'cool', 'warm', 'accent'],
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

const TONES = {neutral: () => [0, 0], cool: () => [0.006, 250], warm: () => [0.006, 75], accent: a => (a.C < 0.02 ? [0, 0] : [0.009, a.H])};
const STATUS = {good: 158, warn: 75, bad: 25, info: 248};

/** Role colours for one theme. Planes sit close together, as they do in finished product interfaces. */
export function palette({theme, accent: typed, tone = 'neutral', surface, primary = 'ink'}) {
  // Without a brand colour the interface stays neutral. A borrowed default accent is how pages start to look alike.
  const given = typed && toHex(parseHex(typed)), dark = theme === 'dark', accent = given || (dark ? '#e8e8e8' : '#2a2a2a'), a = toOklch(accent), [nc, nh] = TONES[tone](a), n = l => oklch(l, nc, nh);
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
    'bg-sunken': dark ? n(0.176) : n(0.971), 'bg-float': dark ? n(0.262) : n(1), 'bg-control': dark ? n(0.285) : n(1), 'bg-field': planes.bg,
    'bg-hover': `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.hover})`, 'bg-active': `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.active})`,
    text, 'text-secondary': solve(dark ? 0.74 : 0.44, nc, nh, backs, 5.2), 'text-tertiary': solve(dark ? 0.6 : 0.6, nc, nh, rest, 4.5),
    'text-disabled': n(dark ? 0.48 : 0.7),
    border: `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.line})`, 'border-strong': `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.strong})`,
    'border-field': n(dark ? 0.385 : 0.845),
    'border-control': solve(dark ? 0.45 : 0.74, nc, nh, [planes.bg, planes.surface, planes.raised], 3), separator: `rgb(${dark ? '255 255 255' : '0 0 0'} / ${alpha.line})`,
  };
  // The main fill keeps the brand's own lightness when a label reads on it. Black words on a strong red, orange or blue
  // look like a warning sign, so a colour that is almost dark enough for white takes that last step.
  const inks = [n(0.195), n(0.16)], label = hex => ['#ffffff', ...inks].find(ink => contrast(ink, hex) >= 4.5) || null;
  let solid = accent, L = a.L;
  if (a.C >= 0.06) for (let l = a.L; l > a.L - 0.08; l -= 0.005) { const step = l === a.L ? solid : oklch(l, a.C, a.H); if (contrast('#ffffff', step) >= 4.5) { solid = step; break; } }
  for (let i = 0; !label(solid) && i < 40; i++) { L -= 0.01; solid = oklch(L, a.C, a.H); }
  // A fill close to the page disappears, except a bright one on white: its own colour and dark label carry it.
  if (contrast(solid, planes.surface) < 1.6 && (dark || a.C < 0.08)) solid = oklch(dark ? 0.62 : 0.5, a.C, a.H);
  const s = toOklch(solid), near = [planes.bg, planes.surface, planes.raised], bright = !dark && s.L > 0.76 && s.C >= 0.08;
  c['accent-solid'] = solid; c['on-accent'] = label(solid) || '#ffffff';
  // Switches, sliders and ticks have no words on them, so they must stand out from the page alone. Yellow or lime darkened
  // until it does turns to mud: those brands use ink for the small marks and links, and keep their colour for the fills.
  const mark = near.every(b => contrast(solid, b) >= 3) ? solid : bright ? n(0.21) : solve(s.L, s.C, s.H, near, 3);
  c['accent-mark'] = mark; c['on-accent-mark'] = contrast('#ffffff', mark) >= contrast(inks[0], mark) ? '#ffffff' : inks[0];
  // Hover moves away from the label colour, so the label only gets easier to read.
  c['accent-solid-hover'] = oklch(clamp(s.L + (c['on-accent'] === '#ffffff' ? -0.035 : 0.035)), s.C, s.H);
  c['accent-subtle'] = oklch(dark ? 0.285 : 0.955, Math.min(a.C, dark ? 0.034 : 0.028), a.H);
  c['accent-border'] = oklch(dark ? 0.42 : 0.84, Math.min(a.C, 0.08), a.H);
  // On dark, a bright brand colour already reads, so links keep its own lightness.
  c['accent-text'] = bright ? text : solve(dark ? Math.min(0.88, Math.max(0.74, s.L)) : 0.52, Math.min(a.C, 0.15), a.H, [...backs, c['accent-subtle']], 4.5);
  c.focus = bright ? n(0.21) : solve(dark ? Math.min(0.88, Math.max(0.68, s.L)) : 0.6, Math.max(Math.min(a.C, 0.16), a.C < 0.02 ? 0 : 0.08), a.H, backs, 3);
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
  // Say what changed, so nobody finds a different brand colour on the page than the one they asked for.
  const notes = [];
  if (given && solid !== given) notes.push(contrast('#ffffff', solid) >= 4.5 && Math.abs(s.L - a.L) <= 0.085 ? `White words need a slightly deeper ${given}, so buttons use ${solid}.` : `${given} would ${label(given) ? 'disappear into the page' : 'be hard to read under a label'} in the ${theme} theme, so buttons use ${solid}.`);
  if (given && Math.abs(toOklch(mark).L - s.L) > 0.05) notes.push(`${solid} is too close to the page for thin marks in the ${theme} theme. Buttons and large fills keep it. Switches, sliders and ticks use ${mark}${bright ? ', and links use the text colour' : ''}.`);
  return {theme, colors: c, planes, backs, rest, near, style, notes};
}

/** Every pair a part can produce, measured. */
export function measurePairs({theme, colors: c, backs, rest, near}) {
  const rows = [], add = (name, fg, list, need) => rows.push({theme, name, need, ratio: Math.min(...list.map(b => contrast(fg, b)))});
  for (const k of ['text', 'text-secondary']) add(k, c[k], backs, 4.5);
  add('text-tertiary', c['text-tertiary'], rest, 4.5);
  add('accent-text', c['accent-text'], [...backs, c['accent-subtle']], 4.5);
  for (const k of Object.keys(STATUS)) add(k, c[k], [...backs, c[`${k}-subtle`]], 4.5);
  add('on-accent', c['on-accent'], [c['accent-solid'], c['accent-solid-hover']], 4.5);
  add('accent-mark', c['accent-mark'], near, 3);
  add('on-accent-mark', c['on-accent-mark'], [c['accent-mark']], 3);
  add('on-primary', c['on-primary'], [c.primary, c['primary-hover']], 4.5);
  add('border-control', c['border-control'], [c.bg, c['bg-surface'], c['bg-raised']], 3);
  add('focus', c.focus, backs, 3);
  return rows.map(r => ({...r, ok: r.ratio >= r.need - 0.005}));
}

// --- everything that is not colour -----------------------------------------------------------------------
const SCALES = {
  app: {'text-xs': '12px', 'text-sm': '13px', 'text-base': '14px', 'text-md': '16px', 'text-lg': '20px', 'text-xl': '28px', 'text-2xl': '40px', 'text-display': 'clamp(32px, 4vw, 48px)', 'text-body': '13px'},
  site: {'text-xs': '13px', 'text-sm': '14px', 'text-base': '16px', 'text-md': '18px', 'text-lg': '22px', 'text-xl': 'clamp(26px, 2.6vw, 34px)', 'text-2xl': 'clamp(32px, 4vw, 52px)', 'text-display': 'clamp(42px, 5.9vw, 80px)', 'text-body': '16px'},
  phone: {'text-xs': '13px', 'text-sm': '15px', 'text-base': '17px', 'text-md': '17px', 'text-lg': '22px', 'text-xl': '28px', 'text-2xl': '44px', 'text-display': 'clamp(44px, 14vw, 60px)', 'text-body': '17px'},
};
const RADII = {tight: [4, 6, 8, 12, '6px'], soft: [6, 8, 12, 16, '8px'], round: [8, 12, 16, 22, '999px']};
const DENSITY = {
  compact: {'control-sm': 24, 'control-md': 28, 'control-lg': 36, row: 36, inset: 12, gap: 8},
  regular: {'control-sm': 28, 'control-md': 32, 'control-lg': 40, row: 44, inset: 16, gap: 12},
  roomy: {'control-sm': 32, 'control-md': 36, 'control-lg': 44, row: 52, inset: 20, gap: 16},
};

export function scaleTokens({mode = 'app', radius = 'soft', density = 'regular', font = 'Inter'}) {
  const r = RADII[radius], d = {...DENSITY[density], icon: 16, tick: 16, switch: 20, 'tile-md': 32};
  if (mode === 'site') { d['control-md'] += 8; d['control-lg'] += 8; }
  // A thumb needs 44px, whatever the density.
  if (mode === 'phone') { Object.assign(d, {icon: 20, tick: 22, switch: 28, 'tile-md': 40}); d['control-sm'] = 36; d['control-md'] = Math.max(44, d['control-md'] + 12); d['control-lg'] = 52; d.row += 12; d.inset = Math.max(16, d.inset); }
  const px = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v + 'px']));
  return {
    'font-sans': `"${font} Variable", "${font}", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`,
    'font-mono': 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    // One line in a button or a chip. An even number of whole pixels keeps capitals centred in every family.
    ...SCALES[mode], 'line-label': 'round(up, 1.4em, 2px)', 'weight-regular': 400, 'weight-medium': 500,
    'space-1': '4px', 'space-2': '8px', 'space-3': '12px', 'space-4': '16px', 'space-5': '24px', 'space-6': '32px', 'space-7': '48px', 'space-8': '64px', 'space-9': '96px', 'space-10': '128px',
    'radius-xs': '4px', 'radius-sm': r[0] + 'px', 'radius-md': r[1] + 'px', 'radius-lg': r[2] + 'px', 'radius-xl': r[3] + 'px', 'radius-full': '999px', 'radius-control': r[4],
    ...px, 'rail-width': '232px', 'content-max': mode === 'site' ? '1200px' : '1360px', gutter: mode === 'phone' ? '16px' : 'clamp(16px, 3vw, 32px)',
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
  // A product shown inside a public page keeps product sizes, and a phone screen keeps phone sizes.
  const sized = (selector, mode) => `${selector} {\n${block(Object.fromEntries(Object.entries(scaleTokens({...options, mode})).filter(([k]) => /^(text|control|gutter|content|row|inset|icon|tick|switch|tile)/.test(k))))}\n}\n`;
  if (options.mode === 'site') css += sized('.frame, .piece, [data-scale="app"]', 'app') + sized('.phone, [data-scale="phone"]', 'phone');
  if (theme === 'both') css += `@media (prefers-color-scheme: dark) {\n${set(auto, dark, '  ')}${set(auto + ' [data-invert]', light, '  ')}}\n`;
  // data-theme fixes the theme of a page or a section. data-invert flips one element against whatever surrounds it.
  css += set(`[data-theme="${other.theme}"], [data-invert], [data-theme="${first.theme}"] [data-invert]`, other) + set(`[data-theme="${first.theme}"], [data-theme="${other.theme}"] [data-invert]`, first);
  css += `:where([data-invert], body [data-theme]:not(.app, .frame, .phone)) > * {\n${block(through())}\n}\n`;
  const made = theme === 'both' ? [light, dark] : [first];
  return {css, pairs: [light, dark].flatMap(measurePairs), made, notes: made.flatMap(p => p.notes)};
}

/** An inverted or themed section can stand on any deep or pale colour, so what sits in it lets that colour through instead of
 *  bringing its own grey. Shares of the section's text colour. */
export const THROUGH = {'bg-surface': 5, 'bg-raised': 9, 'bg-control': 10, 'bg-field': 6, 'text-secondary': 80, 'text-tertiary': 71, 'border-field': 24};
const through = () => ({
  ...Object.fromEntries(Object.entries(THROUGH).map(([k, share]) => [`color-${k}`, `color-mix(in srgb, var(--color-text) ${share}%, transparent)`])),
  ...Object.fromEntries([...Object.keys(STATUS).map(k => [k, k]), ['accent', 'accent-text']].map(([k, from]) => [`color-${k}-subtle`, `color-mix(in srgb, var(--color-${from}) 14%, transparent)`])),
});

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
  return {css, pairs: made.flatMap(measurePairs), made, notes: made.flatMap(p => p.notes)};
}

/** The finished stylesheet: the shipped parts with this product's tokens in place of the defaults. */
export function kitCss(parts, options) {
  const made = tokensCss(options);
  return {...made, css: parts.replace(/\/\* tokens:start \*\/[\s\S]*?\/\* tokens:end \*\//, () => `/* tokens:start */\n${made.css.trimEnd()}\n/* tokens:end */`)};
}

/** Keep only the icons a page uses. */
export function pickIcons(sprite, names) {
  if (!names) return sprite;
  const keep = names.split(',').map(s => s.trim()).filter(Boolean), have = new Map([...sprite.matchAll(/<symbol id="i-([\w-]+)"[\s\S]*?<\/symbol>/g)].map(m => [m[1], m[0]]));
  const missing = keep.filter(k => !have.has(k));
  if (missing.length) throw new TypeError(`No icon named ${missing.join(', ')}. Leave it out here and fetch it with seenry-assets: python3 scripts/assets.py icon lucide:${missing[0]} --out <folder>. In the kit: ${[...have.keys()].join(', ')}`);
  return sprite.replace(/(const sprite = `<svg[^>]*>)[\s\S]*(<\/svg>`)/, (_, open, close) => `${open}\n${keep.map(k => have.get(k)).join('\n')}\n${close}`);
}
