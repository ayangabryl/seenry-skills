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
const clearance=(gap=0,subjectRadius=8,referenceRadius=20)=>({selector:'#roller',property:'svgCircleClearance',against:'#cam',expected:{gap,subjectRadius,referenceRadius}});
const text=expected=>({selector:'#caption',property:'text',expected});
const spec={controls:['detent'],cases:[{id:'detent',control:'detent',before:[clearance(),text('First angle')],actions:[{type:'tap',selector:'#select'}],after:[clearance(),text('Second angle')],afterReload:[clearance(),text('Second angle')]}]};
for(const change of [{against:'#roller'},{against:''},{expected:{gap:0}},{expected:{gap:0,subjectRadius:0,referenceRadius:20}},{expected:{gap:.0001,subjectRadius:8,referenceRadius:20}},{expected:{gap:'0',subjectRadius:8,referenceRadius:20}}])
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...clearance(),...change}]}]}),/circle clearance|Reference circle selector/);
const circle=(id,x,y,r,extra='')=>`<circle id="${id}" cx="${x}" cy="${y}" r="${r}" fill="#9d6949" ${extra}/>`;
const svg=(content,extra='')=>`<svg id="plate" width="200" height="140" viewBox="0 0 200 140" ${extra}>${content}</svg>`;
const cam=circle('cam',100,90,20),roller=circle('roller',100,62,8),pair=cam+roller;
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#ece5d4;color:#293a38;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#fff9e8}</style><h1>Contact teaching model</h1><button id="select">Second angle</button><p id="caption"></p>${svg('<g id="disc">'+cam+'</g>'+circle('roller',80,70.40408205773458,8))}<script>const variant=${JSON.stringify(variant)},disc=document.querySelector('#disc'),roller=document.querySelector('#roller');function draw(done){document.querySelector('#caption').textContent=done?'Second angle':'First angle';disc.setAttribute('transform',done?'rotate(90 80 90)':'');roller.setAttribute('cy',done&&variant!=='stale'?82:70.40408205773458);roller.setAttribute('r',done&&variant==='radius'?7:8);if(done&&variant==='radius')roller.setAttribute('cy',83);roller.style.transform=done&&variant==='shift'?'translateY(-5px)':'';}draw(localStorage.selected==='two');document.querySelector('#select').onclick=()=>{localStorage.selected='two';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','stale','shift','radius'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
   const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';
   assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(c));assert.equal(c.after[0].passed,good);assert.ok(c.after[1].passed&&!c.after[0].error,JSON.stringify(c.after));
   if(variant==='radius'){assert.equal(c.after[0].actual.gap,0);assert.equal(c.after[0].actual.subjectRadius,7)}
   if(variant==='shift')assert.equal(c.after[0].actual.gap,5);
   if(good)assert.ok(c.reopened.every(a=>a.passed));else{await page.reload();const found=await verify(page,spec.cases[0].after);assert.equal(found[0].passed,false);assert.ok(found[1].passed)}
   if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),observe=async(assertion=clearance())=>(await verify(page,[assertion]))[0];
 await page.setContent(svg(pair));const base=await observe();assert.ok(base.passed,JSON.stringify(base));assert.deepEqual(base.actual.subjectCenter,[100,62]);
 await page.locator('#plate').evaluate(e=>{e.setAttribute('width','400');e.setAttribute('height','280')});const scaled=await observe();assert.deepEqual(scaled.actual,base.actual);
 await page.setContent(svg(cam+circle('roller',100,64,8)));assert.ok((await observe(clearance(-2))).passed);
 await page.setContent(svg(cam+circle('roller',100,62.0004,8)));const nearZero=await observe();assert.ok(nearZero.passed);assert.equal(nearZero.actual.gap,0);
 await page.setContent(svg(cam+circle('roller',100,61.998,8)));assert.equal((await observe()).passed,false);assert.ok((await observe(clearance(.002))).passed);
 await page.setContent(svg('<g transform="translate(200 0) scale(-1 1)">'+pair+'</g>'));assert.ok((await observe()).passed);
 await page.setContent(svg('<g transform="rotate(20 100 75)">'+pair+'</g>'));assert.ok((await observe()).passed,JSON.stringify(await observe()));
 await page.setContent('<svg width="300" height="210" viewBox="0 0 300 210"><g transform="scale(1.5)">'+pair+'</g></svg>');assert.ok((await observe(clearance(0,12,30))).passed);
 await page.setContent(svg('<svg x="10" y="10" width="180" height="120" viewBox="0 0 200 140">'+pair+'</svg>'));assert.ok((await observe()).passed);
 await page.setContent(svg(cam+'<circle id="roller" cx="100" cy="62" r="8" fill="none" stroke="#684c32" stroke-width="2"/>'));assert.ok((await observe()).passed);
 if(await page.evaluate(()=>CSS.supports('cx','110px')&&CSS.supports('r','10px'))){await page.setContent(svg(cam+circle('roller',100,62,8,'style="cx:110px;cy:60px;r:10px"')));const css=await observe(clearance(Math.round((Math.hypot(10,30)-30)*1000)/1000,10,20));assert.ok(css.passed,JSON.stringify(css));assert.deepEqual(css.actual.subjectCenter,[110,60]);}
 for(const [markup,why]of [
  [svg(cam),/selector must match/], [svg(pair+cam),/distinct reference/], [svg(cam)+svg(roller),/same nearest/],
  [svg(cam+circle('roller',100,62,8,'style="transform:scaleX(1.5)"')),/similarity/],
  [svg(cam+circle('roller',100,62,8,'style="transform:scaleX(0)"')),/rendered|nonsingular/],
  [svg(cam+circle('roller',100,62,8,'style="filter:opacity(0)"')),/filtered/],
  [svg(cam+circle('roller',100,62,8,'style="clip-path:inset(1px)"')),/clipped/],
  [svg(cam+circle('roller',100,62,8,'style="fill:transparent"')),/solid visible/],
  [svg(cam+'<circle id="roller" cx="100" cy="62" r="8" fill="none" stroke="#684c32" stroke-dasharray="2 3"/>'),/solid visible/],
  [svg(cam+circle('roller',100,5,8)),/contained/],
  [svg(cam+'<ellipse id="roller" cx="100" cy="62" rx="8" ry="8"/>'),/one SVG circle/]
 ]){await page.setContent(markup);const obs=await observe();assert.equal(obs.passed,false);assert.match(obs.error,why,JSON.stringify(obs))}
 await page.setContent('<div id="clip" style="width:220px;height:45px;overflow:auto">'+svg(pair)+'</div>');const clipped=await observe();assert.equal(clipped.passed,false);assert.match(clipped.error,/clipped ancestor/);
 await page.locator('#clip').evaluate(e=>{e.style.height='80px';e.scrollTop=40});assert.ok((await observe()).passed,JSON.stringify(await observe()));
 await page.setContent('<div style="height:1000px"></div>'+svg(pair));assert.ok((await observe()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe()).passed);
 await page.close();console.log('SVG circle clearance: actual taps, exact contact, signed overlap, conserved radii, transforms, CSS geometry, clipping and reload in '+engine);
}finally{server.close();await browser.close()}
