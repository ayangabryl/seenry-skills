import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,validateProbe,verify} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2);
const opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href);
const browser=await pw[engine].launch();
const initial=['A','C','B','D'],correct=['A','B','C','D'];
const sequence=(order,expected)=>({selector:'#grid',property:'attributeSequence',children:':scope > .slot',name:'data-id',order,expected});
const spec={controls:['arrange'],cases:[{id:'arrange',control:'arrange',
  before:[sequence('dom',initial),sequence('row-major',initial)],
  actions:[{type:'tap',selector:'#arrange'}],
  after:[sequence('dom',correct),sequence('row-major',correct)],
  afterReload:[sequence('dom',correct),sequence('row-major',correct)]
}]};
for(const invalid of [{...sequence('dom',[]),expected:'ABC'},{...sequence('dom',[]),expected:[null]},{...sequence('dom',[]),expected:Array(121).fill('A')},{...sequence('dom',[]),order:'css'},{...sequence('dom',[]),children:''}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[invalid]}]}),/sequence|Sequence/);
}
const server=createServer((req,res)=>{
  const broken=req.url==='/broken';
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#eee9df;font:1rem Arial}'+
    '#grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:16px 0}.slot{background:#b57345;color:white;min-height:60px;padding:6px;display:grid;place-items:center}'+
    '@media(max-width:500px){#grid{grid-template-columns:repeat(2,minmax(0,1fr))}}button{min-height:44px;font:inherit}'+
    '#grid.broken [data-id=A]{order:1}#grid.broken [data-id=B]{order:3}#grid.broken [data-id=C]{order:2}#grid.broken [data-id=D]{order:4}</style>'+
    '<button id="arrange">Arrange slots</button><div id="grid"></div><script>const grid=document.getElementById("grid");'+
    'function show(saved){const ids=saved?["A","B","C","D"]:["A","C","B","D"];grid.replaceChildren(...ids.map(id=>{const el=document.createElement("div");el.dataset.id=id;el.className="slot";el.textContent=id;return el}));grid.classList.toggle("broken",saved&&'+broken+')}'+
    'show(localStorage.getItem("arranged")==="yes");document.getElementById("arrange").onclick=()=>{localStorage.setItem("arranged","yes");show(true)};</script>');
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const broken of [true,false])for(const [width,height] of [[320,720],[740,320]])for(const enlarged of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(enlarged)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+(broken?'/broken':'/good'));
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    assert.equal(outcomeStatus(report),broken?'fail':'pass');
    assert.deepEqual(report.cases[0].after[0].actual,correct);
    assert.deepEqual(report.cases[0].after[1].actual,broken?initial:correct);
    if(!broken)assert.deepEqual(report.cases[0].reopened.map(check=>check.actual),[correct,correct]);
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+(broken?'broken':'good')+'-'+width+'-'+enlarged+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  // A DOM sequence is not a visual certificate. Ambiguous and clipped
  // descendants must not silently appear as a passing physical order.
  for(const [markup,reason] of [
    ['<div id="grid"><div class="slot" data-id="A">A</div><div class="slot" data-id="B" hidden>B</div></div>',/hidden descendant/],
    ['<div id="grid" style="width:50px;overflow:hidden"><div class="slot" data-id="A" style="width:100px">A</div></div>',/clipped/],
    ['<div id="grid"><div class="slot" style="position:absolute;left:10px;top:10px;width:40px;height:40px" data-id="A">A</div><div class="slot" style="position:absolute;left:15px;top:15px;width:40px;height:40px" data-id="B">B</div></div>',/overlapping/],
    ['<div id="grid"><div class="slot" style="position:absolute;left:10px;top:10px;width:40px;height:40px" data-id="A">A</div><div class="slot" style="position:absolute;left:80px;top:15px;width:40px;height:40px" data-id="B">B</div></div>',/staggered/],
    ['<div id="grid"><div class="slot">A</div></div>',/exact attribute/]
  ]){
    await page.setContent(markup);
    const observed=(await verify(page,[sequence('row-major',['A','B'])]))[0];
    assert.equal(observed.passed,false);assert.match(observed.error,reason);
  }
  await page.setContent('<div id="grid"></div>');
  assert.equal((await verify(page,[sequence('row-major',[])]))[0].passed,true);
  await page.setContent('<div id="grid"><div class="slot" data-id="A">A</div><div class="slot" data-id="A">A</div></div>');
  assert.equal((await verify(page,[sequence('row-major',['A','A'])]))[0].passed,true);
  console.log('Exact sequences: real input, DOM versus physical row-major order, reload, repeated values, empty state and unavailable geometry verified in '+engine);
}finally{server.close();await browser.close()}
