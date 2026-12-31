import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {probeInteractions,validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';

const i=process.argv.indexOf('--playwright');
if(i<0)throw Error('Pass --playwright module');
const j=process.argv.indexOf('--engine');
const engine=j<0?'chromium':process.argv[j+1];
const playwright=await import(pathToFileURL(process.argv[i+1]).href);
const browser=await playwright[engine].launch();
const fixture=overflow=>`<!doctype html><style>
 body{margin:0}#outer{width:240px;overflow:hidden}#shell{width:240px;overflow-x:${overflow};overflow-y:${overflow==='clip'?'visible':'hidden'}}
 #track{width:600px;height:60px;position:relative;background:#cfdfe0}
 #endpoint{position:absolute;left:560px;top:8px;width:36px;height:44px;background:#27685a}
 </style><div id="outer"><div id="shell"><div id="track" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="7" aria-valuenow="0"><button id="endpoint">7</button></div></div></div>
 <output>0</output><script>endpoint.onclick=()=>{document.querySelector('output').textContent='7';track.setAttribute('aria-valuenow',7)}</script>`;
const value=expected=>({selector:'output',property:'text',expected});
const spec={controls:['detent'],cases:[{id:'end',control:'detent',before:[value('0')],actions:[{type:'tap',selector:'#track',at:'#endpoint'}],after:[value('7')]}]};
try{
 for(const overflow of ['hidden','clip','auto']){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.setContent(fixture(overflow));
  const report=await probeInteractions(page,spec);
  const allowed=overflow==='auto';
  assert.equal(report.status,allowed?'passed':'failed',overflow);
  assert.equal(outcomeStatus(report),allowed?'pass':'fail',overflow);
  const position=await page.locator('#shell').evaluate(el=>el.scrollLeft);
  assert.equal(await page.locator('#outer').evaluate(el=>el.scrollLeft),0);
  assert.equal(await page.locator('output').textContent(),allowed?'7':'0');
  if(allowed)assert.ok(position>0);else{
   assert.equal(position,0);
   assert.ok(report.cases[0].blockingClip.length>0);
  }
  await page.close();
 }
 // A deliberate setup reveal positions the actual control before starting
 // the measured action. It cannot silently use a locked scroll owner.
 for(const overflow of ['auto','hidden','clip']){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
  await page.setContent(fixture(overflow));
  const reveal={...spec,cases:[{...spec.cases[0],setup:[{type:'reveal',selector:'#endpoint'}],stability:{anchors:['#endpoint'],scroll:['html','#shell'],viewport:true}}]};
  const report=await probeInteractions(page,reveal);
  const allowed=overflow==='auto';
  assert.equal(report.status,allowed?'passed':'failed');
  assert.equal(outcomeStatus(report),allowed?'pass':'fail');
  if(allowed){
   assert.ok(report.cases[0].setup[0].reveal.travel.some(t=>t.axis==='x'&&t.travelPx>0));
   assert.equal(report.cases[0].stability.scroll[1].peak,0);
  }else{
   assert.equal(report.cases[0].actions.length,0);
   assert.ok(report.cases[0].blockingClip.length);
   assert.equal(await page.locator('#shell').evaluate(el=>el.scrollLeft),0);
  }
  await page.close();
 }
 const twoOwners=await browser.newPage({viewport:{width:390,height:320},hasTouch:true});
 await twoOwners.setContent(`<style>body{margin:0}#shell{margin-top:900px;width:260px;height:180px;overflow:auto}#spacer{height:460px}button{min-height:44px}</style>
  <div id="shell"><div id="spacer"></div><button id="endpoint">7</button><div style="height:80px"></div></div><output>0</output><script>endpoint.onclick=()=>document.querySelector('output').textContent='7'</script>`);
 const reveal={controls:['detent'],cases:[{id:'distant',control:'detent',setup:[{type:'reveal',selector:'#endpoint'}],before:[value('0')],
  actions:[{type:'tap',selector:'#endpoint'}],after:[value('7')],stability:{anchors:['#endpoint'],scroll:['html','#shell'],viewport:true}}]};
 const positioned=await probeInteractions(twoOwners,reveal);
 assert.equal(positioned.status,'passed');
 assert.ok(positioned.cases[0].setup[0].reveal.travel.some(t=>t.root&&t.axis==='y'&&t.travelPx>0));
 assert.ok(positioned.cases[0].setup[0].reveal.travel.some(t=>!t.root&&t.axis==='y'&&t.travelPx>0));
 assert.ok(positioned.cases[0].stability.scroll.every(s=>s.peak===0));
 assert.equal(positioned.cases[0].stability.viewport.peak,0);
 assert.throws(()=>validateProbe({...reveal,cases:[{...reveal.cases[0],actions:reveal.cases[0].setup}]}));
 await twoOwners.close();
 // Navigation can create the real target after the setup input resolves.
 const delayed=await browser.newPage({viewport:{width:390,height:320},hasTouch:true});
 await delayed.setContent('<style>button{min-height:44px}#endpoint{margin-top:500px}</style><button id="open">Open</button><div id="host"></div><output>0</output><script>document.getElementById("open").onclick=()=>setTimeout(()=>{host.innerHTML="<button id=endpoint>7</button>";document.getElementById("endpoint").onclick=()=>document.querySelector("output").textContent="7"},180)</script>');
 const late={controls:['detent'],cases:[{id:'late',control:'detent',setup:[{type:'tap',selector:'#open'},{type:'reveal',selector:'#endpoint'}],before:[value('0')],actions:[{type:'tap',selector:'#endpoint'}],after:[value('7')],stability:{anchors:['#endpoint'],scroll:['html'],viewport:true}}]};
 const lateReport=await probeInteractions(delayed,late);
 assert.equal(outcomeStatus(lateReport),'pass');
 assert.equal(lateReport.cases[0].stability.scroll[0].peak,0);
 assert.ok(lateReport.cases[0].setup[1].reveal.travel.some(t=>t.root&&t.travelPx>0));
 await delayed.close();
 // The owner can cover the coordinate even though an inner clip hides the
 // printed mark. Hitting the owner alone cannot prove the mark was visible.
 const covered=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 await covered.setContent('<style>#track{width:240px;height:65px;background:#ddd}#clip{width:50px;height:60px;overflow:clip;position:relative}#endpoint{position:absolute;left:100px;width:30px;height:44px}</style><div id="track"><div id="clip"><button id="endpoint">7</button></div></div><output>0</output><script>track.onclick=()=>document.querySelector("output").textContent="7"</script>');
 const hiddenMark=await probeInteractions(covered,spec);
 assert.equal(hiddenMark.status,'failed');assert.equal(outcomeStatus(hiddenMark),'fail');
 assert.equal(await covered.locator('output').textContent(),'0');
 await covered.close();
 // Root-lock propagation can hide a distant mark while allowing scripted scroll.
 const root=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 await root.setContent('<style>body{margin:0;overflow:hidden}#track{margin-top:1100px;height:60px}</style><div id="track"><button id="endpoint">7</button></div><output>0</output><script>endpoint.onclick=()=>document.querySelector("output").textContent="7"</script>');
 const locked=await probeInteractions(root,spec);
 assert.equal(locked.status,'failed');assert.equal(outcomeStatus(locked),'fail');
 assert.equal(await root.evaluate(()=>scrollY),0);
 await root.close();
 console.log('Mark reach: user-scrollable travel works, hidden and clipped endpoints cannot silently pan',engine);
}finally{await browser.close()}
