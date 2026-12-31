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
const position=(fraction,axis='x',against='#track')=>({selector:'#mark',property:'trackMarkPosition',against,axis,expected:{fraction}});
const text=expected=>({selector:'#reading',property:'text',expected});
const spec=axis=>({controls:['choose'],cases:[{id:'choose',control:'choose',before:[position(.25,axis),text('25%')],
  actions:[{type:'tap',selector:'#choose'}],after:[position(.75,axis),text('75%')],afterReload:[position(.75,axis),text('75%')]}]});
for(const invalid of [null,[],{}, {fraction:-.1},{fraction:1.1},{fraction:.1234567},{fraction:'.5'},{fraction:.5,extra:true}]) {
  const task=spec('x');task.cases[0].after=[{...position(.75),expected:invalid}];
  assert.throws(()=>validateProbe(task),/Track mark position/);
}
for(const invalid of [position(.75,'z'),position(.75,'x','#mark'),position(.75,'x','')]){
  const task=spec('x');task.cases[0].after=[invalid];assert.throws(()=>validateProbe(task),/Track/);
}
const observed=(fraction,trackSpanPx,withinTrack=true)=>({fraction,trackSpanPx,withinTrack});
assert.ok(sameAssertionValue('trackMarkPosition',observed(.501,400),{fraction:.5}));
assert.equal(sameAssertionValue('trackMarkPosition',observed(.502,400),{fraction:.5}),false);
assert.equal(sameAssertionValue('trackMarkPosition',observed(.5,400,false),{fraction:.5}),false);
assert.ok(sameAssertionValue('trackMarkPosition',observed(.501,400),observed(.5,800)));
assert.equal(sameAssertionValue('trackMarkPosition',observed(.502,400),observed(.5,800)),false);

