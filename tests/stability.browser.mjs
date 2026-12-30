import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {probeInteractions, validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';
import {observeStability} from '../skills/seenry/scripts/interaction_stability.mjs';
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
      if (kind === 'jump') {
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
for (const stability of [{}, {anchors:['#row','#row']}, {scroll:['']}, {anchors:['html'],extra:true}, {anchors:null,scroll:['html']}]) {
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
  const fixed = await run('fixed', 'pass');
  assert.equal(fixed.cases[0].stability.scroll[0].peak, 420);
  assert.equal(fixed.observations.scrollDriftPx, 0);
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
  const navigation = await observeStability(page, {anchors:['nav']}, () => page.locator('a').click());
  assert.ok(await page.evaluate(() => scrollY > 0));
  assert.equal(navigation.status, 'pass');
  assert.deepEqual(navigation.gutters, []);
  const unload = await observeStability(page, {anchors:['nav']}, () => page.goto('data:text/html,new'));
  assert.equal(unload.status, 'unchecked');

  const server = createServer((request,response) => {
    response.setHeader('Content-Type','text/html');
    response.end(markup('jump'));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const [result] = await measureUrl({browser, url:'http://127.0.0.1:' + server.address().port,
      widths:[1024], outcomes:{task:task()}, screenshots:false});
    assert.equal(result.task, 'fail');
    assert.equal(result.interactivity.anchorShiftPx, 24);
  } finally {
    server.close();
  }
  console.log('Measured scroll restoration, gutter changes, transient jumps and missing observations.');
} finally {
  await browser.close();
}
