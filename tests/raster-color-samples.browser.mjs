import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,validateProbe,verify,sameAssertionValue} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2);
const opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href);
const browser=await pw[engine].launch();
const points=[{x:.25,y:.5},{x:.75,y:.5}];
const samples=(expected,at=points)=>({selector:'#plate',property:'rasterColorSamples',points:at,expected});
const caption=expected=>({selector:'#caption',property:'text',expected});
const before=[samples(['#305e78','#c98a48']),caption('Initial material')];
const after=[samples(['#923b32','#305e78']),caption('Selected material')];
const spec={controls:['choose'],cases:[{id:'choose',control:'choose',before,actions:[{type:'tap',selector:'#choose'}],after,afterReload:after}]};
for(const [p,c] of [[[],[]],[[{x:0,y:.5}],['#123456']],[[{x:.1234567,y:.5}],['#123456']],[[{x:.5,y:.5},{x:.5,y:.5}],['#123456','#123456']],[[{x:.5,y:.5}],['red']],[[{x:.5,y:.5}],['#12345678']],[[{x:.5,y:.5,extra:true}],['#123456']],[points,['#123456']]]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[samples(c,p)]}]}),/Raster color samples/);
}
assert.ok(sameAssertionValue('rasterColorSamples',{colors:['#314f63'],spread:[0]},['#304C60']));
assert.equal(sameAssertionValue('rasterColorSamples',{colors:['#314f64'],spread:[0]},['#304c60']),false);
assert.ok(sameAssertionValue('rasterColorSamples',{colors:['#314f66'],spread:[0]},{colors:['#304c60'],spread:[0]}));
assert.equal(sameAssertionValue('rasterColorSamples',{colors:['#314f67'],spread:[0]},{colors:['#304c60'],spread:[0]}),false);
assert.equal(sameAssertionValue('rasterColorSamples',{colors:['#304c60'],spread:[4]},['#304c60']),false);

