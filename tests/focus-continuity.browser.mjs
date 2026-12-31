import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {probeInteractions,validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';

const arg = process.argv.indexOf('--playwright');
if (arg < 0) throw Error('Pass --playwright module');
const engineArg = process.argv.indexOf('--engine');
const engine = engineArg < 0 ? 'chromium' : process.argv[engineArg + 1];
const playwright = await import(pathToFileURL(process.argv[arg+1]).href);
const browser = await playwright[engine].launch();
const focus = (selector,property='focused') => ({selector,property,expected:true});
const visible = expected => ({selector:'#panel',property:'visible',expected});
const content = broken => `<!doctype html><style>
  #panel {position:fixed;inset:20px;width:240px;background:white;border:1px solid;padding:12px}
  #panel[hidden] {display:none}
  button:focus-visible {outline:3px solid #124da0}
</style>
<button id="open">Edit record A</button><button id="neighbor">Next record B</button>
<section id="panel" role="dialog" aria-modal="true" aria-label="Edit record" hidden>
 <input id="first" value="A"><button id="last">Close</button>
</section>
<script>
let origin;const panel=document.querySelector('#panel'),first=document.querySelector('#first'),last=document.querySelector('#last');
document.querySelector('#open').onclick=e=>{origin=e.currentTarget;panel.hidden=false;first.focus()};
panel.addEventListener('keydown',e=>{
 if(e.key==='Tab'){
   e.preventDefault();
   if(e.shiftKey) (document.activeElement===first?last:first).focus();
   else if(document.activeElement===last && ${broken}) document.querySelector('#neighbor').focus();
   else (document.activeElement===first?last:first).focus();
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;origin.focus()}
});
last.onclick=()=>{panel.hidden=true;origin.focus()};
</script>`;
const spec = {controls:['edit'],cases:[{
 id:'modal keyboard sequence',control:'edit',before:[visible(false)],
 actions:[
  {type:'click',selector:'#open',check:[focus('#first')]},
  {type:'key',key:'Tab',check:[focus('#last'),focus('#panel','focusWithin')]},
  {type:'key',key:'Tab',check:[focus('#first'),focus('#panel','focusWithin')]},
  {type:'key',key:'Shift+Tab',check:[focus('#last'),focus('#panel','focusWithin')]},
  {type:'key',key:'Escape'}
 ],
 after:[visible(false),focus('#open')]
}]};
try {
 for(const broken of [false,true]){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.setContent(content(broken));
  const report=await probeInteractions(page,spec);
  assert.equal(report.status,broken?'failed':'passed');
  assert.equal(outcomeStatus(report),broken?'fail':'unchecked');
  assert.equal(report.cases[0].status,broken?'failed-result':'passed');
  assert.equal(report.cases[0].actions[2].checks[1].actual,!broken);
  assert.equal(report.observations.focusSequenceFailures>0,broken);
  assert.ok(report.cases[0].after.every(a=>a.passed),'final recovery still succeeds');
  await page.close();
 }
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],actions:[{type:'key',key:'Tab',selector:'#open'}]}]}),/selector/);
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],actions:[{type:'key',key:'Tab',check:[{selector:'#panel',property:'focusWithin',expected:'true'}]}]}]}),/wrong type/);
 console.log('Focus continuity: real tab/reverse/escape, transient escape, final return verified',engine);
} finally { await browser.close(); }
