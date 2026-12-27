#!/usr/bin/env node
/**
 * Draw a neutral map of a local page's first two viewports. Keep dimensions
 * and positions. Never copy words, colours, fonts, image pixels or URLs.
 *   node scripts/silhouette.mjs index.html --out review [--widths 390,1440]
 * Only open trusted local builds. Like audit_page, this executes their scripts.
 */
import {existsSync, realpathSync} from 'node:fs';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {loadPlaywright, openBrowser} from './browser.mjs';

// Run in the page. Draw DOM geometry on a blank canvas, never onto the page.
export function drawSilhouette() {
  const canvas = document.createElement('canvas');
  const width = canvas.width = innerWidth, height = canvas.height = innerHeight * 2;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  const paint = (rect, ink, inset = 0) => {
    const {left, top, width, height} = rect;
    if (width < 2 || height < 2) return;
    ctx.fillStyle = ink;
    ctx.fillRect(left, top + height * inset, width, height * (1 - 2 * inset));
  };
  const text = document.createRange();
  const graphic = 'img,video,canvas,svg,iframe,object,[role="img"]';
  const control = 'button,input,select,textarea,[role="button"],[role="slider"]';
  function visit(el) {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return;
    const rect = el.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top < height && rect.right > 0 && rect.left < width;
    const media = el.matches(graphic);
    const action = el.matches(control);
    if (visible) {
      if (media || style.backgroundImage.includes('url(')) {
        paint(rect, '#a1a1a1');
        // Abutting images should remain distinguishable at thumbnail size.
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.strokeRect(rect.left, rect.top, rect.width, rect.height);
      } else if (action) paint(rect, '#656565');
      else if (el !== document.body && style.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
        rect.width * rect.height > width * 20) paint(rect, '#e5e5e5');
    }
    if (media) return;
    ctx.save();
    if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
      ctx.beginPath();
      ctx.rect(rect.left, rect.top, rect.width, rect.height);
      ctx.clip();
    }
    for (const node of el.childNodes) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        visit(node);
      } else if (!action && node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        text.selectNodeContents(node);
        for (const line of text.getClientRects()) paint(line, '#272727', .15);
      }
    }
    ctx.restore();
  }
  visit(document.body);
  return canvas.toDataURL('image/png').split(',')[1];
}

async function main(args) {
  const usage = 'node scripts/silhouette.mjs <local.html> --out <directory> [--widths 390,1440] [--playwright path]';
  if (args.includes('--help')) return console.log(usage);
  const file = args.shift(), options = new Map();
  for (let i = 0; i < args.length; i += 2) {
    if (!['--out', '--widths', '--playwright'].includes(args[i]) || !args[i + 1] || args[i + 1].startsWith('--')) throw Error(usage);
    options.set(args[i], args[i + 1]);
  }
  const widths = (options.get('--widths') ?? '390,1440').split(',').map(Number);
  const out = options.get('--out');
  if (!out || !file || !/\.html?$/i.test(file) || !existsSync(file) ||
      widths.some(w => !Number.isInteger(w) || w < 240 || w > 3840)) throw Error(usage);
  await mkdir(out, {recursive:true});
  const browser = await openBrowser(await loadPlaywright(options.get('--playwright')));
  try {
    for (const width of new Set(widths)) {
      const page = await browser.newPage({viewport:{width, height:width < 700 ? 844 : 960}, reducedMotion:'reduce'});
      await page.goto(pathToFileURL(resolve(file)).href);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
      const png = await page.evaluate(drawSilhouette);
      await page.close();
      const path = join(out, 'silhouette-' + width + '.png');
      await writeFile(path, Buffer.from(png, 'base64'));
      console.log(path);
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
