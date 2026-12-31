#!/usr/bin/env node
/** Write a finished starting kit: tokens, ordinary parts and working moves, tuned to this product.
 *
 *  node base.mjs --out src/base --mode app --theme dark --accent "#1f7a5c" --font "Geist"
 *  node base.mjs --format shadcn --accent "#1f7a5c" --theme both        # variables for an existing shadcn/Tailwind project
 *  node base.mjs --marks "Northgate Dairy" "Lume" --out public/marks    # company avatars for demo records only
 *  node base.mjs --people "Ada Osei" "Tomas Lind" --out public/people   # illustrated portraits as SVG files
 *
 *  --accent   the product's own colour; without one the interface stays neutral
 *  --mode     app (12-28px type, 32px controls) | site (13-80px type, 40px controls) | phone (13-44px type, 44px controls)
 *  --theme    dark | light | both
 *  --tone     neutral | cool | warm | accent      the tint of the greys
 *  --radius   tight | soft | round                round uses pill controls
 *  --surface  tonal | line | open                 how a card separates from the page
 *  --density  compact | regular | roomy
 *  --primary  ink | accent                        what fills the one main button
 *  --font     "Inter"                             one family; load its real file (see the printed note)
 *  --icons    house,search,bell                   keep only these icons in icons.js (default: all)
 *  --replace                                      overwrite kit files somebody edited
 *
 *  Run it again to tune it: files nobody edited are rewritten, fonts and your own files stay. Settings you leave out keep
 *  their last value.
 *
 *  Use it for a new product or a standalone page. In an existing project its own components and tokens win; take the
 *  variables with --format shadcn or --format tokens, or copy a single part. Every colour pair is measured and the
 *  command fails if one misses its contrast target. Node 18+, no dependencies. */
import {existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {CHOICES, kitCss, pickIcons, shadcnCss, tokensCss} from './kit_tokens.mjs';
import {runDirectly} from './workdir.mjs';

export * from './kit_tokens.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const KIT = join(HERE, '../assets/base');

function readArgs(argv) {
  const o = {names: []}; let list = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--marks' || a === '--people') { list = a.slice(2); o.list = list; continue; }
    if (a === '--replace') { o.replace = true; continue; }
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
// The settings travel in the stylesheet, so a second run knows what the first one wrote.
const SETTINGS = [...Object.keys(CHOICES).filter(k => k !== 'format'), 'accent', 'font', 'icons'];
const noteOf = o => `/* Settings: ${JSON.stringify(Object.fromEntries(SETTINGS.filter(k => o[k]).map(k => [k, o[k]])))} */`;
const NOTE = /\n\/\* Settings: (\{.*\}) \*\/\n/;
function kitFiles(options) {
  const read = name => readFileSync(join(KIT, name), 'utf8'), [, head, rest] = kitCss(read('base.css'), options).css.match(/^(\/\*[\s\S]*?\*\/)\n([\s\S]*)$/);
  return {'base.css': `${head}\n${noteOf(options)}\n${rest}`, 'base.js': read('base.js'), 'marks.js': read('marks.js'), 'icons.js': pickIcons(read('icons.js'), options.icons)};
}
/** What a folder holds from an earlier run: its settings, and the files somebody has changed since. */
function earlier(dir) {
  const here = ['base.css', 'base.js', 'marks.js', 'icons.js'].filter(f => existsSync(join(dir, f))), text = f => readFileSync(join(dir, f), 'utf8');
  if (!here.length) return {settings: {}, edited: []};
  let settings = {}, before = {};
  try { settings = JSON.parse(text('base.css').match(NOTE)[1]); before = kitFiles(settings); } catch { settings = {}; }
  return {settings, edited: here.filter(f => text(f) !== before[f])};
}
const slug = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mark';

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
  const whole = o.format !== 'shadcn' && o.format !== 'tokens', past = whole && o.out ? earlier(resolve(o.out)) : {settings: {}, edited: []};
  const options = {mode: 'app', theme: 'dark', font: 'Inter', ...past.settings, ...o};
  const made = options.format === 'shadcn' ? shadcnCss(options) : tokensCss(options);
  const failed = made.pairs.filter(p => !p.ok);
  if (options.format === 'shadcn' || options.format === 'tokens') {
    if (o.out) { mkdirSync(dirname(resolve(o.out)), {recursive: true}); writeFileSync(resolve(o.out), made.css); console.error(`Wrote ${resolve(o.out)}`); } else console.log(made.css);
  } else {
    if (!o.out) throw new TypeError('Add --out <folder> for base.css, base.js, marks.js and icons.js');
    const files = kitFiles(options), dir = resolve(o.out);
    if (past.edited.length && !o.replace) throw new Error(`${dir} already has ${past.edited.join(', ')} with changes this command did not make. Move them to your own file, choose another folder, or add --replace to overwrite.`);
    mkdirSync(dir, {recursive: true});
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    const fonts = join(dir,'fonts');
    if (options.font === 'Inter' && !existsSync(fonts)) {
      mkdirSync(fonts);
      for (const file of ['fonts.css','Inter-latin-opsz.woff2','Inter-LICENSE.txt']) {
        copyFileSync(join(KIT,'fonts',file),join(fonts,file));
      }
    }
    console.log(`Wrote ${Object.keys(files).join(', ')} to ${dir}${Object.keys(past.settings).length ? ', tuned again' : ''}`);
    for (const note of made.notes) console.log(note);
    if (!o.accent) console.log('No --accent given, so the interface is neutral. Pass the product\'s own colour for selection, links and the first chart series.');
    console.log(`Markup for every part: ${join(HERE, '../references/base.md')}`);
    if (options.font === 'Inter' && existsSync(join(fonts,'fonts.css'))) {
      console.log(`Font: load ${join(fonts,'fonts.css')} before base.css. A fresh Inter kit includes the Latin variable face; preserve an existing font folder and verify other scripts.`);
    } else {
      console.log(`Font: node ${join(HERE, '../../seenry-identity/scripts/identity.mjs')} fetch "${options.font}" --variable --out ${fonts} writes the real font. Load its fonts.css before base.css.`);
    }
  }
  console.error(`${made.pairs.length - failed.length} of ${made.pairs.length} colour pairs meet their contrast target${failed.length ? ': ' + failed.map(f => `${f.theme} ${f.name} ${f.ratio.toFixed(2)} (needs ${f.need})`).join(', ') : ''}.`);
  return failed.length ? 1 : 0;
}

if (runDirectly(import.meta.url)) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(e => { console.error(e.message); process.exitCode = 2; });
}
