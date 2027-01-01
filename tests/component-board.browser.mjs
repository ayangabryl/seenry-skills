import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';

const dir = mkdtempSync(join(tmpdir(), 'parts-'));
const board = join(dir, '.seenry', 'nested', 'board');
function run(code, ...args) {
  const result = spawnSync(process.execPath, ['skills/seenry/scripts/component_compare.mjs',
    join(dir, 'private1.html'), '--match', 'send=.secret', '--widths', '390', ...args, ...process.argv.slice(2)],
    {encoding:'utf8', timeout:90000});
  const output = result.stdout + result.stderr;
  assert.equal(result.status, code, output);
  assert.doesNotMatch(output.replace('private data', ''), /private|secret/i);
  return output;
}
try {
  const pages = [0,1,2].map(i => {
    const path = join(dir, 'private' + i + '.html');
    writeFileSync(path, `<!doctype html><style>button {height:44px} button:focus-visible {outline:${i === 2 ? 4 : 2}px solid blue}</style>
      <button class="secret" style="opacity:0" tabindex="-1">Duplicate</button><button class="secret">Personal details ${i}</button>`);
    return path;
  });
  const against = ['--against', pages[0]];
  run(2, ...against, '--also', 'https://example.invalid/private');
  run(2, '--against', 'before.json', '--board', board);
  run(2, '--save', 'before.json', '--board', board);
  const out = run(1, ...against, '--also', pages[2], '--states', 'rest,focus', '--board', board);
  assert.match(out, /View 1\nMatched 2 component samples.\nView 2\nsend@390x844\/light\/focus outline/);
  const index = join(board, 'index.html');
  const html = readFileSync(index, 'utf8');
  assert.doesNotMatch(html, /secret|private|personal details/i);
  assert.equal(readdirSync(board).length, 10);
  run(2, ...against, '--board', board);
  assert.equal(readFileSync(index, 'utf8'), html);
  const broken = join(dir, 'broken.html');
  writeFileSync(broken, '<button class="secret">Send</button><img src="missing.png" width="24" height="24">');
  run(2, '--against', broken, '--board', join(dir,'incomplete'));
  assert.ok(!readdirSync(join(dir,'incomplete')).includes('index.html'));
  const browser = await openBrowser(await loadPlaywright(process.argv.includes('--playwright') ? process.argv[process.argv.indexOf('--playwright') + 1] : undefined));
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(index).href);
    for (const width of [320, 1440]) {
      await page.setViewportSize({width, height:900});
      const dimensions = await page.evaluate(() => {
        const root = document.documentElement;
        return {viewport: innerWidth, available: root.clientWidth, content: root.scrollWidth};
      });
      assert.equal(dimensions.viewport, width);
      // The vertical scrollbar can take space out of the content area.
      assert.equal(dimensions.content, dimensions.available, 'board should fit without horizontal scrolling');
    }
    assert.equal(await page.locator('img').count(), 9);
    for (const img of await page.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(el => el.decode());
    }
    assert.equal(await page.locator('figure p').count(), 1);
    assert.match(await page.locator('figure p').innerText(), /outline/);
  } finally { await browser.close(); }
} finally { rmSync(dir, {recursive:true, force:true}); }
