// The parts ship as a finished set, so what the files promise each other is tested: tokens, class names, icons and moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), suite = join(root, 'skills/seenry');
const kit = name => readFileSync(join(suite, 'assets/base', name), 'utf8').replaceAll('\r\n', '\n');
const load = path => import(pathToFileURL(join(root, path)).href);
const {CHOICES, contrast, pickIcons, shadcnCss, tokensCss} = await load('skills/seenry/scripts/base.mjs');
const {isKitLine, withoutKit} = await load('skills/seenry/scripts/kit_lines.mjs');
const css = kit('base.css'), js = kit('base.js'), parts = kit('parts.html'), icons = kit('icons.js');
const guide = readFileSync(join(suite, 'references/base.md'), 'utf8').replaceAll('\r\n', '\n');
const moments = readFileSync(join(suite, 'references/moments.md'), 'utf8');
const run = (args, cwd = root) => spawnSync(process.execPath, [join(suite, 'scripts/base.mjs'), ...args], {cwd, encoding: 'utf8'});

test('the shipped stylesheet already holds the default tokens', () => {
  const held = css.match(/\/\* tokens:start \*\/\n([\s\S]*?)\n\/\* tokens:end \*\//)[1];
  assert.equal(held, tokensCss({mode: 'app', theme: 'dark', font: 'Inter'}).css.trimEnd());
});

test('every setting keeps every colour pair readable, for brand colours that usually break', () => {
  const accents = [undefined, '#ffe600', '#00ff66', '#0000ff', '#ff0000', '#111111', '#ffffff', '#7a2e3a', '#c2552d', '#0f7b5f', '#8b8b8b'];
  let checked = 0;
  for (const accent of accents) for (const tone of CHOICES.tone) for (const surface of CHOICES.surface) for (const primary of CHOICES.primary) {
    const {pairs} = tokensCss({accent, tone, surface, primary, theme: 'both'});
    for (const pair of pairs) { checked++; assert.ok(pair.ok, `${accent} ${tone} ${surface} ${primary}: ${pair.theme} ${pair.name} ${pair.ratio}`); }
  }
  assert.ok(checked > 5000);
});

test('an accent works with or without the hash, short or long', () => {
  for (const [typed, full] of [['7a2e3a', '#7a2e3a'], ['#7A2E3A', '#7a2e3a'], ['036', '#003366']]) assert.match(tokensCss({accent: typed, theme: 'light'}).css, new RegExp(`--color-accent-solid: ${full};`), typed);
});

test('without a brand colour the interface stays neutral', () => {
  const {css: text} = tokensCss({theme: 'both'});
  for (const [, hex] of text.matchAll(/--color-accent-solid: (#[0-9a-f]{6})/g)) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    assert.ok(Math.max(...c) - Math.min(...c) <= 2, hex);
  }
  assert.ok(contrast('#ffffff', '#000000') > 20.9);
});

test('one type scale: eight sizes or fewer, two weights, and no typed size in the parts', () => {
  const tokens = tokensCss({mode: 'app', theme: 'dark'}).css;
  const sizes = new Set([...tokens.matchAll(/--text-[\w-]+: ([^;]+);/g)].map(m => m[1]));
  assert.ok(sizes.size <= 8, [...sizes].join(', '));
  assert.deepEqual([...new Set([...tokens.matchAll(/--weight-[\w-]+: (\d+)/g)].map(m => m[1]))], ['400', '500']);
  const body = css.replace(/\/\* tokens:start \*\/[\s\S]*?\/\* tokens:end \*\//, '');
  const typed = [...body.matchAll(/font-size:\s*([^;}]+)/g)].map(m => m[1].trim()).filter(v => /\d(px|rem)/.test(v) && v !== '16px'); // 16px stops iOS zooming into a field
  assert.deepEqual(typed, []);
  assert.doesNotMatch(body, /#[0-9a-f]{6}\b/i, 'parts take colour from tokens');
});

test('each mode brings one scale of its own, and a site carries the product sizes for what it frames', () => {
  const read = (mode, options = {}) => tokensCss({mode, theme: 'dark', ...options}).css, px = (text, name) => Number(text.match(new RegExp(`--${name}: (\\d+)px`))?.[1]);
  const phone = read('phone'), app = read('app'), site = read('site');
  assert.deepEqual(['text-base', 'text-sm', 'text-xs', 'control-lg'].map(name => px(phone, name)), [17, 15, 13, 52]);
  for (const density of CHOICES.density) { const held = read('phone', {density}); assert.ok(px(held, 'control-md') >= 44, density); assert.ok(px(held, 'inset') >= 16, density); }
  for (const held of [phone, app]) assert.doesNotMatch(held, /\[data-scale/);
  assert.match(site, /\.frame, \.piece, \[data-scale="app"\] \{[^}]*--text-base: 14px/); assert.match(site, /\.phone, \[data-scale="phone"\] \{[^}]*--text-base: 17px/);
});

test('a bright brand colour keeps its fills, while thin marks and links stay readable', () => {
  for (const accent of ['#ffe600', '#00ff66', '#c6f135']) {
    const {css: text, notes, pairs} = tokensCss({accent, theme: 'light'}), of = name => text.match(new RegExp(`--color-${name}: (#[0-9a-f]{6})`))[1];
    assert.equal(of('accent-solid'), accent); assert.ok(contrast(of('accent-mark'), of('bg')) >= 3); assert.ok(contrast(of('accent-text'), of('bg')) >= 4.5);
    assert.ok(pairs.every(p => p.ok)); assert.match(notes.join(), new RegExp(`^${accent} is too close to the page`));
  }
  assert.deepEqual(tokensCss({accent: '#0f7b5f', theme: 'both'}).notes, []);
});

test('a strong brand colour carries white words, moved by no more than the eye forgives', async () => {
  const {toOklch} = await load('skills/seenry/scripts/kit_tokens.mjs');
  for (const accent of ['#d9480f', '#fc4c02', '#ef4444', '#ec4899', '#3b82f6', '#8b5cf6', '#d1604b']) {
    const {css: text, notes} = tokensCss({accent, theme: 'light'}), of = name => text.match(new RegExp(`--color-${name}: (#[0-9a-f]{6})`))[1];
    assert.equal(of('on-accent'), '#ffffff', accent); assert.ok(contrast('#ffffff', of('accent-solid')) >= 4.5, accent);
    assert.ok(toOklch(accent).L - toOklch(of('accent-solid')).L <= 0.081, accent); assert.match(notes.join(), /^White words need a slightly deeper/);
  }
  // Further than that and it is another brand. Dark words on emerald, sky or amber are the better answer.
  for (const accent of ['#10b981', '#0ea5e9', '#f59e0b', '#f97316']) assert.match(tokensCss({accent, theme: 'light'}).css, new RegExp(`--color-accent-solid: ${accent};\\n  --color-on-accent: #1`), accent);
});

test('quiet text in an inverted section reads on any deep or pale colour', async () => {
  const {THROUGH, oklch, parseHex} = await load('skills/seenry/scripts/kit_tokens.mjs');
  const mix = (top, share, under) => { const a = parseHex(top), b = parseHex(under); return '#' + a.map((c, i) => Math.round((c * share + b[i] * (1 - share)) * 255).toString(16).padStart(2, '0')).join(''); };
  let checked = 0;
  for (const [ink, lights, chroma] of [['#f4f4f4', [0.18, 0.28, 0.36], 0.09], ['#151515', [0.82, 0.9, 1], 0.14]]) for (const L of lights) for (let hue = 0; hue < 360; hue += 20) {
    const ground = oklch(L, chroma, hue);
    for (const plane of [ground, mix(ink, THROUGH['bg-surface'] / 100, ground)]) for (const role of ['text-secondary', 'text-tertiary']) { checked++; assert.ok(contrast(mix(ink, THROUGH[role] / 100, plane), plane) >= 4.5, `${role} on ${plane}: ${contrast(mix(ink, THROUGH[role] / 100, plane), plane).toFixed(2)}`); }
  }
  assert.ok(checked > 400);
  assert.match(css, /:where\(\[data-invert\], body \[data-theme\]:not\(\.app, \.frame, \.phone\)\) > \* \{/);
});

test('every variable a part reads is defined somewhere', () => {
  const defined = new Set([...css.matchAll(/--([\w-]+)\s*:/g), ...js.matchAll(/setProperty\('--([\w-]+)'/g), ...parts.matchAll(/--([\w-]+)\s*:/g)].map(m => m[1]));
  const read = [...css.matchAll(/var\(--([\w-]+)(\s*,)?/g), ...js.matchAll(/var\(--([\w-]+)(\s*,)?/g)];
  assert.deepEqual([...new Set(read.filter(m => !m[2] && !defined.has(m[1]) && !/^color-data-$/.test(m[1])).map(m => m[1]))], []);
});

test('the guide names only classes, icons and moves that exist', () => {
  const classes = new Set([...css.matchAll(/\.([a-z][\w-]*)/g)].map(m => m[1])), symbols = new Set([...icons.matchAll(/<symbol id="i-([\w-]+)"/g)].map(m => m[1]));
  for (const text of [guide, parts]) {
    for (const [, list] of text.matchAll(/class="([^"]+)"/g)) for (const name of list.split(/\s+/)) assert.ok(classes.has(name) || new RegExp(`\\.${name}\\b`).test(parts), `class ${name}`);
    for (const [, name] of text.matchAll(/href="#i-([a-z][\w-]*)"/g)) assert.ok(symbols.has(name), `icon ${name}`);
  }
  for (const [, name] of guide.matchAll(/`\.([a-z][\w-]*)/g)) assert.ok(classes.has(name), `class ${name}`);
  const made = js.match(/globalThis\.kit = \{([^}]+)\}/)[1];
  for (const text of [guide, moments]) for (const [, name] of text.matchAll(/kit\.(\w+)\(/g)) assert.match(made, new RegExp(`\\b${name}\\b`), `kit.${name}`);
  for (const [, name] of moments.matchAll(/`(travel|hold|swap|reflow|count|radiate|morph|unfold|drag|chart|toast)`/g)) assert.match(made, new RegExp(`\\b${name}\\b`));
});

test('every keyframe and looping motion has a still state', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  for (const move of ['travel', 'swap', 'reflow', 'count', 'radiate']) assert.match(js.slice(js.indexOf(`function ${move}(`), js.indexOf(`function ${move}(`) + 900), /reduce\.matches/, move);
});

test('the command writes a kit, tunes it again and never overwrites an edit', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-base-'));
  try {
    const out = join(dir, 'base'), made = run(['--out', out, '--accent', '#0f7b5f', '--theme', 'light', '--icons', 'house,check']);
    assert.equal(made.status, 0, made.stderr);
    assert.deepEqual(readdirSync(out).sort(), ['base.css', 'base.js', 'fonts', 'icons.js', 'marks.js']);
    assert.equal([...readFileSync(join(out, 'icons.js'), 'utf8').matchAll(/<symbol /g)].length, 2);
    assert.deepEqual(readdirSync(join(out,'fonts')).sort(),['Inter-LICENSE.txt','Inter-latin-opsz.woff2','fonts.css']);
    assert.match(readFileSync(join(out,'fonts/fonts.css'),'utf8'),/Inter Variable/);
    writeFileSync(join(out,'fonts/fonts.css'),'/* preserved user fonts */');
    assert.match(readFileSync(join(out, 'base.css'), 'utf8'), /--color-accent-solid: #0f7b5f;/);
    // A second run changes the colour and keeps the rest: the theme, the chosen icons, the fonts and the page's own files.
    writeFileSync(join(out, 'fonts.css'), 'fonts'); const tuned = run(['--out', out, '--accent', '#7a2e3a']);
    assert.equal(tuned.status, 0, tuned.stderr); assert.match(tuned.stdout, /tuned again/); const css2 = readFileSync(join(out, 'base.css'), 'utf8');
    assert.match(css2, /--color-accent-solid: #7a2e3a;/); assert.match(css2, /^:root \{\n  color-scheme: light;/m); assert.equal(readFileSync(join(out, 'fonts.css'), 'utf8'), 'fonts'); assert.equal(readFileSync(join(out,'fonts/fonts.css'),'utf8'),'/* preserved user fonts */');
    assert.equal([...readFileSync(join(out, 'icons.js'), 'utf8').matchAll(/<symbol /g)].length, 2);
    writeFileSync(join(out, 'base.css'), css2.replace('--text-base: 14px', '--text-base: 15px')); const mended = run(['--out', out]);
    assert.equal(mended.status, 2); assert.match(mended.stderr, /base\.css with changes/); assert.doesNotMatch(mended.stderr, /base\.js/);
    assert.equal(run(['--out', out, '--replace']).status, 0); assert.match(readFileSync(join(out, 'base.css'), 'utf8'), /--text-base: 14px/);
    writeFileSync(join(out, 'base.css'), 'mine');
    const held = run(['--out', join(dir, 'phone'), '--mode', 'phone', '--accent', '#ffe600', '--theme', 'light', '--font', 'Onest']);
    assert.equal(held.status, 0, held.stderr); assert.equal(existsSync(join(dir,'phone','fonts')),false); assert.match(held.stdout, /too close to the page/); assert.match(readFileSync(join(dir, 'phone/base.css'), 'utf8'), /"Onest Variable", "Onest"[\s\S]*--text-base: 17px|--text-base: 17px[\s\S]*"Onest Variable", "Onest"/);
    const again = run(['--out', out]);
    assert.equal(again.status, 2); assert.match(again.stderr, /already has/);
    assert.equal(readFileSync(join(out, 'base.css'), 'utf8'), 'mine');
    for (const [args, said] of [[['--out', join(dir, 'x'), '--theme', 'sepia'], /--theme takes/], [['--out', join(dir, 'x'), '--accent', 'teal'], /Not a hex colour/], [['--out', join(dir, 'x'), '--icons', 'nope'], /No icon named nope/], [['--colour', 'x'], /Unknown option/]]) { const bad = run(args); assert.equal(bad.status, 2, args.join(' ')); assert.match(bad.stderr, said); }
    assert.equal(existsSync(join(dir, 'x')) && readdirSync(join(dir, 'x')).length > 0, false, 'a refused run leaves no half-written kit');
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('shadcn output carries both themes, its own names and one short type scale', () => {
  const {css: text, pairs} = shadcnCss({accent: '#1d4e89', theme: 'both', font: 'Geist'});
  for (const name of ['background', 'foreground', 'card', 'popover', 'primary', 'secondary', 'muted', 'accent', 'destructive', 'border', 'input', 'ring', 'chart-1', 'sidebar']) assert.equal([...text.matchAll(new RegExp(`--${name}: `, 'g'))].length, 2, name);
  assert.match(text, /\.dark \{/); assert.match(text, /--font-sans: "Geist Variable", "Geist"/); assert.doesNotMatch(text, /--font-sans: var\(--font-sans\)/);
  assert.ok(pairs.every(p => p.ok));
});

test('marks and portraits are the same every time, differ between names and are plain SVG', async () => {
  await load('skills/seenry/assets/base/marks.js');
  const {mark, person} = globalThis.marks, names = ['Ada Osei', 'Tomas Lind', 'Priya Nair', 'Joan Ferrer', 'Yusuf Demir', 'Mei Tan', 'Omar Aziz', 'Leo Marsh'];
  assert.equal(person('Ada Osei'), person('Ada Osei')); assert.equal(mark('Lume'), mark('Lume'));
  assert.equal(new Set(names.map(n => person(n))).size, names.length);
  assert.ok(new Set(['Covers', 'Lume', 'Northgate Dairy', 'Halden', 'Pilot'].map(n => mark(n))).size >= 4);
  for (const art of [...names.map(n => person(n)), mark('Lume')]) { assert.match(art, /^<svg [^>]*viewBox="0 0 (32 32|64 64)"/); assert.doesNotMatch(art, /<script|href=|undefined|NaN/); }
  assert.doesNotMatch(person('"><script>x'), /<script/);
});

test('the linters skip unchanged parts and read every edited line', () => {
  const line = css.split('\n').find(l => l.trim().startsWith('.card {'));
  assert.ok(isKitLine(line)); assert.ok(isKitLine('   ' + line.trim() + '  '));
  assert.equal(isKitLine(line.replace('grid', 'flex')), false); assert.equal(isKitLine('.x { color: red; }'), false);
  const page = `a\n${line}\nb`; assert.deepEqual(withoutKit(page).split('\n').map(l => l.trim()), ['a', '', 'b']);
  const dir = mkdtempSync(join(tmpdir(), 'seenry-kit-'));
  try {
    assert.equal(run(['--out', join(dir, 'base'), '--accent', '#7a2e3a', '--theme', 'light']).status, 0);
    writeFileSync(join(dir, 'index.html'), parts.replace('href="base.css"', 'href="base/base.css"').replace('href="fonts/fonts.css"','href="base/fonts/fonts.css"').replace(/src="(icons|marks|base)\.js"/g, 'src="base/$1.js"'));
    const tool = (name, ...rest) => spawnSync(process.execPath, [join(suite, 'scripts', name), dir, ...rest], {encoding: 'utf8'});
    const tokens = tool('token_lint.mjs'); assert.equal(tokens.status, 0, tokens.stdout); assert.match(tokens.stdout, /0 typed value/);
    const motion = tool('motion_scan.mjs'); assert.equal(motion.status, 0, motion.stdout);
    const tells = tool('detect.mjs'); assert.equal(tells.status, 0, tells.stdout); assert.match(tells.stdout, /0 blocker\(s\), 0 warning\(s\)/);
    writeFileSync(join(dir, 'page.css'), '.plan { font-size: 17px; transition: all 900ms ease; }\n');
    assert.match(tool('token_lint.mjs').stdout, /font-size: 17px/); assert.match(tool('motion_scan.mjs').stdout, /transition-all/);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('the icon set keeps its licence', () => {
  assert.match(icons, /Lucide/); assert.match(icons, /ISC/);
  const notice = readFileSync(join(suite, 'licenses/NOTICE.md'), 'utf8'); assert.match(notice, /assets\/base\/icons\.js/);
  assert.throws(() => pickIcons(icons, 'house,made-up'), /made-up/);
});
