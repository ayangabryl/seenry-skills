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
const chord=(x1,y1,x2,y2)=>({selector:'#mark',property:'svgPathChord',expected:{start:{x:x1,y:y1},end:{x:x2,y:y2}}});
const caption=expected=>({selector:'#caption',property:'text',expected});
const before=[chord(20,25,80,25),caption('First specimen')];
const after=[chord(40,45,100,45),caption('Second specimen')];
const spec={controls:['select'],cases:[{id:'select',control:'select',before,actions:[{type:'tap',selector:'#select'}],after,afterReload:after}]};
for(const expected of [null,[],{start:{x:40,y:45}}, {start:{x:40.0001,y:45},end:{x:100,y:45}},
  {start:{x:40,y:45},end:{x:40,y:45}}, {start:{x:1e8,y:45},end:{x:100,y:45}},
  {start:{x:40,y:45,z:0},end:{x:100,y:45}}, {...after[0].expected,extra:1}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],expected}]}]}),/SVG path chord/);
}
assert.ok(sameAssertionValue('svgPathChord',after[0].expected,chord(40.001,45,100,45).expected));
assert.equal(sameAssertionValue('svgPathChord',after[0].expected,chord(40.002,45,100,45).expected),false);
assert.equal(sameAssertionValue('svgPathChord',after[0].expected,chord(100,45,40,45).expected),false);