const server=createServer((req,res)=>{
  const variant=new URL(req.url,'http://localhost').pathname.slice(1);
  const vertical=variant.startsWith('vertical');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>
  body{margin:20px;background:#eeeadf;color:#303a35;font:1rem/1.4 Arial}
  button{min-height:44px;font:inherit}#track{position:relative;width:min(100%,400px);height:10px;background:#758177;margin:64px 0}
  #mark{position:absolute;top:-14px;left:25%;width:20px;height:38px;transform:translateX(-50%);background:#9d5529}
  .vertical #track{height:200px;width:10px;margin:24px 50px}.vertical #mark{top:25%;left:-15px;width:40px;height:20px;transform:translateY(-50%)}
  .chosen #mark{left:75%}.vertical.chosen #mark{top:75%;left:-15px}
  .shifted.chosen #mark{transform:translateX(calc(-50% + 8px))}
  .vertical-shifted.chosen #mark{transform:translateY(calc(-50% + 8px))}
  .outside.chosen #mark{left:105%}.resized.chosen #track{width:min(70%,280px)}
  .individual.chosen #mark{translate:8px 0}.scaled #track{transform:scaleX(.8);transform-origin:left center}
  </style><h1>Choose a marked position</h1><button id="choose">Choose three quarters</button><p id="reading"></p>
  <div id="track"><span id="mark"></span></div><script>
  const variant=${JSON.stringify(variant)},vertical=${vertical};
  function render(){const chosen=localStorage.mark==='chosen';document.body.className=variant+(vertical?' vertical':'')+(chosen?' chosen':'');document.querySelector('#reading').textContent=chosen?'75%':'25%'}
  document.querySelector('#choose').onclick=()=>{localStorage.mark='chosen';render()};render();</script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','shifted','outside','resized','individual','scaled','vertical','vertical-shifted'])for(const [width,height] of [[320,680],[740,390]])for(const doubled of [false,true]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true});
    if(doubled)await page.addInitScript(applyRootEnlargement);
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    const axis=variant.startsWith('vertical')?'y':'x';
    const task=spec(axis),report=await probeInteractions(page,task,{reload:async()=>!!(await page.reload())?.ok()});
    const result=report.cases[0],good=['good','resized','scaled','vertical'].includes(variant);
    assert.ok(result.before.every(a=>a.passed),JSON.stringify(result.before));
    assert.equal(outcomeStatus(report),good?'pass':'fail',JSON.stringify(result));
    assert.ok(result.after[1].passed);
    const actual=result.after[0].actual;
    assert.ok(actual,JSON.stringify(result.after[0]));
    if(good){assert.ok(actual.withinTrack);assert.ok(Math.abs(actual.fraction-.75)*actual.trackSpanPx<=.5);assert.ok(result.reopened.every(a=>a.passed))}
    else{
      if(variant==='outside'){assert.equal(actual.withinTrack,false);assert.ok(actual.fraction>1)}
      else{assert.ok(actual.withinTrack);assert.ok(Math.abs((actual.fraction-.75)*actual.trackSpanPx-8)<=.1)}
      await page.reload();const after=await verify(page,task.cases[0].afterReload);assert.equal(after[0].passed,false);assert.ok(after[1].passed);
    }
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
    await page.close();
  }
  const page=await browser.newPage();
  const markup=(track='',mark='',wrapper='')=>`<style>#track{position:relative;width:200px;height:20px;background:#555;margin:30px}#mark{position:absolute;width:14px;height:30px;left:0;top:-5px;transform:translateX(-50%);background:#b62}</style><div style="${wrapper}"><div id="track" style="${track}"><div id="mark" style="${mark}"></div></div></div>`;
  for(const [track,mark,axis,fraction] of [
    ['', '', 'x',0],['','left:100%','x',1],['direction:rtl','left:50%','x',.5],
    ['height:200px;width:20px','left:0;top:100%;transform:translateY(-50%)','y',1],
    ['background:none;border-bottom:2px solid #555','left:50%','x',.5],
    ['','left:50%;background-clip:text;border:1px solid #b62','x',.5],
    ['','left:25%;translate:50px 0','x',.5],['transform:scale(1.2,.8)','left:50%','x',.5]
  ]){await page.setContent(markup(track,mark));const result=(await verify(page,[position(fraction,axis)]))[0];assert.ok(result.passed,JSON.stringify(result));}
  // Deliberate travel moves the two boxes together and leaves the physical
  // fraction unchanged, even when an independent scroll owner is involved.
  await page.setContent('<style>body{margin:0}#shell{width:280px;height:120px;overflow:auto}#track{position:relative;width:200px;height:20px;margin:180px 20px 240px;background:#777}#mark{position:absolute;left:75%;top:-5px;width:14px;height:30px;transform:translateX(-50%);background:#a62}</style><div style="height:400px"></div><div id="shell"><div id="track"><div id="mark"></div></div></div><div style="height:1200px"></div>');
  await page.locator('#shell').evaluate(node=>{node.scrollTop=140;window.scrollTo(0,360)});
  assert.deepEqual(await page.evaluate(()=>[scrollY,document.querySelector('#shell').scrollTop]),[360,140]);
  const first=(await verify(page,[position(.75)]))[0];
  assert.ok(first.passed,JSON.stringify(first));
  await page.locator('#shell').evaluate(node=>{node.scrollTop=160;window.scrollTo(0,400)});
  assert.deepEqual(await page.evaluate(()=>[scrollY,document.querySelector('#shell').scrollTop]),[400,160]);
  const second=(await verify(page,[position(.75)]))[0];
  assert.ok(second.passed,JSON.stringify(second));
  assert.deepEqual(second.actual,first.actual);
  const guards=[
    [markup('background:none',''),/solid background/], [markup('','background:none'),/solid background/], [markup('','background-clip:text'),/solid background/],
    [markup('','opacity:0'),/visible/], [markup('','visibility:hidden'),/visible/],
    [markup('width:6px',''),/distinguishable/], [markup('transform:rotate(10deg)',''),/axis-aligned/],
    [markup('','transform:scaleX(-1)'),/axis-aligned/], [markup('','rotate:y 25deg'),/axis-aligned/],
    [markup('','transform:translate3d(0,0,8px)'),/axis-aligned/], [markup('','filter:opacity(0)'),/filtered/],
    [markup('','clip-path:inset(1px)'),/clipped/], [markup('overflow:hidden',''),/clipped/],
    [markup('','left:100%','width:80px;overflow:auto'),/clipped/],
    [markup('','')+'<div id="track" style="width:100px;height:10px;background:#333"></div>',/distinct element/]
  ];
  if(await page.evaluate(()=>CSS.supports('offset-path','path("M0 0L20 30")')))
    guards.push([markup('',"offset-path:path('M0 0L20 30')"),/axis-aligned/]);
  else console.log('CSS motion-path guard unavailable in '+engine);
  for(const [html,reason] of guards){await page.setContent(html);const actual=(await verify(page,[position(0)]))[0];assert.equal(actual.passed,false,html);assert.match(actual.error,reason,JSON.stringify(actual));}
  await page.close();
  console.log('Track mark position: actual touch, resize, horizontal/vertical, displaced and outside marks, reload and unsupported geometry in '+engine);
}finally{server.close();await browser.close()}
