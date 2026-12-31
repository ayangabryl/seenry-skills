import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,validateProbe,verify,sameAssertionValue} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2);
const opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href);
const browser=await pw[engine].launch();
const direction=(degrees,withinViewport=true)=>({selector:'#ray',property:'svgLineDirection',expected:{degrees,withinViewport}});
const label=expected=>({selector:'#caption',property:'text',expected});
const after=[direction(45),label('Selected direction 45°')];
const spec={controls:['select'],cases:[{id:'select',control:'select',
  before:[direction(0),label('Selected direction 0°')],actions:[{type:'tap',selector:'#select'}],
  after,afterReload:after
}]};
for(const expected of [null,[],{degrees:45},{degrees:-1,withinViewport:true},{degrees:360,withinViewport:true},
  {degrees:45.0001,withinViewport:true},{degrees:45,withinViewport:'true'},{...after[0].expected,extra:0}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],expected}]}]}),/line direction/);
}
assert.ok(sameAssertionValue('svgLineDirection',{degrees:359.999,withinViewport:true},{degrees:0,withinViewport:true}));
assert.equal(sameAssertionValue('svgLineDirection',{degrees:0,withinViewport:true},{degrees:.002,withinViewport:true}),false);
assert.equal(sameAssertionValue('svgLineDirection',{degrees:720,withinViewport:true},{degrees:0,withinViewport:true}),false);

const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:12px;background:#f5efdf;color:#353b4a;font:1rem/1.45 Arial}
  button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#fff9e8;border:1px solid #b7a48b}
  #ray{stroke:#3c5d8c;stroke-width:3;transform-box:view-box;transform-origin:100px 60px}
  .rotated #ray{transform:rotate(15deg)}.reflected #ray{transform:scaleX(-1)}.outside #ray{transform:translateX(100px)}
  </style><h1>Compare a directed path</h1><button id="select">Select diagonal</button><p id="caption"></p>
  <svg id="detail" viewBox="0 0 200 140"><path d="M100 15V125M25 60H175" stroke="#b7a48b" stroke-dasharray="4 3"/>
  <line id="ray" x1="100" y1="60" x2="160" y2="60"/><circle cx="100" cy="60" r="3" fill="#353b4a"/></svg>
  <script>const variant=${JSON.stringify(variant)},ray=document.querySelector('#ray');
  function draw(done){document.querySelector('#caption').textContent=done?'Selected direction 45°':'Selected direction 0°';
    document.body.className=done?variant:'';
    const endpoints=done?(variant==='reversed'?[130,90,100,60]:[100,60,130,90]):[100,60,160,60];
    ['x1','y1','x2','y2'].forEach((key,index)=>ray.setAttribute(key,endpoints[index]));}
  draw(localStorage.diagonal==='yes');document.querySelector('#select').onclick=()=>{localStorage.diagonal='yes';draw(true)};
  </script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','rotated','reflected','outside','reversed'])for(const [width,height] of [[320,720],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0],expect={degrees:{good:45,rotated:60,reflected:135,outside:45,reversed:225}[variant],withinViewport:variant!=='outside'};
    assert.equal(result.before[0].passed,true,JSON.stringify(result.before));
    assert.equal(outcomeStatus(report),variant==='good'?'pass':'fail',JSON.stringify(result));
    assert.deepEqual(result.after[0].actual,expect,JSON.stringify(result.after[0]));
    assert.ok(result.after[1].passed);
    if(variant==='good')assert.deepEqual(result.reopened[0].actual,expect);
    else{
      await page.reload();
      const reopened=await verify(page,after);
      assert.deepEqual(reopened[0].actual,expect);
      assert.equal(reopened[0].passed,false);
      assert.ok(reopened[1].passed);
    }
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const svg=(line,extra='')=>'<svg width="320" height="160" viewBox="0 0 160 80" '+extra+'>'+line+'</svg>';
  await page.setContent(svg('<line id="ray" x1="20" y1="10" x2="20" y2="50" stroke="black" stroke-width="2"/>'));
  assert.equal((await verify(page,[direction(90)]))[0].passed,true);
  await page.setContent(svg('<line id="ray" x1="20" y1="50" x2="20" y2="10" stroke="black" stroke-width="2"/>'));
  assert.equal((await verify(page,[direction(270)]))[0].passed,true);
  await page.setContent(svg('<g transform="translate(80 0) scale(-1 1)"><line id="ray" x1="20" y1="20" x2="50" y2="20" stroke="black"/></g>'));
  assert.equal((await verify(page,[direction(180)]))[0].passed,true);
  await page.setContent(svg('<g transform="translate(10 0) scale(2 1)"><line id="ray" x1="10" y1="10" x2="30" y2="30" stroke="black"/></g>'));
  assert.equal((await verify(page,[direction(26.565)]))[0].passed,true);
  await page.setContent(svg('<line id="ray" x1="20" y1="20" x2="50" y2="20" stroke="black" style="transform-box:view-box;transform-origin:20px 20px;rotate:30deg"/>'));
  assert.equal((await verify(page,[direction(30)]))[0].passed,true);
  await page.setContent(svg('<line id="ray" x1="0" y1="0" x2="160" y2="0" stroke="black" stroke-width="5"/>','style="overflow:hidden"'));
  assert.equal((await verify(page,[direction(0)]))[0].passed,true);
  for(const [markup,reason] of [
    [svg('<line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="none"/>'),/stroked line/],
    [svg('<line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="black" stroke-opacity="0"/>'),/stroked line/],
    [svg('<line id="ray" x1="10" y1="10" x2="10" y2="10" stroke="black"/>'),/rendered|nonempty/],
    [svg('<line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="black" style="transform:scaleX(0)"/>'),/rendered|nonsingular/],
    [svg('<line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="black" style="clip-path:inset(1px)"/>'),/clipped/],
    [svg('<line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="black" style="rotate:y 25deg"/>'),/nonplanar/],
    [svg('<line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="black"/>','style="transform:rotate(10deg)"'),/axis-aligned/],
    ['<svg><line id="ray" x1="10" y1="10" x2="30" y2="10" stroke="black"/></svg>',/viewBox/]
  ]){
    await page.setContent(markup);
    const observation=(await verify(page,[direction(0)]))[0];
    assert.equal(observation.passed,false,markup);
    assert.match(observation.error,reason,JSON.stringify(observation));
  }
  await page.close();
  console.log('SVG line direction: actual tap, reload, rotation, reflection, reversal, outside, axis and unsupported geometry in '+engine);
}finally{server.close();await browser.close()}
