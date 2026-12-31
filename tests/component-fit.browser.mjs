import assert from 'node:assert/strict';
import {checkFit} from '../skills/seenry-components/scripts/fit.mjs';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';

const browser = await openBrowser(await loadPlaywright());
try {
  const page = await browser.newPage({viewport:{width:1440, height:900}});
  await page.setContent(`<!doctype html>
    <style>
      nav {display:flex; gap:12px}
      button {box-sizing:border-box; width:180px; height:40px; flex:none}
      #apply {width:120px}
      .wrap {flex-wrap:wrap}
      .overlap #apply {margin-left:-24px}
      .crop {overflow:hidden; height:32px}
      .short #apply {overflow:hidden}
      .short span {display:block; width:150px}
    </style>
    <section style="width: 480px !important; color: navy">
      <nav><button id="filter">Filter</button><button id="apply"><span>Apply</span></button></nav>
    </section>`);
  const host = page.locator('section');
  const region = {host:'section', part:'nav', targets:['#filter','#apply'], widths:[560,280,560]};
  const style = () => host.evaluate(el =>
    [el.style.width, el.style.getPropertyPriority('width'), el.style.color]);
  const original = await style();
  const trial = async (name, overrides = {}) => {
    await page.locator('nav').evaluate((el, name) => { el.className = name; }, name);
    return checkFit(page, {...region, widths:[360], ...overrides});
  };

  // This cannot be found by checking the document's own overflow at desktop size.
  const tight = await checkFit(page, region);
  assert.equal(tight.status, 'fail');
  assert.deepEqual(tight.rows.map(row => [row.availablePx, row.status, row.overflowPx]),
    [[560,'pass',0], [280,'fail',32], [560,'pass',0]]);
  assert.equal(await page.evaluate(() => innerWidth), 1440);
  assert.deepEqual(await style(), original);
  assert.equal((await trial('wrap', {widths:region.widths})).status, 'pass');
  const overlap = await trial('overlap');
  assert.equal(overlap.status, 'fail');
  assert.equal(overlap.rows[0].overflowPx, 0);
  assert.deepEqual(overlap.rows[0].collisions, [[0,1]]);
  for (const [name, expected] of [['crop',[0,1]], ['short',[1]]]) {
    const result = await trial(name);
    assert.equal(result.status, 'fail');
    assert.deepEqual(result.rows[0].clipped, expected);
  }

  await host.evaluate(el => el.className = 'crop');
  assert.deepEqual((await trial('')).rows[0].clipped, [0,1]);
  await host.evaluate(el => el.className = '');
  for (const selector of ['#missing', 'button']) {
    assert.equal((await trial('', {targets:[selector]})).status, 'unchecked');
  }
  await assert.rejects(trial('', {targets:['[']}));
  assert.deepEqual(await style(), original);
  await host.evaluate(el => el.removeAttribute('style'));
  assert.equal((await trial('')).status, 'pass');
  assert.equal(await host.getAttribute('style'), null);
  await page.setContent(`<section><nav style="display:flex">
    <a style="min-width:0;flex:1;white-space:nowrap"><span style="display:block;width:190px">Selected item</span></a>
    <button style="width:120px">Apply</button></nav></section>`);
  const spill = await checkFit(page, {...region, targets:['a','button'], widths:[280,360]});
  assert.deepEqual(spill.rows.map(r => [r.overflowPx,r.clipped]), [[0,[0]],[0,[]]]);
  console.log('Component fit checks passed in a 1440 px viewport.');
} finally {
  await browser.close();
}
