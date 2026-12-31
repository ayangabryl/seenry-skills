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
assert.equal(needsTouch(task({...mark,type:'cancelTap'})),true);
assert.throws(()=>validateProbe(task({type:'cancelTap',selector:'#dial'})), /Visible mark/);
const setupOnly = task({type:'click',selector:'#dial'});
assert.equal(needsTouch(setupOnly),true);
delete setupOnly.cases[0].setup;
assert.equal(needsTouch(setupOnly),false);
assert.throws(() => validateProbe(task({...mark, at:''})), /Visible mark/);
assert.throws(() => validateProbe(task({...mark, type:'click'})), /only with tap/);
const i = process.argv.indexOf('--playwright');
const pw = await loadPlaywright(i < 0 ? undefined : process.argv[i+1]);
const engineIndex = process.argv.indexOf('--browser');
const engine = engineIndex < 0 ? 'chromium' : process.argv[engineIndex+1];
const browser = await openBrowser(pw, engine);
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
  // Quarter-hour detents on an arc. The actual printed endpoint marks
  // must map exactly; cancelling a new press must preserve the saved value.
  const dial = kind => `<!doctype html><meta name="viewport" content="width=device-width">
    <style>body{font:16px system-ui;margin:12px}#arc{position:relative;width:280px;height:230px;touch-action:none;background:#eee}
    #arc span{position:absolute;width:12px;height:16px;background:#245e55;transform:translate(-50%,-50%)}
    output{display:block;font-size:1.5rem}#arc:focus-visible{outline:2px solid #245e55}</style>
    <div id="arc" role="slider" tabindex="0" aria-label="Time" aria-valuemin="360" aria-valuemax="600"></div>
    <output id="time"></output><output id="cancelled">0</output>
    <script>
    const kind=${JSON.stringify(kind)}, arc=document.querySelector('#arc'), time=document.querySelector('#time');
    let saved=Number(localStorage.getItem('detent')||480), pending=saved;
    function render(n){arc.setAttribute('aria-valuenow',n);time.textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
    function commit(n){saved=n;localStorage.setItem('detent',n);render(n)}
    for(let i=0;i<=16;i++){const angle=(-120+15*i)*Math.PI/180, mark=document.createElement('span');
      mark.id='detent-'+i;mark.style.left=140+95*Math.sin(angle)+'px';mark.style.top=120-95*Math.cos(angle)+'px';arc.append(mark)}
    function value(e){const r=arc.getBoundingClientRect();const angle=Math.atan2(e.clientX-r.left-140,120-(e.clientY-r.top))*180/Math.PI;
      const step=Math.max(0,Math.min(16,Math.round((angle+120)/15)));
      return 360+15*(kind==='endpoint'?Math.max(1,Math.min(15,step)):step)}
    arc.onpointerdown=e=>{arc.setPointerCapture(e.pointerId);pending=value(e);render(pending);if(kind==='cancel')commit(pending)};
    arc.onpointermove=e=>{if(arc.hasPointerCapture(e.pointerId)){pending=value(e);render(pending)}};
    arc.onpointerup=()=>commit(pending);
    arc.onpointercancel=()=>{render(saved);document.querySelector('#cancelled').textContent='1'};
    arc.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();commit(Math.max(360,Math.min(600,saved+(e.key==='ArrowRight'?15:-15))))}};
    render(saved);
    </script>`;
  const dialServer = createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(dial(req.url.slice(1)))});
  await new Promise(resolve=>dialServer.listen(0,'127.0.0.1',resolve));
  try {
    const markAt=(type,i)=>({type,selector:'#arc',at:'#detent-'+i});
    const resultAt=(time,minutes)=>[{selector:'#time',property:'text',expected:time},
      {selector:'#arc',property:'attribute',name:'aria-valuenow',expected:String(minutes)}];
    const endpointSpec={controls:['arc'],cases:[
      {id:'first',control:'arc',before:resultAt('8:00',480),actions:[markAt('tap',0)],after:resultAt('6:00',360),afterReload:resultAt('6:00',360)},
      {id:'last',control:'arc',before:resultAt('6:00',360),actions:[markAt('tap',16)],after:resultAt('10:00',600),afterReload:resultAt('10:00',600)},
      {id:'cancel',control:'arc',before:[{selector:'#cancelled',property:'text',expected:'0'}],actions:[markAt('cancelTap',4)],after:[{selector:'#cancelled',property:'text',expected:'1'}],keep:resultAt('10:00',600),afterReload:resultAt('10:00',600)},
      {id:'keyboard',control:'arc',before:resultAt('10:00',600),actions:[{type:'press',selector:'#arc',key:'ArrowLeft'}],after:resultAt('9:45',585),afterReload:resultAt('9:45',585)}
    ]};
    for(const kind of engine==='chromium'?['endpoint','cancel','good']:['endpoint','good']){
      const ctx=await browser.newContext({hasTouch:true,viewport:{width:390,height:640}});
      const dialPage=await ctx.newPage();
      await dialPage.goto('http://127.0.0.1:'+dialServer.address().port+'/'+kind);
      const spec=engine==='chromium'?endpointSpec:{...endpointSpec,cases:endpointSpec.cases.filter(c=>c.id!=='cancel')};
      const result=await probeInteractions(dialPage,spec,{reload:async()=>{await dialPage.reload();return true}});
      assert.equal(outcomeStatus(result),kind==='good'?'pass':'fail',kind+JSON.stringify(result));
      if(kind==='endpoint')assert.equal(result.cases[0].status,'failed-result');
      if(kind==='cancel'){
        assert.equal(result.cases[2].status,'failed-result');
        assert.ok(result.cases[2].after.some(a=>a.property==='text'&&a.actual==='7:00'&&!a.passed));
      }
      if(kind==='good'){
        assert.equal(result.cases.every(c=>c.reopened.every(a=>a.passed)),true);
        if(engine==='webkit'){
          const unsupported={controls:['arc'],cases:[{...endpointSpec.cases[2],keep:resultAt('9:45',585),afterReload:resultAt('9:45',585)}]};
          const unavailable=await probeInteractions(dialPage,unsupported);
          assert.equal(outcomeStatus(unavailable), 'unchecked');
          assert.equal(unavailable.status,'unverified');
          assert.match(unavailable.cases[0].error,/unavailable in this engine/);
        }
      }
      await ctx.close();
    }
  } finally {dialServer.close();}
  console.log('Touch, labelled positions, unavailable marks, saved values and large text passed.');
} finally {
  server.close();
  await browser.close();
}