const variants=['good','rotated','shifted','reversed','hidden','faint','dashed','multiple','closed','clipped'];
const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:12px;background:#e5ecea;color:#29444b;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}
  svg{display:block;width:min(100%,400px);height:auto;background:#c8d9da;border:1px solid #78979d}
  #mark{stroke:#244b5a;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;fill:none}
  .rotated #mark{transform-box:view-box;transform-origin:70px 45px;transform:rotate(90deg)}
  .shifted #mark{transform:translateX(5px)}.hidden #mark{display:none}.faint #mark{opacity:.01}
  .dashed #mark{stroke-dasharray:4 3}.clipped #mark{transform:translateX(75px)}
  </style><h1>Read the crack</h1><button id="select">Second specimen</button><p id="caption">First specimen</p>
  <svg viewBox="0 0 160 100"><path id="mark" d="M20 25Q50 12 80 25"/></svg>
  <script>const variant=${JSON.stringify(variant)},mark=document.querySelector('#mark');
  function draw(done){document.body.className=done?variant:'';document.querySelector('#caption').textContent=done?'Second specimen':'First specimen';
    mark.setAttribute('d',!done?'M20 25Q50 12 80 25':variant==='reversed'?'M100 45Q70 32 40 45':
    variant==='multiple'?'M40 45Q70 32 100 45M60 70L100 70':variant==='closed'?'M40 45Q70 32 100 45Z':'M40 45Q70 32 100 45')}
  draw(localStorage.specimen==='second');document.querySelector('#select').onclick=()=>{localStorage.specimen='second';draw(true)};
  </script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of variants)for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const c=report.cases[0],expected={good:[40,45,100,45],rotated:[70,15,70,75],shifted:[45,45,105,45],reversed:[100,45,40,45]}[variant];
    assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));
    assert.equal(outcomeStatus(report),variant==='good'?'pass':expected?'fail':'unchecked',JSON.stringify(c));
    assert.ok(c.after[1].passed);
    if(expected){
      const actual=c.after[0].actual;
      assert.ok(sameAssertionValue('svgPathChord',actual,chord(...expected).expected),JSON.stringify(c.after[0]));
      assert.equal(actual.length,c.before[0].actual.length);
      assert.ok(actual.chordPx>=.5);
    }else assert.ok(c.after[0].error,JSON.stringify(c.after[0]));
    if(variant==='good')assert.ok(c.reopened.every(a=>a.passed));
    else{await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened[1].passed)}
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const svg=(content,extra='')=>'<svg width="320" height="200" viewBox="0 0 160 100" '+extra+'>'+content+'</svg>';
  const path='<path id="mark" d="M20 25Q50 12 80 25" stroke="black" stroke-width="2" stroke-linejoin="round" fill="none"/>';
  for(const [markup,expected] of [
    [svg(path),chord(20,25,80,25)],
    [svg('<g transform="translate(120 0) scale(-1 1)">'+path+'</g>'),chord(100,25,40,25)],
    [svg('<g transform="translate(10 10) scale(1 2)">'+path+'</g>'),chord(30,60,90,60)],
    [svg(path.replace('stroke-width="2"','style="transform-box:view-box;transform-origin:20px 25px;rotate:30deg" stroke-width="2"')),chord(20,25,71.962,55)],
    [svg('<svg x="10" y="10" width="140" height="80" viewBox="0 0 160 100">'+path+'</svg>'),chord(20,25,80,25)],
    ['<svg width="320" height="200" viewBox="-80 -50 160 100">'+path.replace('M20 25Q50 12 80 25','M-40 -10Q0 10 40 -10')+'</svg>',chord(-40,-10,40,-10)],
  ]){
    await page.setContent(markup);const observation=(await verify(page,[expected]))[0];assert.ok(observation.passed,JSON.stringify(observation));
  }
  for(const [markup,reason] of [
    [svg(path.replace('stroke="black"','stroke="none"')),/stroke|rendered/],
    [svg(path.replace('stroke="black"','stroke="rgba(0,0,0,.01)"')),/opaque/],
    [svg(path.replace('stroke-width="2"','stroke-width=".01"')),/physical stroke/],
    [svg(path.replace('stroke-width="2"','stroke-width="2%"')),/resolved stroke width/],
    [svg(path.replace('fill="none"','fill="red"')),/unfilled/],
    [svg(path.replace('d="M20 25Q50 12 80 25"','d="M20 25Q50 12 20 25"')),/directed endpoints/],
    [svg(path.replace('stroke-width="2"','stroke-width="2" marker-end="url(#arrow)"')),/marker/],
    [svg(path.replace('stroke-width="2"','stroke-width="2" vector-effect="non-scaling-stroke"')),/continuous/],
    [svg(path.replace('stroke-width="2"','stroke-width="2" clip-path="url(#mask)"')),/clipped/],
    [svg(path.replace('M20 25Q50 12 80 25','M20 1Q50 2 80 1').replace('stroke-width="2"','stroke-width="4"')),/contained/],
    [svg(path,'style="width:12px;height:auto"'),/physical stroke|directed endpoints/],
    ['<div style="height:20px;overflow:hidden">'+svg(path)+'</div>',/clipped ancestor|clipping/],
    [svg(path.replace('/>','><animate attributeName="d" dur="2s" values="M20 25L80 25;M20 25L80 30"/></path>')),/animation/],
  ]){
    await page.setContent(markup);const observation=(await verify(page,[chord(20,25,80,25)]))[0];
    assert.equal(observation.passed,false,JSON.stringify(observation));assert.match(observation.error,reason);
  }
  await page.setContent('<div style="height:1000px"></div><div id="shell" style="height:240px;overflow:auto"><div style="height:300px"></div>'+svg(path)+'<div style="height:300px"></div></div>');
  await page.locator('#mark').scrollIntoViewIfNeeded();const a=(await verify(page,[chord(20,25,80,25)]))[0];assert.ok(a.passed,JSON.stringify(a));
  await page.evaluate(()=>{document.querySelector('svg').style.width='280px';window.scrollBy(0,12)});
  const resized=(await verify(page,[chord(20,25,80,25)]))[0];assert.ok(resized.passed,JSON.stringify(resized));
  assert.ok(sameAssertionValue('svgPathChord',a.actual,resized.actual));assert.notEqual(a.actual.chordPx,resized.actual.chordPx);
  await page.close();
  console.log('SVG path chord: actual touch/reload, rotation, direction, opaque stroke, clipping, resize and deliberate reveal in '+engine);
}finally{await browser.close();server.close()}
