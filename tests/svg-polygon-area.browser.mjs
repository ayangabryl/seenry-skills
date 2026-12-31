import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {probeInteractions,validateProbe,verify} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2);
const opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href);
const browser=await pw[engine].launch();
const area=expected=>({selector:'#opening',property:'svgPolygonArea',expected});
const label=expected=>({selector:'#value',property:'text',expected});
const spec={controls:['stop'],cases:[{id:'stop',control:'stop',
  before:[area(6400),label('Open')],actions:[{type:'tap',selector:'#stop'}],
  after:[area(3200),label('Half area')],afterReload:[area(3200),label('Half area')]
}]};
for(const expected of [-1,0,3.5,'3200',null,Infinity]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[area(expected)]}]}),/numeric|type|null|positive|integer/i);
}

const rect=(selector,x,y,width,height)=>({selector,property:'svgRectBounds',expected:{x,y,width,height,withinViewport:true}});
const fluidState=(input,output,a,b)=>[area(13008),label(`${input}/${output} cm`),rect('#small',60,a,36,12),rect('#large',192,b,108,12)];
const fluidSpec={controls:['piston'],cases:[{id:'transfer',control:'piston',
  before:fluidState(3,1,111,135),actions:[{type:'tap',selector:'#zero',check:fluidState(0,0,75,147)},{type:'tap',selector:'#stop'}],
  after:fluidState(6,2,147,123),afterReload:fluidState(6,2,147,123)
}]};
const fluidFixture=broken=>`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>body{margin:12px;background:#f6f0db;color:#323832;font:1rem Arial}svg{width:min(100%,360px);display:block;background:#e3e0cd}button{font:inherit;min-height:44px}</style>
<h1>Conserved fluid</h1><button id="zero">Zero</button><button id="stop">6 cm</button><p id="value"></p>
<svg viewBox="0 0 360 260"><polygon id="opening" fill="#467c76"/><rect id="small" x="60" width="36" height="12" fill="#b76b46"/><rect id="large" x="192" width="108" height="12" fill="#b76b46"/></svg>
<script>function draw(n){const a=75+n*36,b=147-n*12,p=document.querySelector('#opening');document.querySelector('#value').textContent=n*3+'/'+n+' cm';document.querySelector('#small').setAttribute('y',a);document.querySelector('#large').setAttribute('y',b);p.setAttribute('points','60,'+(a+12)+' 96,'+(a+12)+' 96,183 192,183 192,'+(b+12)+' 300,'+(b+12)+' 300,212 60,212');p.style.transform=${broken}&&n===2?'scaleX(.9)':'';p.style.transformOrigin='0 0';p.style.transformBox='view-box';localStorage.fluid=n}draw(Number(localStorage.fluid??1));document.querySelector('#zero').onclick=()=>draw(0);document.querySelector('#stop').onclick=()=>draw(2);</script>`;
const server=createServer((req,res)=>{
  const broken=req.url==='/broken';
  res.setHeader('Content-Type','text/html');
  if(req.url.startsWith('/fluid-')){res.end(fluidFixture(req.url==='/fluid-shifted'));return;}
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>'+
    'body{margin:12px;font:1rem Arial;background:#efe5d4;color:#25383a}button{min-height:44px;font:inherit}'+
    'svg{width:min(100%,360px);height:auto;display:block;background:#657b75;transform:scale(.9,.8);transform-origin:top left}</style>'+
    '<h1>Iris area</h1><button id="stop">Half area</button><p id="value"></p>'+
    '<svg viewBox="0 0 100 100"><g><polygon fill="#20292b" id="opening"/></g></svg>'+
    '<script>const p=document.getElementById("opening"),v=document.getElementById("value");'+
    'function show(closed){v.textContent=closed?"Half area":"Open";p.setAttribute("points",closed&&!'+broken+'?"50,10 90,50 50,90 10,50":"10,10 90,10 90,90 10,90")}'+
    'show(localStorage.getItem("closed")==="true");document.getElementById("stop").onclick=()=>{localStorage.setItem("closed","true");show(true)};</script>');
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const broken of [true,false])for(const [width,height] of [[320,720],[740,320]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+(broken?'/broken':'/good'));
    const original=await page.locator('#opening').boundingBox();
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0];
    assert.equal(result.before[0].actual,6400,JSON.stringify(result.before));
    assert.equal(outcomeStatus(report),broken?'fail':'pass',JSON.stringify(result));
    assert.equal(result.after[0].actual,broken?6400:3200);
    assert.equal(result.after[1].passed,true);
    const changed=await page.locator('#opening').boundingBox();
    assert.ok(Math.abs(original.width-changed.width)<.1);
    assert.ok(Math.abs(original.height-changed.height)<.1);
    if(!broken)assert.equal(result.reopened[0].actual,3200);
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+(broken?'broken':'good')+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }

  // Real taps conserve the concave fluid area while both actual pistons
  // travel; a CSS-only area distortion leaves the exact state and nominal
  // polygon points untouched. The persisted state reopens identically.
  for(const broken of [false,true])for(const [width,height] of [[320,720],[740,320]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+(broken?'/fluid-shifted':'/fluid-good'));
    const report=await probeInteractions(page,fluidSpec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0];
    assert.equal(outcomeStatus(report),broken?'fail':'pass',JSON.stringify(result));
    assert.equal(result.after[0].actual,broken?11707:13008);
    assert.ok(result.after.slice(1).every(a=>a.passed),JSON.stringify(result.after));
    if(broken){
      await page.reload();
      const actual=await verify(page,[area(11707),...fluidState(6,2,147,123).slice(1)]);
      assert.ok(actual.every(a=>a.passed),JSON.stringify(actual));
    }else assert.ok(result.reopened.every(a=>a.passed),JSON.stringify(result.reopened));
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-fluid-'+(broken?'shifted':'good')+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }

  const page=await browser.newPage();
  await page.setContent('<svg width="300" height="200" viewBox="0 0 200 200"><g transform="translate(20 30) rotate(15) scale(2 3)"><polygon id="opening" points="0,0 10,0 10,10 0,10"/></g></svg>');
  assert.equal((await verify(page,[area(600)]))[0].passed,true);
  // Both windings and a transformed concave outline are simple geometry.
  for(const points of ['0,0 10,0 5,5 10,10 0,10','0,10 10,10 5,5 10,0 0,0'])for(const sx of [2,-2]){
    await page.setContent(`<svg viewBox="0 0 100 100"><g transform="translate(70 20) rotate(15) scale(${sx} 3)"><polygon id="opening" points="${points}"/></g></svg>`);
    assert.equal((await verify(page,[area(450)]))[0].passed,true);
  }
  // Collinear non-adjacent edges that do not touch are a valid outline.
  await page.setContent('<svg viewBox="0 0 30 30"><polygon id="opening" points="0,0 20,0 20,5 5,5 5,15 20,15 20,20 0,20"/></svg>');
  assert.equal((await verify(page,[area(250)]))[0].passed,true);

  // A signed shoelace sum alone can falsely certify a star or crossed path.
  for(const [markup,reason] of [
    ['<div id="opening">100</div>',/SVG polygon/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10" fill="none"/></svg>',/filled/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10" opacity="0"/></svg>',/visible/],
    ['<svg><polygon id="opening" points="0,0 10,10 0,10 10,0"/></svg>',/simple polygon/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10 0,0"/></svg>',/simple polygon/],
    ['<svg><polygon id="opening" points="0,0 5,0 10,0 10,10 0,10"/></svg>',/collinear/],
    ['<svg><polygon id="opening" points="50,10 75,90 10,40 90,40 25,90"/></svg>',/intersecting/],
    ['<svg><polygon id="opening" points="0,0 20,0 20,20 10,0 0,20"/></svg>',/touching/],
    ['<svg><polygon id="opening" points="0,0 20,0 20,20 5,0 15,0 0,20"/></svg>',/intersecting|touching/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10" style="clip-path:inset(2px)"/></svg>',/clipped/],
    ['<svg width="10" height="10"><polygon id="opening" points="0,0 20,0 20,20 0,20"/></svg>',/clipping/],
  ]){
    await page.setContent(markup);
    const result=(await verify(page,[area(100)]))[0];
    assert.equal(result.passed,false,markup);
    assert.match(result.error,reason,JSON.stringify(result));
  }
  console.log('SVG polygon area: actual touch, same bounds and text but wrong area, transformed convex and concave geometry, fluid conservation, reload and unsupported paths verified in '+engine);
}finally{server.close();await browser.close()}
