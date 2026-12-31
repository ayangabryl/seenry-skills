import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {probeInteractions,validateProbe,verify} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';

const args=process.argv.slice(2),opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href),browser=await pw[engine].launch();
const advance=(value=1.7)=>({selector:'#pair',property:'textRangeAdvance',expected:{advanceEm:value}});
const text=(selector,expected)=>({selector,property:'text',expected});
const before=[advance(1.2),text('#pair','AB'),text('#caption','Close spacing'),{selector:'#pair',property:'fontFamily',expected:'monospace'}];
const after=[advance(),text('#pair','AB'),text('#caption','Open spacing'),before[3]];
const spec={controls:['spacing'],cases:[{id:'spacing',control:'spacing',before,
  actions:[{type:'tap',selector:'#spacing'}],after,afterReload:after}]};
for(const expected of [null,{},[],{advanceEm:0},{advanceEm:-1},{advanceEm:1000.1},{advanceEm:'1.7'},
  {advanceEm:1.7000001},{advanceEm:1.7,widthPx:40}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],expected}]}]}),/Text range advance/);
}
const server=createServer((req,res)=>{
  const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:14px;background:#eee4d0;color:#623b45;font:1rem/1.45 Arial}button{font:inherit;min-height:44px}
  #stage{width:min(100%,420px);height:160px;display:grid;place-items:center;background:#f8f0db}
  #pair{display:inline-block;white-space:nowrap;font:2rem/1 monospace;letter-spacing:0}
  </style><h1>Pair spacing</h1><button id="spacing">Open spacing</button><p id="caption"></p>
  <div id="stage"><span id="pair">AB</span></div><script>const variant=${JSON.stringify(variant)},pair=document.querySelector('#pair');
  function draw(done){document.querySelector('#caption').textContent=done?'Open spacing':'Close spacing';
    pair.style.letterSpacing=done&&variant!=='stale'&&variant!=='resize'?(variant==='tight'?'.125em':'.25em'):'0';
    pair.style.fontSize=done&&variant==='resize'?'3rem':''}
  draw(localStorage.spacing==='wide');document.querySelector('#spacing').onclick=()=>{localStorage.spacing='wide';draw(true)};</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','stale','tight','resize'])for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const c=report.cases[0],good=variant==='good';
    assert.ok(c.before.every(x=>x.passed),JSON.stringify(c));
    assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(c));
    assert.equal(c.after[0].passed,good,JSON.stringify(c.after[0]));assert.ok(!c.after[0].error,JSON.stringify(c.after[0]));
    assert.ok(c.after.slice(1).every(a=>a.passed));
    if(good)assert.ok(c.reopened.every(a=>a.passed));else{await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened.slice(1).every(a=>a.passed))}
    if(variant==='resize')assert.ok(Math.abs(c.after[0].actual.advanceEm-c.before[0].actual.advanceEm)<.04);
    await page.close();
  }
  const page=await browser.newPage(),markup=(extra='',inner='AB',outer='')=>`<style>#pair{display:inline-block;font:32px/1 monospace;white-space:nowrap;color:#623b45}</style><div style="${outer}"><span id="pair" style="${extra}">${inner}</span></div>`;
  const check=async(expected=advance(1.2))=>(await verify(page,[expected]))[0];
  await page.setContent(markup());const initial=await check();assert.ok(initial.passed,JSON.stringify(initial));assert.equal(initial.actual.fontSizePx,32);
  const actual=await page.locator('#pair').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width});
  assert.equal(initial.actual.widthPx,actual);
  await page.locator('#pair').evaluate(e=>e.style.fontSize='64px');const resized=await check();assert.ok(resized.passed,JSON.stringify(resized));assert.equal(resized.actual.fontSizePx,64);
  const exact=Number(initial.actual.advanceEm.toFixed(6));
  await page.setContent(markup());assert.ok((await check(advance(exact+.9/32))).passed);
  assert.equal((await check(advance(Number((exact+1.1/32).toFixed(6))))).passed,false);
  await page.setContent(markup('direction:rtl'));assert.ok((await check()).passed);
  for(const [html,reason]of [
    [markup('display:none'),/rendered|visible/],
    [markup('color:transparent'),/paint/],
    [markup('-webkit-text-fill-color:transparent'),/paint/],
    [markup('filter:opacity(0)'),/filtered/],
    [markup('clip-path:inset(2px)'),/clipped/],
    [markup('visibility:hidden'),/visible/],
    [markup('opacity:0'),/visible/],
    [markup('transform:scaleX(2)'),/untransformed/],
    [markup('','AB','transform:translateX(2px)'),/untransformed/],
    [markup('zoom:1.25'),/untransformed/],
    [markup('writing-mode:vertical-rl'),/horizontal/],
    [markup('white-space:normal;width:25px;word-break:break-all'),/unfragmented/],
    [markup('','A<b>B</b>'),/leaf HTML/],
    [markup('','A<!-- comment -->B'),/plain text node/],
    [markup('',''),/leaf HTML/],
    [markup('overflow:hidden;width:20px'),/clipping boundary/],
    [markup('font-size:.5px'),/bounded horizontal font/]
  ]){
    await page.setContent(html);const obs=await check();assert.equal(obs.passed,false,html);assert.match(obs.error,reason,JSON.stringify(obs));
  }
  await page.setContent('<div id="scroll" style="height:50px;width:220px;overflow:auto"><div style="height:90px"></div>'+markup()+'<div style="height:40px"></div></div>');
  const clipped=await check();assert.equal(clipped.passed,false);assert.match(clipped.error,/clipping boundary/);
  await page.locator('#scroll').evaluate(e=>e.scrollTop=85);const revealed=await check();assert.ok(revealed.passed,JSON.stringify(revealed));assert.equal(await page.locator('#scroll').evaluate(e=>e.scrollTop),85);
  await page.setContent('<div style="height:1000px"></div>'+markup());assert.ok((await check()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await check()).passed);
  await page.close();console.log('Text range advance: actual tap/reload, normalized resize, spacing, clipping, visible paint and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
