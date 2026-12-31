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
const within=(expected=true,maxOutside=.5)=>({selector:'#vein',property:'svgPathWithinFill',against:'#outline',maxOutside,expected});
const text=expected=>({selector:'#caption',property:'text',expected});
const spec={controls:['specimen'],cases:[{id:'specimen',control:'specimen',before:[within(),text('First specimen')],actions:[{type:'tap',selector:'#select'}],after:[within(),text('Second specimen')],afterReload:[within(),text('Second specimen')]}]};
for(const change of [{expected:'true'},{maxOutside:0},{maxOutside:65},{maxOutside:'1'},{against:'#vein'},{against:''}])
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...within(),...change}]}]}),/path within fill|Filled outline selector/);
const outline=(d,extra='')=>`<path id="outline" d="${d}" fill="#91a96e" ${extra}/>`;
const vein=(d,extra='')=>`<path id="vein" d="${d}" fill="none" stroke="#31543c" stroke-width="2" ${extra}/>`;
const svg=(content,extra='')=>`<svg id="plate" width="200" height="140" viewBox="0 0 200 140" ${extra}>${content}</svg>`;
const first='M20 20H180V120H20Z',second='M20 35H180V105H20Z',prime='M30 25L170 25',next='M30 55L170 55';
const pair=outline(first)+vein('M30 70L170 70');
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#dce8d1;color:#233e34;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#eef0d8}</style><h1>Compare leaf specimens</h1><button id="select">Second specimen</button><p id="caption"></p>${svg(outline(first)+vein(prime))}<script>const variant=${JSON.stringify(variant)},outline=document.querySelector('#outline'),vein=document.querySelector('#vein');function draw(done){document.querySelector('#caption').textContent=done?'Second specimen':'First specimen';outline.setAttribute('d',done?${JSON.stringify(second)}:${JSON.stringify(first)});vein.setAttribute('d',done&&variant!=='stale'?${JSON.stringify(next)}:${JSON.stringify(prime)});vein.style.transform=done&&variant==='shift'?'translateY(-35px)':'';}draw(localStorage.selected==='two');document.querySelector('#select').onclick=()=>{localStorage.selected='two';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','stale','shift'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
   const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';assert.ok(c.before.every(a=>a.passed));assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(c));assert.equal(c.after[0].actual,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);
   if(good){assert.ok(c.after[0].upper<=.5&&c.after[0].outsideSamples===0);assert.ok(c.reopened.every(a=>a.passed));}
   else{assert.ok(c.after[0].lower>.5&&c.after[0].outsideSamples>0);await page.reload();const found=await verify(page,spec.cases[0].after);assert.equal(found[0].actual,false);assert.ok(found[1].passed)}
   if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),observe=async(assertion=within())=>(await verify(page,[assertion]))[0];
 await page.setContent(svg(pair));const base=await observe();assert.ok(base.passed,JSON.stringify(base));assert.equal(base.outsideSamples,0);
 await page.locator('#plate').evaluate(e=>{e.setAttribute('width','400');e.setAttribute('height','280')});const scaled=await observe();assert.ok(scaled.passed&&scaled.distance===base.distance);
 await page.setContent(svg(outline(first)+vein('M30 20L170 20')));assert.ok((await observe()).passed,JSON.stringify(await observe()));
 await page.setContent(svg(outline(first)+vein('M30 19.8L170 19.8')));const near=await observe();assert.ok(near.passed&&near.outsideSamples>0,JSON.stringify(near));
 await page.setContent(svg(outline(first)+vein('M30 19.5L170 19.5')));const boundary=await observe();assert.equal(boundary.passed,false);assert.match(boundary.error,/ambiguous/);
 await page.setContent(svg(outline(first)+vein('M30 18L170 18')));const outside=await observe(within(false));assert.ok(outside.passed&&outside.lower<=2&&outside.upper>=2,JSON.stringify(outside));
 await page.setContent(svg('<g transform="rotate(5 100 70)">'+pair+'</g>'));assert.ok((await observe()).passed,JSON.stringify(await observe()));
 await page.setContent(svg('<g transform="translate(200 0) scale(-1 1)">'+pair+'</g>'));assert.ok((await observe()).passed);
 await page.setContent(svg('<svg x="10" y="10" width="180" height="120" viewBox="0 0 200 140">'+pair+'</svg>'));assert.ok((await observe()).passed);
 if(await page.evaluate(()=>CSS.supports('d','path("M20 80H180V120H20Z")'))){await page.setContent(svg(outline(first,`style="d:path('M20 80H180V120H20Z')"`)+vein('M30 70L170 70')));assert.ok((await observe(within(false))).passed,JSON.stringify(await observe(within(false))));}
 for(const [markup,why]of [
  [svg(outline(first)),/selector must match/],[svg(pair+outline(first)),/distinct filled outline/],[svg(outline(first))+svg(vein(prime)),/same nearest/],
  [svg(outline('M20 20H180V120H20')+vein(prime)),/closed outline/],
  [svg(outline('M20 20H180V120H20ZM50 50H100V100H50Z')+vein(prime)),/continuous/],
  [svg(outline('M20 20H180Z')+vein(prime)),/filled interior|rendered/],
  [svg(outline('M20 20H180V120H20V20L10 10L20 20Z')+vein('M11 11L19 19')),/nearby actual filled interior/],
  [svg(outline(first,'style="fill:transparent"')+vein(prime)),/solid fill/],
  [svg(outline(first,'style="filter:opacity(0)"')+vein(prime)),/filtered/],
  [svg(outline(first)+vein(prime,'stroke-dasharray="4 3"')),/solid-stroked/],
  [svg(outline(first)+vein(prime,'style="clip-path:inset(1px)"')),/clipped/],
  [svg(outline(first)+vein(prime,'style="transform:scaleX(0)"')),/rendered|nonsingular/],
  [svg(outline('M20 20H205V120H20Z')+vein(prime)),/contained/]
 ]){await page.setContent(markup);const obs=await observe();assert.equal(obs.passed,false);assert.match(obs.error,why,JSON.stringify(obs));}
 await page.setContent('<div id="clip" style="width:220px;height:35px;overflow:auto">'+svg(pair)+'</div>');const clipped=await observe();assert.equal(clipped.passed,false);assert.match(clipped.error,/clipped ancestor/);
 await page.locator('#clip').evaluate(e=>{e.style.height='110px';e.scrollTop=15});assert.ok((await observe()).passed,JSON.stringify(await observe()));
 await page.setContent('<div style="height:1000px"></div>'+svg(pair));assert.ok((await observe()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe()).passed);
 await page.close();console.log('SVG path within fill: actual touch/reload, live membership, boundary allowance, actual transforms, clipping and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
