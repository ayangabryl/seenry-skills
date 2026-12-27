#!/usr/bin/env node
/** Cut a readable piece out of a tall capture. An app shrinks a 2160×12000 picture to a thin strip, so nobody can study
 *  its type, spacing or product screens. This writes the part you need at full size.
 *
 *  node crop.mjs <file|https link> <out.png> [--y 0] [--height 1500] [--x 0] [--width <to the edge>]
 *  node crop.mjs <file|https link> <out.png> --all      every piece, top to bottom: out-1.png, out-2.png …
 *
 *  Uses whatever is installed: Pillow, sips (macOS), ffmpeg, ImageMagick, then Playwright. For study only. Never put
 *  another product's picture in the design. */
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {markWorkDir, runDirectly} from './workdir.mjs';

const LIMIT = 40 * 1024 * 1024;

/** Width and height from the file header. PNG, WebP, JPEG and GIF. */
export function imageSize(b) {
  if (b.length > 24 && b.toString('latin1', 1, 4) === 'PNG') return {type: 'png', width: b.readUInt32BE(16), height: b.readUInt32BE(20)};
  if (b.length > 10 && /^GIF8/.test(b.toString('latin1', 0, 4))) return {type: 'gif', width: b.readUInt16LE(6), height: b.readUInt16LE(8)};
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return {type: 'webp', width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3)};
    if (kind === 'VP8 ') return {type: 'webp', width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff};
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return {type: 'webp', width: (n & 0x3fff) + 1, height: ((n >>> 14) & 0x3fff) + 1}; }
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return {type: 'jpg', width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5)};
      i += m === 0x01 || (m >= 0xd0 && m <= 0xd9) ? 2 : 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** Keep a requested box inside the picture. */
export function boxFor(size, {x = 0, y = 0, width, height = 1500} = {}) {
  const left = Math.min(Math.max(0, Math.round(x)), size.width - 1), top = Math.min(Math.max(0, Math.round(y)), size.height - 1);
  return {x: left, y: top, width: Math.min(Math.round(width || size.width), size.width - left), height: Math.min(Math.round(height), size.height - top)};
}

/** Every piece from top to bottom. A short remainder joins the piece above it. */
export function pieces(size, height = Math.round(size.width * 0.7)) {
  const out = [];
  for (let y = 0; y < size.height; y += height) {
    const rest = size.height - y;
    if (out.length && rest < height * 0.35) { out[out.length - 1].height += rest; break; }
    out.push({x: 0, y, width: size.width, height: Math.min(height, rest)});
  }
  return out;
}

