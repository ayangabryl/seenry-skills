import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {needsTouch, probeInteractions, validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';
import {measureUrl, outcomeStatus} from '../skills/seenry/scripts/measure.mjs';

const html = `<!doctype html><meta name="viewport" content="width=device-width">
<style>
#scale{position:relative;display:flex;width:240px}
button{min-height:44px} output{font-family:system-ui}
output.broken{font-family:serif;font:450 1.2 system-ui,sans-serif}
output.repaired{font:450 1rem/1.2 system-ui,sans-serif}
i{width:60px;height:52px;background:#277;margin-right:4px}
#dial{position:absolute;inset:0;opacity:0}
</style>
<div id="scale"><i></i><i></i><i></i><i id="four"></i><button id="dial">Time</button></div>
<button id="reset">Reset</button><output id="saved"></output>
<script>
const show = value => document.querySelector('output').textContent = value;
show(localStorage.getItem('fixture') || 'unset');
document.querySelector('#dial').onpointerdown = event => {
  const index = Math.floor((event.clientX - event.target.getBoundingClientRect().left)/60);
  const result = event.pointerType + ' ' + (index + 1);
  show(result);
  localStorage.setItem('fixture', result);
};
document.querySelector('#reset').onclick = () => {show('unset');localStorage.clear()};
</script>`;
const mark = {type:'tap', selector:'#dial', at:'#four'};
const read = expected => [{selector:'#saved', property:'text', expected}];
const task = (action = mark, value = 'touch 4') => ({
  controls:['dial'], cases:[{
    id:'four', control:'dial', setup:[{type:'tap',selector:'#reset'}],
    before:read('unset'), actions:[action], after:read(value)
  }]
});
assert.equal(needsTouch(undefined),false);
assert.equal(needsTouch(task()),true);
const setupOnly = task({type:'click',selector:'#dial'});
assert.equal(needsTouch(setupOnly),true);
delete setupOnly.cases[0].setup;
assert.equal(needsTouch(setupOnly),false);
assert.throws(() => validateProbe(task({...mark, at:''})), /Visible mark/);
assert.throws(() => validateProbe(task({...mark, type:'click'})), /only with tap/);
const i = process.argv.indexOf('--playwright');
const pw = await loadPlaywright(i < 0 ? undefined : process.argv[i+1]);
const browser = await openBrowser(pw, 'chromium');
const server = createServer((req,res) => {
  res.setHeader('Content-Type','text/html');
  res.end(html);
});
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1',resolve));
  const url = 'http://127.0.0.1:'+server.address().port;
  const page = await browser.newPage({hasTouch:true});
  await page.goto(url);
  assert.equal(outcomeStatus(await probeInteractions(page,task())), 'pass');
  assert.equal(outcomeStatus(await probeInteractions(page,task(mark, 'touch 3'))), 'fail');
  const expectFont = {selector:'#saved',property:'fontFamily',expected:'system-ui'};
  const fontTest = task();
  fontTest.cases[0].after.push(expectFont);
  await page.locator('#saved').evaluate(el => el.className = 'broken');
  assert.equal(outcomeStatus(await probeInteractions(page,fontTest)), 'fail');
  await page.locator('#saved').evaluate(el => el.className = 'repaired');
  assert.equal(outcomeStatus(await probeInteractions(page,fontTest)), 'pass');
  for (const at of ['#reset','#bad','i','#four']) {
    if (at === '#four') await page.locator(at).evaluate(el => el.style.opacity = '0');
    const result = await probeInteractions(page,task({...mark, at}));
    assert.equal(result.cases[0].status,'failed-action');
    assert.equal(outcomeStatus(result),'unchecked');
  }
  const spec = task();
  spec.cases[0].keep = [expectFont];
  spec.cases[0].afterReload = read('touch 4');
  const [result] = await measureUrl({browser,url,widths:[390],outcomes:{task:spec},screenshots:false});
  assert.equal(result.task,'pass');
  assert.equal(result.interactivity.enlargedTask,'pass');
  console.log('Touch, labelled positions, unavailable marks, saved values and large text passed.');
} finally {
  server.close();
  await browser.close();
}
