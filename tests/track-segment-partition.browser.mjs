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
const segments=(a,b)=>[{id:'reuse',end:a},{id:'recycle',end:b},{id:'quarantine',end:1}];
const partition=(a=.677419,b=.919355,axis='x')=>({selector:'#bar',property:'trackSegmentPartition',
  children:':scope > span',name:'data-stream',axis,expected:{segments:segments(a,b)}});
const text=(selector,expected)=>({selector,property:'text',expected});
const before=[partition(.516129,.919355),text('#reuse','800 g'),text('#recycle','625 g'),text('#quarantine','125 g'),text('#total','1550 g')];
const after=[partition(),text('#reuse','1050 g'),text('#recycle','375 g'),text('#quarantine','125 g'),text('#total','1550 g')];
const spec={controls:['assign'],cases:[{id:'assign',control:'assign',before,actions:[{type:'tap',selector:'#assign'}],after,afterReload:after}]};
for(const change of [{axis:'inline'},{children:''},{name:''},{expected:{segments:[]}},
  {expected:{segments:[{id:'reuse',end:1}]}},{expected:{segments:segments(.5,.4)}},
  {expected:{segments:segments(.5,.9193551)}},{expected:{segments:segments(0,.9)}},
  {expected:{segments:segments(.5,1)}},{expected:{segments:[{id:'reuse',end:.5},{id:'reuse',end:1}]}},
  {expected:{segments:[{id:'a',end:.4},{id:'b',end:.9}]}},{expected:{segments:[{id:'',end:.4},{id:'b',end:1}]}}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],...change}]}]}),/Track partition|selector|attribute/);
}
const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:16px;background:#f4efe4;color:#263229;font:1rem/1.45 Arial}
  button{min-height:44px;font:inherit}#bar{display:flex;width:min(100%,640px);height:26px;background:#e7ddc4;border:2px solid #59654d;box-sizing:border-box}
  #bar span{display:block;height:100%;flex:none}#bar [data-stream=reuse]{background:#587b5a}#bar [data-stream=recycle]{background:#d4ae53}#bar [data-stream=quarantine]{background:#8d4d38}
  </style><h1>Weighed parcels</h1><button id="assign">Reassign clean offcuts</button><p id="reuse"></p><p id="recycle"></p><p id="quarantine">125 g</p><p id="total">1550 g</p>
  <div id="bar"><span data-stream="reuse"></span><span data-stream="recycle"></span><span data-stream="quarantine"></span></div>
  <script>const variant=${JSON.stringify(variant)},bar=document.querySelector('#bar'),marks=[...bar.children];function draw(done){document.querySelector('#reuse').textContent=(done?1050:800)+' g';document.querySelector('#recycle').textContent=(done?375:625)+' g';const values=done&&variant!=='stale'?[1050,375,125]:[800,625,125];marks.forEach((m,i)=>m.style.width=100*values[i]/1550+'%');if(done&&variant==='gap')marks[1].style.transform='translateX(3px)';if(done&&variant==='overlap')marks[1].style.transform='translateX(-3px)';if(done&&variant==='short')marks[1].style.height='50%';if(done&&variant==='reorder'){marks[0].style.order=2;marks[1].style.order=1;marks[2].style.order=3}}
  draw(localStorage.saved==='1');document.querySelector('#assign').onclick=()=>{localStorage.saved='1';draw(true)};</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','stale','gap','overlap','short','reorder'])for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
    const c=report.cases[0],good=variant==='good';
    assert.ok(c.before.every(x=>x.passed),JSON.stringify(c));
    assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(c));
    assert.equal(c.after[0].passed,good,JSON.stringify(c.after[0]));assert.ok(!c.after[0].error,JSON.stringify(c.after[0]));
    assert.ok(c.after.slice(1).every(x=>x.passed));
    if(variant==='stale')assert.ok(c.after[0].actual.contiguous);
    if(['gap','overlap','short'].includes(variant))assert.equal(c.after[0].actual.contiguous,false);
    if(variant==='reorder')assert.deepEqual(c.after[0].actual.segments.map(x=>x.id),['recycle','reuse','quarantine']);
    if(good)assert.ok(c.reopened.every(x=>x.passed));else{await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened.slice(1).every(x=>x.passed))}
    await page.close();
  }
  const page=await browser.newPage(),base='<span data-stream="reuse"></span><span data-stream="recycle"></span><span data-stream="quarantine"></span>';
  const markup=(extra='',inner=base,styles='')=>`<style>#bar{display:flex;width:200px;height:24px;border:2px solid #53563d;background:#e8ddc8;box-sizing:content-box}#bar span{display:block;flex:none;width:50%;height:100%;background:#587b5a}#bar span:nth-child(2),#bar span:nth-child(3){width:25%}#bar span:nth-child(2){background:#d4ae53}#bar span:nth-child(3){background:#8d4d38}${styles}</style><div id="bar" style="${extra}">${inner}</div>`;
  const half=partition(.5,.75),obs=async(a=half)=>(await verify(page,[a]))[0];
  await page.setContent(markup());let measured=await obs();assert.ok(measured.passed,JSON.stringify(measured));assert.equal(measured.actual.trackSpanPx,200);
  await page.locator('#bar').evaluate(e=>e.style.transform='scale(2,.8)');measured=await obs();assert.ok(measured.passed,JSON.stringify(measured));assert.equal(measured.actual.trackSpanPx,400);
  await page.setContent(markup('flex-direction:column;width:24px;height:200px',base,'#bar span{width:100%!important;height:50%}#bar span:nth-child(2),#bar span:nth-child(3){height:25%}'));assert.ok((await obs(partition(.5,.75,'y'))).passed);
  await page.setContent(markup('',base,'#bar span:first-child{width:100.4px}#bar span:nth-child(2){width:49.6px}'));assert.ok((await obs()).passed);
  await page.setContent(markup('',base,'#bar span:first-child{width:100.6px}#bar span:nth-child(2){width:49.4px}'));assert.equal((await obs()).passed,false);
  await page.setContent(markup('',base,'#bar span{box-sizing:border-box;border-right:1px solid white}'));assert.ok((await obs()).passed);
  await page.setContent(markup('',base+'<i hidden></i>'));assert.ok((await obs()).passed);
  const negatives=[
    [markup('padding:2px'),/zero padding/],
    [markup('border-radius:4px'),/rectangular track/],
    [markup('',base,'#bar span:first-child{border-radius:4px}'),/solid rectangular/],
    [markup('',base,'#bar span:first-child{background:linear-gradient(red, blue)}'),/solid rectangular|solid background/],
    [markup('',base,'#bar span:first-child{background:rgba(20,60,30,.4)}'),/solid rectangular/],
    [markup('',base,'#bar span:first-child{background-clip:text}'),/solid rectangular|solid background/],
    [markup('',base,'#bar span:first-child{padding:2px;box-sizing:border-box;background-clip:content-box}'),/solid rectangular/],
    [markup('',base,'#bar span:first-child{filter:opacity(0)}'),/filtered/],
    [markup('',base,'#bar span:first-child{clip-path:inset(2px)}'),/clipped/],
    [markup('',base,'#bar span:first-child{visibility:hidden}'),/visible/],
    [markup('',base,'#bar span:first-child{transform:rotate(5deg)}'),/axis-aligned/],
    [markup('',base+'<i style="display:contents"><em>Extra</em></i>'),/direct rendered/],
    [markup('',base.replace('data-stream="reuse"','data-stream="recycle"')),/distinct segment/],
    [markup('',base.replace('data-stream="reuse"','data-missing="reuse"')),/nonempty segment/],
    [markup('',base.replace('<span data-stream="reuse"></span>','<div><span data-stream="reuse"></span></div>')),/direct rendered/]
  ];
  for(const [html,why] of negatives){await page.setContent(html);const observed=await obs();assert.equal(observed.passed,false);assert.match(observed.error,why,JSON.stringify(observed))}
  await page.setContent('<div id="clip" style="height:30px;width:220px;overflow:auto"><div style="height:80px"></div>'+markup()+'<div style="height:20px"></div></div>');let result=await obs();assert.equal(result.passed,false);assert.match(result.error,/clipped ancestor/);await page.locator('#clip').evaluate(e=>e.scrollTop=80);assert.ok((await obs()).passed);assert.equal(await page.locator('#clip').evaluate(e=>e.scrollTop),80);
  await page.setContent('<div style="height:1000px"></div>'+markup());assert.ok((await obs()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await obs()).passed);
  await page.close();
  console.log('Rendered track partition: actual touch and reload, stale widths, gaps, overlap, order, cross-axis fill, border box, scale and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