const quiet = {stdio: ['ignore', 'ignore', 'ignore'], timeout: 60000};
const PIL = 'import sys\nfrom PIL import Image\ns,o,x,y,w,h=sys.argv[1:7]\nx,y,w,h=map(int,(x,y,w,h))\nImage.open(s).convert("RGB").crop((x,y,x+w,y+h)).save(o)';
const cutters = [
  ['Pillow', (s, o, b) => execFileSync('python3', ['-I', '-c', PIL, s, o, b.x, b.y, b.width, b.height].map(String), quiet)],
  ['sips', (s, o, b) => execFileSync('sips', ['-s', 'format', 'png', '--cropToHeightWidth', b.height, b.width, '--cropOffset', b.y, b.x, s, '--out', o].map(String), quiet)],
  ['ffmpeg', (s, o, b) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', s, '-vf', `crop=${b.width}:${b.height}:${b.x}:${b.y}`, '-frames:v', '1', o], quiet)],
  ['ImageMagick', (s, o, b) => execFileSync('magick', [s, '-crop', `${b.width}x${b.height}+${b.x}+${b.y}`, '+repage', o], quiet)],
];

async function withBrowser(source, out, box) {
  const explicit = process.env.SEENRY_PLAYWRIGHT;
  let lib = null;
  if (explicit) lib = await import(pathToFileURL(resolve(explicit)).href);
  else for (const base of [process.cwd(), resolve(process.cwd(), '..')]) {
    try { lib = await import(pathToFileURL(createRequire(join(base, 'noop.js')).resolve('playwright')).href); break; } catch {}
  }
  if (!lib) return false;
  const browser = await (lib.chromium || lib.default.chromium).launch();
  try {
    const page = await browser.newPage({viewport: {width: box.width, height: Math.min(box.height, 4000)}});
    const type = {'.png': 'png', '.webp': 'webp', '.gif': 'gif'}[extname(source).toLowerCase()] || 'jpeg';
    await page.setContent(`<body style="margin:0;overflow:hidden"><div style="width:${box.width}px;height:${box.height}px;overflow:hidden"><img style="display:block;margin:-${box.y}px 0 0 -${box.x}px;max-width:none" src="data:image/${type};base64,${readFileSync(source).toString('base64')}"></div>`);
    await page.locator('img').evaluate(i => i.decode());
    await page.locator('div').screenshot({path: out});
    return true;
  } finally { await browser.close(); }
}

/** Write one box of `source` to `out` with the first tool that manages it. Returns the tool's name. */
export async function crop(source, out, box) {
  const right = () => { if (!existsSync(out)) return false; const s = imageSize(readFileSync(out)); return !!s && s.width === box.width && s.height === box.height; };
  for (const [name, run] of cutters) { rmSync(out, {force: true}); try { run(source, out, box); } catch {} if (right()) return name; }
  rmSync(out, {force: true});
  if (await withBrowser(source, out, box).catch(() => false) && right()) return 'Playwright';
  throw new Error('No tool here can cut this picture. Install Pillow (pip install pillow), ffmpeg or Playwright, or open it in an image viewer.');
}

async function fetchPicture(link, dir) {
  const url = new URL(link);
  if (url.protocol !== 'https:') throw new Error('Only https links are opened.');
  const r = await fetch(url, {signal: AbortSignal.timeout(30000)});
  if (!r.ok) throw new Error(`The picture answered ${r.status}. Seenry links expire after five minutes, so open the capture again and use the new link.`);
  if (!/^image\//.test(r.headers.get('content-type') || '')) throw new Error('That link is not a picture.');
  const bytes = Buffer.from(await r.arrayBuffer());
  if (bytes.length > LIMIT) throw new Error('That picture is larger than 40 MB.');
  const file = join(dir, 'source.' + (imageSize(bytes)?.type || 'img'));
  writeFileSync(file, bytes);
  return file;
}

export async function main(args) {
  const flag = name => { const i = args.indexOf('--' + name); if (i < 0) return undefined; const n = Number(args[i + 1]); if (!Number.isFinite(n)) throw new Error(`--${name} needs a number.`); return n; };
  const [source, target] = args.filter((a, i) => !a.startsWith('--') && !/^--(x|y|width|height)$/.test(args[i - 1] || ''));
  if (!source || !target || args.includes('--help')) { console.error('usage: crop.mjs <file|https link> <out.png> [--y 0] [--height 1500] [--x 0] [--width N] [--all]'); return 2; }
  const asked = {x: flag('x'), y: flag('y'), width: flag('width'), height: flag('height')}, whole = args.includes('--all');
  const dir = mkdtempSync(join(tmpdir(), 'seenry-crop-'));
  try {
    const file = /^https?:/.test(source) ? await fetchPicture(source, dir) : resolve(source), out = resolve(target);
    const size = imageSize(readFileSync(file));
    if (!size) throw new Error('This file is not a PNG, WebP, JPEG or GIF.');
    markWorkDir(out); mkdirSync(dirname(out), {recursive: true});
    const boxes = whole ? pieces(size, asked.height) : [boxFor(size, asked)];
    const end = extname(out) || '.png', stem = join(dirname(out), basename(out, extname(out)));
    const files = [];
    for (const [i, box] of boxes.entries()) { const name = whole ? `${stem}-${i + 1}${end}` : stem + end; files.push({file: name, ...box, with: await crop(file, name, box)}); }
    const last = boxes.at(-1), more = last.y + last.height;
    console.log(JSON.stringify({picture: {width: size.width, height: size.height}, wrote: files, ...(more < size.height ? {next: `--y ${more}`} : {})}, null, 2));
    return 0;
  } finally { rmSync(dir, {recursive: true, force: true}); }
}

if (runDirectly(import.meta.url)) {
  main(process.argv.slice(2)).then(code => { process.exitCode = code; }, error => { console.error(error.message); process.exitCode = 1; });
}
