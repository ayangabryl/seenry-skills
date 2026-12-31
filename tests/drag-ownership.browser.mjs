import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const args = process.argv.slice(2);
const option = name => args[args.indexOf('--' + name) + 1];
if (!args.includes('--playwright')) throw Error('Pass --playwright module');
const engine = args.includes('--browser') ? option('browser') : 'chromium';
const pw = await import(pathToFileURL(option('playwright')).href);
const script = readFileSync(new URL('../skills/seenry/assets/base/base.js', import.meta.url));
const styles = readFileSync(new URL('../skills/seenry/assets/base/base.css', import.meta.url));
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/base.css"><style>
body{padding:12px;max-width:600px;margin:auto;background:#eee9d9;color:#2d392c}h1{font:28px Georgia}
#board{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;touch-action:none}
section{border:1px solid #637752;background:#d9e0c8;padding:10px;min-height:80px}
button[data-drag]{display:block;min-height:48px;width:100%;background:#bc7d54;color:#211a15;border:1px solid #765034;font:16px Arial}
</style><h1>Seed tray assignment</h1><div id="board">
<section><button id="a" data-drag>Bean A</button></section><section><button id="b" data-drag>Pea B</button></section>
<section id="left" data-drop>Tray 1</section><section id="right" data-drop>Tray 2</section></div>
<output id="status">No assignment</output><script src="/base.js"></script><script>
window.events=[];window.drops=[];
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])addEventListener(type,e=>events.push({type,id:e.pointerId,trusted:e.isTrusted,target:e.target.id}),true);
kit.drag(document.querySelector('#board'),{drop(el,place){drops.push([el.id,place.id]);place.append(el);document.querySelector('#status').textContent=el.textContent+' → '+place.id}});
</script>`;
const server = createServer((req,res) => {
  if (req.url === '/base.js') { res.setHeader('Content-Type','text/javascript'); res.end(script); }
  else if (req.url === '/base.css') { res.setHeader('Content-Type','text/css'); res.end(styles); }
  else { res.setHeader('Content-Type','text/html'); res.end(fixture); }
});
const browser = await pw[engine].launch();
const state = page => page.evaluate(() => ({
  copies: [...document.querySelectorAll('[data-carried]')].map(el => el.textContent),
  lifted: [...document.querySelectorAll('#board [data-lifted]')].map(el => el.id),
  over: [...document.querySelectorAll('#board [data-over]')].map(el => el.id),
  drops: window.drops.slice(), events: window.events.slice(),
}));
const point = async (page, selector, id) => {
  const rect = await page.locator(selector).boundingBox();
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,id};
};
function clean(record, drops = []) {
  assert.deepEqual(record.copies,[],'no orphaned flying copy');
  assert.deepEqual(record.lifted,[],'no orphaned lifted source');
  assert.deepEqual(record.over,[],'no stale target');
  assert.deepEqual(record.drops,drops);
}
async function touchDriver(page) {
  if (engine === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    return (type,touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  }
  // WebKit Playwright exposes single taps, not native multi-touch. Exercise
  // the same DOM event ownership as an explicitly synthetic negative control.
  return (type,points) => page.evaluate(({type,points}) => {
    const old = window.syntheticTouches ?? new Map();
    const next = new Map(points.map(p => [p.id,p]));
    for (const [id,p] of next) {
      const prior = old.get(id);
      if (prior && prior.x === p.x && prior.y === p.y) continue;
      const target = prior ? document : document.elementFromPoint(p.x,p.y);
      target.dispatchEvent(new PointerEvent(prior?'pointermove':'pointerdown',{
        bubbles:true,pointerType:'touch',pointerId:id,isPrimary:id===1,clientX:p.x,clientY:p.y,button:0,buttons:1,
      }));
    }
    for (const [id,p] of old) if (!next.has(id)) {
      document.dispatchEvent(new PointerEvent(type==='touchCancel'?'pointercancel':'pointerup',{
        bubbles:true,pointerType:'touch',pointerId:id,isPrimary:id===1,clientX:p.x,clientY:p.y,button:0,
      }));
    }
    window.syntheticTouches = next;
  },{type,points});
}
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  for (const [width,height] of [[320,720],[740,320]]) {
    for (const mode of ['pending','active','keyboard-pending','cancel','cancel-pending']) {
      const page = await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
      await page.goto(origin);
      const send = await touchDriver(page);
      const a = await point(page,'#a',1), b = await point(page,'#b',2);
      const left = await point(page,'#left',1), right = await point(page,'#right',2);
      await send('touchStart',[a]);
      if (mode === 'cancel-pending') {
        await send('touchCancel',[]);
        await page.waitForTimeout(260);
        clean(await state(page));
      } else if (mode === 'pending') {
        await send('touchStart',[a,b]);
        await page.waitForFunction(() => document.querySelector('#a[data-lifted]'));
        await page.waitForTimeout(100); // allow any second long-press timer to fire
        const held = await state(page);
        assert.deepEqual(held.copies,['Bean A']); assert.deepEqual(held.lifted,['a']);
        await send('touchMove',[left,right]); await send('touchEnd',[]);
        clean(await state(page),[['a','left']]);
      } else if (mode === 'active') {
        await page.waitForFunction(() => document.querySelector('#a[data-lifted]'));
        await send('touchMove',[left]);
        await send('touchStart',[left,b]); await send('touchMove',[left,right]);
        assert.deepEqual((await state(page)).over,['left'],'secondary move does not redirect the primary drag');
        await send('touchEnd',engine==='chromium'?[right]:[left]);
        const afterOther = await state(page);
        assert.deepEqual(afterOther.drops,[],'secondary release cannot commit');
        assert.deepEqual(afterOther.copies,['Bean A']);
        if (engine==='chromium') {
          const primary = afterOther.events.find(e => e.type==='pointerdown'&&e.target==='a');
          const secondary = afterOther.events.find(e => e.type==='pointerdown'&&e.target==='b');
          assert.ok(primary?.trusted&&secondary?.trusted&&primary.id!==secondary.id);
          assert.ok(afterOther.events.some(e => e.type==='pointerup'&&e.id===secondary.id&&e.trusted));
          assert.ok(!afterOther.events.some(e => e.type==='pointerup'&&e.id===primary.id));
        }
        await send('touchEnd',[]); clean(await state(page),[['a','left']]);
      } else if (mode === 'keyboard-pending') {
        await page.locator('#b').focus(); await page.keyboard.press(' ');
        await page.waitForFunction(() => document.querySelector('#a[data-lifted]'));
        assert.deepEqual((await state(page)).lifted,['a']);
        await send('touchCancel',[]); clean(await state(page));
        await page.locator('#b').focus(); await page.keyboard.press(' ');
        await page.keyboard.press('ArrowRight'); await page.keyboard.press(' ');
        clean(await state(page),[['b','left']]);
      } else {
        await page.waitForFunction(() => document.querySelector('#a[data-lifted]'));
        await send('touchMove',[left]); await send('touchCancel',[]);
        clean(await state(page));
      }
      // A native single tap still works after the previous gesture and cannot carry an item.
      await page.locator('#b').tap(); await page.waitForTimeout(260);
      assert.deepEqual((await state(page)).copies,[]);
      await page.close();
    }
    const page = await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'no-preference'});
    await page.goto(origin);
    const a = await point(page,'#a',1), left = await point(page,'#left',1), right = await point(page,'#right',1);
    const move = p => page.mouse.move(p.x,p.y,{steps:4});
    await move(a); await page.mouse.down(); await move(left);
    await page.keyboard.press('Escape'); await page.mouse.up();
    assert.deepEqual((await state(page)).copies,['Bean A'],'original is still returning');
    await move(a); await page.mouse.down(); await move(right);
    assert.deepEqual((await state(page)).copies,['Bean A'],'re-grab settles the previous copy');
    await page.waitForTimeout(500);
    const held = await state(page);
    assert.deepEqual(held.copies,['Bean A']); assert.deepEqual(held.lifted,['a']); assert.deepEqual(held.over,['right']);
    await page.mouse.up(); clean(await state(page),[['a','right']]);
    await page.close();
  }
  console.log(`${engine}: drag ownership, cancellation, keyboard recovery and interrupted return passed`);
} finally { await browser.close(); server.close(); }
