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
const joint=(expected=true)=>({selector:'#left',property:'svgPolygonJoint',against:'#right',expected});
const caption=expected=>({selector:'#caption',property:'text',expected});
const before=[joint(false),caption('Separate stones')],after=[joint(),caption('Joined stones')];
const spec={controls:['join'],cases:[{id:'join',control:'join',before,actions:[{type:'tap',selector:'#join'}],after,afterReload:after}]};
for(const change of [{against:''},{against:'#left'},{expected:'true'},{expected:{joint:true}}])
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],...change}]}]}),/SVG polygon joint|selector/);
const graphic=(right='100,20 180,20 180,100 100,100')=>`<svg id="arch" viewBox="0 0 220 200" style="width:min(100%,440px);height:auto;display:block"><defs><linearGradient id="stone"><stop stop-color="#b0a6ad"/><stop offset="1" stop-color="#e4d6c8"/></linearGradient></defs><g id="pair"><polygon id="left" points="20,20 100,20 100,100 20,100" fill="#9a93a2" stroke="#655b71"/><polygon id="right" points="${right}" fill="#d8bd95" stroke="#655b71"/></g></svg>`;
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:16px;color:#3d3a46;background:#e8e7e0;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}</style><h1>Stone joint</h1><button id="join">Join the stones</button><p id="caption"></p>${graphic()}<script>const variant=${JSON.stringify(variant)},r=document.querySelector('#right');function draw(done){document.querySelector('#caption').textContent=done?'Joined stones':'Separate stones';r.setAttribute('points',done?'100,20 180,20 180,100 100,100':'120,20 200,20 200,100 120,100');if(!done)return;if(variant==='gap')r.style.transform='translateX(3px)';if(variant==='overlap')r.style.transform='translateX(-3px)';if(variant==='sameSide')r.setAttribute('points','100,20 60,30 60,90 100,100');if(variant==='vertex')r.setAttribute('points','100,100 180,100 180,180 100,180');if(variant==='partial')r.setAttribute('points','100,40 180,40 180,80 100,80');if(variant==='cross')r.setAttribute('points','100,20 180,20 180,120 40,120 40,70 90,70 90,100 100,100');if(variant==='hidden')r.style.visibility='hidden';if(variant==='faint')r.style.opacity='.01'}draw(localStorage.joined==='1');document.querySelector('#join').onclick=()=>{localStorage.joined='1';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','gap','overlap','sameSide','vertex','partial','cross','hidden','faint'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';
  assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);
  assert.equal(outcomeStatus(report),good?'pass':['hidden','faint'].includes(variant)?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.equal(c.after[0].matchingEndpoints,2);assert.equal(c.after[0].otherIntersections,0);assert.equal(c.after[0].interiorContacts,0);assert.ok(c.after[0].witnesses.every(w=>w.opposite));assert.ok(c.reopened.every(a=>a.passed))}
  else{if(['gap','overlap','partial'].includes(variant))assert.equal(c.after[0].matchingEndpoints,0);if(variant==='vertex')assert.equal(c.after[0].matchingEndpoints,1);if(variant==='sameSide')assert.ok(c.after[0].interiorContacts>0&&c.after[0].witnesses.some(w=>w&&!w.opposite));if(variant==='cross')assert.ok(c.after[0].otherIntersections>0||c.after[0].interiorContacts>0);if(variant==='hidden')assert.match(c.after[0].error,/visible|rendered/);if(variant==='faint')assert.match(c.after[0].error,/opaque/);await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),obs=async(a=joint())=>(await verify(page,[a]))[0],style=async(selector,property,value)=>page.locator(selector).evaluate((e,[property,value])=>e.style.setProperty(property,value),[property,value]);
 await page.setContent(graphic());const regular=await obs();assert.ok(regular.passed,JSON.stringify(regular));await page.locator('#pair').evaluate(e=>e.setAttribute('transform','translate(10 12) rotate(10 100 60) scale(.8)'));const moved=await obs();assert.ok(moved.passed,JSON.stringify(moved));
 await style('#arch','width','220px');assert.ok((await obs()).passed);
 await page.setContent(graphic('100,100 180,100 180,20 100,20'));assert.ok((await obs()).passed);
 await page.setContent(graphic('100.0005,20.0005 10,19.9996 10,5 200,5 200,100 100.0005,100'));const nearCross=await obs();assert.equal(nearCross.passed,false,JSON.stringify(nearCross));assert.equal(nearCross.matchingEndpoints,2);assert.ok(nearCross.otherIntersections>0,JSON.stringify(nearCross));
 await page.setContent(graphic('100,20 180,20 180,100 100,101'));const gap=await obs(joint(false));assert.ok(gap.passed);
 for(const [selector,property,value,why]of [['#right','clip-path','inset(1px)',/clipped/],['#right','filter','opacity(0)',/filtered/],['#right','fill','url(#stone)',/solid/],['#pair','opacity','.01',/opaque/]]){
  await page.setContent(graphic());await style(selector,property,value);const result=await obs();assert.equal(result.passed,false);assert.match(result.error,why,JSON.stringify(result))
 }
 await page.setContent(graphic('100,20 180,100 180,20 100,100'));assert.match((await obs()).error,/simple polygon/);
 await page.setContent(graphic().replace('viewBox="0 0 220 200"','viewBox="0 0 160 200"'));assert.match((await obs()).error,/contained/);
 await page.setContent('<div id="clip" style="width:110px;overflow:auto">'+graphic().replace('width:min(100%,440px)','width:440px')+'</div>');assert.match((await obs()).error,/clipped ancestor/);await style('#clip','width','450px');assert.ok((await obs()).passed);
 await page.setContent('<div style="height:1000px"></div>'+graphic());assert.ok((await obs()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await obs()).passed);
 await page.setContent(graphic()+'<svg viewBox="0 0 200 200"><polygon id="foreign" points="0,0 100,0 100,100 0,100" fill="#abc"/></svg>');assert.match((await obs({...joint(),against:'#foreign'})).error,/same nearest/);
 await page.close();console.log('SVG polygon joint: touch/reload, shared consecutive edge, opposite fill, crossings, stale and hidden roles, common movement and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
