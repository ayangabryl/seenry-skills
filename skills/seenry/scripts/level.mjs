#!/usr/bin/env node
/** The person's own level: up to three pictures or pages from "Sites and images they love" in their Seenry taste, saved
 *  to .seenry/level/. check.mjs hands them to the critic as the bar, so a page is judged against work the person chose,
 *  not the model's own idea of good design.
 *
 *  node level.mjs [--dir .seenry] [--max 3] [--playwright <path>]   the path is passed to render_page.mjs
 *
 *  Needs this computer linked to Seenry (seenry-canvas link). Uploaded and library pictures are downloaded; a site is
 *  captured at 1440×900 with render_page.mjs. Posts on social sites are skipped (a login wall is not their work).
 *  Pictures already in .seenry/level/ are kept: the person put them there. Prints what it saved and where from. */
import {existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {join, resolve, dirname} from 'node:path';
import {homedir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {markWorkDir} from './workdir.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const PICTURE = /\.(png|jpe?g|webp)$/i;
const SOCIAL = /(^|\.)(x\.com|twitter\.com|instagram\.com|threads\.net|facebook\.com|tiktok\.com|linkedin\.com|reddit\.com|youtube\.com)$/i;

/** The loved items, in the person's order: {name, kind: 'picture' | 'site', url}. */
export function lovedItems(tasteText) {
  const start = tasteText.indexOf('## Sites and images they love');
  if (start < 0) return [];
  const rest = tasteText.slice(start).split('\n').slice(1);
  const end = rest.findIndex(line => line.startsWith('## '));
  const out = [];
  for (const line of (end < 0 ? rest : rest.slice(0, end))) {
    if (!line.startsWith('- ')) continue;
    // A post saved with its picture lists it as ", picture <…>": that picture is the work, not the post's page.
    const shown = (line.match(/, picture <([^>\s]+)>/) || [])[1];
    const url = shown || (line.match(/<([^>\s]+)>/) || [])[1];
    if (!url) continue;
    const name = line.slice(2).split(/[:,]/)[0].trim();
    const picture = !!shown || /an image they uploaded/.test(line);
    if (!picture) {
      let host = '';
      try { host = new URL(url).hostname; } catch { continue; }
      if (SOCIAL.test(host)) continue;
    }
    out.push({name, kind: picture ? 'picture' : 'site', url});
  }
  return out;
}

const slug = text => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'reference';

async function main() {
  const dir = resolve(flag('dir', '.seenry')), levelDir = join(dir, 'level'), max = Number(flag('max', 3));
  const kept = existsSync(levelDir) ? readdirSync(levelDir).filter(f => PICTURE.test(f)) : [];
  if (kept.length) { console.log(`Kept ${kept.length} picture(s) already in ${levelDir}: they are the level.`); return 0; }
  let config;
  try {
    const folder = process.env.SEENRY_CONFIG_DIR || join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'seenry');
    config = JSON.parse(readFileSync(join(folder, 'canvas-sync.json'), 'utf8'));
  } catch { config = null; }
  if (!config?.token || !/^https?:\/\//.test(config.server || '')) { console.log('This computer is not linked to Seenry, so there is no taste to take a level from. Use the references step instead.'); return 0; }
  const server = config.server.replace(/\/+$/, ''), auth = {authorization: `Bearer ${config.token}`};
  let text = '', failure = '';
  for (let attempt = 0; attempt < 2 && !text; attempt++) {
    try {
      const r = await fetch(server + '/api/account/taste.md', {headers: auth, signal: AbortSignal.timeout(15000)});
      if (r.status === 200) { text = await r.text(); failure = ''; } else failure = `HTTP ${r.status}`;
    } catch (e) { failure = e.name === 'TimeoutError' ? 'no answer in 15s' : e.message; }
  }
  if (failure) { console.log(`Could not read their taste from Seenry (${failure}). Run this again; if it still fails, use the references step instead.`); return 0; }
  const all = lovedItems(text), items = all.slice(0, max);
  const posts = (text.match(/^- .*<https?:\/\/(?:www\.)?(?:x\.com|twitter\.com|instagram\.com|threads\.net|tiktok\.com|linkedin\.com)\/[^>]*>(?!.*, picture <).*$/gim) || []).map(l => l.slice(2).split(/[:,]/)[0].trim());
  if (posts.length) console.log(`Skipped ${posts.length} post(s) saved without a picture (${posts.join(', ')}): a login wall is not their work. Ask them to add the picture itself on their Seenry taste page.`);
  if (!items.length) { console.log('Their taste lists no sites or pictures to hold the page to. Use the references step instead.'); return 0; }
  mkdirSync(levelDir, {recursive: true});
  markWorkDir(levelDir);
  const saved = [];
  for (const [i, item] of items.entries()) {
    const file = join(levelDir, `${i + 1}-${slug(item.name)}.png`);
    if (item.kind === 'picture') {
      const own = item.url.startsWith('/');
      try {
        const r = await fetch(own ? server + item.url : item.url, {headers: own ? auth : {}, signal: AbortSignal.timeout(20000)});
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const type = r.headers.get('content-type') || '';
        const path = file.replace(/\.png$/, type.includes('jpeg') ? '.jpg' : type.includes('webp') ? '.webp' : '.png');
        writeFileSync(path, Buffer.from(await r.arrayBuffer()));
        saved.push(`${path}  ← ${item.name} (their picture)`);
      } catch (e) { console.log(`Skipped ${item.name}: ${e.message}`); }
    } else {
      const r = spawnSync(process.execPath, [join(here, 'render_page.mjs'), item.url, file, ...(flag('playwright') ? ['--playwright', flag('playwright')] : [])], {encoding: 'utf8', timeout: 120000});
      if (r.status === 0 && existsSync(file)) saved.push(`${file}  ← ${item.name} (${item.url}, first screen)`);
      else console.log(`Skipped ${item.name}: the page did not render (${(r.stderr || '').trim().split('\n').pop() || 'no output'})`);
    }
  }
  if (!saved.length) { console.log('Nothing could be saved. Use the references step instead.'); return 0; }
  writeFileSync(join(levelDir, 'SOURCES.md'), `# The person's level\n\nFrom "Sites and images they love" in their Seenry taste, ${new Date().toISOString().slice(0, 10)}.\n\n${saved.map(s => `- ${s}`).join('\n')}\n`);
  console.log(`Saved ${saved.length} as the level (check.mjs judges the page against them):\n${saved.map(s => `  ${s}`).join('\n')}\nOpen each at full size, then write ${join(dir, 'level.md')} as references/level-reference.md says.\nTheir level sets the register, not the category: also save two of the library's best of the same kind of page (Seenry MCP get_level_bar with the product's category words) to .seenry/canvas/refs/, so the page is compared like for like.`);
  return 0;
}

// Compared as real paths: the skills are often run through a symlink (~/.claude/skills -> ~/.agents/skills).
const real = p => { try { return realpathSync(p); } catch { return resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exit(await main());