const server=createServer((req,res)=>{
 const variant=new URL(req.url,'http://localhost').pathname.slice(1),svg=variant.startsWith('svg');
 res.setHeader('Content-Type','text/html; charset=utf-8');
 const plate=svg?'<svg id="plate" viewBox="0 0 200 90"><rect class="a" x="0" y="0" width="100" height="90"/><rect class="b" x="100" y="0" width="100" height="90"/></svg>':'<div id="plate"><i class="a"></i><i class="b"></i></div>';
 res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
 body{margin:16px;background:#eeebdf;color:#283849;font:1rem/1.4 Arial}button{min-height:44px;font:inherit}
 #plate{width:min(100%,400px);height:90px;display:flex;margin:10px 0}.a,.b{width:50%;height:100%;display:block}
 .a{background:#305e78;fill:#305e78}.b{background:#c98a48;fill:#c98a48}.chosen .a{background:#923b32;fill:#923b32}.chosen .b{background:#305e78;fill:#305e78}
 .broken.chosen .b,.svg-broken.chosen .b{background:#c98a48;fill:#c98a48}svg#plate{height:auto;display:block}
 .resized.chosen #plate{width:min(70%,280px)}
 @media(max-height:450px){h1{font-size:1rem;margin:0}p{margin:.5em 0}#plate{width:min(100%,280px)}}
 </style><h1>Compare the material</h1><button id="choose">Select material</button><p id="caption"></p>${plate}<script>
 const variant=${JSON.stringify(variant)};window.focusEvents=0;window.addEventListener('blur',()=>window.focusEvents++);
 function render(){const selected=localStorage.material==='selected';document.body.className=variant+(selected?' chosen':'');document.querySelector('#caption').textContent=selected?'Selected material':'Initial material'}
 document.querySelector('#choose').onclick=()=>{localStorage.material='selected';render()};render();</script>`);
});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','broken','svg-good','svg-broken','resized'])for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,deviceScaleFactor:2});
   if(doubled)await page.addInitScript(applyRootEnlargement);
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
   const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
   const result=report.cases[0],good=!variant.includes('broken');
   assert.ok(result.before.every(a=>a.passed),JSON.stringify(result.before));
   assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(result));
   assert.ok(result.after[1].passed);
   assert.deepEqual(result.after[0].actual.colors,good?after[0].expected:['#923b32','#c98a48']);
   if(good)assert.ok(result.reopened.every(a=>a.passed));
   else{await page.reload();const check=await verify(page,after);assert.equal(check[0].passed,false);assert.ok(check[1].passed)}
   if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
   await page.close();
 }
 const page=await browser.newPage({viewport:{width:390,height:500}});
 const box=(style,inside='')=>`<div id="plate" style="width:180px;height:100px;background:#305e78;${style}">${inside}</div>`;
 await page.setContent('<button id="focus">Keep focus</button>'+box(''));
 await page.locator('#focus').focus();
 await page.evaluate(()=>{window.blurEvents=0;window.addEventListener('blur',()=>window.blurEvents++)});
 const uniform=(await verify(page,[samples(['#305e78','#305e78'])]))[0];
 assert.ok(uniform.passed,JSON.stringify(uniform));
 assert.equal(await page.evaluate(()=>document.activeElement.id),'focus');
 const blurEvents=await page.evaluate(()=>window.blurEvents);
 assert.equal(blurEvents,0,'The separate reader must not blur the inspected window');
 // A separate decoding context must not replace or scroll the inspected page.
 assert.deepEqual(await page.evaluate(()=>[scrollX,scrollY]),[0,0]);
 await page.setContent('<div style="height:500px"></div><div id="shell" style="height:150px;overflow:auto">'+
   '<div style="height:200px"></div>'+box('')+'<div style="height:300px"></div></div><div style="height:900px"></div>');
 await page.locator('#shell').evaluate(n=>{n.scrollTop=180;window.scrollTo(0,480)});
 const scrolled=(await verify(page,[samples(['#305e78','#305e78'])]))[0];assert.ok(scrolled.passed,JSON.stringify(scrolled));
 assert.deepEqual(await page.evaluate(()=>[scrollY,document.querySelector('#shell').scrollTop]),[480,180]);
 // Coincident backing color cannot prove that a clipped part of the role
 // is painted. The same point becomes available after deliberate travel.
 await page.setContent('<body style="background:#305e78"><div id="shell" style="width:180px;height:50px;overflow:auto;background:#305e78">'+box('')+'</div>');
 await page.evaluate(()=>scrollTo(0,0));
 const below=(await verify(page,[samples(['#305e78'],[{x:.5,y:.75}])]))[0];
 assert.equal(below.passed,false,JSON.stringify(below));assert.match(below.error,/clipped by an ancestor/);
 await page.locator('#shell').evaluate(n=>{n.scrollTop=50});
 assert.ok((await verify(page,[samples(['#305e78'],[{x:.5,y:.75}])]))[0].passed);
 assert.equal(await page.locator('#shell').evaluate(n=>n.scrollTop),50);
 await page.setContent(box('height:900px;'));
 await page.evaluate(()=>scrollTo(0,0));
 const visibleSubset=(await verify(page,[samples(['#305e78'],[{x:.5,y:.2}])]))[0];assert.ok(visibleSubset.passed,JSON.stringify(visibleSubset));
 for(const [html,assertion,reason] of [
   [box(''),samples(['#305e78','#305e78'],[{x:.5,y:.5},{x:.501,y:.5}]),/overlap/],
   [box('background:linear-gradient(90deg,#305e78 50%,#923b32 50%)'),samples(['#305e78'],[{x:.5,y:.5}]),/mixed or unstable/],
   [box('transform:rotate(10deg)'),samples(['#305e78','#305e78']),/axis-aligned/],
   [box('display:none'),samples(['#305e78','#305e78']),/rendered/],
   [box('clip-path:inset(0 0 50% 0)'),samples(['#305e78'],[{x:.5,y:.75}]),/clipped or masked/],
   [box('margin-top:1000px'),samples(['#305e78','#305e78']),/outside/],
   [box('height:900px;'),samples(['#305e78'],[{x:.5,y:.9}]),/outside/],
   [box('')+'<div id="plate"></div>',samples(['#305e78','#305e78']),/exactly once/]
 ]){await page.setContent(html);await page.evaluate(()=>scrollTo(0,0));const result=(await verify(page,[assertion]))[0];assert.equal(result.passed,false,html);assert.match(result.error,reason,JSON.stringify(result));}
 await page.setContent(box(''));
 await page.evaluate(()=>{scrollTo(0,0);let n=0;const tick=()=>{document.querySelector('#plate').style.transform='translateX('+(++n%100)+'px)';requestAnimationFrame(tick)};requestAnimationFrame(tick)});
 const moving=(await verify(page,[samples(['#305e78','#305e78'])]))[0];
 assert.equal(moving.passed,false,JSON.stringify(moving));assert.match(moving.error,/changed during capture|outside/);
 await page.close();
 console.log('Raster color samples: actual touch, HTML/SVG, CSS-only wrong paint, resize, device scale, reload, mixed and offscreen patches, retained focus/scroll in '+engine+' (source window blur events: '+blurEvents+')');
}finally{server.close();await browser.close()}
