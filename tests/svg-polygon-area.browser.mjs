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

const server=createServer((req,res)=>{
  const broken=req.url==='/broken';
  res.setHeader('Content-Type','text/html');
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

  const page=await browser.newPage();
  await page.setContent('<svg width="300" height="200" viewBox="0 0 200 200"><g transform="translate(20 30) rotate(15) scale(2 3)"><polygon id="opening" points="0,0 10,0 10,10 0,10"/></g></svg>');
  assert.equal((await verify(page,[area(600)]))[0].passed,true);

  // A signed shoelace sum alone can falsely certify a star or crossed path.
  for(const [markup,reason] of [
    ['<div id="opening">100</div>',/SVG polygon/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10" fill="none"/></svg>',/filled/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10" opacity="0"/></svg>',/visible/],
    ['<svg><polygon id="opening" points="0,0 10,10 0,10 10,0"/></svg>',/convex/],
    ['<svg><polygon id="opening" points="0,0 10,0 5,5 10,10 0,10"/></svg>',/convex/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10 0,0"/></svg>',/convex/],
    ['<svg><polygon id="opening" points="0,0 10,0 10,10 0,10" style="clip-path:inset(2px)"/></svg>',/clipped/],
    ['<svg width="10" height="10"><polygon id="opening" points="0,0 20,0 20,20 0,20"/></svg>',/clipping/],
  ]){
    await page.setContent(markup);
    const result=(await verify(page,[area(100)]))[0];
    assert.equal(result.passed,false,markup);
    assert.match(result.error,reason,JSON.stringify(result));
  }
  console.log('SVG polygon area: actual touch, same bounds and text but wrong area, transformed geometry, reload and unsupported paths verified in '+engine);
}finally{server.close();await browser.close()}
