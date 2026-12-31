import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {observeInteraction} from '../skills/seenry/scripts/interaction_layout.mjs';

let playwright = process.env.SEENRY_PLAYWRIGHT;
if (!playwright) { try { playwright = createRequire(import.meta.url).resolve('playwright'); } catch {} }

test('a tab group can shift as a whole without changing its local offsets',
  {skip: !playwright && 'Playwright is not installed'}, async () => {
    const browser = await openBrowser(await loadPlaywright(playwright), 'chromium', {ignoreDefaultArgs:['--hide-scrollbars']});
    try {
      const page = await browser.newPage({viewport:{width:960,height:600}});
      for (const [kind, dx, dy, shifts] of [
        ['gutter', -10, 0, 1], ['border', 0, 6, 1],
        ['scroll', 0, -20, 0], ['transform', 12, 0, 0]
      ]) {
        await page.setContent(`<!doctype html><style>
          html::-webkit-scrollbar {width:20px}
          main {height:120px;overflow:hidden}
          section {position:relative;width:256px;height:300px;margin:auto;padding-top:32px}
          [role=tablist] {position:relative}
          .gutter {height:200vh}
          .border section {border-top:6px solid}
          .transform section {transform:translateX(12px)}
        </style><main><section><div role="tablist">
          <button role="tab" aria-selected="true">One</button>
          <button role="tab" aria-selected="false" id="next">Two</button>
        </div></section></main>`);
        const tab = page.locator('#next'), stats = {};
        await tab.evaluate((el, kind) => {
          el.onclick = () => {
            el.previousElementSibling.setAttribute('aria-selected', 'false');
            el.setAttribute('aria-selected', 'true');
            const main = el.closest('main');
            main.className = kind;
            if (kind === 'scroll') main.scrollTop = 20;
          };
        }, kind);
        const before = await tab.boundingBox();
        await observeInteraction(page, tab, stats, () => tab.press('Enter'));
        const after = await tab.boundingBox();
        assert.deepEqual([after.x - before.x, after.y - before.y], [dx, dy], kind);
        assert.equal(stats.selectionShiftCount, shifts, kind);
      }
    } finally { await browser.close(); }
  });
