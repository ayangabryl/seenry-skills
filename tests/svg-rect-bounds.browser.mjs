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
const bounds=(x,y,width,height,withinViewport=true)=>({selector:'#mark',property:'svgRectBounds',expected:{x,y,width,height,withinViewport}});
const label=expected=>({selector:'#range',property:'text',expected});
const attribute=(name,expected)=>({selector:'#mark',property:'attribute',name,expected});
const after=[bounds(8,1,24,4),label('64–87'),attribute('x','8'),attribute('width','24')];
const spec={controls:['assign'],cases:[{id:'assign',control:'assign',
  before:[bounds(1,1,8,4),label('2–9')],actions:[{type:'tap',selector:'#assign'}],
  after,afterReload:after
}]};
for(const value of [null,[],{x:8,y:1,width:24,height:4}, {...after[0].expected,x:8.1234},{...after[0].expected,width:0},{...after[0].expected,withinViewport:'true'},{...after[0].expected,extra:true}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],expected:value}]}]}),/Rectangle bounds|rectangle bounds/);
}

const strokeBounds=(...args)=>({...bounds(...args),paint:'stroke'});
const strokeAfter=[strokeBounds(8,1,24,4),...after.slice(1)];
const strokeSpec={controls:['assign'],cases:[{...spec.cases[0],
  before:[strokeBounds(1,1,8,4),label('2–9')],after:strokeAfter,afterReload:strokeAfter
}]};
for(const paint of [null,'outline',true,0]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],paint}]}]}),/paint must be fill or stroke/);
}

