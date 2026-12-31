import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {probeInteractions} from '../skills/seenry/scripts/interaction_probe.mjs';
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
