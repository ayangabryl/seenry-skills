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
const near=(expected=true,maxGap=1)=>({selector:'#bridge',property:'svgPathProximity',against:'#rope',maxGap,expected});
const text=expected=>({selector:'#caption',property:'text',expected});
const spec={controls:['selection'],cases:[{id:'selection',control:'selection',before:[near(),text('First rope')],
  actions:[{type:'tap',selector:'#select'}],after:[near(),text('Second rope')],afterReload:[near(),text('Second rope')]}]};
for(const change of [{expected:'true'},{maxGap:0},{maxGap:65},{against:'#bridge'},{against:''},{maxGap:'1'}])
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...near(),...change}]}]}),/proximity|Reference path selector/);
const path=(id,d,extra='')=>`<path id="${id}" d="${d}" fill="none" stroke="#875b37" stroke-width="4" ${extra}/>`;
const svg=(content,extra='')=>`<svg id="plate" width="200" height="140" viewBox="0 0 200 140" ${extra}>${content}</svg>`;
const first='M20 30L70 80L130 30L180 80',second='M20 95L70 45L130 95L180 45';
const bridgeFirst='M70 80L100 55',bridgeSecond='M70 45L100 70';
const goodPair=path('rope',first)+path('bridge',bridgeFirst);
const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
    body{margin:12px;background:#eee5cc;color:#263d43;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#fff9e8}</style>
    <h1>Compare rope structures</h1><button id="select">Second rope</button><p id="caption"></p>${svg(goodPair)}
    <script>const variant=${JSON.stringify(variant)},rope=document.querySelector('#rope'),bridge=document.querySelector('#bridge');
    function draw(done){document.querySelector('#caption').textContent=done?'Second rope':'First rope';rope.setAttribute('d',done?${JSON.stringify(second)}:${JSON.stringify(first)});
    bridge.setAttribute('d',done&&variant!=='stale'?${JSON.stringify(bridgeSecond)}:${JSON.stringify(bridgeFirst)});
    bridge.style.transform=done&&variant==='shift'?'translateY(8px)':'';}
    draw(localStorage.selected==='two');document.querySelector('#select').onclick=()=>{localStorage.selected='two';draw(true)};</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','stale','shift'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0],good=variant==='good';
    assert.ok(result.before.every(a=>a.passed),JSON.stringify(result.before));
    assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(result));
    assert.equal(result.after[0].actual,good,JSON.stringify(result.after[0]));assert.ok(result.after[1].passed);
    if(good){assert.ok(result.reopened.every(a=>a.passed));assert.ok(result.after[0].upper<=1)}
    else{await page.reload();const reopened=await verify(page,spec.cases[0].after);assert.equal(reopened[0].actual,false);assert.ok(reopened[0].lower>1);assert.ok(reopened[1].passed)}
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const observe=async(assertion=near())=>(await verify(page,[assertion]))[0];
  await page.setContent(svg(goodPair));const baseline=await observe();assert.ok(baseline.passed,JSON.stringify(baseline));
  await page.locator('#plate').evaluate(e=>{e.setAttribute('width','400');e.setAttribute('height','280')});const resized=await observe();assert.ok(resized.passed);assert.ok(Math.abs(baseline.distance-resized.distance)<.001);
  const reversed=await observe({...near(false),selector:'#rope',against:'#bridge'});assert.ok(reversed.passed&&reversed.lower>1,JSON.stringify(reversed));
  const reference=path('rope','M20 50L180 50');
  await page.setContent(svg(reference+path('bridge','M40 50L100 50')));assert.ok((await observe()).passed);
  await page.setContent(svg(reference+path('bridge','M40 50.5L100 50.5')));const ambiguous=await observe(near(true,.5));assert.equal(ambiguous.passed,false);assert.match(ambiguous.error,/ambiguous/);
  await page.setContent(svg(reference+path('bridge','M40 52L100 52')));const offset=await observe(near(false));assert.ok(offset.passed&&offset.lower<=2&&offset.upper>=2,JSON.stringify(offset));
  if(await page.evaluate(()=>CSS.supports('d','path("M40 60L100 60")'))){
    await page.setContent(svg(reference+path('bridge','M40 50L100 50',`style="d:path('M40 60L100 60')"`)));
    const changed=await observe(near(false));assert.ok(changed.passed&&changed.lower>9,JSON.stringify(changed));
    await page.locator('#bridge').evaluate(e=>e.style.d='path("M40 50L100 50")');assert.ok((await observe()).passed,JSON.stringify(await observe()));
  }
  const repeated=count=>'M20 50'+('L180 50L20 50').repeat(count);
  await page.setContent(svg(reference+path('bridge',repeated(20))));assert.match((await observe()).error,/arc sampling limit/);
  await page.setContent(svg(path('rope',repeated(4))+path('bridge',repeated(4))));assert.match((await observe()).error,/pair sampling limit/);
  await page.setContent(svg('<g transform="translate(10 10) rotate(15)">'+goodPair+'</g>'));assert.ok((await observe()).passed,JSON.stringify(await observe()));
  await page.setContent(svg('<svg x="10" y="10" width="170" height="100" viewBox="0 0 200 140">'+goodPair+'</svg>'));assert.ok((await observe()).passed,JSON.stringify(await observe()));
  for(const [markup,why]of [
    [svg(path('rope',first)),/selector must match/],
    [svg(goodPair+path('rope',first)),/distinct reference/],
    [svg(path('rope',first))+svg(path('bridge',bridgeFirst)),/same nearest/],
    [svg(path('rope',first)+path('bridge','M70 80L100 55M150 30L160 40')),/continuous/],
    [svg(path('rope',first)+path('bridge',bridgeFirst).replace('/>','><animate attributeName="d" dur="10s" values="M70 80L100 55;M70 80L100 55M150 30L160 40"/></path>')),/continuous/],
    [svg(goodPair+'<animate href="#bridge" attributeName="d" dur="10s" values="M70 80L100 55;M70 80L100 55M150 30L160 40"/>'),/continuous/],
    [svg(path('rope',first)+path('bridge',bridgeFirst,'stroke-dasharray="5 3"')),/continuous/],
    [svg(path('rope',first)+path('bridge',bridgeFirst,'style="filter:opacity(0)"')),/filtered/],
    [svg(path('rope',first)+path('bridge',bridgeFirst,'style="stroke-opacity:0"')),/rendered/],
    [svg(path('rope',first)+path('bridge',bridgeFirst,'style="clip-path:inset(1px)"')),/clipped/],
    [svg(path('rope',first)+path('bridge',bridgeFirst,'style="transform:scaleX(0)"')),/rendered|nonsingular/],
    [svg(path('rope',first)+path('bridge','M70 80L220 55')),/contained/],
    [svg(path('rope',first)+'<line id="bridge" x1="70" y1="80" x2="100" y2="55" stroke="red"/>'),/one SVG path/]
  ]){await page.setContent(markup);const obs=await observe();assert.equal(obs.passed,false);assert.match(obs.error,why,JSON.stringify(obs))}
  await page.setContent('<div id="clip" style="height:90px;width:220px;overflow:auto">'+svg(goodPair)+'</div>');const hidden=await observe();assert.ok(hidden.passed,JSON.stringify(hidden));
  await page.locator('#clip').evaluate(e=>e.style.height='30px');const clipped=await observe();assert.equal(clipped.passed,false);assert.match(clipped.error,/clipped ancestor/);
  await page.locator('#clip').evaluate(e=>{e.style.height='70px';e.scrollTop=20});assert.ok((await observe()).passed,JSON.stringify(await observe()));
  await page.setContent('<div style="height:1000px"></div>'+svg(goodPair));assert.ok((await observe()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe()).passed);
  await page.close();
  console.log('SVG path proximity: real touch, reload, bounded directed and transformed samples, ambiguity, clipping and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