const server=createServer((req,res)=>{
  const route=req.url.slice(1),stroke=route.startsWith('stroke-');
  const variant=stroke?route.slice(7):route;
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>'+
    'body{margin:12px;background:#1b2633;color:white;font:1rem Arial}button{min-height:44px;font:inherit}'+
    'svg{width:min(100%,360px);height:auto;display:block;background:#111e2b;border:2px solid #8096a4;box-sizing:border-box;overflow:hidden}'+
    '.shifted #mark{transform:translateX(-2px)}.slice svg{width:min(100%,300px);height:150px}</style>'+
    '<h1>Address review</h1><button id="assign">Assign range</button><p id="range"></p>'+
    '<svg id="detail" viewBox="0 0 32 8"><rect x="0" y="1" width="32" height="4" fill="#3b5365"/><rect id="mark" y="1" height="4" '+(stroke?'fill="none" stroke="#e6bd6d" stroke-width=".4" stroke-dasharray="1 .5"':'fill="#e6bd6d"')+'/></svg>'+
    '<script>const variant='+JSON.stringify(variant)+',m=document.querySelector("#mark"),svg=document.querySelector("#detail");'+
    'function show(done){document.querySelector("#range").textContent=done?"64–87":"2–9";m.setAttribute("x",done?"8":"1");m.setAttribute("width",done?"24":"8");'+
    'document.body.className=done?variant:"";svg.setAttribute("viewBox",done&&variant==="clipped"?"0 0 25 8":"0 0 32 8");svg.setAttribute("preserveAspectRatio",done&&variant==="slice"?"xMidYMid slice":"xMidYMid meet")}'+
    'show(localStorage.getItem("assigned")==="yes");document.querySelector("#assign").onclick=()=>{localStorage.assigned="yes";show(true)};</script>');
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','shifted','clipped','slice'])for(const [width,height] of [[320,720],[740,320]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0];
    assert.equal(result.before[0].passed,true,JSON.stringify(result.before));
    assert.equal(outcomeStatus(report),variant==='good'?'pass':'fail',JSON.stringify(result));
    const expected=variant==='shifted'?{x:6,y:1,width:24,height:4,withinViewport:true}
      :{x:8,y:1,width:24,height:4,withinViewport:variant==='good'};
    assert.deepEqual(result.after[0].actual,expected);
    assert.ok(result.after.slice(1).every(check=>check.passed),'nominal attributes and text agree even for the negative');
    if(variant==='good')assert.deepEqual(result.reopened[0].actual,expected);
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }

  for(const variant of ['good','shifted','clipped','slice'])for(const [width,height] of [[320,720],[740,320]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/stroke-'+variant);
    const report=await probeInteractions(page,strokeSpec,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0];
    assert.ok(result.before[0].passed,JSON.stringify(result.before));
    assert.equal(outcomeStatus(report),variant==='good'?'pass':'fail',JSON.stringify(result));
    const expected=variant==='shifted'?{x:6,y:1,width:24,height:4,withinViewport:true}
      :{x:8,y:1,width:24,height:4,withinViewport:variant==='good'};
    assert.deepEqual(result.after[0].actual,expected);
    assert.ok(result.after.slice(1).every(check=>check.passed));
    if(variant==='good')assert.deepEqual(result.reopened[0].actual,expected);
    else{
      await page.reload();
      const reopened=await verify(page,strokeAfter);
      assert.deepEqual(reopened[0].actual,expected);
      assert.equal(reopened[0].passed,false);
    }
    const fill=(await verify(page,[bounds(8,1,24,4)]))[0];
    assert.equal(fill.passed,false);
    assert.match(fill.error,/filled rect/);
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-stroke-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }

  const page=await browser.newPage();
  await page.setContent('<svg width="320" height="160" viewBox="0 0 160 80" style="border:4px solid black;padding:6px;transform:scale(.75,1.2);transform-origin:top left"><g transform="translate(12 6) scale(2 3)"><rect id="mark" x="1" y="2" width="8" height="4"/></g></svg>');
  assert.equal((await verify(page,[bounds(14,12,16,12)]))[0].passed,true);
  await page.setContent('<svg width="300" height="150" viewBox="0 0 100 50"><rect id="mark" x="1" y="2" width="8" height="4" style="x:12.5px;width:14.25px"/></svg>');
  assert.equal((await verify(page,[bounds(12.5,2,14.25,4)]))[0].passed,true);
  await page.setContent('<svg width="300" height="150" viewBox="0 0 100 50"><svg x="20" y="10" width="60" height="30" viewBox="0 0 30 15"><rect id="mark" x="8" y="1" width="20" height="4"/></svg></svg>');
  assert.equal((await verify(page,[bounds(8,1,20,4)]))[0].passed,true);
  await page.setContent('<svg width="300" height="150" viewBox="0 0 100 50"><svg x="20" y="10" width="60" height="20" viewBox="0 0 30 15" preserveAspectRatio="xMidYMid slice"><rect id="mark" x="8" y="1" width="20" height="4"/></svg></svg>');
  assert.equal((await verify(page,[bounds(8,1,20,4,false)]))[0].passed,true);
  await page.setContent('<button id="resize">Narrow viewport</button><svg width="300" height="150" viewBox="0 0 100 50"><svg id="inner" x="20" y="10" width="60" height="30" viewBox="0 0 30 15" preserveAspectRatio="xMidYMid slice"><rect id="mark" x="8" y="1" width="20" height="4"/></svg></svg><script>document.querySelector("#resize").onclick=()=>document.querySelector("#inner").setAttribute("width","40")</script>');
  assert.equal((await verify(page,[bounds(8,1,20,4)]))[0].passed,true);
  await page.locator('#resize').click();
  assert.equal((await verify(page,[bounds(8,1,20,4,false)]))[0].passed,true);

  for(const [markup,reason] of [
    ['<svg><rect id="mark" width="8" height="4"/></svg>',/viewBox/],
    ['<svg viewBox="0 0 32 8"><rect id="mark" width="8" height="4" opacity="0"/></svg>',/visible/],
    ['<svg viewBox="0 0 32 8"><rect id="mark" width="8" height="4" transform="rotate(10)"/></svg>',/axis-aligned/],
    ['<svg viewBox="0 0 32 8"><rect id="mark" width="8" height="4" style="clip-path:inset(1px)"/></svg>',/clipped/],
    ['<svg viewBox="0 0 32 8"><rect id="mark" width="0" height="4"/></svg>',/rendered/]
  ]){
    await page.setContent(markup);
    const result=(await verify(page,[bounds(0,0,8,4)]))[0];
    assert.equal(result.passed,false,markup);
    assert.match(result.error,reason,JSON.stringify(result));
  }
  await page.setContent('<svg width="320" height="160" viewBox="0 0 160 80"><g transform="translate(12 6) scale(2 3)"><rect id="mark" x="1" y="2" width="8" height="4" fill="none" stroke="black" stroke-width="2" vector-effect="non-scaling-stroke"/></g></svg>');
  assert.equal((await verify(page,[strokeBounds(14,12,16,12)]))[0].passed,true);
  // The explicit stroke choice measures the centreline box. Stroke ink can
  // extend outside the viewport even when that centerline is contained.
  await page.setContent('<svg width="320" height="80" viewBox="0 0 32 8" style="overflow:hidden"><rect id="mark" x="0" y="0" width="32" height="8" fill="none" stroke="black" stroke-width="2"/></svg>');
  assert.equal((await verify(page,[strokeBounds(0,0,32,8)]))[0].passed,true);
  for(const rule of ['stroke:none','stroke:transparent','stroke-opacity:0','stroke-width:0','stroke:color(srgb 1 0 0 / 0)','stroke:url(#missing)']){
    await page.setContent('<svg viewBox="0 0 32 8"><rect id="mark" x="2" y="1" width="8" height="4" fill="none" stroke="black" stroke-width="1" style="'+rule+'"/></svg>');
    const result=(await verify(page,[strokeBounds(2,1,8,4)]))[0];
    assert.equal(result.passed,false);
    assert.match(result.error,/stroked rect/);
  }
  await page.setContent('<svg viewBox="0 0 32 8"><rect id="mark" x="2" y="1" width="8" height="4" fill="black"/></svg>');
  assert.equal((await verify(page,[{...bounds(2,1,8,4),paint:'fill'}]))[0].passed,true);
  assert.match((await verify(page,[strokeBounds(2,1,8,4)]))[0].error,/stroked rect/);
  console.log('SVG rectangle bounds: actual touch, shifted/clipped/slice negative, transformed and nested geometry, reload and unavailable shapes verified in '+engine);
}finally{server.close();await browser.close()}
