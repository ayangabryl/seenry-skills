import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,validateProbe,verify,sameAssertionValue} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2),opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href),browser=await pw[engine].launch();
const endpoints=(startX,startY,endX,endY,withinViewport=true)=>({selector:'#mark',property:'svgLineEndpoints',expected:{startX,startY,endX,endY,withinViewport}});
const direction=(degrees,withinViewport=true)=>({selector:'#mark',property:'svgLineDirection',expected:{degrees,withinViewport}});
const caption={selector:'#caption',property:'text',expected:'60 units'};
const after=[endpoints(40,30,100,30),direction(0),caption];
const spec={controls:['select'],cases:[{id:'select',control:'select',before:[endpoints(20,20,80,20),direction(0),caption],
  actions:[{type:'tap',selector:'#select'}],after,afterReload:after}]};
for(const expected of [null,[],{startX:1},{...after[0].expected,startX:40.0001},{...after[0].expected,startX:1e8},
  {...after[0].expected,endX:40,endY:30},{...after[0].expected,withinViewport:'true'},{...after[0].expected,extra:1}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],expected}]}]}),/SVG line endpoints/);
}
assert.ok(sameAssertionValue('svgLineEndpoints',endpoints(40,30,100,30).expected,endpoints(40.001,30,100,30).expected));
assert.equal(sameAssertionValue('svgLineEndpoints',endpoints(40,30,100,30).expected,endpoints(40.002,30,100,30).expected),false);
assert.equal(sameAssertionValue('svgLineEndpoints',endpoints(40,30,100,30).expected,endpoints(100,30,40,30).expected),false);
assert.equal(sameAssertionValue('svgLineEndpoints',endpoints(40,30,40,30).expected,endpoints(40,30,40,30).expected),false);

