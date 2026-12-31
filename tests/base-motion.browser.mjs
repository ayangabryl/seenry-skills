// The actual kit, including native top-layer exits. Run with the same --playwright path as base.browser.mjs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';

const index = process.argv.indexOf('--playwright');
const path = index < 0 ? process.env.SEENRY_PLAYWRIGHT : process.argv[index + 1];
if (!path) throw new Error('Pass --playwright /absolute/path/to/playwright/index.mjs');
const {chromium} = await import(pathToFileURL(path).href);
const asset = file => fileURLToPath(new URL('../skills/seenry/assets/base/' + file, import.meta.url));
const browser = await chromium.launch({headless: true, ignoreDefaultArgs: ['--hide-scrollbars'], executablePath: process.env.SEENRY_CHROME_PATH});
const errors = [];
try {
  const page = await browser.newPage({viewport: {width: 1440, height: 900}});
  page.on('pageerror', e => errors.push(e.message));
  const accordion = '<details><summary>More</summary><div style="height:1400px"></div></details>';
  await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width">
    <style>#anchor{margin-inline:auto;width:70%} #pin{position:fixed;right:10px;top:8px}</style>
    <main id="anchor">
      <button class="btn" data-open="editor">Edit</button><button class="btn" data-open="sheet">Inspect</button>
      <div data-unfold><button class="btn">Share</button><div class="unfolds" hidden><button>Lee</button><button>Ash</button></div></div>
      <div data-pick><button class="btn" aria-haspopup="listbox"><span data-label>Oak</span></button>
        <div class="menu" popover role="listbox"><div class="menu-item" role="option" aria-selected="true">Oak</div><div class="menu-item" role="option">Elm</div></div>
      </div>
    </main>
    <span id="pin">Help</span>
    ${accordion}
    <template id="layers">
      <dialog id="editor" class="dialog"><input autofocus>${accordion}<button data-close>Close</button></dialog>
      <dialog id="sheet" class="sheet"><div class="grab"></div><header class="sheet-head">Item</header>
        <main class="sheet-body" style="min-height:250px">${accordion}</main><footer class="sheet-foot"><button data-close>Close</button></footer></dialog>
    </template>`);
  await page.addStyleTag({path: asset('base.css')});
  await page.addScriptTag({path: asset('base.js')});
  const settle = () => page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running'), null, {timeout: 5000});
  const anchors = () => page.evaluate(() => [anchor.getBoundingClientRect().x, pin.getBoundingClientRect().x, scrollY]);
  const short = await anchors();
  // No dialog or app shell is present when the page first grows.
  const summary = page.locator('body > details > summary');
  await summary.click();
  assert.ok(await page.evaluate(() => innerWidth > document.documentElement.clientWidth), 'a classic scrollbar takes space');
  assert.deepEqual(await anchors(), short, 'expanding an accordion keeps both anchors still');
  await summary.click();
  assert.deepEqual(await anchors(), short, 'collapsing an accordion keeps both anchors still');
  await page.evaluate(() => document.body.append(layers.content));
  assert.deepEqual(await anchors(), short, 'mounting a dialog on a short page keeps both anchors still');
  for (const id of ['editor', 'sheet']) {
    const panel = page.locator('#' + id), control = panel.locator('summary');
    const bounds = () => control.evaluate(el => [el.getBoundingClientRect().x, el.getBoundingClientRect().width]);
    await panel.evaluate(el => el.showModal()); await settle();
    assert.deepEqual(await anchors(), short, 'opening ' + id + ' on a short page');
    const before = await bounds();
    assert.equal(await panel.evaluate(el => el.scrollHeight > el.clientHeight), false);
    await control.click();
    assert.ok(await panel.evaluate(el => el.scrollHeight > el.clientHeight && el.offsetWidth > el.clientWidth));
    assert.deepEqual(await bounds(), before, 'the control stays in place when ' + id + ' starts scrolling');
    await control.click();
    assert.deepEqual(await bounds(), before, 'the control stays in place when ' + id + ' stops scrolling');
    await panel.evaluate(el => el.close()); await settle();
    assert.deepEqual(await anchors(), short, 'closing ' + id + ' on a short page');
  }

  await page.locator('#editor details').evaluate(el => el.open = true);
  await page.evaluate(() => { document.body.style.cssText = 'padding-top:900px; height:2600px'; scrollTo(0, 800); });
  const long = await anchors();
  assert.deepEqual(long, [...short.slice(0, 2), 800], 'adding scrollable content keeps the column and fixed control in place');

  await page.locator('[data-open=editor]').click();
  await settle();
  assert.deepEqual(await anchors(), long);
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden');
  await page.mouse.move(12, 12); await page.mouse.wheel(0, 240);
  await page.mouse.move(720, 440); await page.mouse.wheel(0, 240);
  await page.waitForFunction(() => editor.scrollTop > 0);
  assert.deepEqual(await anchors(), long, 'only the dialog scrolls');
  await page.keyboard.press('Escape');
  assert.deepEqual(await anchors(), long);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.open), 'editor');
  await page.evaluate(() => editor.show());
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden', 'non-modal dialogs leave the page usable');
  await page.evaluate(() => editor.close());

  // Negative control. Even browsers with overlay scrollbars must catch a shifting column.
  const drift = await page.addStyleTag({content: 'html:has(dialog:modal) #anchor {padding:0; width:60%}'});
  await page.evaluate(() => editor.showModal());
  assert.notDeepEqual(await anchors(), long);
  await page.evaluate(() => editor.close()); await drift.evaluate(el => el.remove());

  // Sample an actual CSS exit. The body and header must stay a column until the last frame.
  await page.mouse.click(12, 12);
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({width, height: 800});
    await page.evaluate(() => sheet.showModal()); await settle();
    const trace = await page.evaluate(() => {
      const shape = () => [sheet.offsetHeight, sheet.querySelector('header').offsetWidth, sheet.querySelector('footer').offsetTop];
      const before = shape();
      sheet.close();
      const exit = sheet.getAnimations().find(a => a.transitionProperty === 'translate');
      if (!exit) return null;
      exit.currentTime = exit.effect.getTiming().duration / 2;
      return [before, shape()];
    });
    assert.ok(trace, 'the sheet has a real exit');
    assert.deepEqual(trace[0], trace[1], 'attached sheet contents at ' + width);
    await settle();
  }

  // Use real pointer capture. A cancelled gesture and its eventual pointerup cannot dismiss the sheet.
  await page.evaluate(() => {
    sheet.showModal();
    document.querySelector('.grab').onpointerdown = e => window.pointer = e.pointerId;
  });
  await settle();
  const pull = async () => {
    const r = await page.locator('.grab').boundingBox();
    await page.mouse.move(r.x + 20, r.y + 6); await page.mouse.down();
    await page.mouse.move(r.x + 20, r.y + 170, {steps: 3});
  };
  await pull();
  await page.evaluate(() => document.querySelector('.grab').dispatchEvent(new PointerEvent('pointercancel', {pointerId: window.pointer})));
  await page.mouse.up(); await settle();
  assert.equal(await page.evaluate(() => sheet.open), true);
  await pull(); await page.mouse.up();
  assert.equal(await page.evaluate(() => sheet.open), false, 'release commits before animation finishes');
  await page.evaluate(() => sheet.showModal()); await settle();
  assert.equal(await page.evaluate(() => sheet.open), true, 'no stale dismissal after reopening');
  await page.keyboard.press('Escape');

  // Reopen while closing, then spend a full animation cycle in the newer state.
  await page.mouse.click(15, 15);
  const unfold = await page.evaluate(() => {
    const box = document.querySelector('[data-unfold]'), set = box.querySelector('.unfolds');
    kit.unfold(box); set.offsetWidth; kit.unfold(box, false);
    const closed = [set.hidden, set.inert, box.querySelector('button').inert];
    const fade = set.getAnimations().find(a => a.transitionProperty === 'opacity');
    fade.currentTime = fade.effect.getTiming().duration / 2;
    const dim = getComputedStyle(set).opacity;
    kit.unfold(box);
    return {closed, dim, resumed: getComputedStyle(set).opacity};
  });
  assert.deepEqual(unfold.closed, [true, true, false]);
  assert.ok(unfold.dim > 0 && unfold.dim < 1 && unfold.dim === unfold.resumed);
  await settle();
  assert.equal(await page.locator('.unfolds').isVisible(), true);
  const state = await page.evaluate(() => {
    const picker = document.querySelector('[data-pick]'), button = picker.querySelector('button'), menu = picker.querySelector('.menu');
    button.click();
    for (const a of menu.getAnimations({subtree: true})) a.finish();
    menu.querySelectorAll('[role=option]')[1].click();
    const selected = [menu.matches(':popover-open'), button.getAttribute('aria-expanded'), document.activeElement === button, button.textContent];
    const fold = menu.getAnimations().find(a => a.id === 'picker');
    fold.currentTime = fold.effect.getTiming().duration / 2;
    const before = menu.getBoundingClientRect();
    button.click();
    const after = menu.getBoundingClientRect();
    return {selected, shift: Math.hypot(before.x - after.x, before.y - after.y)};
  });
  assert.deepEqual(state.selected, [false, 'false', true, 'Elm']);
  assert.ok(state.shift < 0.5, 'the new selection changes the origin without displacing the menu');
  await settle();
  assert.equal(await page.evaluate(() => document.activeElement.matches('.menu:popover-open [aria-selected=true]')), true);
  await page.keyboard.press('Escape');

  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.locator('[data-open=sheet]').click(); await settle();
  const fade = await page.evaluate(() => {
    const y = sheet.getBoundingClientRect().top;
    sheet.close();
    return [y, sheet.getBoundingClientRect().top, sheet.getAnimations().map(a => a.transitionProperty)];
  });
  assert.equal(fade[1], fade[0], 'no jump offscreen at the start of the reduced-motion fade');
  assert.ok(fade[2].includes('opacity') && !fade[2].includes('translate'));
  await settle();

  // A phone owns its scrollbar on a wide screen. In a narrow window the page takes over.
  const phone = await browser.newPage({viewport: {width: 320, height: 700}});
  phone.on('pageerror', e => errors.push(e.message));
  const options = Array.from({length: 24}, (_, i) =>
    `<div class="menu-item" role="option" aria-selected="${i === 18}">${i || 'Private dining'}</div>`).join('');
  await phone.setContent(`<!doctype html><meta name="viewport" content="width=device-width">
    <div class="phone">
      <header class="bar"><h1 class="title">Today</h1><button class="btn push" data-open="add">Add</button></header>
      <section class="page"><div class="row">
        <div data-pick><button class="btn" aria-label="Room" aria-haspopup="listbox"><span data-label data-size-for="Private dining">18</span></button>
          <div class="menu" popover role="listbox" aria-label="Room">${options}</div></div>
        <button class="btn" id="book">Reserve</button>
      </div>${accordion}</section>
      <footer class="tray"><button class="btn">Pay</button></footer>
    </div><dialog class="sheet" id="add" aria-label="Add"><div class="sheet-body">Pick an item</div></dialog>`);
  await phone.addStyleTag({path: asset('base.css')});
  await phone.addScriptTag({path: asset('base.js')});
  const frame = () => phone.evaluate(() => [...document.querySelectorAll('.push, #book, .tray button')].flatMap(n => {
    const b = n.getBoundingClientRect(); return [b.left, b.right];
  }));
  for (const width of [320, 390, 1200]) {
    await phone.setViewportSize({width, height: 700});
    const initial = await frame();
    await phone.locator('summary').click();
    assert.equal(await phone.evaluate(() => document.documentElement.scrollHeight > innerHeight), width <= 600);
    assert.deepEqual(await frame(), initial, 'the phone and tray stay aligned on overflow at ' + width);
    await phone.locator('.push').click();
    assert.deepEqual(await frame(), initial, 'opening a sheet on the scrolling phone at ' + width);
    await phone.keyboard.press('Escape');
    await phone.locator('summary').click();
    assert.deepEqual(await frame(), initial, 'restoring the short phone at ' + width);
  }
  await phone.setViewportSize({width: 320, height: 700});
  const initial = await frame(), trigger = phone.locator('[data-pick] > button');
  await trigger.focus(); await phone.keyboard.press('ArrowDown');
  const menu = await phone.locator('.menu').boundingBox(), focused = await phone.locator('[role=option]:focus').boundingBox();
  assert.ok(focused.y >= menu.y && focused.y + focused.height <= menu.y + menu.height, 'the focused option is inside the scrolled list');
  await phone.keyboard.press('Home'); await phone.keyboard.press('Enter');
  assert.equal(await trigger.getAttribute('aria-label'), 'Room: Private dining');
  assert.deepEqual(await frame(), initial, 'choosing a wider label preserves the adjacent action');
  // Interrupt a programmatic change while its old and new letters are still present.
  const spoken = await trigger.evaluate(button => {
    const box = button.closest('[data-pick]');
    kit.select(box, '19'); kit.wire();
    const during = button.getAttribute('aria-label');
    button.click(); box.querySelectorAll('[role=option]')[4].click();
    return during;
  });
  assert.equal(spoken, 'Room: 19');
  await phone.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running'));
  assert.equal(await trigger.textContent(), '4');
  assert.equal(await trigger.getAttribute('aria-label'), 'Room: 4');
  assert.deepEqual(await frame(), initial, 'choosing a narrower label preserves the adjacent action');
  await phone.close();

  // Exercise the guide's actual enhancement. Content is readable without JS, on a deep jump and with less motion.
  const guide = readFileSync(new URL('../skills/seenry-motion/references/recipes-state.md', import.meta.url), 'utf8');
  const reveal = guide.split('## Scroll reveal')[1].split('## Hold to confirm')[0];
  const css = reveal.split('```css\n')[1].split('```')[0], js = reveal.split('```js\n')[1].split('```')[0];
  for (const reducedMotion of ['no-preference', 'reduce']) {
    await page.emulateMedia({reducedMotion});
    await page.setContent(`<!doctype html><style>:root {--ease-out: ease-out} body {margin:0;height:3000px} ${css}</style>
      <div class="reveal" id="first">Here</div>
      <div class="reveal" id="later" style="position:absolute;top:1000px">Later</div>
      <div class="reveal" id="deep" style="position:absolute;top:1800px">A deep link</div>`);
    assert.equal(await page.locator('#later').evaluate(el => getComputedStyle(el).opacity), '1');
    await page.evaluate(() => {
      scrollTo(0, 0);
      window.arrivals = [];
      document.addEventListener('animationstart', e => window.arrivals.push(e.target.id));
    });
    await page.addScriptTag({content: js});
    await page.evaluate(() => scrollTo(0, 250));
    if (reducedMotion === 'no-preference') await page.waitForFunction(() => window.arrivals.length, null, {timeout: 3000});
    await settle();
    await page.evaluate(() => scrollTo(0, 1800));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
    assert.deepEqual(await page.evaluate(() => window.arrivals), reducedMotion === 'reduce' ? [] : ['later']);
    assert.equal(await page.locator('#deep').evaluate(el => getComputedStyle(el).opacity), '1');
  }
  assert.deepEqual(errors, []);
  console.log('Base motion passed for gutter, modal scrolling, sheet exits, cancelled gestures, rapid reopen and reduced motion.');
} finally { await browser.close(); }
