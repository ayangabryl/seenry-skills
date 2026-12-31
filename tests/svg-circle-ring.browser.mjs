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
const first=Array.from({length:8},(_,i)=>i%2?'R':'L'),second=Array.from({length:8},(_,i)=>i%2?'288':'286');
const expected=(values=first,extra={})=>({centerX:160,centerY:110,ringRadius:80,markRadius:5,startAngleDeg:0,values,...extra});
const ring=(values=first,extra={})=>({selector:'#plate',property:'svgCircleRing',children:'.hole',name:'data-role',expected:expected(values,extra)});
const text=expected=>({selector:'#caption',property:'text',expected});
const spec={controls:['ring'],cases:[{id:'ring',control:'ring',before:[ring(),text('Initial')],actions:[{type:'tap',selector:'#select'}],after:[ring(second),text('Committed')],afterReload:[ring(second),text('Committed')]}]};
for(const change of [{centerX:Infinity},{ringRadius:0},{markRadius:40},{startAngleDeg:360},{startAngleDeg:-1},{values:['L','R']},{values:[0,'R','L']},{values:['','R','L']},{markRadius:5.0001}])
 assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[ring(first,change)]}]}),/circle ring/);
const circle=(x,y,value,extra='')=>`<circle class="hole" cx="${x}" cy="${y}" r="5" data-role="${value}" ${extra}/>`;
const coordinates=(i,n=8,start=0)=>[160+80*Math.sin((start+i*360/n)*Math.PI/180),110-80*Math.cos((start+i*360/n)*Math.PI/180)];
const markup=(values=first,start=0,order=values.map((_,i)=>i))=>order.map(i=>circle(...coordinates(i,values.length,start),values[i])).join('');
const svg=(content,extra='')=>`<svg id="plate" width="320" height="220" viewBox="0 0 320 220" ${extra}>${content}</svg>`;
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#efefe4;color:#293a38;font:1rem/1.4 Arial}button{font:inherit;min-height:44px}svg{display:block;width:min(100%,400px);height:auto;background:#e5e9dd}.hole{fill:#375950}</style><h1>Wheel proof</h1><button id="select">Commit allocation</button><p id="caption"></p>${svg(markup())}<script>const variant=${JSON.stringify(variant)},roles=[...document.querySelectorAll('.hole')];function draw(done){const values=done?${JSON.stringify(second)}:${JSON.stringify(first)};document.querySelector('#caption').textContent=done?'Committed':'Initial';roles.forEach((e,i)=>{e.dataset.role=values[i];e.style.transform='';e.style.visibility='';e.style.r='';if(done&&i===0){if(variant==='radial')e.style.transform='translateY(9px)';if(variant==='angular')e.style.transform='translateX(8px)';if(variant==='radius')e.style.r='7px';if(variant==='hidden')e.style.visibility='hidden';if(variant==='stale')e.dataset.role='L';if(variant==='duplicate')e.style.transform='translate(56.568542px,23.431458px)';if(variant==='swap')e.style.transform='translate(56.568542px,23.431458px)'}if(done&&i===1&&variant==='swap')e.style.transform='translate(-56.568542px,-23.431458px)'})}draw(localStorage.committed==='yes');document.querySelector('#select').onclick=()=>{localStorage.committed='yes';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','radial','angular','radius','hidden','stale','duplicate','swap'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';assert.ok(c.before.every(a=>a.passed));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);assert.equal(outcomeStatus(report),good?'pass':variant==='hidden'?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.ok(c.after[0].actual.regular&&c.after[0].actual.withinViewport);assert.ok(c.reopened.every(a=>a.passed));}else{if(variant==='radial')assert.ok(c.after[0].actual.maxRadialError>8);if(variant==='angular')assert.ok(c.after[0].actual.maxAngleErrorDeg>5);if(variant==='radius')assert.equal(c.after[0].actual.maxRadiusError,2);if(variant==='hidden')assert.match(c.after[0].error,/rendered|visible/);if(variant==='duplicate')assert.ok(c.after[0].actual.minClearance<0);if(variant==='swap'){assert.ok(c.after[0].actual.regular);assert.deepEqual(c.after[0].actual.values.slice(0,2),['288','286']);}await page.reload();const found=await verify(page,spec.cases[0].after);assert.equal(found[0].passed,false);assert.ok(found[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),observe=async(assertion=ring())=>(await verify(page,[assertion]))[0];
 await page.setContent(svg(markup(first,0,[3,6,0,1,2,4,5,7])));assert.ok((await observe()).passed);const baseline=await observe();await page.locator('#plate').evaluate(e=>{e.setAttribute('width','640');e.setAttribute('height','440')});assert.deepEqual((await observe()).actual,baseline.actual);
 await page.setContent(svg(markup(first),'style="transform:scaleX(-1)"'));assert.match((await observe()).error,/upright uniformly scaled/);
 await page.setContent(svg(markup(first),'style="width:640px;height:220px" preserveAspectRatio="none"'));assert.match((await observe()).error,/upright uniformly scaled/);
 await page.setContent(svg(markup(first,17.5)));assert.ok((await observe(ring(first,{startAngleDeg:17.5}))).passed);assert.equal((await observe()).passed,false);
 await page.setContent(svg(markup(first,359.9995)));const seam=await observe();assert.ok(seam.passed,JSON.stringify(seam));assert.deepEqual(seam.actual.slots,[0,1,2,3,4,5,6,7]);
 await page.setContent(svg(markup(first)));await page.locator('.hole').first().evaluate(e=>e.setAttribute('cy','30.0019'));assert.ok((await observe()).passed);await page.locator('.hole').first().evaluate(e=>e.setAttribute('cy','30.0024'));const precise=await observe();assert.equal(precise.passed,false);assert.ok(precise.actual.maxRadialError>.002,JSON.stringify(precise));
 const unique=Array.from({length:8},(_,i)=>String(i));await page.setContent(svg('<g transform="rotate(90 160 110)">'+markup(unique)+'</g>'));assert.ok((await observe(ring(unique,{startAngleDeg:90}))).passed);
 await page.setContent(svg('<g transform="translate(320 0) scale(-1 1)">'+markup(unique)+'</g>'));assert.equal((await observe(ring(unique))).passed,false);assert.ok((await observe(ring(['0','7','6','5','4','3','2','1']))).passed);
 await page.setContent(svg(markup(first).replace('r="5"','r="6"')));assert.equal((await observe()).passed,false);
 await page.setContent(svg(markup(first).replace('data-role="L"','fill="none" stroke="#375950" stroke-width="2" data-role="L"')));assert.ok((await observe()).passed);
 await page.setContent(svg(markup(first).replace('cx="160" cy="30"','cx="80" cy="15" transform="scale(2)"').replace('r="5"','r="2.5"')));assert.ok((await observe()).passed);
 await page.setContent(svg(markup(first).replace('cx="160" cy="30"','cx="160" cy="30" transform="scale(1 2)"')));assert.match((await observe()).error,/similarity/);
 await page.setContent(svg(markup(first).replace('cx="160" cy="30"','cx="160" cy="110"')));assert.match((await observe()).error,/ambiguous mark/);
 await page.setContent(svg(markup(first).replace('data-role="L"','style="filter:opacity(0)" data-role="L"')));assert.match((await observe()).error,/filtered/);
 await page.setContent(svg(markup(first).replace('data-role="L"','style="clip-path:inset(1px)" data-role="L"')));assert.match((await observe()).error,/clipped/);
 await page.setContent(svg(markup(first).replace('data-role="L"','fill="transparent" data-role="L"')));assert.match((await observe()).error,/solid|rendered/);
 await page.setContent(svg('<svg x="0" y="0" width="320" height="220" viewBox="0 0 320 220">'+markup(first)+'</svg>'));assert.match((await observe()).error,/same nearest/);
 await page.setContent(svg(markup(first).replace('cy="30"','cy="-1"')));assert.match((await observe()).error,/contained/);
 await page.setContent(svg(markup(first).replace('data-role="L"','data-other="L"')));assert.equal((await observe()).passed,false);
 await page.setContent(svg(markup(first).replace(/<circle[^>]+\/>/,'')));const missing=await observe();assert.equal(missing.passed,false);assert.equal(missing.actual.count,7);
 await page.setContent('<div id="clip" style="width:340px;height:80px;overflow:auto">'+svg(markup(first))+'</div>');assert.match((await observe()).error,/clipped ancestor/);await page.locator('#clip').evaluate(e=>e.style.height='230px');assert.ok((await observe()).passed);
 await page.setContent('<div style="height:1000px"></div>'+svg(markup(first)));assert.ok((await observe()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe()).passed);
 await page.close();console.log('SVG circle ring: real touch/reload, angular order, radial displacement, stale and swapped roles, hidden/duplicate/size, transforms and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
