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
const separation=(expected=true,minGapPx=2)=>({selector:'#a',property:'svgTextSeparated',against:'#b',minGapPx,expected});
const text=(selector,expected)=>({selector,property:'text',expected});
const containment=selector=>({selector,property:'svgTextBounds',expected:{withinViewport:true}});
const after=[separation(),containment('#a'),containment('#b'),text('#a','Driver'),text('#b','Driven'),text('#caption','Reference two')];
const spec={controls:['select'],cases:[{id:'select',control:'select',before:[...after.slice(0,-1),text('#caption','Reference one')],
  actions:[{type:'tap',selector:'#select'}],after,afterReload:after}]};
for(const change of [{expected:'true'},{expected:1},{minGapPx:0},{minGapPx:64.1},{minGapPx:'2'},{against:'#a'},{against:''}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],...change}]}]}),/text separation|text selector|wrong type/);
}
const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:12px;background:#f5efdf;color:#353b4a;font:1rem/1.45 Arial}
  button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#fff9e8;border:1px solid #b7a48b}
  text{fill:#353b4a;font:16px Arial}
  </style><h1>Compare the labels</h1><button id="select">Reference two</button><p id="caption"></p>
  <svg id="plate" viewBox="0 0 200 140"><circle cx="55" cy="90" r="30" fill="#50749b"/><circle cx="145" cy="90" r="30" fill="#bd8e52"/>
  <text id="a" x="20" y="40">Driver</text><text id="b" x="120" y="40">Driven</text></svg>
  <script>const variant=${JSON.stringify(variant)},a=document.querySelector('#a'),b=document.querySelector('#b'),svg=document.querySelector('#plate');
  function draw(done){document.querySelector('#caption').textContent=done?'Reference two':'Reference one';b.style.transform='';
    const gap={overlap:-12,touch:0,tight:1,spaced:4}[variant];
    if(done&&gap!==undefined){const first=a.getBoundingClientRect(),second=b.getBoundingClientRect();b.style.transform='translateX('+((first.right+gap-second.left)/svg.getScreenCTM().a)+'px)'}}
  draw(localStorage.reference==='two');document.querySelector('#select').onclick=()=>{localStorage.reference='two';draw(true)};</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','spaced','overlap','touch','tight'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const c=report.cases[0],good=['good','spaced'].includes(variant);
    assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));
    assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(c));
    assert.equal(c.after[0].actual,good,JSON.stringify(c.after[0]));assert.ok(c.after.slice(1).every(a=>a.passed));
    if(variant==='spaced'||variant==='tight')assert.ok(Math.abs(c.after[0].gapPx-(variant==='spaced'?4:1))<=.02,JSON.stringify(c.after[0]));
    if(variant==='touch'||variant==='overlap')assert.ok(c.after[0].gapPx<=.02,JSON.stringify(c.after[0]));
    if(good)assert.ok(c.reopened.every(a=>a.passed));else{await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened.slice(1).every(a=>a.passed))}
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const svg=(content,extra='')=>'<svg id="plate" width="200" height="120" viewBox="0 0 200 120" '+extra+'>'+content+'</svg>';
  const a='<text id="a" x="20" y="40" font-size="12">First</text>',b='<text id="b" x="120" y="40" font-size="12">Second</text>';
  const pairMarkup=a+b;
  const placeGap=async gap=>page.evaluate(gap=>{const a=document.querySelector('#a'),b=document.querySelector('#b'),s=document.querySelector('#plate');b.style.transform='';const dx=(a.getBoundingClientRect().right+gap-b.getBoundingClientRect().left)/s.getScreenCTM().a;b.style.transform='translateX('+dx+'px)'},gap);
  await page.setContent(svg(pairMarkup));await placeGap(2);
  const boundary=(await verify(page,[separation(true,1.99)]))[0];assert.ok(boundary.passed,JSON.stringify(boundary));assert.ok(Math.abs(boundary.gapPx-2)<=.02);
  assert.equal((await verify(page,[separation(true,2.5)]))[0].passed,false);
  await page.locator('#plate').evaluate(s=>{s.setAttribute('width','400');s.setAttribute('height','240')});
  const scaled=(await verify(page,[separation(true,3)]))[0];assert.ok(scaled.passed);const actualScaled=await page.evaluate(()=>document.querySelector('#b').getBoundingClientRect().left-document.querySelector('#a').getBoundingClientRect().right);assert.ok(Math.abs(scaled.gapPx-actualScaled)<=.001&&scaled.gapPx>boundary.gapPx,JSON.stringify(scaled));
  await page.setContent(svg(a+'<text id="b" x="70" y="85" font-size="12">Second</text>'));
  const measured=await page.evaluate(()=>{const a=document.querySelector('#a').getBoundingClientRect(),b=document.querySelector('#b').getBoundingClientRect();return Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))});
  assert.ok(Math.abs((await verify(page,[separation()]))[0].gapPx-measured)<=.001);
  for(const markup of [svg(a+'<text id="b" x="120" y="40" font-size="12"><tspan>Second</tspan><tspan x="120" dy="15">line</tspan></text>'),svg(a+b.replace('font-size="12"','style="transform:rotate(10deg);transform-origin:120px 40px"')),svg('<svg x="10" y="10" width="170" height="90" viewBox="0 0 200 120">'+pairMarkup+'</svg>')]){
    await page.setContent(markup);const obs=(await verify(page,[separation()]))[0];assert.ok(obs.passed,JSON.stringify(obs));
  }
  for(const [markup,why,assertion]of [
    [svg(a),/matching exactly once/],
    [svg(a+b+b),/matching exactly once/],
    [svg(a+b),/distinct text selector/,{...separation(),against:'text:first-of-type'}],
    [svg(a)+'<svg viewBox="0 0 200 120">'+b+'</svg>',/same nearest SVG viewport/],
    [svg(a+b.replace('x="120"','x="220"')),/contained annotations/],
    [svg(a+b.replace('font-size="12"','style="visibility:hidden"')),/rendered/],
    [svg(a+b.replace('font-size="12"','style="filter:opacity(0)"')),/filtered/],
    [svg(a+b.replace('font-size="12"','style="clip-path:inset(1px)"')),/clipped/],
    [svg(a+b.replace('font-size="12"','style="transform:scaleX(0)"')),/rendered|nonsingular/],
    [svg(a+'<rect id="b" x="120" y="30" width="20" height="20"/>'),/one SVG text/]
  ]){
    await page.setContent(markup);const obs=(await verify(page,[assertion||separation()]))[0];assert.equal(obs.passed,false);assert.match(obs.error,why,JSON.stringify(obs));
  }
  const lowPair=a.replace('y="40"','y="90"')+b.replace('y="40"','y="90"');
  await page.setContent('<div id="clip" style="height:30px;width:220px;overflow:auto">'+svg(lowPair)+'</div>');
  const clipped=(await verify(page,[separation()]))[0];assert.equal(clipped.passed,false);assert.match(clipped.error,/clipped ancestor/);
  await page.locator('#clip').evaluate(el=>el.scrollTop=70);assert.ok((await verify(page,[separation()]))[0].passed);assert.equal(await page.locator('#clip').evaluate(el=>el.scrollTop),70);
  await page.setContent('<div style="height:1000px"></div>'+svg(pairMarkup));assert.ok((await verify(page,[separation()]))[0].passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await verify(page,[separation()]))[0].passed);
  await page.close();
  console.log('SVG text separation: actual touch and reload, exact physical gap, intersection, resize, diagonal and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
