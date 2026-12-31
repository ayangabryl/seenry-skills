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
const clearance=(left=.2,right=.2,top=.055556,bottom=.055556)=>({selector:'#object',property:'svgRectClearance',against:'#case',expected:{left,right,top,bottom}});
const text=(selector,expected)=>({selector,property:'text',expected});
const before=[clearance(.1,.1,.166667,.166667),text('#orientation','Original orientation')],after=[clearance(),text('#orientation','Quarter-turn')];
const spec={controls:['rotate'],cases:[{id:'rotate',control:'rotate',before,actions:[{type:'tap',selector:'#rotate'}],after,afterReload:after}]};
for(const change of [{against:''},{against:'#object'},{expected:{left:0,right:0,top:0}},{expected:{left:-2.01,right:0,top:0,bottom:0}},
 {expected:{left:.5,right:.5,top:0,bottom:0}},{expected:{left:0,right:0,top:.7,bottom:.4}},{expected:{left:.1000001,right:0,top:0,bottom:0}}]){
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],...change}]}]}),/SVG rectangle clearance|selector/);
}
const picture=(obj='x="60" y="40" width="120" height="160"')=>`<svg id="packing" viewBox="0 0 240 240" style="width:min(100%,480px);height:auto;display:block"><defs><linearGradient id="foam"><stop stop-color="#a4c2b7"/><stop offset="1" stop-color="#d5e4dc"/></linearGradient></defs><g id="pair"><rect id="case" x="20" y="30" width="200" height="180" fill="#b6d0c6"/><rect id="object" ${obj} fill="#d7b48b"/></g></svg>`;
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:16px;color:#263e50;background:#f4f6f7;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}</style><h1>Case fit</h1><button id="rotate">Quarter-turn</button><p id="orientation"></p>${picture()}<script>const variant=${JSON.stringify(variant)},object=document.querySelector('#object');function draw(done){const rotated=done&&variant!=='stale';for(const [k,v]of Object.entries(rotated?{x:60,y:40,width:120,height:160}:{x:40,y:60,width:160,height:120}))object.setAttribute(k,v);document.querySelector('#orientation').textContent=done?'Quarter-turn':'Original orientation';if(!done)return;if(variant==='shift')object.style.transform='translateX(3px)';if(variant==='cross')object.style.transform='translateY(2px)';if(variant==='reference')document.querySelector('#case').style.transform='translateX(-3px)';if(variant==='hidden')object.style.visibility='hidden';if(variant==='faint')object.style.opacity='.01';if(variant==='gradient')object.style.fill='url(#foam)';if(variant==='mirror')document.querySelector('#pair').style.transform='scaleX(-1) translateX(-240px)';}draw(localStorage.rotation==='1');document.querySelector('#rotate').onclick=()=>{localStorage.rotation='1';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','stale','shift','cross','reference','hidden','faint','gradient','mirror'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';
  assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);
  assert.equal(outcomeStatus(report),good?'pass':['hidden','faint','gradient','mirror'].includes(variant)?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.ok(c.after[0].actual.withinViewport);assert.ok(c.reopened.every(a=>a.passed))}
  else{if(variant==='shift'||variant==='reference'){assert.ok(c.after[0].actual.left>.2&&c.after[0].actual.right<.2)}if(variant==='cross'){assert.ok(c.after[0].actual.top>.055556&&c.after[0].actual.bottom<.055556)}if(variant==='stale')assert.equal(c.after[0].actual.left,.1);if(variant==='hidden')assert.match(c.after[0].error,/visible|rendered/);if(variant==='faint'||variant==='gradient')assert.match(c.after[0].error,/opaque|solid/);if(variant==='mirror')assert.match(c.after[0].error,/positive upright/);await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),obs=async(a=clearance())=>(await verify(page,[a]))[0],style=async(selector,property,value)=>page.locator(selector).evaluate((e,[property,value])=>e.style.setProperty(property,value),[property,value]);
 await page.setContent(picture());const regular=await obs();assert.ok(regular.passed,JSON.stringify(regular));
 await style('#pair','transform','translate(10px,12px) scale(.8)');const moved=await obs();assert.ok(moved.passed,JSON.stringify(moved));assert.ok(Math.abs(moved.actual.left-regular.actual.left)<1e-6);
 await style('#packing','width','240px');const resized=await obs();assert.ok(resized.passed);assert.ok(resized.actual.reference.widthPx<moved.actual.reference.widthPx);
 await page.setContent(picture('x="0" y="48" width="240" height="144"'));assert.ok((await obs(clearance(-.1,-.1,.1,.1))).passed);
 await page.setContent(picture('x="20" y="30" width="200" height="160"'));assert.ok((await obs(clearance(0,0,0,.111111))).passed);
 for(const [selector,property,value,why]of [['#packing','transform','scaleX(-1)',/positive upright/],['#object','transform','rotate(5deg)',/axis-aligned/],['#object','clip-path','inset(1px)',/clipped/],['#object','filter','opacity(0)',/filtered/],['#object','rx','2px',/square-cornered/],['#object','fill-opacity','.01',/opaque/],['#case','opacity','.01',/opaque/]]){
  await page.setContent(picture());await style(selector,property,value);const result=await obs();assert.equal(result.passed,false);assert.match(result.error,why,JSON.stringify(result))
 }
 await page.setContent(picture().replace('viewBox="0 0 240 240"','viewBox="0 0 180 240"'));assert.match((await obs()).error,/contained/);
 await page.setContent('<div id="clip" style="width:110px;overflow:auto">'+picture().replace('width:min(100%,480px)','width:480px')+'</div>');assert.match((await obs()).error,/clipped ancestor/);await style('#clip','width','500px');assert.ok((await obs()).passed);
 await page.setContent('<div style="height:1000px"></div>'+picture());assert.ok((await obs()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await obs()).passed);
 await page.setContent(picture()+'<svg viewBox="0 0 200 180"><rect id="foreign" width="200" height="180" fill="#abc"/></svg>');assert.match((await obs({...clearance(),against:'#foreign'})).error,/same nearest/);
 await page.close();console.log('SVG rectangle clearance: touch and reload, actual signed margins, group movement, resize, hidden and stale geometry, deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
