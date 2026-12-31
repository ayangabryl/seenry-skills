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
const path='M160 47L221 110 160 173 99 110Z M160 75L126 110 160 145 194 110Z';
const bounds=(x=99,y=47,width=122,height=126,withinViewport=true)=>({selector:'#mark',property:'svgPathBounds',expected:{x,y,width,height,withinViewport}}),text=expected=>({selector:'#readout',property:'text',expected});
const spec={controls:['depth'],cases:[{id:'depth',control:'depth',before:[bounds(),text('Initial')],actions:[{type:'tap',selector:'#select'}],after:[bounds(101.4,50.2),text('4 units')],afterReload:[bounds(101.4,50.2),text('4 units')]}]};
for(const value of [{x:Infinity},{width:0},{height:-2},{x:1.1234},{withinViewport:'yes'}])assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...bounds(),expected:{...bounds().expected,...value}}]}]}),/path bounds/);
assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...bounds(),paint:'stroke'}]}]}),/filled paint/);
const svg=(content,extra='')=>`<svg id="plate" width="320" height="220" viewBox="0 0 320 220" ${extra}>${content}</svg>`;
const mark=(d=path,extra='')=>`<path id="mark" d="${d}" fill="#9b6f50" fill-rule="evenodd" ${extra}/>`;
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#f3e1c5;color:#543b2f;font:1rem/1.4 Arial}button{font:inherit;min-height:44px}svg{display:block;width:min(100%,400px);height:auto;background:#edd3ad}</style><h1>Relief proof</h1><button id="select">Set depth</button><p id="readout"></p>${svg(mark())}<script>const variant=${JSON.stringify(variant)},e=document.querySelector('#mark');function draw(done){document.querySelector('#readout').textContent=done?'4 units':'Initial';e.setAttribute('transform',done?'translate(2.4 3.2)':'');e.style.transform=done&&variant==='shift'?'translate(6.4px,3.2px)':done&&variant==='scale'?'translate(2.4px,3.2px) scaleX(.8)':'';e.style.visibility=done&&variant==='hidden'?'hidden':'';e.setAttribute('d',done&&variant==='spur'?${JSON.stringify(path+' M221 110L270 110L221 110Z')}:${JSON.stringify(path)});}draw(localStorage.depth==='4');document.querySelector('#select').onclick=()=>{localStorage.depth='4';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','shift','scale','hidden','spur'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);assert.equal(outcomeStatus(report),good?'pass':['hidden','spur'].includes(variant)?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.ok(c.after[0].actual.edgeWitnessDistances.every(n=>n<=.2));assert.ok(c.reopened.every(a=>a.passed));}else{if(variant==='hidden')assert.match(c.after[0].error,/rendered|visible/);if(variant==='spur')assert.match(c.after[0].error,/filled interior/);if(variant==='shift')assert.equal(c.after[0].actual.x,105.4);if(variant==='scale')assert.equal(c.after[0].actual.width,97.6);await page.reload();const found=await verify(page,spec.cases[0].after);assert.equal(found[0].passed,false);assert.ok(found[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),observe=async(assertion=bounds())=>(await verify(page,[assertion]))[0];
 await page.setContent(svg(mark()));const baseline=await observe();assert.ok(baseline.passed,JSON.stringify(baseline));await page.locator('#plate').evaluate(e=>{e.setAttribute('width','640');e.setAttribute('height','440')});const resized=await observe();assert.ok(resized.passed);assert.deepEqual(resized.actual,baseline.actual);
 await page.setContent(svg(mark(path,'transform="translate(320 0) scale(-1 1)"')));assert.ok((await observe()).passed);
 await page.setContent(svg(mark(path,'transform="rotate(10 160 110)"')));assert.match((await observe()).error,/axis-aligned local/);
 await page.setContent(svg(mark('M10 10H30V30H10Z M50 50H70V70H50Z')));assert.ok((await observe(bounds(10,10,60,60))).passed);
 await page.setContent(svg(mark('M10 10H30V30H10Z M50 50H70V70H50Z M50 50H70V70H50Z')));assert.match((await observe(bounds(10,10,60,60))).error,/filled interior/);
 await page.setContent(svg(mark('M10 10Q40 0 70 10Q90 40 70 70Q40 90 10 70Q-10 40 10 10Z')));const curve=await observe(bounds(0,5,80,75));assert.ok(curve.passed,JSON.stringify(curve));
 await page.setContent(svg(mark('M10 10H30V30H10Z','style="d:path(\'M20 30H80V50H20Z\')"')));
 if(await page.evaluate(()=>CSS.supports('d','path("M20 30H80V50H20Z")')))assert.ok((await observe(bounds(20,30,60,20))).passed);
 else{assert.ok((await observe(bounds(10,10,20,20))).passed);assert.equal((await observe(bounds(20,30,60,20))).passed,false);}
 await page.setContent(svg(mark(path,'stroke="#543b2f" stroke-width="2"')));assert.ok((await observe()).passed);
 await page.setContent(svg(mark(path,'transform="translate(130 0)"')));const outside=await observe(bounds(229,47,122,126,false));assert.ok(outside.passed,JSON.stringify(outside));assert.equal((await observe(bounds(229,47,122,126))).passed,false);
 await page.setContent(svg(mark(path).replace('/>','><animate attributeName="d" dur="10s" values="M10 10H30V30H10Z;M20 20H40V40H20Z"/></path>')));assert.match((await observe()).error,/explicit path-data animation/);
 await page.setContent(svg(mark('M10 10'+('L300 10L300 200L10 200L10 10').repeat(5)+'Z')));assert.match((await observe()).error,/bounded filled-path observation limit/);
 await page.setContent(svg(mark(('M10 10H30V30H10Z ').repeat(65))));assert.match((await observe()).error,/bounded path data/);
 await page.setContent(svg(mark(path,'style="filter:opacity(0)"')));assert.match((await observe()).error,/filtered/);
 await page.setContent(svg(mark(path,'style="clip-path:inset(1px)"')));assert.match((await observe()).error,/clipped/);
 await page.setContent(svg('<defs><linearGradient id="g"><stop stop-color="#a87"/><stop offset="1" stop-color="#987"/></linearGradient></defs><path id="mark" d="'+path+'" fill="url(#g)"/>'));assert.match((await observe()).error,/solid fill/);
 await page.setContent(svg(mark('M10 10L70 70L10 10Z')));assert.match((await observe()).error,/filled interior|rendered/);
 await page.setContent(svg(mark(path,'style="opacity:0"')));assert.match((await observe()).error,/visible/);
 await page.setContent('<div id="clip" style="width:340px;height:60px;overflow:auto">'+svg(mark())+'</div>');assert.match((await observe()).error,/clipped ancestor/);await page.locator('#clip').evaluate(e=>e.style.height='220px');assert.ok((await observe()).passed);
 await page.setContent('<div style="height:1000px"></div>'+svg(mark()));assert.ok((await observe()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe()).passed);
 await page.close();console.log('SVG path bounds: actual touch/reload, filled multi-subpaths, curves, CSS geometry, invisible spurs, clipping and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
