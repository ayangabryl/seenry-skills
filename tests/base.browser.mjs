// The parts in a real browser: every control works by mouse and keyboard, moves land in plain DOM, and Seenry's own
// audit finds no fault in them. Run: node tests/base.browser.mjs --playwright /path/to/playwright/index.mjs
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {collectOpticalAudit} from '../skills/seenry/scripts/optical_audit.mjs';
import {collectSystemAudit} from '../skills/seenry/scripts/system_audit.mjs';

const index = process.argv.indexOf('--playwright');
if (index < 0) throw new Error('Pass --playwright /absolute/path/to/playwright/index.mjs');
const {chromium} = await import(pathToFileURL(process.argv[index + 1]).href);
const suite = resolve('skills/seenry'), dir = mkdtempSync(join(tmpdir(), 'seenry-parts-'));
const looks = {dark: ['--theme', 'dark', '--accent', '#0f7b5f'], light: ['--theme', 'light', '--accent', '#c2552d', '--tone', 'warm', '--radius', 'round', '--surface', 'open', '--density', 'roomy']};
const pages = {};
for (const [name, options] of Object.entries(looks)) {
  const made = spawnSync(process.execPath, [join(suite, 'scripts/base.mjs'), '--out', join(dir, name), ...options], {encoding: 'utf8'});
  assert.equal(made.status, 0, made.stderr);
  writeFileSync(join(dir, name, 'index.html'), readFileSync(join(suite, 'assets/base/parts.html'), 'utf8'));
  pages[name] = pathToFileURL(join(dir, name, 'index.html')).href;
}
const browser = await chromium.launch({headless: true, ...(process.env.SEENRY_CHROME_PATH ? {executablePath: process.env.SEENRY_CHROME_PATH} : {})});
const errors = [], open = async (url, options = {}) => { const page = await browser.newPage({viewport: {width: 1440, height: 900}, ...options}); page.on('pageerror', e => errors.push(e.message)); await page.goto(url); await page.waitForTimeout(500); return page; };
const settled = page => page.waitForFunction(() => !document.querySelector('.flight > *') && !document.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity), null, {timeout: 10000});
try {
  const page = await open(pages.dark), focus = () => page.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent).trim());

  // Picker: named after its field and its value, by mouse and by keyboard. It sends one change.
  const pick = page.locator('[data-pick]').first(), button = pick.locator('> button');
  assert.equal(await button.getAttribute('aria-label'), 'Room: Main room');
  await pick.evaluate(el => { window.sent = []; el.addEventListener('change', e => window.sent.push(e.detail.value)); });
  await button.click(); await settled(page); assert.equal(await button.getAttribute('aria-expanded'), 'true');
  await pick.locator('[role=option]').nth(1).click(); await settled(page);
  assert.equal(await pick.locator('[data-label]').textContent(), 'Terrace'); assert.equal(await button.getAttribute('aria-label'), 'Room: Terrace');
  await button.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-pick] [data-label]').textContent === 'Bar');
  assert.equal(await button.getAttribute('aria-expanded'), 'false'); assert.equal(await focus(), 'Room: Bar');
  assert.deepEqual(await page.evaluate(() => window.sent), ['Terrace', 'Bar']);

  // Slider: the fill and the words beside it follow the thumb.
  await page.locator('#f4').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#party output').textContent(), '10 guests');
  assert.equal(await page.locator('#f4').evaluate(n => n.style.getPropertyValue('--v')), '44.44');

  // Menu: arrows, first letter, Escape, focus back.
  await page.locator('[popovertarget=more]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(80); assert.equal(await focus(), 'Edit');
  await page.keyboard.press('ArrowDown'); assert.equal(await focus(), 'Duplicate'); await page.keyboard.press('s'); assert.equal(await focus(), 'Share');
  await page.keyboard.press('Escape'); assert.equal(await page.locator('#more').evaluate(n => n.matches(':popover-open')), false); assert.equal(await focus(), 'More');

  // Dialog: focus goes in and comes back. Slash reaches the search field.
  await page.locator('[data-open=new]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'n1'); await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.open), 'new');
  // A mouse press leaves no focus on a button in Safari. The dialog still hands it back.
  await page.evaluate(() => { document.activeElement.blur(); const b = document.querySelector('[data-open=new]'); b.addEventListener('mousedown', e => e.preventDefault(), {once: true}); });
  await page.locator('[data-open=new]').click(); await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => document.activeElement.dataset.open), 'new');
  await page.keyboard.press('/'); assert.equal(await page.evaluate(() => document.activeElement.type), 'search');

  // The shortcut never covers a typed query, including after blur.
  const search = page.locator('.search input').first(), shortcut = page.locator('.search kbd').first();
  assert.equal(await shortcut.isVisible(), false);
  await search.fill('A long guest name and a booking reference');
  await search.blur();
  assert.equal(await shortcut.isVisible(), false);
  await search.fill('');
  await search.blur();
  assert.equal(await shortcut.isVisible(), await page.evaluate(() => !matchMedia('(max-width:600px), (pointer:coarse)').matches));

  // An object travels: real state first, one copy in flight, nothing left behind, and Undo runs it back.
  await page.locator('#shelf [data-person]').first().click();
  assert.equal(await page.locator('#seat .tile').count(), 1, 'the state changes before the animation ends');
  assert.equal(await page.locator('.flight > *').count() >= 1, true);
  await settled(page); assert.equal(await page.locator('#line').textContent(), 'Ada is seated'); assert.equal(await page.locator('#line > *').count(), 0, 'the words end as plain text');
  await page.locator('.toast button').click(); await settled(page); assert.equal(await page.locator('#shelf [data-person]').count(), 3); assert.equal(await page.locator('#line').textContent(), 'Nobody seated');

  // A button opens into its next step, by keyboard, and Escape folds it back.
  await page.locator('#tell > button').focus(); await page.keyboard.press('Enter'); assert.equal(await focus(), 'Leo'); await page.keyboard.press('ArrowRight'); assert.equal(await focus(), 'Mina');
  await page.keyboard.press('Escape'); assert.equal(await page.locator('#tell .unfolds').evaluate(n => n.hidden), true);
  await page.locator('#tell > button').click(); await settled(page); await page.locator('#tell .unfolds button').nth(1).click(); await settled(page); assert.equal((await page.locator('#tell > button').innerText()).trim(), 'Told Mina');

  // Drag by keyboard and by pointer end in the same place.
  await page.locator('#waiting [data-drag]').first().focus(); await page.keyboard.press(' '); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press(' '); await settled(page);
  assert.equal(await page.locator('[data-drop]').nth(1).locator('.tile').count(), 1);
  await page.locator('#floor').scrollIntoViewIfNeeded(); const from = await page.locator('#waiting [data-drag]').first().boundingBox(), to = await page.locator('[data-drop]').nth(3).boundingBox();
  await page.mouse.move(from.x + 30, from.y + 20); await page.mouse.down(); await page.mouse.move(from.x + 60, from.y + 50, {steps: 4}); await page.mouse.move(to.x + 60, to.y + 40, {steps: 8}); await page.mouse.up(); await settled(page);
  assert.equal(await page.locator('[data-drop]').nth(3).locator('.tile').count(), 1); assert.equal(await page.locator('#waiting [data-drag]').count(), 0);

  // A chart answers a change with the same chart, and says its values in a real table.
  await page.locator('#measure button').nth(1).click(); await page.waitForTimeout(700);
  assert.match(await page.locator('#week table').textContent(), /\$4,180/); await page.locator('#week').focus(); await page.keyboard.press('ArrowRight'); assert.match(await page.locator('#week .readout').textContent(), /Mon.*\$1,900/);
  await page.close();

  // Less motion: the same result, at once, with nothing flying.
  const calm = await open(pages.dark, {reducedMotion: 'reduce'});
  await calm.locator('#shelf [data-person]').first().click(); await calm.waitForTimeout(40);
  assert.equal(await calm.locator('#line').textContent(), 'Ada is seated'); assert.equal(await calm.locator('.flight > *').count(), 0); await calm.close();

  // Every look, at three widths, passes the audit the suite gives to other people's pages.
  for (const [name, url] of Object.entries(pages)) for (const width of [1440, 390, 320]) {
    const view = await open(url, {viewport: {width, height: 900}, hasTouch: width < 500, isMobile: width < 500});
    const audit = await view.evaluate(collectSystemAudit, {base: 2}), at = `${name} ${width}`;
    assert.equal(audit.horizontalOverflow, false, at); assert.deepEqual(audit.scaleChecks.flatMap(c => c.merges), [], at); assert.deepEqual(audit.unevenControls, [], at); assert.deepEqual(audit.weightChecks, [], at); assert.deepEqual(audit.wrappedControls, [], at);
    if (width < 500) {
      const small = await view.evaluate(() => [...document.querySelectorAll('button, a, input, select')].filter(e => e.offsetWidth && !e.closest('.rail')).map(e => { const box = (e.closest('label') || e).getBoundingClientRect(), more = ['::before', '::after'].map(p => getComputedStyle(e, p)).filter(s => s.position === 'absolute' && s.content !== 'none').map(s => -2 * Math.min(0, parseFloat(s.top) || 0)); return [e.textContent.trim().slice(0, 20) || e.id, Math.round(box.height + Math.max(0, ...more))]; }).filter(([, tall]) => tall < 32));
      assert.deepEqual(small, [], `${at}: small touch targets`);
    }
    // Guides help trace the guest to the time across five columns. They never move a record.
    const edges = await view.evaluate(() => {
      const table = document.querySelector('table[data-stack]'), rows = [...table.tBodies[0].rows];
      const list = document.querySelector('#record .list'), last = list.lastElementChild;
      const guide = el => getComputedStyle(el).backgroundImage !== 'none';
      const geometry = () => rows.map(row => row.getBoundingClientRect().toJSON());
      const before = geometry(), ruled = rows.map(guide);
      table.classList.remove('divide');
      const plain = rows.some(row => guide(row) || getComputedStyle(row).borderBlockStartWidth !== '0px' ||
        [...row.cells].some(cell => getComputedStyle(cell).boxShadow.includes('inset')));
      const stable = JSON.stringify(before) === JSON.stringify(geometry());
      const listDefault = guide(last);
      list.classList.add('divide');
      const listRuled = guide(last);
      list.firstElementChild.setAttribute('aria-current', 'true');
      const listSelected = guide(last);
      const shadow = selector => getComputedStyle(document.querySelector(selector)).boxShadow;
      const tabs = shadow('.tabs'), marker = document.querySelector('.tabs > .thumb').getBoundingClientRect();
      const main = getComputedStyle(document.querySelector('.app > .main')).borderInlineStartWidth;
      document.querySelector('.app').dataset.frame = 'flush';
      const railEdge = getComputedStyle(document.querySelector('.rail')).position === 'sticky' && shadow('.rail') !== 'none';
      return {ruled, plain, stable, listDefault, listRuled, listSelected, tabs, active: marker.width > 0 && marker.height > 0, main, railEdge};
    });
    assert.deepEqual(edges, {ruled: [false, false, false, width > 760], plain: false, stable: true, listDefault: false, listRuled: true, listSelected: false, tabs: 'none', active: true, main: '0px', railEdge: false}, at);
    await view.close();
  }
  // A phone app: one live screen in a wide window, the whole window on a phone. Messages and sheets stay clear of the tray.
  const made = spawnSync(process.execPath, [join(suite, 'scripts/base.mjs'), '--out', join(dir, 'phone'), '--mode', 'phone', '--accent', '#ffe600', '--theme', 'light'], {encoding: 'utf8'}); assert.equal(made.status, 0, made.stderr);
  writeFileSync(join(dir, 'phone/index.html'), `<!doctype html><html lang="en" data-theme="light"><meta name="viewport" content="width=device-width, viewport-fit=cover"><title>Bill</title><link rel="stylesheet" href="base.css"><body>
    <div class="phone"><header class="bar"><h1 class="title">Cantina Lupo</h1></header>
    <section class="page"><div class="segmented" role="group" aria-label="View"><button aria-pressed="true">Items</button><button aria-pressed="false" data-value="owes">Who owes</button><button aria-pressed="false">Tip</button></div>
      <div class="list"><button>Tagliatelle</button><button>Carafe of red</button></div></section>
    <footer class="tray"><strong>$84.20 left</strong><button class="btn" data-kind="primary" data-open="add">Add</button></footer></div>
    <dialog class="sheet" id="add" aria-label="Add an item"><div class="grab"></div><div class="sheet-body"><label class="field">Item<input class="input"></label></div></dialog>
    <script src="icons.js"></script><script src="marks.js"></script><script src="base.js"></script></body></html>`);
  for (const [width, height] of [[1200, 940], [390, 844]]) {
    const phone = await open(pathToFileURL(join(dir, 'phone/index.html')).href, {viewport: {width, height}}), at = `phone app at ${width}`;
    const box = css => phone.locator(css).evaluate(n => { const r = n.getBoundingClientRect(); return {left: r.left, right: r.right, top: r.top, bottom: r.bottom}; });
    const stage = await box('.phone'), available = await phone.evaluate(() => document.documentElement.offsetWidth);
    assert.equal(Math.round(stage.right - stage.left), width > 600 ? 402 : available, at);
    await phone.evaluate(() => kit.toast('Added')); await settled(phone); assert.ok((await box('.toast')).bottom <= (await box('.tray')).top - 8, `${at}: a message covers the tray`);
    const sent = await phone.evaluate(() => { const group = document.querySelector('.segmented'), sent = []; group.addEventListener('change', e => sent.push(e.detail.value)); kit.select(group, 'Tip'); kit.select(group, 'owes', {quiet: true}); try { kit.select(group, 'Nobody'); } catch (e) { sent.push(e.message); } return [...sent, group.querySelector('[aria-pressed=true]').textContent]; });
    assert.deepEqual(sent, ['Tip', 'No choice "Nobody". Choices: Items, owes, Tip', 'Who owes'], at);
    await phone.locator('[data-open=add]').click(); await settled(phone); const sheet = await box('dialog.sheet');
    assert.ok(Math.abs(sheet.left - stage.left) <= 1 && Math.abs(sheet.right - stage.right) <= 1 && Math.abs(sheet.bottom - stage.bottom) <= 1, `${at}: the sheet leaves the phone`);
    const audit = await phone.evaluate(collectSystemAudit, {base: 2}); assert.equal(audit.horizontalOverflow, false, at); assert.deepEqual(audit.scaleChecks.flatMap(c => c.merges), [], at); await phone.close();
  }
  // Two views, each with its own bar and tray, and a tab bar that carries counts. The slider fill is ink, not the brand colour.
  writeFileSync(join(dir, 'phone/views.html'), `<!doctype html><html lang="en" data-theme="light"><meta name="viewport" content="width=device-width"><title>Bill</title><link rel="stylesheet" href="base.css"><body>
    <div class="phone"><section data-view="items"><header class="bar"><h1 class="title">Items</h1></header><div class="page"><p>Tagliatelle</p></div><footer class="tray"><a class="btn" href="#/tip">Next</a></footer></section>
    <section data-view="tip" hidden><header class="bar"><h1 class="title">Tip</h1></header><div class="page"><input class="range" type="range" value="40" aria-label="Tip"></div><footer class="tray"><a class="btn" href="#/items">Back</a></footer></section></div>
    <script src="icons.js"></script><script src="marks.js"></script><script src="base.js"></script></body></html>`);
  for (const [width, height] of [[1200, 940], [390, 844]]) {
    const phone = await open(pathToFileURL(join(dir, 'phone/views.html')).href, {viewport: {width, height}});
    for (const name of ['items', 'tip']) {
      const held = await phone.evaluate(name => { const view = document.querySelector(`[data-view="${name}"]`), stage = document.querySelector('.phone').getBoundingClientRect(), tray = view.querySelector('.tray').getBoundingClientRect(); return {shown: view.checkVisibility(), others: [...document.querySelectorAll('[data-view]')].filter(v => v !== view && v.checkVisibility()).length, gap: Math.round(Math.min(stage.bottom, innerHeight) - tray.bottom)}; }, name);
      assert.deepEqual(held, {shown: true, others: 0, gap: 0}, `${name} at ${width}`); await phone.locator(`[data-view="${name}"] .btn`).click(); await phone.waitForTimeout(120);
    }
    await phone.close();
  }
  // The two whole pages: a price that follows the hand, and settings that save, say so and can be taken back.
  const example = name => open(pathToFileURL(resolve(suite, 'assets/examples', name)).href);
  const price = await example('pricing.html'), best = () => price.locator('[data-invert]').getAttribute('data-plan'), at = async covers => { await price.locator('#covers').fill(String(covers)); await settled(price); };
  assert.equal(await best(), 'house');
  for (const [covers, plan, answer, total] of [[300, 'counter', 'Counter fits best', '$0'], [1200, 'house', 'House fits best', '$39'], [6000, 'group', 'Group fits best', '$119']]) {
    await at(covers); assert.equal(await best(), plan); assert.equal(await price.locator('#answer').textContent(), answer);
    assert.equal(await price.locator(`[data-plan="${plan}"] [data-price]`).textContent(), total); assert.equal(await price.locator('[data-kind="primary"]').count(), 1);
  }
  // A deep descent used to lift both the pricing labels and the two-line settings copy.
  const tallDescent = `
    @font-face { font-family: TallDescent; src: local(Arial), local("Liberation Sans"), local("DejaVu Sans"); ascent-override: 80%; descent-override: 40%; }
    .plan .btn, .list .lines { font-family: TallDescent, sans-serif; }
  `;
  await price.addStyleTag({content: tallDescent});
  await price.evaluate(() => document.fonts.ready);
  for (const width of [1440, 390]) {
    await price.setViewportSize({width, height: 900});
    const optics = await price.evaluate(collectOpticalAudit, {root: '[aria-label="Plans"]'});
    assert.deepEqual(optics.controlText, [], 'plan labels at ' + width);
  }
  await price.close();
  const rules = await example('settings.html'), note = () => rules.locator('.toast > span').textContent(), undo = async () => { await rules.locator('.toast button').click(); await settled(rules); };
  await rules.locator('#online').click(); assert.equal(await note(), 'Online bookings off'); await undo(); assert.equal(await rules.locator('#online').isChecked(), true);
  await rules.locator('#ahead button').nth(2).click(); assert.equal(await note(), 'Guests can book 3 months ahead'); await undo(); assert.equal(await rules.locator('#ahead [aria-pressed="true"]').textContent(), '1 month');
  await rules.locator('#party').focus(); await rules.keyboard.press('ArrowRight'); assert.equal(await rules.locator('#size').textContent(), '9 guests'); await undo(); assert.equal(await rules.locator('#size').textContent(), '8 guests');
  await rules.locator('#late').selectOption('30 minutes'); assert.equal(await note(), 'Late tables are held for 30 minutes'); await undo(); assert.equal(await rules.locator('#late').inputValue(), '15 minutes');
  await rules.locator('[data-open=close]').click(); assert.equal(await rules.evaluate(() => document.activeElement.id), 'until'); await rules.keyboard.press('Escape'); assert.equal(await rules.evaluate(() => document.activeElement.dataset.open), 'close');
  await rules.addStyleTag({content: tallDescent});
  await rules.evaluate(() => document.fonts.ready);
  const groups = await rules.evaluate(collectSystemAudit, {components: 'main .card', base: 2});
  assert.equal(groups.perComponent.length, 3);
  assert.deepEqual(groups.perComponent.flatMap(c => c.alignment.nearMisses), [], 'setting labels line up with their controls');
  await rules.close();

  // A whole public page. The firing follows the hand, the index follows the reading, and nothing is cut on a phone.
  const spy = await example('spyhole.html'), says = id => spy.locator('#' + id).textContent();
  // kit.swap briefly holds accessible, outgoing and incoming copies of the text.
  // Wait just for this label to return to plain text, so Undo is still available.
  const swappedText = async id => {
    await spy.waitForFunction(id => document.getElementById(id)?.childElementCount === 0, id, {timeout: 10000});
    return says(id);
  };
  await spy.waitForFunction(() => document.getElementById('degrees').textContent === '1,222');
  for (const [h, degrees, words] of [[1, '91', 'Drying the load. The lid is still propped open.'], [7.6, '1,186', 'Cone 5 is down. Cone 6 is starting to lean.'], [25, '60', 'Cool enough. The lid can come off.']]) {
    await spy.locator('#when').evaluate((el, h) => { el.value = h; el.dispatchEvent(new Event('input', {bubbles: true})); }, h);
    assert.deepEqual([await says('degrees'), await swappedText('says')], [degrees, words]);
  }
  await spy.locator('#tell').click();
  assert.equal(await swappedText('inside'), '11 people know');
  await spy.locator('.toast button').click();
  assert.equal(await swappedText('inside'), '11 people have pots in here');
  await spy.locator('#when').focus(); await spy.keyboard.press('Home'); assert.equal(await says('clock'), 'Thu 13:00'); assert.equal(await spy.locator('#tell').isDisabled(), true);
  for (const [id, name] of [['firing', 'Firing'], ['unpacking', 'Unpacking'], ['loading', 'Loading']]) { await spy.evaluate(id => document.getElementById(id).scrollIntoView({block: 'start', behavior: 'instant'}), id); await spy.waitForFunction(name => document.querySelector('.chapters > nav > [aria-current]').textContent === name, name); }
  for (const width of [1440, 768, 390, 320]) {
    await spy.setViewportSize({width, height: 900}); await spy.waitForTimeout(250);
    const held = await spy.evaluate(() => {
      // Chromium includes the reserved gutter in clientWidth when scrollbars are hidden.
      const root = document.documentElement, over = root.scrollWidth - Math.min(root.clientWidth, root.offsetWidth);
      const index = document.querySelector('.chapters > nav').checkVisibility();
      const cut = [...document.querySelectorAll('.closeup > .piece')].filter(p => p.getBoundingClientRect().right > p.parentElement.getBoundingClientRect().right + 1).length;
      return {over, index, cut};
    });
    assert.deepEqual([held.over, held.index, held.cut], [0, width > 860, width > 760 ? 1 : 0], 'spyhole at ' + width);
    const faults = await spy.evaluate(collectSystemAudit, {base: 2}); assert.deepEqual([faults.weightChecks, faults.scaleChecks], [[], []], 'spyhole scale at ' + width);
  }
  // The visible total follows the rows, including when using the keyboard to undo a collection.
  const mugs = spy.getByRole('checkbox', {name: /Ada Osei/});
  assert.equal(await says('left'), '2 of 6 collected');
  await mugs.focus();
  for (const [position, total] of [['last', '3 of 6 collected'], ['first', '2 of 6 collected']]) {
    await spy.keyboard.press('Space');
    await spy.locator(`#table > label:${position}-child`).getByRole('checkbox', {name: /Ada Osei/}).waitFor({timeout: 10000});
    assert.equal(await swappedText('left'), total);
    assert.ok(await mugs.evaluate(el => el === document.activeElement));
  }
  await spy.locator('#order button').click(); assert.equal(await spy.locator('#studio').getAttribute('aria-invalid'), 'true');
  await spy.locator('#studio').fill('studio@example.com'); await spy.locator('#studio').press('Enter');
  assert.match(await says('order-says'), /demo sends nothing/i);
  await spy.close();

  assert.deepEqual(errors, []);
  console.log('base parts: ok');
} finally { await browser.close(); rmSync(dir, {recursive: true, force: true}); }
