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
const text=expected=>({selector:'#result',property:'text',expected});
const overflow=(selector,expected)=>({selector,property:'overflowX',expected});
const fixture=broken=>`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html{font-size:32px}body{margin:0}dialog{width:240px;padding:0;border:0;overflow:auto}
 #label{width:${broken?'10rem':'100%'}}#rail{width:100%;overflow-x:auto}#rail>div{width:400px;height:44px;background:#c8d9ee}
 button{min-height:44px}#result{display:block}</style>
<button id="open">Open choice</button><output id="result">Waiting</output>
<dialog id="panel"><div id="label">Choose an option</div><div id="rail"><div>Intentional horizontal course</div></div><button id="apply">Apply</button></dialog>
<script>openButton=document.querySelector('#open');openButton.onclick=()=>panel.showModal();apply.onclick=()=>{result.textContent='Ready';panel.close()}</script>`;
const spec={controls:['choose'],cases:[{
 id:'panel fit through apply',control:'choose',before:[text('Waiting'),overflow('html',0)],
 actions:[{type:'tap',selector:'#open',check:[overflow('#panel',0),overflow('#rail',160),overflow('html',0)]},{type:'tap',selector:'#apply'}],
 after:[text('Ready'),overflow('html',0)]
}]};
try{
 for(const broken of [false,true]){
  const page=await browser.newPage({viewport:{width:320,height:720},hasTouch:true});
  await page.setContent(fixture(broken));
  const report=await probeInteractions(page,spec);
  assert.equal(report.status,broken?'failed':'passed');
  assert.equal(outcomeStatus(report),broken?'fail':'pass');
  assert.equal(report.cases[0].actions[0].checks[0].actual,broken?80:0);
  assert.equal(report.cases[0].actions[0].checks[1].actual,160);
  assert.equal(report.cases[0].actions[0].checks[2].actual,0);
  assert.ok(report.cases[0].after.every(a=>a.passed));
  await page.close();
 }
 const hidden=await browser.newPage();
 await hidden.setContent(fixture(false));
 const hiddenSpec={...spec,cases:[{...spec.cases[0],before:[overflow('#panel',0)]}]};
 assert.equal((await probeInteractions(hidden,hiddenSpec)).cases[0].status,'failed-precondition');
 await hidden.close();
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],before:[overflow('html',-1)]}]}),/nonnegative/);
 console.log('Panel spill: stable root, good and broken panels, deliberate nested travel, and hidden-state rejection',engine);
}finally{await browser.close()}
