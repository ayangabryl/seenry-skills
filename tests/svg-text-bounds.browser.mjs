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
const bounds=(withinViewport=true)=>({selector:'#label',property:'svgTextBounds',expected:{withinViewport}});
const caption=expected=>({selector:'#caption',property:'text',expected});
const lettering=expected=>({selector:'#label',property:'text',expected});
const after=[bounds(),caption('Selected cross-section'),lettering('Air space')];
const spec={controls:['select'],cases:[{id:'select',control:'select',before:[bounds(),caption('Selected surface'),lettering('Seed body')],
  actions:[{type:'tap',selector:'#select'}],after,afterReload:after}]};
for(const expected of [null,[],{},true,{withinViewport:1},{withinViewport:'true'},{withinViewport:true,x:1}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...bounds(),expected}]}]}),/SVG text bounds/);
}
assert.ok(sameAssertionValue('svgTextBounds',{x:10,y:20,width:30,height:10,withinViewport:true},{withinViewport:true}));
assert.equal(sameAssertionValue('svgTextBounds',{x:10,y:20,width:0,height:10,withinViewport:true},{withinViewport:true}),false);
assert.equal(sameAssertionValue('svgTextBounds',{withinViewport:true},{withinViewport:true}),false);

const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:12px;background:#f5efdf;color:#353b4a;font:1rem/1.45 Arial}
  button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#fff9e8;border:1px solid #b7a48b}
  #label{fill:#353b4a;font:16px Arial;transform-box:view-box;transform-origin:160px 40px}
  .boundary #label{transform:translateX(12px)}.shifted #label{transform:translateX(24px)}
  .rotated #label{transform:rotate(10deg)}.left #label{transform:translateX(-220px)}
  </style><h1>Compare a specimen</h1><button id="select">Select cross-section</button><p id="caption"></p>
  <svg viewBox="0 0 200 140"><ellipse cx="100" cy="80" rx="50" ry="35" fill="#b7a48b"/>
  <path d="M130 65L160 45H188" stroke="#80674e" fill="none"/><text id="label" x="188" y="40" text-anchor="end"></text></svg>
  <script>const variant=${JSON.stringify(variant)};function draw(done){document.body.className=done?variant:'';
    document.querySelector('#caption').textContent=done?'Selected cross-section':'Selected surface';document.querySelector('#label').textContent=done?'Air space':'Seed body'}
  draw(localStorage.crossSection==='yes');document.querySelector('#select').onclick=()=>{localStorage.crossSection='yes';draw(true)};</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','boundary','rotated','shifted','left'])for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const c=report.cases[0],good=!['shifted','left'].includes(variant);
    assert.equal(c.before[0].passed,true,JSON.stringify(c.before));
    assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(c));
    assert.equal(c.after[0].actual.withinViewport,good,JSON.stringify(c.after[0]));
    assert.ok(c.after.slice(1).every(a=>a.passed));
    if(variant==='boundary')assert.ok(Math.abs(c.after[0].actual.x+c.after[0].actual.width-200)<=.001);
    if(variant==='shifted')assert.ok(c.after[0].actual.x+c.after[0].actual.width>211.9);
    if(good)assert.ok(c.reopened.every(a=>a.passed));
    else{await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened.slice(1).every(a=>a.passed))}
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const svg=(content,extra='')=>'<svg width="320" height="160" viewBox="0 0 160 80" '+extra+'>'+content+'</svg>';
  const label='<text id="label" x="20" y="30" font-size="12">Depth</text>';
  for(const markup of [svg(label),svg('<text id="label" x="20" y="30" font-size="12">Depth<tspan x="20" dy="15">in cm</tspan></text>'),svg('<g transform="translate(110 0) scale(-1 1)">'+label+'</g>'),svg('<g transform="translate(5 0) scale(2 1)">'+label+'</g>'),svg('<text id="label" x="20" y="30" font-size="12" style="rotate:10deg;transform-origin:20px 30px">Depth</text>'),svg('<svg x="10" y="10" width="100" height="50" viewBox="0 0 160 80">'+label+'</svg>')]){
    await page.setContent(markup);const observation=(await verify(page,[bounds()]))[0];assert.ok(observation.passed,JSON.stringify(observation));
  }
  await page.setContent('<svg width="160" height="80" viewBox="0 0 160 160" preserveAspectRatio="xMidYMid slice"><text id="label" x="10" y="20" font-size="12">Depth</text></svg>');
  const sliced=(await verify(page,[bounds(false)]))[0];assert.ok(sliced.passed,JSON.stringify(sliced));
  for(const [markup,reason] of [
    [svg('<text id="label" x="20" y="30"> </text>'),/nonempty/],
    [svg('<text id="label" x="20" y="30">Depth<tspan visibility="hidden">hidden</tspan></text>'),/hidden/],
    [svg('<text id="label" x="20" y="30"><textPath href="#path">Depth</textPath></text>'),/plain text|nonempty/],
    [svg(label.replace('font-size="12"','font-size="0"')),/rendered|nonempty/],
    [svg(label.replace('font-size="12"','style="fill:none"')),/rendered/],
    [svg(label.replace('font-size="12"','style="visibility:hidden"')),/rendered/],
    [svg('<g opacity="0">'+label+'</g>'),/visible/],
    [svg(label.replace('font-size="12"','style="clip-path:inset(1px)"')),/clipped/],
    [svg(label.replace('font-size="12"','style="mask-image:linear-gradient(black,transparent)"')),/masked/],
    [svg(label.replace('font-size="12"','style="rotate:y 25deg"')),/nonplanar/],
    [svg(label.replace('font-size="12"','style="transform:scaleX(0)"')),/rendered|nonsingular/],
    [svg(label,'style="transform:rotate(10deg)"'),/axis-aligned/],
    ['<svg>'+label+'</svg>',/viewBox/],
    [svg(label+label),/match exactly once/],
    ['<span id="label">Depth</span>',/SVG text/]
  ]){
    await page.setContent(markup);const observation=(await verify(page,[bounds()]))[0];assert.equal(observation.passed,false,markup);assert.match(observation.error,reason,JSON.stringify(observation));
  }
  await page.setContent('<div id="clip" style="width:320px;height:40px;overflow:auto">'+svg('<text id="label" x="20" y="60" font-size="12">Depth</text>')+'</div>');
  const clipped=(await verify(page,[bounds()]))[0];assert.equal(clipped.passed,false);assert.match(clipped.error,/clipped ancestor/);
  await page.locator('#clip').evaluate(el=>el.scrollTop=90);
  const revealed=(await verify(page,[bounds()]))[0];assert.ok(revealed.passed,JSON.stringify(revealed));
  assert.equal(await page.locator('#clip').evaluate(el=>el.scrollTop),90);
  await page.setContent('<div style="width:320px;height:160px;overflow:hidden;transform:rotate(10deg)">'+svg(label,'style="transform:rotate(-10deg)"')+'</div>');
  const rotatedClip=(await verify(page,[bounds()]))[0];assert.equal(rotatedClip.passed,false);assert.match(rotatedClip.error,/axis-aligned positive ancestor clip|clipped ancestor/);
  await page.setContent('<div style="width:320px;height:160px;overflow:hidden;border-radius:70px">'+svg('<text id="label" x="3" y="12" font-size="12">Depth</text>')+'</div>');
  const roundedClip=(await verify(page,[bounds()]))[0];assert.equal(roundedClip.passed,false);assert.match(roundedClip.error,/rounded clipping/);
  await page.setContent('<div style="width:320px;height:160px;overflow:hidden;border-radius:70px">'+svg('<text id="label" x="40" y="40" font-size="12">Depth</text>')+'</div>');
  assert.ok((await verify(page,[bounds()]))[0].passed);
  await page.setContent('<div style="height:1000px"></div>'+svg(label));
  const documentTravel=(await verify(page,[bounds()]))[0];assert.ok(documentTravel.passed,JSON.stringify(documentTravel));
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  assert.ok((await verify(page,[bounds()]))[0].passed);
  await page.close();
  console.log('SVG text bounds: actual tap and reload, boundary, CSS rotation and shift, nested and sliced viewport, unsupported geometry in '+engine);
}finally{server.close();await browser.close()}
