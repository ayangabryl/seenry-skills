// Optional, local visual evidence for component_compare. Only the pixels, public
// match names, viewport and findings belong in a board. Keep paths out of it.
import {mkdir, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {markWorkDir} from './workdir.mjs';

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export async function createBoard(folder) {
  const dir = resolve(folder);
  await mkdir(dirname(dir), {recursive:true, mode:0o700});
  await mkdir(dir, {mode: 0o700}); // Never reuse or mix evidence from separate runs.
  markWorkDir(dir);
  const rows = new Map();
  let id = 0;
  async function add(key, page, clip) {
    const image = 'frame-' + (++id) + '.png';
    // Lazy images can start loading only when the matched part scrolls into view.
    await page.waitForFunction(() => [...document.images].every(image => {
      const box = image.getBoundingClientRect();
      return !image.currentSrc && !image.src && !image.srcset || box.width === 0 || box.height === 0 ||
        box.top >= innerHeight || box.bottom <= 0 || box.left >= innerWidth || box.right <= 0 ||
        image.complete && image.naturalWidth > 0;
    }), undefined, {timeout:4000});
    const pixels = await page.screenshot({clip, scale: 'css', caret: 'hide', timeout: 5000});
    await writeFile(join(dir, image), pixels, {flag: 'wx', mode: 0o600});
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(image);
  }
  async function capture(page, view, parts, mode, resolvePart) {
    if (mode === 'rest') await add('@' + view, page);
    for (const part of parts) {
      // Allow for focus rings and shadows. Keep the actual surrounding surface,
      // including overlays. Scroll only after the context frame is recorded.
      const element = await resolvePart(part);
      if (mode === 'rest') await element.scrollIntoViewIfNeeded({timeout: 3000});
      const clip = await element.evaluate((el, mode) => {
        if (mode === 'hover' && !el.matches(':hover') || mode === 'focus' && !el.matches(':focus')) return null;
        const b = el.getBoundingClientRect();
        if (b.bottom <= 0 || b.top >= innerHeight || b.right <= 0 || b.left >= innerWidth) return null;
        const x = Math.max(0, Math.floor(b.left) - 16), y = Math.max(0, Math.floor(b.top) - 16);
        return {x, y, width: Math.min(innerWidth, Math.ceil(b.right) + 16) - x,
          height: Math.min(innerHeight, Math.ceil(b.bottom) + 16) - y};
      }, mode);
      if (!clip) throw Error('Part outside the viewport');
      await add(part.name + '@' + view, page, clip);
    }
  }
  async function finish(diffs) {
    const total = diffs.reduce((n, changes) => n + changes.length, 0);
    const sections = [...rows].map(([key, frames]) => {
      const [part, view] = key.split('@');
      const cells = frames.map((image, i) => {
        const issue = part && i && diffs[i - 1].find(line => line.startsWith(key + ' '));
        return `<figure><figcaption>${i ? 'View ' + i : 'Reference'}${issue ? ' · Differs' : ''}</figcaption>
<a href="${image}"><img src="${image}" loading="lazy" alt="Open ${part || 'viewport'} at full size"></a>
${issue ? '<p>' + escape(issue.slice(key.length + 1)) + '</p>' : ''}</figure>`;
      });
      return `<section><h2>${part || 'Viewport'} <small>${view.split('/').join(' · ')}</small></h2><div>${cells.join('')}</div></section>`;
    });
    await writeFile(join(dir, 'index.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'unsafe-inline'">
<title>Seenry · Shared components</title>
<style>
*{box-sizing:border-box}body{margin:auto;padding:clamp(16px,4vw,64px);background:#f7f6f2;color:#252520;font:16px/1.5 system-ui}
header{padding-bottom:2rem}header p{max-width:64ch;margin:8px 0}h1,h2{font-weight:550;line-height:1.15;overflow-wrap:anywhere}
h1{font-size:clamp(32px,4vw,60px);letter-spacing:-.045em;margin:16px 0}
section{border-top:1px solid #c6c6bc;padding-bottom:32px}h2{font-size:22px}
small,figcaption{color:#55564d;font:14px/1.5 ui-monospace,monospace}small{display:inline-block}
div{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}
figure{margin:0;min-width:0}figcaption{padding-bottom:8px}img{display:block;max-width:100%;height:auto}
a{display:block;width:fit-content;max-width:100%;cursor:zoom-in}figure p{color:#94350e;overflow-wrap:anywhere}
</style>
<header><small>Seenry · Local review</small><h1>Shared components</h1>
<p>${total} differing samples across ${diffs.length + 1} views. Views follow command order.</p>
<p>Open each image at full size. Compare hierarchy, alignment and the space around the action. Matching measurements alone cannot establish usability.</p></header>
${sections.join('\n')}</html>\n`, {flag: 'wx', mode: 0o600});
  }
  return {capture, finish};
}
