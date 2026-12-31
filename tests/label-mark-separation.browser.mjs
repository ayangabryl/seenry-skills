import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,verify,validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2);
const option=name=>args[args.indexOf('--'+name)+1];
if(!args.includes('--playwright')) throw Error('Pass --playwright module');
const engine=args.includes('--browser')?option('browser'):'chromium';
const pw=await import(pathToFileURL(option('playwright')).href);
const browser=await pw[engine].launch();
const clearance=(expected=true,minGapPx=2,against='#symbol')=>({selector:'#label',property:'labelMarkSeparated',against,minGapPx,expected});
const text=expected=>({selector:'#reading',property:'text',expected});
const spec={controls:['count'],cases:[{id:'count',control:'count',before:[text('14/20'),clearance()],actions:[{type:'tap',selector:'#save'}],after:[text('17/20'),clearance()],afterReload:[text('17/20'),clearance()]}]};
for(const invalid of [0,.49,65,Infinity,NaN,'2',undefined])assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...clearance(),minGapPx:invalid}]}]}),/minGapPx/);
assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[clearance(true,2,'#label')]}]}),/distinct/);
assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[clearance('true')]}]}),/wrong type/);

const fixture=broken=>`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>body{margin:12px;font:1rem Arial;background:#f4eed9;color:#34412c}button{min-height:44px;font:inherit}
.cell{width:100px;min-height:100px;position:relative;display:grid;grid-template-rows:1fr auto;place-items:center;gap:8px;background:#d9e1c8;border:1px solid #74895f;padding:6px}.cell svg{width:45px;height:45px}.cell span{font-size:.9rem;line-height:1.2}.overlap span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}</style>
<h1>Germination count</h1><button id="save">Save count</button><p id="reading"></p><div class="cell" id="cell"><svg viewBox="0 0 40 40"><path id="symbol" d="M20 33V17Q10 16 8 6Q20 6 20 17Q23 5 34 7Q32 20 20 21" fill="none" stroke="#526445" stroke-width="3"/></svg><span id="label">17</span></div>
<script>function draw(saved){document.querySelector('#reading').textContent=saved?'17/20':'14/20';document.querySelector('#cell').classList.toggle('overlap',${broken}&&saved);localStorage.countSaved=String(saved)}draw(localStorage.countSaved==='true');document.querySelector('#save').onclick=()=>draw(true);</script>`;
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(fixture(req.url==='/broken'))});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  for(const broken of [false,true])for(const [width,height] of [[320,720],[740,320]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto(origin+(broken?'/broken':'/good'));
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0];
    assert.equal(outcomeStatus(report),broken?'fail':'pass',JSON.stringify(result));
    assert.equal(result.before[1].actual,true);assert.ok(result.before[1].gapPx>=2);
    assert.equal(result.after[0].passed,true);assert.equal(result.after[1].actual,!broken);
    if(broken){
      assert.equal(result.after[1].gapPx,0);
      await page.reload();const reopened=await verify(page,[text('17/20'),clearance(false)]);
      assert.ok(reopened.every(a=>a.passed),JSON.stringify(reopened));
    }else{assert.ok(result.after[1].gapPx>=2);assert.ok(result.reopened.every(a=>a.passed));}
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+(broken?'broken':'good')+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const shape='<svg width="80" height="60"><rect id="symbol" x="5" y="5" width="40" height="30" fill="green"/></svg>';
  const label='<span id="label">17</span>';
  await page.setContent(`<div style="display:flex;align-items:center;gap:20px">${shape}${label}</div>`);
  const simple=(await verify(page,[clearance()]))[0];assert.equal(simple.passed,true);assert.ok(simple.gapPx>=20);
  // The label can sit inside the SVG *viewport* whitespace without overlap
  // with the declared actual shape. A box check against the root would fail.
  await page.setContent(`<div style="position:relative;width:100px;height:80px">${shape}<span id="label" style="position:absolute;left:55px;top:10px">17</span></div>`);
  const whitespace=(await verify(page,[clearance()]))[0];assert.equal(whitespace.passed,true);assert.ok(whitespace.gapPx>=9);
  // A label's union box can cover empty space beside a wrapped line.
  // Evaluate actual text fragments separately and catch only the real overlap.
  const wrap=left=>`<div style="position:relative;width:100px;height:60px"><span id="label" style="display:block;width:90px;font:16px/20px Arial">Longerword x</span><svg style="position:absolute;left:${left}px;top:24px" width="20" height="12"><rect id="symbol" width="20" height="12" fill="green"/></svg></div>`;
  await page.setContent(wrap(60));
  assert.equal(await page.locator('#label').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length}),2);
  const wrapped=(await verify(page,[clearance()]))[0];assert.equal(wrapped.passed,true,JSON.stringify(wrapped));
  await page.setContent(wrap(0));
  const touched=(await verify(page,[clearance(false)]))[0];assert.equal(touched.passed,true);assert.equal(touched.gapPx,0);
  // No requirement that an explicitly declared pair be currently in the
  // browser viewport, provided deliberate page scrolling can reveal it.
  await page.setContent(`<div style="height:1300px"></div><div style="display:flex;gap:20px">${shape}${label}</div>`);
  assert.equal((await verify(page,[clearance()]))[0].passed,true);
  for(const [markup,reason] of [
    [`${shape}<span id="label" style="display:none">17</span>`,/rendered|visible/],
    [`${shape}<span id="label" style="color:transparent">17</span>`,/paint/],
    [`${shape}<span id="label"><b>17</b></span>`,/leaf HTML/],
    [`${shape}${label}<svg><rect id="symbol" width="10" height="10"/></svg>`,/exactly once/],
    [`${label}<div id="symbol">Graphic</div>`,/SVG geometry/],
    [`${label}<svg><rect id="symbol" width="20" height="20" fill="none"/></svg>`,/graphic paint/],
    [`${label}<svg><rect id="symbol" width="20" height="20" opacity="0"/></svg>`,/visible label and mark/],
    [`${label}<svg><rect id="symbol" width="20" height="20" style="clip-path:inset(2px)"/></svg>`,/clipped/],
    [`${label}<svg><rect id="symbol" width="20" height="20" style="filter:opacity(0)"/></svg>`,/filtered/],
    [`${shape}<span id="label" style="filter:opacity(0)">17</span>`,/filtered/],
    [`${shape}<span id="label" style="display:inline-block;transform:perspective(200px) rotateX(20deg)">17</span>`,/nonplanar/],
    [`<div style="height:10px;overflow:hidden">${shape}</div>${label}`,/clipping/],
  ]){
    await page.setContent(markup);
    const result=(await verify(page,[clearance()]))[0];assert.equal(result.passed,false,markup);assert.match(result.error,reason,JSON.stringify(result));
  }
  await page.setContent(`<div id="scroll" style="height:60px;width:220px;overflow:auto"><div style="height:100px"></div><div style="display:flex;gap:20px">${shape}${label}</div><div style="height:100px"></div></div>`);
  const clipped=(await verify(page,[clearance()]))[0];assert.equal(clipped.passed,false);assert.match(clipped.error,/clipping boundary/);
  await page.locator('#scroll').evaluate(e=>e.scrollTop=100);assert.ok((await verify(page,[clearance()]))[0].passed);
  assert.equal(await page.locator('#scroll').evaluate(e=>e.scrollTop),100);
  await page.close();
  const before={...clearance(false),actual:false,passed:true},after={...clearance(),actual:true,passed:true};
  assert.equal(outcomeStatus({status:'passed',cases:[{status:'passed',before:[before],after:[after],actions:[{action:{type:'tap',selector:'#save'}}]}]}),'unchecked','layout alone cannot prove a task outcome');
  console.log('Declared label-to-mark clearance: actual touch/reload, shape whitespace, overlapping label, deliberate travel and unsupported geometry verified in '+engine);
}finally{server.close();await browser.close()}
