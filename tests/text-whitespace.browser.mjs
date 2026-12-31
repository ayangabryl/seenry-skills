import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,validateProbe,verify} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';
const args=process.argv.slice(2),opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href),browser=await pw[engine].launch();
const first='A b',second=' A b ',space=(text=first,minSpaceEm=.1)=>({selector:'#line',property:'textWhitespace',expected:{text,minSpaceEm}}),exact=expected=>({selector:'#line',property:'attribute',name:'data-line',expected});
const spec={controls:['compose'],cases:[{id:'compose',control:'compose',before:[space(),exact(first)],actions:[{type:'tap',selector:'#select'}],after:[space(second),exact(second)],afterReload:[space(second),exact(second)]}]};
for(const invalid of [{text:''},{text:'ABC'},{text:'  '},{text:'A\tB'},{text:'A é'},{text:'A '.repeat(33)},{minSpaceEm:0},{minSpaceEm:3},{minSpaceEm:.1001}])assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...space(),expected:{...space().expected,...invalid}}]}]}),/Text whitespace/);
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#e8e7dc;color:#303b40;font:1rem/1.4 Arial}button{font:inherit;min-height:44px}#line{font:1.5rem Georgia,serif;white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f0df;min-height:1.6em}</style><h1>Composition proof</h1><button id="select">Commit line</button><p id="line"></p><script>const variant=${JSON.stringify(variant)},e=document.querySelector('#line');function draw(done){const value=done?${JSON.stringify(second)}:${JSON.stringify(first)};e.dataset.line=value;e.textContent=done&&variant==='stale'?'A b':value;e.style.whiteSpace=done&&variant==='collapse'?'normal':'pre-wrap';e.style.visibility=done&&variant==='hidden'?'hidden':'';e.style.direction=done&&variant==='rtl'?'rtl':'';e.style.letterSpacing=done&&variant==='tight'?'-.23em':''}draw(localStorage.line==='two');document.querySelector('#select').onclick=()=>{localStorage.line='two';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','collapse','stale','hidden','rtl','tight'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);
  assert.equal(outcomeStatus(report),good?'pass':['hidden','rtl'].includes(variant)?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.ok(c.after[0].actual.preserved&&c.after[0].actual.spaces.every(s=>s.advanceEm>=.1&&s.clearAdvanceEm>=.1));assert.ok(c.reopened.every(a=>a.passed));}else{if(variant==='collapse')assert.ok(c.after[0].actual.spaces.filter(s=>s.advanceEm===0).length>=2);if(variant==='stale')assert.equal(c.after[0].actual.text,'A b');if(variant==='hidden')assert.match(c.after[0].error,/visible/);if(variant==='rtl')assert.match(c.after[0].error,/left-to-right/);await page.reload();const found=await verify(page,spec.cases[0].after);assert.equal(found[0].passed,false);assert.ok(found[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),observe=async(assertion=space())=>(await verify(page,[assertion]))[0],markup=(value,style='')=>`<p id="line" style="font:24px Georgia,serif;white-space:pre-wrap;${style}">${value}</p>`;
 await page.setContent(markup('a  b'));const repeated=await observe(space('a  b'));assert.ok(repeated.passed,JSON.stringify(repeated));assert.equal(repeated.actual.spaces.length,2);await page.locator('#line').evaluate(e=>e.style.whiteSpace='normal');const collapsed=await observe(space('a  b'));assert.equal(collapsed.passed,false);assert.ok(collapsed.actual.spaces.some(s=>s.advanceEm===0));
 await page.setContent(markup('A b','white-space:normal'));assert.ok((await observe()).passed);
 await page.setContent(markup(' A b ','white-space:pre'));const before=await observe(space(second));assert.ok(before.passed);await page.locator('#line').evaluate(e=>e.style.fontSize='48px');const after=await observe(space(second));assert.ok(after.passed);assert.ok(after.actual.fontSizePx>before.actual.fontSizePx);assert.equal(after.actual.text,before.actual.text);
 const minRange=Math.min(...before.actual.spaces.map(s=>s.advanceEm)),minClear=Math.min(...before.actual.spaces.map(s=>s.clearAdvanceEm));
 if(minClear+.002<minRange){const threshold=Math.round((minClear+minRange)/2*1000)/1000;await page.locator('#line').evaluate(e=>e.style.fontSize='24px');const overlapping=await observe(space(second,threshold));assert.equal(overlapping.passed,false);assert.ok(overlapping.actual.spaces.every(s=>s.advanceEm>=threshold));assert.ok(overlapping.actual.spaces.some(s=>s.clearAdvanceEm<threshold));}
 await page.setContent(markup(second,'white-space:pre;letter-spacing:-2px'));const narrower=await observe(space(second,.3));assert.equal(narrower.passed,false);
 await page.setContent(markup(' A b ','text-transform:uppercase'));assert.match((await observe(space(second))).error,/untransformed text/);
 await page.setContent(markup(' A b ','transform:scaleX(-1)'));assert.match((await observe(space(second))).error,/untransformed horizontal/);
 await page.setContent(markup(' A b ','visibility:hidden'));assert.match((await observe(space(second))).error,/visible/);
 await page.setContent('<style>#line::before{content:"Extra "}</style>'+markup(second));assert.match((await observe(space(second))).error,/generated content/);
 await page.setContent(markup('A <b>b</b>'));assert.match((await observe()).error,/leaf HTML/);
 await page.setContent(markup('A<!-- split --> b'));assert.match((await observe()).error,/plain text node/);
 await page.setContent(markup('A long line with spaces','width:60px'));assert.match((await observe(space('A long line with spaces'))).error,/one physical rendered line|unfragmented/);
 await page.setContent('<div id="clip" style="width:40px;overflow:auto">'+markup(second,'white-space:pre')+'</div>');assert.match((await observe(space(second))).error,/clipping/);await page.locator('#clip').evaluate(e=>e.style.width='300px');assert.ok((await observe(space(second))).passed);
 await page.setContent('<div style="height:1000px"></div>'+markup(second));assert.ok((await observe(space(second))).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe(space(second))).passed);
 await page.close();console.log('Text whitespace: actual touch/reload, raw leading/trailing/repeated spaces, collapsed and stale text, geometry guards and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
