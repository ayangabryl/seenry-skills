import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {probeInteractions, validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';
import {observeStability, recordStability} from '../skills/seenry/scripts/interaction_stability.mjs';
import {measureUrl, outcomeStatus} from '../skills/seenry/scripts/measure.mjs';

const markup = kind => `<!doctype html>
  <style>
    html, #list {overflow-anchor:none}
    html::-webkit-scrollbar {width:${kind === 'fixed' ? 0 : 17}px}
    #list::-webkit-scrollbar {width:13px;height:13px}
    body {margin:0; padding-top:500px; min-height:1900px}
    header {position:fixed;top:0;left:0;right:0;text-align:${kind === 'gutter' ? 'right' : 'left'}}
    #tools {display:inline-block;width:120px}
    #list {width:280px;height:180px;overflow:auto;border:3px solid gray}
    article {width:600px; height:700px; padding:180px 0 0 130px}
    #row {display:inline-block;width:75px}
    button {height:44px}
  </style>
  <header><span id="tools">Toolbar</span></header>
  <div id="list">
    <article><span id="row">Row</span><button id="edit">Edit</button></article>
  </div>
  <output>Draft</output>
  <dialog><button id="apply">Save</button></dialog>
  <script>{
    const kind = ${JSON.stringify(kind)};
    const panel = document.querySelector('dialog'), root = document.documentElement;
    const list = document.getElementById('list'), row = document.getElementById('row');
    let y;
    document.getElementById('edit').onclick = () => {
      y = scrollY;
      panel.showModal();
      root.style.overflowY = 'hidden';
      if (kind === 'fixed') document.body.style.cssText = 'position:fixed;top:-' + y + 'px;width:100%';
      if (kind === 'inner') list.style.overflowY = 'hidden';
    };
    document.getElementById('apply').onclick = () => {
      panel.close();
      root.style.overflowY = '';
      list.style.overflowY = '';
      if (kind === 'fixed') {
        document.body.style.cssText = '';
        window.scrollTo(0, y);
      }
      document.querySelector('output').textContent = 'Saved';
      if (kind === 'jump' || (kind === 'animated' && matchMedia('(prefers-reduced-motion: no-preference)').matches)
          || (kind === 'reduced' && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
        row.style.transform = 'translateY(24px)';
        requestAnimationFrame(() => requestAnimationFrame(() => row.style.transform = ''));
      }
      if (kind === 'root') window.scrollTo(0, 0);
      if (kind === 'inner') list.scrollLeft = 0;
      if (kind === 'replace') row.replaceWith(row.cloneNode(true));
      if (kind === 'resize') row.style.width = '87px';
    };
  }</script>`;

const label = expected => ({selector:'output',property:'text',expected});
const sample = {
  id:'edit row', control:'edit',
  setup:[{type:'scroll',selector:'html',top:420}, {type:'scroll',selector:'#list',top:140,left:96}],
  stability:{anchors:['#tools','#row'], scroll:['html','#list']},
  before:[label('Draft')],
  actions:[{type:'click',selector:'#edit'},{type:'click',selector:'#apply'}],
  after:[label('Saved'),{selector:'#edit',property:'focused',expected:true}]
};
const task = (changes = {}) => ({controls:['edit'], cases:[{...sample,...changes}]});
for (const stability of [{}, {anchors:['#row','#row']}, {scroll:['']}, {anchors:['html'],extra:true}, {anchors:null,scroll:['html']},
  {fitHeight:['html','html']}, {fitWidth:['']}, {fitWidth:[],fitHeight:[]}]) {
  assert.throws(() => validateProbe(task({stability})), TypeError);
}
assert.throws(() => validateProbe(task({setup:[{type:'scroll',selector:'html',top:'80'}]})), TypeError);
assert.throws(() => validateProbe(task({actions:sample.setup})), TypeError);

const i = process.argv.indexOf('--playwright');
const pw = await loadPlaywright(i < 0 ? undefined : process.argv[i+1]);
const browser = await openBrowser(pw, 'chromium', {ignoreDefaultArgs:['--hide-scrollbars']});
try {
  const page = await browser.newPage();
  async function run(kind, expected, changes) {
    await page.setContent(markup(kind));
    const report = await probeInteractions(page, task(changes));
    assert.equal(outcomeStatus(report), expected, kind + ' ' + JSON.stringify(report));
    assert.equal(report.cases[0].after.every(a => a.passed), true);
    assert.doesNotMatch(JSON.stringify(report.observations), /#row|#list|Draft|Saved/);
    return report;
  }
  const stable = await run('stable', 'pass');
  assert.equal(stable.observations.anchorShiftPx, 0);
  assert.equal(stable.observations.scrollDriftPx, 0);
  assert.equal(stable.observations.gutterChangePx, 17);
  assert.equal(stable.observations.stabilityUnchecked, 0);
  const fixed = await run('fixed', 'pass', {stability:{...sample.stability, scrollMode:'return'}});
  assert.equal(fixed.cases[0].stability.scroll[0].peak, 420);
  assert.equal(fixed.observations.scrollDriftPx, 0);
  assert.equal(fixed.observations.scrollPeakPx, 420);
  assert.equal(fixed.observations.heldScrollPeakPx, undefined);
  const unlocked = await run('fixed', 'fail');
  assert.equal(unlocked.observations.heldScrollPeakPx, 420);
  assert.equal(unlocked.observations.scrollDriftPx, 0);
  const moved = await run('gutter', 'fail');
  assert.equal(moved.observations.anchorShiftPx, 17);
  assert.equal(moved.cases[0].stability.anchors[0].end, 0);
  const jump = await run('jump', 'fail');
  assert.deepEqual(jump.cases[0].stability.anchors[1], {peak:24,end:0});
  await page.setContent(markup('resize'));
  const resized = await probeInteractions(page, task({afterReload:[label('Saved')]}), {reload: async () => true});
  assert.equal(resized.observations.anchorShiftPx, 12);
  assert.equal(resized.cases[0].reopened[0].passed, true);
  assert.equal(outcomeStatus(resized), 'fail');
  const root = await run('root', 'fail', {stability:{scroll:['html']}});
  assert.equal(root.observations.scrollDriftPx, 420);
  assert.equal(root.observations.anchorShiftPx, undefined);
  const inner = await run('inner', 'fail', {stability:{anchors:['#tools'],scroll:['#list']}});
  assert.equal(inner.observations.scrollDriftPx, 96);
  assert.equal(inner.observations.anchorShiftPx, 0);
  assert.equal(inner.cases[0].stability.gutters.at(-1).peak, 13);
  await run('resize', 'pass', {stability:{anchors:['#tools']}});
  for (const selector of ['#missing','button','#row']) {
    const unknown = await run('replace','unchecked',{stability:{anchors:[selector]}});
    assert.equal(unknown.status, 'unverified');
    assert.equal(unknown.observations.stabilityUnchecked, 1);
    assert.equal(unknown.observations.anchorShiftPx, undefined);
  }
  const clamped = await run('stable','unchecked',{setup:[{type:'scroll',selector:'#list',top:5000}]});
  assert.equal(clamped.cases[0].actions.length, 0);
  assert.equal(clamped.observations.stabilityUnchecked, 1);
  await assert.rejects(observeStability(page, {anchors:['#tools']}, async () => { throw Error('action'); }), /action/);

  // Intentional navigation scrolls the page. Only the fixed control has a
  // stability promise. A hidden scrollbar gives no gutter evidence.
  await page.setContent(`<!doctype html><style>html{scrollbar-width:none}nav{position:fixed;top:0}
    main{padding-top:1600px}</style><nav><a href="#end">Jump</a></nav><main><b id="end">End</b></main>`);
  const navigation = await observeStability(page, {anchors:['nav'],viewport:true}, () => page.locator('a').click());
  assert.ok(await page.evaluate(() => scrollY > 0));
  assert.equal(navigation.status, 'pass');
  assert.deepEqual(navigation.gutters, []);
  assert.equal(navigation.viewport.peak,0);
  // Some embedded engines throttle painting. A timer can extend the
  // observation period, but it cannot stand in for an animation frame.
  const slow = await browser.newPage();
  await slow.setContent('<header>Saved work</header>');
  await slow.evaluate(() => {
    const paint = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => setTimeout(() => paint(cb), 240);
  });
  const delayed = await observeStability(slow, {anchors:['header']}, async () => {});
  assert.equal(delayed.status, 'pass');
  assert.ok(delayed.frames >= 2);
  await slow.evaluate(() => { window.requestAnimationFrame = () => 0; });
  const paused = await observeStability(slow, {anchors:['header']}, async () => {});
  assert.equal(paused.status, 'unchecked');
  await slow.close();
  const unload = await observeStability(page, {anchors:['nav']}, () => page.goto('about:blank'));
  assert.equal(unload.status, 'unchecked');

  // The document fits, but an independently scrolling shell has 120px
  // of decorative overflow. A real tap focuses a distant input.
  const touch = await browser.newPage({viewport:{width:390,height:640},hasTouch:true});
  const shell = broken => `<!doctype html><meta name="viewport" content="width=device-width">
    <style>html,#shell{scrollbar-width:none}body{margin:0;padding-top:500px;min-height:1600px}header{position:fixed;top:0}
    #shell{position:relative;width:320px;height:240px;overflow:auto;overflow-anchor:none}
    article{position:relative;height:900px;width:320px;overflow:${broken?"visible":"clip"}}
    .bleed{position:absolute;top:20px;left:300px;width:140px;height:80px;background:salmon;pointer-events:none}
    #trigger{position:absolute;top:470px;left:20px;height:44px}
    #destination{position:absolute;top:480px;left:${broken?350:240}px;width:60px}
    </style><header>Queue</header><div id="shell"><article>
    <div class="bleed"></div><button id="trigger">Edit</button><input id="destination" aria-label="Destination">
    </article></div><script>
    trigger.onclick=()=>{destination.focus()};
    </script>`;
  for (const broken of [true,false]) {
    await touch.setContent(shell(broken));
    await touch.evaluate(()=>{scrollTo(0,440);document.querySelector('#shell').scrollTop=420});
    assert.equal(await touch.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
    assert.equal(await touch.locator('#shell').evaluate(el=>el.scrollWidth-el.clientWidth),broken?120:0);
    if (process.env.SEENRY_EVIDENCE_DIR) await touch.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR, `shell-${broken?'broken':'good'}-before.png`)});
    const result = await observeStability(touch,{anchors:['header'],scroll:['html','#shell'],fitWidth:['html','#shell'],viewport:true},
      ()=>touch.locator('#trigger').tap());
    assert.equal(await touch.locator('#destination').evaluate(el=>el===document.activeElement),true);
    assert.equal(result.status,broken?'fail':'pass',JSON.stringify(result));
    assert.equal(result.scroll[1].peak > 1, broken);
    assert.deepEqual(result.fitWidth.map(x => x.peak), [0, broken ? 120 : 0]);
    if (process.env.SEENRY_EVIDENCE_DIR) await touch.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR, `shell-${broken?'broken':'good'}-after.png`)});
  }
  // A visually hidden label outside the list's containing block creates
  // a second scrollbar on an otherwise fixed workspace, even at rest.
  const desk = positioned => `<!doctype html><style>
    body { margin:0 }
    main { height:100vh; overflow:auto; position:${positioned ? 'relative' : 'static'} }
    span { position:absolute; top:850px; overflow:hidden; white-space:nowrap; width:1px; height:1px; clip-path:inset(50%) }
    article { height:950px }
    </style><main><article><span>Time left</span></article></main>`;
  for (const fixed of [false,true]) {
    await touch.setContent(desk(fixed));
    const result = await observeStability(touch, {fitHeight:['html'],fitWidth:['main']},
      () => touch.locator('main').evaluate(el=>el.scrollTop=90));
    assert.equal(result.status, fixed ? 'pass' : 'fail');
    const data = {};
    recordStability(data,result);
    assert.equal(data.fitHeightOverflowPx, fixed ? 0 : 211);
    assert.equal(data.fitWidthOverflowPx, 0);
    assert.equal(await touch.locator('main').evaluate(el=>el.scrollTop),90);
  }
  const missing = await observeStability(touch, {fitHeight:['#gone']},async()=>{});
  assert.equal(missing.status,'unchecked');
  const flash = await observeStability(touch,{fitHeight:['html']},()=>touch.evaluate(()=>{
    document.querySelector('main').style.position='static';
    requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector('main').style.position='relative'));
  }));
  assert.equal(flash.status,'fail');
  assert.deepEqual(flash.fitHeight,[{peak:211,end:0}]);
  // Final restoration can mask visible intermediate scroll movement.
  await touch.setContent(shell(true));
  await touch.evaluate(()=>{scrollTo(0,440);document.querySelector('#shell').scrollTop=420});
  // A busy runner can go 100 ms without painting. Keep the displaced state
  // across a frame so the regression actually presents a visible jump.
  const holdForPaint = () => touch.evaluate(() => new Promise(done =>
    requestAnimationFrame(() => requestAnimationFrame(done))));
  const transient = await observeStability(touch,{anchors:['header'],scroll:['html','#shell']},async()=>{
    await touch.evaluate(()=>{scrollTo(0,460);document.querySelector('#shell').scrollLeft=120});
    await holdForPaint();
    assert.deepEqual(await touch.evaluate(()=>[scrollY,document.querySelector('#shell').scrollLeft]),[460,120]);
    await touch.evaluate(()=>{scrollTo(0,440);document.querySelector('#shell').scrollLeft=0});
  });
  assert.equal(transient.status,'fail',JSON.stringify(transient));
  assert.deepEqual(transient.scroll,[{peak:20,end:0},{peak:120,end:0}]);
  // Pinch zoom changes the visual viewport while fixed layout edges may hold.
  const cdp = await touch.context().newCDPSession(touch);
  const zoom = await observeStability(touch,{anchors:['header'],viewport:true},async()=>{
    await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.5});
    await touch.waitForFunction(()=>visualViewport.scale===1.5,null,{timeout:3000});
    await holdForPaint();
    await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
  });
  assert.equal(zoom.status,'fail',JSON.stringify(zoom));
  assert.ok(zoom.viewport.peak > 1);
  assert.equal(zoom.viewportScale.peak,.5);
  await touch.close();

  const server = createServer((request,response) => {
    response.setHeader('Content-Type','text/html');
    response.end(markup(request.url.slice(1)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    for (const [route,kind] of [['animated','task'], ['reduced','recovery'], ['stable','task']]) {
      const [result] = await measureUrl({browser, url:'http://127.0.0.1:' + server.address().port + '/' + route,
        widths:[1024], outcomes:{[kind]:task()}, screenshots:false});
      assert.equal(result[kind], route === 'stable' ? 'pass' : 'fail', route);
      assert.equal(result.interactivity.anchorShiftPx, route === 'stable' ? 0 : 24);
      assert.equal(result.interactivity.stabilityUnchecked, 0);
    }
  } finally {
    server.close();
  }
  console.log('Measured scroll restoration, gutter changes, transient jumps and missing observations.');
} finally {
  await browser.close();
}
