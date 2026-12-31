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
const grid=(rows,columns,pitchX,pitchY,withinViewport=true)=>({
  selector:'#plate',property:'svgCircleGrid',children:'#dots > circle',expected:{rows,columns,pitchX,pitchY,withinViewport}
});
const label=expected=>({selector:'#caption',property:'text',expected});
const count=expected=>({selector:'#dots > circle',property:'count',expected});
const after=[grid(12,16,12,12),label('192 marks · pitch 12'),count(192)];
const spec={controls:['fine'],cases:[{id:'fine',control:'fine',
  before:[grid(6,8,24,24),label('48 marks · pitch 24'),count(48)],
  actions:[{type:'tap',selector:'#fine'}],after,afterReload:after
}]};
const invalid=[null,[],{...after[0].expected,rows:1},{...after[0].expected,columns:64},
  {...after[0].expected,pitchX:0},{...after[0].expected,pitchY:12.0001},
  {...after[0].expected,withinViewport:'true'},{...after[0].expected,extra:1}];
for(const expected of invalid){
  assert.throws(()=>validateProbe({...spec,cases:[{...spec.cases[0],after:[{...after[0],expected}]}]}),/circle grid/);
}

const server=createServer((req,res)=>{
  const variant=req.url.slice(1);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width">
    <style>body{margin:16px;background:#f4efe6;color:#292826;font:1rem/1.5 Georgia}
    button{font:inherit;min-height:44px}svg{display:block;width:min(100%,500px);height:auto;background:#faf5e9;border:1px solid #b9a797}
    circle{fill:#292826}.shifted [data-cell="0-0"]{transform:translateX(3px)}
    .outside #dots{transform:translateX(38px)}.uneven [data-column="15"]{transform:translateX(2px)}
    .duplicate [data-cell="0-0"]{transform:translateX(12px)}
    .hidden [data-cell="0-0"]{visibility:hidden}.masked [data-cell="0-0"]{clip-path:inset(1px)}
    </style><h1>Compare printing screens</h1><button id="fine">Select fine plate</button>
    <p id="caption"></p><svg id="plate" viewBox="0 0 240 180"><g id="dots"></g></svg>
    <script>const variant=${JSON.stringify(variant)},svgNS='http://www.w3.org/2000/svg';
    function show(done){const rows=done?12:6,columns=done?16:8,pitch=done?12:24;
      document.body.className=done?variant:'';document.querySelector('#caption').textContent=(rows*columns)+' marks · pitch '+pitch;
      const dots=document.querySelector('#dots');dots.replaceChildren();
      for(let r=rows-1;r>=0;r--)for(let c=columns-1;c>=0;c--){
        if(done&&variant==='missing'&&r===0&&c===0)continue;
        const circle=document.createElementNS(svgNS,'circle');circle.dataset.cell=r+'-'+c;circle.dataset.column=c;
        circle.setAttribute('cx',(240-(columns-1)*pitch)/2+c*pitch);
        circle.setAttribute('cy',(180-(rows-1)*pitch)/2+r*pitch);
        circle.setAttribute('r',pitch*.28);dots.append(circle);
      }}
    show(localStorage.fine==='yes');document.querySelector('#fine').onclick=()=>{localStorage.fine='yes';show(true)};
    </script>`);
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const variant of ['good','shifted','duplicate','missing','outside','uneven']){
    for(const [width,height] of [[320,720],[740,390]])for(const doubled of [false,true]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true});
      if(doubled)await page.addInitScript(applyRootEnlargement);
      await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
      const report=await probeInteractions(page,spec,{reload:async()=>!!(await page.reload())?.ok()});
      const result=report.cases[0],actual=result.after[0].actual;
      assert.ok(result.before.every(check=>check.passed),JSON.stringify(result.before));
      assert.equal(outcomeStatus(report),variant==='good'?'pass':'fail',JSON.stringify(result));
      assert.equal(result.after[0].error,undefined,JSON.stringify(result));
      assert.equal(actual.count,variant==='missing'?191:192);
      assert.equal(actual.regular,['good','outside'].includes(variant));
      assert.equal(actual.withinViewport,variant!=='outside');
      assert.ok(result.after[1].passed);
      if(variant!=='missing')assert.ok(result.after[2].passed);
      if(variant==='good')assert.deepEqual(result.reopened[0].actual,actual);
      else {
        await page.reload();
        const reopened=await verify(page,after);
        assert.deepEqual(reopened[0].actual,actual);
        assert.equal(reopened[0].passed,false);
        assert.ok(reopened[1].passed);
      }
      if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+variant+'-'+width+'-'+doubled+'.png'),fullPage:true});
      await page.close();
    }
  }
  const page=await browser.newPage();
  for(const variant of ['hidden','masked']){
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant);
    await page.locator('#fine').click();
    const result=(await verify(page,[after[0]]))[0];
    assert.equal(result.passed,false);
    assert.match(result.error,/rendered|clipped/);
  }
  const small='<circle cx="10" cy="10" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="10" cy="15" r="2"/><circle cx="18" cy="15" r="2"/>';
  await page.setContent('<svg id="plate" width="300" height="150" viewBox="0 0 100 60"><g id="dots" transform="translate(2 1) scale(2 3)">'+small+'</g></svg>');
  assert.ok((await verify(page,[grid(2,2,16,15)]))[0].passed);
  await page.setContent('<svg id="plate" width="300" height="150" viewBox="0 0 100 50"><svg id="dots" viewBox="0 0 50 25">'+small+'</svg></svg>');
  assert.match((await verify(page,[grid(2,2,8,5)]))[0].error,/same nearest/);
  await page.setContent('<svg id="plate" width="300" height="150" viewBox="0 0 100 50"><g id="dots"></g></svg>');
  const empty=(await verify(page,[grid(2,2,8,5)]))[0];
  assert.equal(empty.actual.count,0);assert.equal(empty.passed,false);
  await page.close();
  console.log('SVG circle grid: actual touch, reload, missing, duplicate, displaced, irregular and outside marks, hidden and masked controls in '+engine);
}finally{server.close();await browser.close()}
