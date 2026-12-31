import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const args=process.argv.slice(2);
const opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href);
const browser=await pw[engine].launch();
const base=readFileSync(new URL('../skills/seenry/assets/base/base.js',import.meta.url),'utf8');
const scene=readFileSync(new URL('../skills/seenry/assets/scene/scene.js',import.meta.url),'utf8');

const fixture=`<!doctype html><meta name="viewport" content="width=device-width">
<style>body{margin:12px;background:#f6f2e7;color:#26382f;font:1rem Arial}button{min-height:44px;font:inherit}output{display:block;font-size:2rem;font-variant-numeric:tabular-nums;margin:12px 0}</style>
<h1>Calibrated reading</h1><output id="count" data-value="100">100</output>
<button id="up">Increase</button><button id="down">Decrease</button><button id="retarget">Correct reading</button><button id="instant">Instant</button>
<button id="reveal">Reveal next reading</button>
<div style="height:1100px"></div><p id="scene-count" data-count="100">100</p><div style="height:600px"></div>
<script src="/base.js"></script><script src="/scene.js"></script>
<script>
const count=document.getElementById('count'),format=n=>String(Math.round(n));
window.countValues=[];window.sceneValues=[];window.beforeFrame=null;
function capture(element,values){new MutationObserver(()=>values.push(element.textContent)).observe(element,{childList:true,characterData:true,subtree:true})}
capture(count,window.countValues);capture(document.getElementById('scene-count'),window.sceneValues);
document.getElementById('up').onclick=()=>kit.count(count,200,format,{duration:180});
document.getElementById('down').onclick=()=>kit.count(count,50,format,{duration:180});
document.getElementById('retarget').onclick=()=>{kit.count(count,200,format,{duration:180});kit.count(count,150,format,{duration:180});window.beforeFrame=count.textContent};
document.getElementById('instant').onclick=()=>{kit.count(count,80,format,{duration:0});window.beforeFrame=count.textContent};
document.getElementById('reveal').onclick=()=>document.getElementById('scene-count').scrollIntoView({block:'center'});
</script>`;
const server=createServer((req,res)=>{
  if(req.url==='/base.js'||req.url==='/scene.js'){
    res.setHeader('Content-Type','text/javascript');
    res.end(req.url==='/base.js'?base:scene);
  }else{
    res.setHeader('Content-Type','text/html');
    res.end(fixture);
  }
});

// This controlled timestamp perturbation models the first-frame ordering
// observed in the actual balance trial. It preserves native input and the
// browser's frame/cancellation scheduling; only the first callback timestamp
// for each function is earlier than that function's start time.
function earlyFirstFrame() {
  const native=requestAnimationFrame.bind(window), seen=new WeakSet();
  window.earlyFrames=[];
  window.requestAnimationFrame=callback=>native(timestamp=>{
    if(!seen.has(callback)){
      seen.add(callback);
      const early=timestamp-100;
      window.earlyFrames.push({timestamp,early,now:performance.now()});
      callback(early);
    }else callback(timestamp);
  });
}

const results=[];
function within(values,min,max,description){
  assert.ok(values.length,description+' observed at least one actual mutation');
  for(const value of values)assert.ok(value.trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=min&&Number(value)<=max,
    description+' outside bounds: '+JSON.stringify(values));
}
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  for(const [width,height] of [[320,720],[740,320]]){
    // Real touch with a normal clock proves that correcting a value before
    // the first rendered frame starts at the visible value, not its queued target.
    const rapid=await browser.newPage({viewport:{width,height},hasTouch:true});
    await rapid.goto(origin);
    await rapid.locator('#retarget').tap();
    await rapid.waitForFunction(()=>document.querySelector('#count').countAt===150);
    const retarget=await rapid.evaluate(()=>({beforeFrame:window.beforeFrame,values:window.countValues,final:document.querySelector('#count').textContent}));
    results.push({width,kind:'retarget',...retarget});
    await rapid.close();

    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    await page.addInitScript(earlyFirstFrame);
    await page.goto(origin);
    await page.locator('#up').tap();
    await page.waitForFunction(()=>document.querySelector('#count').countAt===200);
    const up=await page.evaluate(()=>({values:window.countValues.splice(0),final:document.querySelector('#count').textContent}));
    await page.locator('#down').tap();
    await page.waitForFunction(()=>document.querySelector('#count').countAt===50);
    const down=await page.evaluate(()=>({values:window.countValues.splice(0),final:document.querySelector('#count').textContent}));
    await page.locator('#instant').tap();
    await page.waitForFunction(()=>document.querySelector('#count').countAt===80);
    const instant=await page.evaluate(()=>({beforeFrame:window.beforeFrame,values:window.countValues.splice(0),final:document.querySelector('#count').textContent}));
    await page.locator('#reveal').tap();
    await page.waitForFunction(()=>document.querySelector('#scene-count').textContent==='100'&&window.sceneValues.length>1);
    const entering=await page.evaluate(()=>({values:window.sceneValues,earlyFrames:window.earlyFrames}));
    results.push({width,kind:'early',up,down,instant,entering});
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+width+'-scene.png')});
    await page.close();

    const reduced=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    await reduced.goto(origin);
    await reduced.locator('#retarget').tap();
    const calm=await reduced.evaluate(()=>({beforeFrame:window.beforeFrame,final:document.querySelector('#count').textContent,scene:document.querySelector('#scene-count').textContent}));
    results.push({width,kind:'reduced',...calm});
    await reduced.close();
  }
  // Preserve the raw browser evidence before asserting, including on the baseline.
  if(process.env.SEENRY_EVIDENCE_DIR)writeFileSync(join(process.env.SEENRY_EVIDENCE_DIR,engine+'.json'),JSON.stringify(results,null,2));
  for(const result of results){
    if(result.kind==='retarget'){
      assert.equal(result.beforeFrame,'100');
      within(result.values,100,150,'same-frame retarget');
      assert.equal(result.final,'150');
    }else if(result.kind==='early'){
      assert.ok(result.entering.earlyFrames.length>=3,'the early first-frame control was exercised');
      within(result.up.values,100,200,'increase');
      within(result.down.values,50,200,'decrease');
      assert.equal(result.up.final,'200');
      assert.equal(result.down.final,'50');
      assert.equal(result.instant.beforeFrame,'80','zero duration updates synchronously');
      assert.deepEqual(result.instant.values,['80']);
      within(result.entering.values,0,100,'scene entry');
      assert.equal(result.entering.values.at(-1),'100');
    }else{
      assert.equal(result.beforeFrame,'150');
      assert.equal(result.final,'150');
      assert.equal(result.scene,'100');
    }
  }
  console.log('Actual count runtimes: same-frame retarget, early frame bounds, zero duration, scroll entry and reduced motion verified in '+engine);
}finally{server.close();await browser.close()}
