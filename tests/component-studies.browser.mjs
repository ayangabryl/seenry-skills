import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {observeStability} from '../skills/seenry/scripts/interaction_stability.mjs';

// Track the marked anchors and visible neighbours outside each changing region.
const studies = {
  approval: {
    anchors: ['[data-anchor]', 'header', '#proof', '.flask', 'footer'],
    async exercise(frame) {
      await frame.press('#revise', 'Enter');
      assert.equal(await frame.evaluate(() => document.activeElement.id), 'word');
      await frame.fill('#word', 'egret');
      await frame.press('#word', 'Enter');
      assert.equal(await frame.innerText('ins'), 'egret');
      await frame.press('#approve', 'Enter');
      assert.equal(await frame.isVisible('del'), false);
      assert.equal(await frame.evaluate(() => document.activeElement.id), 'undo');
      await frame.press('#undo', 'Enter');
      assert.equal(await frame.isVisible('del'), true);
      assert.equal(await frame.innerText('ins'), 'egret');
    }
  },
  compare: {
    anchors: ['[data-anchor]', '#reset', '#compare', '#sketch', '#print'],
    async exercise(frame) {
      await frame.press('#compare', 'End');
      assert.equal(await frame.innerText('#sketch output'), '100%');
      await frame.press('#compare', 'ArrowLeft');
      assert.equal(await frame.getAttribute('#compare', 'aria-valuenow'), '99');
      assert.equal(await frame.innerText('#print output'), '1%');
      await frame.click('#reset');
      assert.equal(await frame.getAttribute('#compare', 'aria-valuenow'), '50');
    }
  },
  locale: {
    anchors: ['main[data-anchor]', '.brand[data-anchor]', '#language[data-anchor]',
      '.route[data-anchor]', '#date[data-anchor]', '.view', '.stepper'],
    async exercise(frame) {
      // WebKit can give an unsized grid SVG the intrinsic width of the
      // button. A steady button box alone does not catch the escaping icon.
      const checkIcons = async () => assert.equal(await frame.locator('#language').evaluate(button => {
        const target = button.getBoundingClientRect();
        return [...button.querySelectorAll('svg')].every(svg => {
          const r = svg.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.left >= target.left && r.right <= target.right &&
            r.top >= target.top && r.bottom <= target.bottom;
        });
      }), true);
      await checkIcons();
      await frame.click('#more');
      await frame.press('#language', 'ArrowDown');
      await frame.page().keyboard.press('ArrowDown');
      await frame.page().keyboard.press('Enter');
      assert.equal(await frame.getAttribute('html', 'lang'), 'de-CH');
      assert.equal(await frame.innerText('#party'), 'Reisende');
      assert.equal(await frame.innerText('#count'), '3');
      await checkIcons();
      assert.equal(await frame.evaluate(() => document.activeElement.id), 'language');
      await frame.press('#language', 'Enter');
      await frame.page().keyboard.press('Escape');
      assert.equal(await frame.getAttribute('#language', 'aria-expanded'), 'false');
    }
  },
  range: {
    anchors: ['[data-anchor]', '#reset', '.track', '.length', 'footer'],
    async exercise(frame) {
      await frame.press('#in', 'ArrowRight');
      assert.equal(await frame.innerText('#start'), '00:05.9');
      await frame.press('#out', 'Home');
      assert.equal(await frame.getAttribute('#out', 'aria-valuenow'), '6');
      assert.equal(await frame.innerText('#duration'), '00:00.1');
      await frame.press('#reset', 'Enter');
      assert.equal(await frame.innerText('#duration'), '00:17.9');
    }
  },
  trace: {
    anchors: ['[data-anchor]', 'header', '#step-0', '#step-1', '#step-2', '#inspection'],
    async exercise(frame) {
      await frame.press('#step-2', 'Enter');
      await frame.press('#run', 'Enter');
      await frame.waitForSelector('main[data-state=failed]');
      assert.match(await frame.innerText('#output'), /03.jpg in use/);
      await frame.press('#run', 'Enter');
      await frame.waitForSelector('main[data-state=success]');
      assert.match(await frame.innerText('#output'), /3 JPEGs/);
      await frame.page().keyboard.press('Escape');
      assert.equal(await frame.isVisible('#sheet'), true);
      assert.equal(await frame.evaluate(() => document.activeElement.id), 'step-2');
    }
  }
};

const i = process.argv.indexOf('--playwright');
const pw = await loadPlaywright(i < 0 ? undefined : process.argv[i + 1]);
const browser = await openBrowser(pw, 'chromium', {ignoreDefaultArgs:['--hide-scrollbars']});
try {
  for (const width of [320, 860]) {
    const page = await browser.newPage({viewport:{width:960, height:720}});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      errors.push(route.request().url());
      return route.abort();
    });
    for (const [id, {anchors, exercise}] of Object.entries(studies)) {
      const label = id + ' at ' + width;
      const html = readFileSync(new URL('../skills/seenry/assets/lab/' + id + '.html', import.meta.url), 'utf8');
      await page.setContent(`<!doctype html><style>html {overflow-y:scroll}</style>
        <iframe name="study" sandbox="allow-scripts" width="${width}" height="620"
          srcdoc="${html.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"></iframe>`);
      assert.ok(await page.evaluate(() => innerWidth > document.documentElement.clientWidth), 'classic scrollbar');
      const frame = page.frame({name:'study'});
      const overflow = () => frame.evaluate(() => {
        const root = document.documentElement;
        // Reserved scrollbar gutters can make scrollWidth smaller than clientWidth.
        return [Math.max(0, root.scrollWidth - root.clientWidth), Math.max(0, root.scrollHeight - root.clientHeight)];
      });
      assert.deepEqual(await overflow(), [0, 0], label);
      const result = await observeStability(frame, {anchors}, () => exercise(frame));
      assert.deepEqual(errors, [], label);
      assert.deepEqual(await overflow(), [0, 0], label);
      assert.equal(result.status, 'pass', label + ' ' + JSON.stringify(result));
      result.anchors.forEach(({peak}, index) => assert.equal(peak, 0, label + ' ' + anchors[index]));
    }
    await page.close();
  }
  console.log('Sandboxed component studies passed at 320 and 860 px.');
} finally {
  await browser.close();
}
