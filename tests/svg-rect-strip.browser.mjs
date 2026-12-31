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
const cuts=[40,2,60,2,40,2,60,2],ids=cuts.map((_,i)=>(i%2?'kerf-':'side-')+(Math.floor(i/2)+1));
const round=n=>Math.round(n*1e6)/1e6;
const strip=(stock=200,axis='x')=>({selector:'#cut',property:'svgRectStrip',against:'#stick',
  children:'#pieces > rect',name:'data-cut',axis,expected:{segments:cuts.map((_,i)=>({id:ids[i],end:round(cuts.slice(0,i+1).reduce((a,b)=>a+b,0)/stock)}))}});
const text=(selector,expected)=>({selector,property:'text',expected});
const before=[strip(240),text('#remaining','32 mm remaining')],after=[strip(),text('#remaining','8 mm short')];
const spec={controls:['stock'],cases:[{id:'stock',control:'stock',before,actions:[{type:'tap',selector:'#select'}],after,afterReload:after}]};
for(const change of [{axis:'inline'},{against:'#cut'},{against:''},{children:''},{name:''},
  {expected:{segments:[]}},{expected:{segments:[{id:'a',end:.5}]}},{expected:{segments:[{id:'a',end:.5},{id:'a',end:1}]}},
  {expected:{segments:[{id:'a',end:.5},{id:'b',end:.5}]}},{expected:{segments:[{id:'a',end:0},{id:'b',end:1}]}},
  {expected:{segments:[{id:'a',end:.1250001},{id:'b',end:1}]}},{expected:{segments:[{id:'a',end:.5},{id:'b',end:2.01}]}}]){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],...change}]}]}),/SVG rectangle strip|selector|attribute/);
}
const graphic=(axis='x')=>{
  const horizontal=axis==='x';let pos=10;
  const stock=horizontal?'x="10" y="20" width="200" height="30"':'x="20" y="10" width="30" height="200"';
  const marks=cuts.map((width,i)=>{const attrs=horizontal?'x="'+pos+'" y="20" width="'+width+'" height="30"':'x="20" y="'+pos+'" width="30" height="'+width+'"';pos+=width;return '<rect data-cut="'+ids[i]+'" '+attrs+' fill="'+(i%2?'#ebddc0':i%4===0?'#ac7854':'#8b6040')+'"/>'}).join('');
  return '<svg id="cut" viewBox="'+(horizontal?'0 0 270 80':'0 0 80 270')+'" style="width:min(100%,540px);height:auto;display:block"><defs><linearGradient id="grain"><stop stop-color="#76512b"/><stop offset="1" stop-color="#dcd0bc"/></linearGradient></defs><rect id="stick" '+stock+' fill="#d4ae87"/><g id="pieces">'+marks+'</g></svg>';
};
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:16px;color:#422d25;background:#f8edde;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}</style><h1>Frame stock</h1><button id="select">Choose shorter stick</button><p id="remaining"></p>${graphic()}<script>const variant=${JSON.stringify(variant)},stock=document.querySelector('#stick'),marks=[...document.querySelectorAll('#pieces rect')];function draw(done){stock.setAttribute('width',done&&variant!=='stale'?200:240);document.querySelector('#remaining').textContent=done?'8 mm short':'32 mm remaining';if(!done)return;if(variant==='gap')marks[1].style.transform='translateX(2px)';if(variant==='overlap')marks[1].style.transform='translateX(-1px)';if(variant==='short')marks[2].setAttribute('height',20);if(variant==='swap'){marks[0].setAttribute('data-cut','side-3');marks[4].setAttribute('data-cut','side-1')}if(variant==='hidden')marks[1].style.visibility='hidden';if(variant==='gradient')marks[1].style.fill='url(#grain)';if(variant==='faint')marks[1].style.opacity='.01';if(variant==='good')document.querySelector('#pieces').append(marks[0])}draw(localStorage.stock==='short');document.querySelector('#select').onclick=()=>{localStorage.stock='short';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','stale','gap','overlap','short','swap','hidden','gradient','faint'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';
  assert.ok(c.before.every(a=>a.passed),JSON.stringify(c.before));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);
  assert.equal(outcomeStatus(report),good?'pass':['hidden','gradient','faint'].includes(variant)?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.ok(c.after[0].actual.contiguous&&c.after[0].actual.aligned);assert.equal(round(c.after[0].actual.segments.at(-1).end),1.04);assert.ok(c.reopened.every(a=>a.passed));}
  else{if(['gap','overlap'].includes(variant))assert.equal(c.after[0].actual.contiguous,false);if(variant==='short')assert.equal(c.after[0].actual.aligned,false);if(variant==='stale')assert.ok(c.after[0].actual.contiguous);if(variant==='swap')assert.equal(c.after[0].actual.segments[0].id,'side-3');if(variant==='hidden')assert.match(c.after[0].error,/rendered|visible/);if(variant==='gradient')assert.match(c.after[0].error,/solid/);if(variant==='faint')assert.match(c.after[0].error,/opaque/);await page.reload();const reopened=await verify(page,after);assert.equal(reopened[0].passed,false);assert.ok(reopened[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),obs=async(a=strip())=>(await verify(page,[a]))[0],style=async(selector,property,value)=>page.locator(selector).evaluate((e,[property,value])=>e.style.setProperty(property,value),[property,value]);
 await page.setContent(graphic());const normal=await obs();assert.ok(normal.passed,JSON.stringify(normal));await style('#cut','width','270px');const sized=await obs();assert.ok(sized.passed);assert.ok(sized.actual.stockSpanPx<normal.actual.stockSpanPx);assert.equal(round(normal.actual.segments.at(-1).end),round(sized.actual.segments.at(-1).end));
 await page.setContent(graphic('y'));assert.ok((await obs(strip(200,'y'))).passed);
 await page.setContent(graphic());await style('#pieces','transform','translateX(2px)');assert.equal((await obs()).passed,false);
 for(const [selector,property,value,why]of [['#cut','transform','scaleX(-1)',/positive upright/],['#pieces','transform','rotate(5deg)',/axis-aligned/],['#pieces rect','clip-path','inset(1px)',/clipped/],['#pieces rect','filter','opacity(0)',/filtered/],['#pieces rect','rx','2px',/square-cornered/],['#pieces rect','fill','transparent',/solid/],['#pieces rect','fill','rgba(20,30,40,.01)',/opaque/],['#pieces rect','fill-opacity','.01',/opaque/],['#pieces','opacity','.01',/opaque/]]){
  await page.setContent(graphic());await page.locator(selector).first().evaluate((e,[property,value])=>e.style.setProperty(property,value),[property,value]);const result=await obs();assert.equal(result.passed,false);assert.match(result.error,why,JSON.stringify(result));
 }
 await page.setContent(graphic().replace('viewBox="0 0 270 80"','viewBox="0 0 210 80"'));assert.match((await obs()).error,/contained/);
 await page.setContent('<div id="clip" style="width:110px;overflow:auto">'+graphic().replace('width:min(100%,540px)','width:540px')+'</div>');assert.match((await obs()).error,/clipped ancestor/);await style('#clip','width','560px');assert.ok((await obs()).passed);
 await page.setContent('<div style="height:1000px"></div>'+graphic());assert.ok((await obs()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await obs()).passed);
 await page.setContent(graphic());assert.match((await obs({...strip(),against:'#pieces rect'})).error,/distinct stock/);
 await page.close();console.log('SVG rectangle strip: real touch and reload, normalized stock overrun, physical order, shifted kerfs, cross alignment, geometry guards and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
