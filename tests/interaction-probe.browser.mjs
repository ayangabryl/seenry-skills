import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {probeInteractions,validateProbe} from '../skills/seenry/scripts/interaction_probe.mjs';
import {measureLargeText} from '../skills/seenry/scripts/text-fit.mjs';
import {measureScrollbar} from '../skills/seenry/scripts/scrollbar.mjs';
const i=process.argv.indexOf('--playwright');if(i<0)throw Error('Pass --playwright module');const{chromium}=await import(pathToFileURL(process.argv[i+1]).href);
const browser=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});
try{
 const page=await browser.newPage();
 const shell=await browser.newPage();
 await shell.setContent(`<!doctype html><html style="overflow-y:auto!important">
   <style>html::-webkit-scrollbar{width:17px}header{text-align:right}</style>
   <header><a href="/">Private identifier</a></header>`);
 const checkBar=()=>shell.evaluate(measureScrollbar);
 assert.deepEqual(await checkBar(),{scrollbarShiftPx:17});
 assert.equal(await shell.locator('html').getAttribute('style'),'overflow-y:auto!important');
 // A fixed leading edge is insensitive to a changing right gutter. An
 // emulated WebKit scrollbar can ignore stable, unlike a native bar.
 await shell.addStyleTag({content:'header{text-align:left}'});
 assert.deepEqual(await checkBar(),{scrollbarShiftPx:0});
 await shell.evaluate(()=>document.documentElement.style.setProperty('overflow-y','scroll','important'));
 assert.equal(await checkBar(),null);
 await shell.evaluate(()=>document.documentElement.style.setProperty('overflow-y','auto','important'));
 await shell.addStyleTag({content:'html{scrollbar-width:none}'});
 assert.equal(await checkBar(),null);
 await shell.setContent('<!doctype html><style>html{scrollbar-width:none}</style><header><a href="/">Home</a></header>');
 assert.equal(await checkBar(),null);
 assert.equal(await shell.locator('html').getAttribute('style'),null);
 await shell.close();
 const narrow=await browser.newPage({viewport:{width:320,height:640}});
 await narrow.setContent(`<!doctype html><html style="font-size:16px !important">
   <style>body { margin:0 } main { width:12rem } button { display:block; width:125px; font:1rem monospace; white-space:nowrap; overflow:hidden }</style>
   <main><button>Choose date</button><button hidden style="display:none">Secret label</button></main>`);
 await narrow.evaluate(()=>document.body.insertAdjacentHTML('beforeend',
   '<p style="overflow-wrap:anywhere;width:140px;font:1rem monospace">Contemporary dance</p>'));
 assert.deepEqual(await narrow.evaluate(measureLargeText),{splitNumberCount:0,pairedControlWrapCount:0,enlargedOverflowPx:64,enlargedClippedCount:1,enlargedSplitCount:1});
 assert.deepEqual(await narrow.evaluate(()=>[document.documentElement.style.getPropertyPriority('font-size'),document.documentElement.scrollWidth]),['important',320]);
 await narrow.addStyleTag({content:'main, button, p { width:100% !important; white-space:normal }'});
 assert.deepEqual(await narrow.evaluate(measureLargeText),{splitNumberCount:0,pairedControlWrapCount:0,enlargedOverflowPx:0,enlargedClippedCount:0,enlargedSplitCount:0});
 await narrow.setContent(`<!doctype html><style>
  .axis{display:flex;width:0;overflow-wrap:anywhere}
  nav{display:flex;flex-wrap:wrap;width:110px}nav>*{box-sizing:border-box;flex:none;width:50px}
  </style><div class="axis" aria-hidden="true">08</div>
  <nav><button aria-label="Previous day"></button><span>Tue</span><button aria-label="Next day"></button></nav>`);
 const split=await narrow.evaluate(measureLargeText);
 assert.equal(split.splitNumberCount,1);
 assert.equal(split.pairedControlWrapCount,1);
 assert.equal(split.enlargedOverflowPx,0);
 await narrow.addStyleTag({content:'.axis{white-space:nowrap}nav{width:180px}'});
 const intact=await narrow.evaluate(measureLargeText);
 assert.equal(intact.splitNumberCount,0);
 assert.equal(intact.pairedControlWrapCount,0);
 await narrow.addStyleTag({content:'nav{flex-direction:column}'});
 assert.equal((await narrow.evaluate(measureLargeText)).pairedControlWrapCount,0);
 await narrow.close();
 const fixture=async broken=>{await page.setContent('<input data-subtotal value="96"><input data-tip value="12"><input data-people value="3"><output data-total="107.52">107.52</output><span data-share="35.84">35.84</span><button>Reset</button>');await page.evaluate(broken=>{
  let state={subtotal:96,tip:12,people:3};const render=()=>{const n=(state.subtotal*(1+state.tip/100)).toFixed(2);document.querySelector('output').textContent=n;document.querySelector('output').dataset.total=n;document.querySelector('[data-share]').dataset.share=(Number(n)/state.people).toFixed(2);};
  document.querySelector('button').onclick=()=>{state={subtotal:96,tip:12,people:3};for(const k in state)document.querySelector(`[data-${k}]`).value=state[k];render();};
  document.querySelectorAll('input').forEach(el=>el.oninput=e=>{const k=broken?(e.target.dataset.subtotal?'subtotal':e.target.dataset.tip?'tip':'people'):(e.target.hasAttribute('data-subtotal')?'subtotal':e.target.hasAttribute('data-tip')?'tip':'people');state[k]=Number(e.target.value);render();});
 },broken);};
 const a=(value)=>({selector:'output',property:'attribute',name:'data-total',expected:value});
 const spec={controls:['subtotal','tip','people'],cases:[
  {id:'subtotal changes total',control:'subtotal',setup:[{type:'click',selector:'button'}],actions:[{type:'fill',selector:'[data-subtotal]',value:'100'}],before:[a('107.52')],after:[a('112.00')]},
  {id:'tip changes total',control:'tip',setup:[{type:'click',selector:'button'}],actions:[{type:'fill',selector:'[data-tip]',value:'0'}],before:[a('107.52')],after:[a('96.00')]},
  {id:'people preserves bill total',control:'people',setup:[{type:'click',selector:'button'}],actions:[{type:'fill',selector:'[data-people]',value:'4'}],before:[a('107.52')],after:[a('107.52'),{selector:'[data-share]',property:'attribute',name:'data-share',expected:'26.88'}]}
 ]};
 await fixture(true);let report=await probeInteractions(page,spec);assert.equal(report.status,'failed');assert.deepEqual(report.cases.map(c=>c.status),['failed-result','failed-result','passed']);assert.deepEqual(report.missing,[]);
 await fixture(false);report=await probeInteractions(page,spec);assert.equal(report.status,'passed');
 const incomplete={...spec,cases:spec.cases.slice(0,1)};report=await probeInteractions(page,incomplete);assert.equal(report.status,'unverified');assert.deepEqual(report.missing,['tip','people']);
 const precondition={...spec,cases:[{...spec.cases[0],before:[a('wrong')]}]};report=await probeInteractions(page,precondition);assert.equal(report.cases[0].status,'failed-precondition');assert.equal(report.cases[0].actions.length,0);
 // A fast second filter must win even when the earlier request finishes last.
 const asyncFixture = broken => `<!doctype html><button id="slow">Bench A</button><button id="fast">Bench B</button>
 <output>All benches</output><script>{
 let revision=0,completeSlow;
 document.getElementById('slow').onclick=()=>{const current=++revision;document.querySelector('output').textContent='Loading Bench A';
 completeSlow=()=>{if(${broken}||current===revision)document.querySelector('output').textContent='Bench A'};};
 document.getElementById('fast').onclick=()=>{const current=++revision;document.querySelector('output').textContent='Loading Bench B';
 setTimeout(()=>{if(${broken}||current===revision)document.querySelector('output').textContent='Bench B';
 // Resolve the first request after the second result regardless of input scheduling.
 setTimeout(()=>completeSlow?.(),250)},60)}; }</script>`;
 const resultText=expected=>({selector:'output',property:'text',expected});
 const asyncSpec={controls:['filter'],cases:[{id:'latest filter',control:'filter',before:[resultText('All benches')],
  actions:[{type:'click',selector:'#slow'},{type:'click',selector:'#fast'}],
  settle:{timeoutMs:1000,holdMs:400},after:[resultText('Bench B')]}]};
 for(const broken of [true,false]){
  await page.setContent(asyncFixture(broken));
  const asyncReport=await probeInteractions(page,asyncSpec);
  assert.equal(asyncReport.cases[0].status,broken?'failed-result':'passed',JSON.stringify(asyncReport));
  assert.equal(asyncReport.cases[0].settle.status,broken?'interrupted':'held');
 }
 for(const settle of [{timeoutMs:0,holdMs:400},{timeoutMs:1000,holdMs:-1},{timeoutMs:100000,holdMs:0},{timeoutMs:1000,holdMs:3000},{timeoutMs:'1000',holdMs:0}]){
  assert.throws(()=>validateProbe({controls:['filter'],cases:[{...asyncSpec.cases[0],settle}]}));
 }
 const ambiguous={...spec,cases:[{...spec.cases[0],actions:[{type:'fill',selector:'input',value:'4'}]}]};report=await probeInteractions(page,ambiguous);assert.equal(report.cases[0].status,'failed-action');
 await fixture(false);
 const noReload=await probeInteractions(page,{controls:['subtotal'],cases:[{...spec.cases[0],afterReload:[a('112.00')]}]});
 assert.equal(noReload.cases[0].status,'unverified');
 assert.equal(noReload.status,'unverified');
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],actions:[]}]}));assert.throws(()=>validateProbe({...spec,controls:['subtotal','subtotal']}));assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...a('x'),property:'execute'}]}]}));
 await page.setContent(`<div role="tablist"><button role="tab" aria-selected="true">One</button>
   <button role="tab" aria-selected="false" id="next">Two</button></div><output>One</output>`);
 await page.evaluate(() => {
   document.querySelector('#next').onclick = event => {
     const el = event.currentTarget;
     el.setAttribute('aria-selected','true');
     el.style.width = '160px';
     el.previousElementSibling.setAttribute('aria-selected','false');
     document.querySelector('output').textContent = 'Two';
   };
 });
 const tabs = {controls:['tab'],cases:[{
   id:'tabs', control:'tab', actions:[{type:'press',selector:'#next',key:'Enter'}],
   before:[{selector:'output',property:'text',expected:'One'}],
   after:[{selector:'output',property:'text',expected:'Two'}]
 }]};
 report=await probeInteractions(page,tabs);
 assert.equal(report.status,'passed');
 assert.deepEqual(report.observations,{selectionShiftCount:1,maxOpenDialogs:0});
 await page.evaluate(() => {
   document.querySelector('output').textContent='One';
   document.querySelector('#next').onclick=()=>{
     document.querySelector('[role=tablist]').remove();
     document.querySelector('output').textContent='Two';
   };
 });
 report=await probeInteractions(page,tabs);
 assert.equal(report.status,'passed');
 assert.equal(report.observations.selectionShiftCount,undefined);
 assert.equal(report.observations.layeredFocusCount,undefined);
 for (const kind of ['shift','stable','other']) {
   await page.setContent(`<style>
       label {display:inline-block; width:80px} label input {position:absolute;opacity:0}
       label:has(:checked) {width:${kind === 'stable' ? 80 : 112}px}
     </style>
     <fieldset>
       <label><input type="radio" name="${kind === 'other' ? 'shelf' : 'stock'}" checked>All</label>
       <label><input id="low" type="radio" name="stock"><span>Low stock</span></label>
     </fieldset>`);
   const checked = expected => ({selector:'#low',property:'checked',expected});
   const action = kind === 'stable' ? {type:'press',selector:'#low',key:'Space'} : {type:'click',selector:'label span'};
   report = await probeInteractions(page,{controls:['stock'],cases:[{
     id:'pick',control:'stock',actions:[action],before:[checked(false)],after:[checked(true)]
   }]});
   assert.equal(report.status,'passed');
   assert.equal(report.observations.selectionShiftCount, kind === 'other' ? undefined : Number(kind === 'shift'),kind);
 }
 await fixture(false);
 await page.addStyleTag({content:'input {border:0} input:focus {outline:2px solid blue;outline-offset:3px} [data-subtotal] {border:1px solid gray}'});
 report=await probeInteractions(page,spec);
 assert.equal(report.status,'passed');
 assert.deepEqual(report.observations,{maxOpenDialogs:0,layeredFocusCount:1});
 for (const kind of ['replace', 'retitle', 'update', 'stay', 'close', 'stack']) {
   await page.setContent(`<output>One</output>
     <dialog aria-labelledby="item"><h2 id="item">Private identifier</h2>
       <button id="next">Change</button><h2 hidden id="edit">Edit</h2></dialog>
     <dialog aria-label="Edit"></dialog>`);
   await page.evaluate(kind => {
     const [first, second] = document.querySelectorAll('dialog');
     first.showModal();
     const button = document.getElementById('next');
     button.onclick = () => {
       if (kind === 'replace' || kind === 'close') first.close();
       if (kind === 'replace' || kind === 'stack') second.showModal();
       if (kind === 'retitle') {
         button.hidden = true;
         document.getElementById('item').hidden = true;
         document.getElementById('edit').hidden = false;
         first.setAttribute('aria-labelledby', 'edit');
       }
       if (kind === 'update') document.getElementById('item').textContent += ' 2';
       document.querySelector('output').textContent = 'Two';
     };
   },kind);
   report=await probeInteractions(page,tabs);
   assert.equal(report.status,'passed',kind);
   assert.equal(report.observations.maxOpenDialogs,kind === 'stack' ? 2 : 1,kind);
   assert.equal(report.observations.dialogStepCount,
     ['close','stack'].includes(kind) ? undefined : Number(['replace','retitle'].includes(kind)),kind);
   assert.doesNotMatch(JSON.stringify(report),/Private identifier/);
 }
 const downloadCase={id:'export',control:'export',before:[{selector:'output',property:'text',expected:'Ready'}],
   actions:[{type:'click',selector:'#export',download:{filename:'fixture.txt',text:'8'}}],after:[{selector:'output',property:'text',expected:'Ready'}]};
 const downloadSpec={controls:['export'],cases:[downloadCase]};
 assert.doesNotThrow(()=>validateProbe(downloadSpec));
 for(const download of [{filename:'../file',text:'8'},{filename:'file',text:'8'.repeat(65537)},{filename:'file',text:8}]) {
   assert.throws(()=>validateProbe({...downloadSpec,cases:[{...downloadCase,actions:[{...downloadCase.actions[0],download}]}]}));
 }
 assert.throws(()=>validateProbe({...downloadSpec,cases:[{...downloadCase,setup:downloadCase.actions}]}));
 await page.setContent(`<button id="export" onclick="this.textContent='Clicked'">Export</button><output>Ready</output>`);
 report=await probeInteractions(page,downloadSpec);
 assert.equal(report.status,'unverified');
 assert.equal(await page.locator('#export').textContent(),'Export');
 console.log('Interaction probe passed for task results, keyboard selection, layout, focus, dialog changes and missing observations.');
}finally{await browser.close();}