const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:12px;background:#f5efdf;color:#353b4a;font:1rem/1.45 Arial}
  button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#fff9e8;border:1px solid #b7a48b}
  #mark{stroke:#3c5d8c;stroke-width:3;transform-box:view-box}
  .shift-x #mark{transform:translateX(8px)}.shift-y #mark{transform:translateY(8px)}.outside #mark{transform:translateX(80px)}
  </style><h1>Set the measured reference</h1><button id="select">Reference two</button><p id="caption">60 units</p>
  <svg viewBox="0 0 160 100"><path d="M20 15V25M80 15V25M40 25V35M100 25V35" stroke="#b7a48b"/>
  <line id="mark" x1="20" y1="20" x2="80" y2="20"/></svg>
  <script>const variant=${JSON.stringify(variant)},mark=document.querySelector('#mark');function draw(done){document.body.className=done?variant:'';
    const v=done?(variant==='reversed'?[100,30,40,30]:[40,30,100,30]):[20,20,80,20];['x1','y1','x2','y2'].forEach((key,i)=>mark.setAttribute(key,v[i]))}
  draw(localStorage.reference==='two');document.querySelector('#select').onclick=()=>{localStorage.reference='two';draw(true)};</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','shift-x','shift-y','outside','reversed'])for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const c=report.cases[0],expected={good:[40,30,100,30,true],'shift-x':[48,30,108,30,true],'shift-y':[40,38,100,38,true],outside:[120,30,180,30,false],reversed:[100,30,40,30,true]}[variant];
    assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));
    assert.equal(outcomeStatus(report),variant==='good'?'pass':'fail',JSON.stringify(c));
    assert.deepEqual(c.after[0].actual,endpoints(...expected).expected,JSON.stringify(c.after[0]));
    assert.equal(c.after[1].passed,['good','shift-x','shift-y'].includes(variant));assert.ok(c.after[2].passed);
    if(variant==='good')assert.ok(c.reopened.every(a=>a.passed));
    else{await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.deepEqual(reopened[0].actual,endpoints(...expected).expected);assert.ok(reopened[2].passed)}
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const svg=(content,extra='')=>'<svg width="320" height="160" viewBox="0 0 160 80" '+extra+'>'+content+'</svg>';
  const line='<line id="mark" x1="20" y1="20" x2="50" y2="20" stroke="black" stroke-width="2"/>';
  for(const [markup,expected] of [
    [svg(line),endpoints(20,20,50,20)],
    [svg('<g transform="translate(80 0) scale(-1 1)">'+line+'</g>'),endpoints(60,20,30,20)],
    [svg('<g transform="translate(10 20) scale(2 1)"><line id="mark" x1="10" y1="10" x2="30" y2="30" stroke="black"/></g>'),endpoints(30,30,70,50)],
    [svg(line.replace('stroke-width="2"','style="transform-box:view-box;transform-origin:20px 20px;rotate:90deg"')),endpoints(20,20,20,50)],
    [svg('<svg x="10" y="10" width="100" height="50" viewBox="0 0 160 80">'+line+'</svg>'),endpoints(20,20,50,20)],
    [svg('<line id="mark" x1="0" y1="0" x2="160" y2="0" stroke="black" stroke-width="5"/>','style="overflow:hidden"'),endpoints(0,0,160,0)],
    ['<svg width="320" height="160" viewBox="-80 -40 160 80"><line id="mark" x1="-30" y1="-20" x2="20" y2="30" stroke="black"/></svg>',endpoints(-30,-20,20,30)]
  ]){
    await page.setContent(markup);const observation=(await verify(page,[expected]))[0];assert.ok(observation.passed,JSON.stringify(observation));
  }
  for(const [markup,reason] of [
    [svg(line.replace('stroke="black"','stroke="none"')),/stroked line/],
    [svg(line.replace('stroke="black"','stroke="black" stroke-opacity="0"')),/stroked line/],
    [svg(line.replace('x2="50"','x2="20"')),/rendered|nonempty/],
    [svg(line.replace('stroke-width="2"','style="transform:scaleX(0)"')),/rendered|nonsingular/],
    [svg(line.replace('stroke-width="2"','style="clip-path:inset(1px)"')),/clipped/],
    [svg(line.replace('stroke-width="2"','style="rotate:y 25deg"')),/nonplanar/],
    [svg(line,'style="transform:rotate(10deg)"'),/axis-aligned/],
    ['<svg>'+line+'</svg>',/viewBox/],
    [svg(line+line),/match exactly once/]
  ]){
    await page.setContent(markup);const observation=(await verify(page,[endpoints(20,20,50,20)]))[0];assert.equal(observation.passed,false,markup);assert.match(observation.error,reason,JSON.stringify(observation));
  }
  for(const markup of [svg(line.replace('stroke-width="2"','style="filter:opacity(0)"')),svg('<g style="filter:opacity(0)">'+line+'</g>')]){
    await page.setContent(markup);
    for(const result of await verify(page,[endpoints(20,20,50,20),direction(0)])){assert.equal(result.passed,false);assert.match(result.error,/filtered/)}
  }
  const clippedLine='<line id="mark" x1="20" y1="55" x2="70" y2="55" stroke="black" stroke-width="2"/>';
  await page.setContent('<div id="clip" style="width:320px;height:40px;overflow:auto">'+svg(clippedLine)+'</div>');
  const clipChecks=[endpoints(20,55,70,55),direction(0)];
  for(const result of await verify(page,clipChecks)){assert.equal(result.passed,false);assert.match(result.error,/clipped ancestor/)}
  await page.locator('#clip').evaluate(el=>el.scrollTop=90);
  assert.ok((await verify(page,clipChecks)).every(x=>x.passed));assert.equal(await page.locator('#clip').evaluate(el=>el.scrollTop),90);
  await page.setContent('<div style="height:1000px"></div>'+svg(line));
  assert.ok((await verify(page,[endpoints(20,20,50,20),direction(0)])).every(x=>x.passed));
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  assert.ok((await verify(page,[endpoints(20,20,50,20),direction(0)])).every(x=>x.passed));
  await page.close();
  console.log('SVG line endpoints: actual touch, exact translated geometry, direction controls, transforms, independent clip and deliberate reveal, reload in '+engine);
}finally{server.close();await browser.close()}
