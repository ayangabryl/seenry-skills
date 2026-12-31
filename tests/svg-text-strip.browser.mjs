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
const first='0042185',second='0123453';
const strip=(value=first,axis='x',minGapPx=2)=>({selector:'#plate',property:'svgTextStrip',children:'.digit',axis,minGapPx,expected:[...value]});
const text=expected=>({selector:'#caption',property:'text',expected});
const spec={controls:['seal'],cases:[{id:'seal',control:'seal',before:[strip(first),text(first)],actions:[{type:'tap',selector:'#select'}],after:[strip(second),text(second)],afterReload:[strip(second),text(second)]}]};
for(const change of [{axis:'z'},{minGapPx:0},{minGapPx:65},{children:''},{expected:['0']},{expected:['','2']},{expected:[0,1]}])
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...strip(),...change}]}]}),/text strip|Text strip descendant selector/);
const svg=(content,extra='')=>`<svg id="plate" width="320" height="100" viewBox="0 0 320 100" ${extra}>${content}</svg>`;
const label=(n,x,y,extra='')=>`<text class="digit" x="${x}" y="${y}" font-size="20" text-anchor="middle" ${extra}>${n}</text>`;
const initial=[...first].map((n,i)=>label(n,40+i*39,50)).join('');
const server=createServer((req,res)=>{const variant=req.url.slice(1);res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:12px;background:#ecf2e8;color:#173f43;font:1rem/1.45 Arial}button{min-height:44px;font:inherit}svg{display:block;width:min(100%,400px);height:auto;background:#f8f8e7}</style><h1>Compare custody seals</h1><button id="select">Next seal</button><p id="caption"></p>${svg(initial)}<script>const variant=${JSON.stringify(variant)},roles=[...document.querySelectorAll('.digit')];function draw(done){const value=done?${JSON.stringify(second)}:${JSON.stringify(first)};document.querySelector('#caption').textContent=value;roles.forEach((e,i)=>{e.textContent=done&&variant==='stale'&&i===0?'9':value[i];e.style.visibility=done&&variant==='hidden'&&i===0?'hidden':'';e.style.transform=done&&variant==='overlap'&&i===0?'translateX(39px)':done&&variant==='swap'&&i===0?'translateX(78px)':done&&variant==='swap'&&i===2?'translateX(-78px)':'';})}draw(localStorage.selected==='two');document.querySelector('#select').onclick=()=>{localStorage.selected='two';draw(true)};</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const variant of ['good','hidden','overlap','swap','stale'])for(const [width,height]of [[320,680],[740,390]])for(const doubled of [false,true]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
  const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()}),c=report.cases[0],good=variant==='good';assert.ok(c.before.every(a=>a.passed));assert.equal(c.after[0].passed,good,JSON.stringify(c.after));assert.ok(c.after[1].passed);
  assert.equal(outcomeStatus(report),good?'pass':variant==='hidden'?'unchecked':'fail',JSON.stringify(c));
  if(good){assert.ok(c.after[0].actual.aligned&&c.after[0].actual.separated);assert.ok(c.reopened.every(a=>a.passed));}
  else{if(variant==='hidden')assert.match(c.after[0].error,/rendered|visible/);if(variant==='overlap')assert.equal(c.after[0].actual.separated,false);if(variant==='swap')assert.equal(c.after[0].actual.values.join(''),'2103453');await page.reload();const found=await verify(page,spec.cases[0].after);assert.equal(found[0].passed,false);assert.ok(found[1].passed)}
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});await page.close();
 }
 const page=await browser.newPage(),observe=async(assertion=strip())=>(await verify(page,[assertion]))[0];
 await page.setContent(svg(initial));const base=await observe();assert.ok(base.passed,JSON.stringify(base));await page.locator('#plate').evaluate(e=>{e.setAttribute('width','640');e.setAttribute('height','200')});const bigger=await observe();assert.ok(bigger.passed);assert.deepEqual(bigger.actual.values,base.actual.values);assert.ok(bigger.actual.minGapPx>base.actual.minGapPx);
 await page.setContent(svg(label('3',120,50)+label('1',40,50)+label('2',80,50)));assert.ok((await observe(strip('123'))).passed);
 await page.setContent(svg(label('A',40,25)+label('B',40,75)));assert.ok((await observe(strip('AB','y'))).passed);assert.equal((await observe(strip('AB','x'))).passed,false);
 await page.setContent(svg(label('A',40,25)+label('B',80,75)));const staggered=await observe(strip('AB'));assert.equal(staggered.passed,false);assert.equal(staggered.actual.aligned,false);
 await page.setContent(svg(label('0',40,50)));const short=await observe(strip('00'));assert.equal(short.passed,false);assert.deepEqual(short.actual.values,['0']);
 await page.setContent(svg(label('0',40,50)+label('1',80,50)));const old=await observe(strip('01'));await page.locator('.digit').last().evaluate((e,gap)=>e.style.transform='translateX('+(-gap+1)+'px)',old.actual.minGapPx);const tight=await observe(strip('01'));assert.equal(tight.passed,false);assert.ok(Math.abs(tight.actual.minGapPx-1)<.02,JSON.stringify(tight));
 for(const [markup,why,assertion]of [
  [svg(label('0',40,50)+'<svg x="60" y="0" width="100" height="100" viewBox="0 0 100 100">'+label('1',40,50)+'</svg>'),/same nearest/,strip('01')],
  [svg(label('A',40,50)+label('b',80,50,'style="text-transform:uppercase"')),/transformed text/,strip('Ab')],
  [svg(label('0',40,50)+label('1',80,50,'style="visibility:hidden"')),/rendered|visible/,strip('01')],
  [svg(label('0',40,50)+label('1',80,50,'style="filter:opacity(0)"')),/filtered/,strip('01')],
  [svg(label('0',40,50)+label('1',80,50,'style="clip-path:inset(1px)"')),/clipped/,strip('01')],
  [svg(label('0',40,50)+label('1',80,50,'fill="transparent"')),/rendered/,strip('01')],
  [svg(label('0',40,50)+label('1',330,50)),/contained/,strip('01')],
  [svg(label('0',40,50)+'<text class="digit" x="80" y="50"><tspan>1</tspan></text>'),/plain text/,strip('01')]
 ]){await page.setContent(markup);const obs=await observe(assertion);assert.equal(obs.passed,false);assert.match(obs.error,why,JSON.stringify(obs))}
 await page.setContent('<div id="clip" style="width:340px;height:25px;overflow:auto">'+svg(initial)+'</div>');const clipped=await observe();assert.equal(clipped.passed,false);assert.match(clipped.error,/clipped ancestor/);
 await page.locator('#clip').evaluate(e=>{e.style.height='50px';e.scrollTop=20});assert.ok((await observe()).passed,JSON.stringify(await observe()));
 await page.setContent('<div style="height:1000px"></div>'+svg(initial));assert.ok((await observe()).passed);await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));assert.ok((await observe()).passed);
 await page.close();console.log('SVG text strip: real touch/reload, visible exact role order, hidden, overlap, swapped and stale text, physical gaps, vertical order and deliberate reveal in '+engine);
}finally{server.close();await browser.close()}
