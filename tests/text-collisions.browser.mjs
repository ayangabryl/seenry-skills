import assert from 'node:assert/strict';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {probeInteractions} from '../skills/seenry/scripts/interaction_probe.mjs';
import {collectTextCollisions, collectScaledTextCollisions, collectMirroredText} from '../skills/seenry/scripts/text_collisions.mjs';

const index=process.argv.indexOf('--playwright');
if(index<0)throw new Error('Pass --playwright /absolute/path/to/playwright/index.mjs');
const pw=await import(pathToFileURL(process.argv[index+1]).href);
const engineIndex=process.argv.indexOf('--browser');
const engine=engineIndex<0?'chromium':process.argv[engineIndex+1];
const browser=await pw[engine].launch({headless:true,...(engine==='chromium'&&process.env.SEENRY_CHROME_PATH?{executablePath:process.env.SEENRY_CHROME_PATH}:{})});
try {
  const page=await browser.newPage({viewport:{width:800,height:600}});
  await page.setContent(`<style>
    body{margin:20px;font:12px Arial}
    .faceplate{position:relative;width:280px;height:240px;background:#eee}
    .meter{position:absolute;top:100px;right:16px;width:100px;height:20px;background:#777}
    .caption{position:absolute;top:104px;left:30px;white-space:nowrap}
    @media(max-width:400px){.caption{left:130px}}
    .hidden{display:none}
  </style><main class="faceplate"><div class="meter" aria-hidden="true"></div><span class="caption">STANDBY / POWER</span><span class="hidden">Hidden</span></main>`);
  const wide=await page.evaluate(collectTextCollisions);
  assert.deepEqual(wide.candidates,[]);
  assert.deepEqual(wide.textAgainstPaint,[]);
  await page.setViewportSize({width:320,height:600});
  const narrow=await page.evaluate(collectTextCollisions);
  assert.equal(narrow.candidates.length,0);
  assert.ok(narrow.textAgainstPaint.some(item=>item.text.text==='STANDBY / POWER'&&item.paint.element==='div.meter'));
  assert.equal(narrow.truncated,false);
  assert.ok(!JSON.stringify(narrow).includes('Hidden'));
  await page.setContent(`<style>span{position:absolute;font:18px Arial}#a{left:20px;top:30px}#b{left:35px;top:34px}</style><span id="a">First label</span><span id="b">Second label</span>`);
  const textOverlap=await page.evaluate(collectTextCollisions);
  assert.ok(textOverlap.candidates.some(item=>item.first.element==='#a'&&item.second.element==='#b'));
  // CSS can override the hidden attribute; the scanner must follow rendered
  // pixels, including a visible child in an otherwise hidden parent.
  const legend = visible => `<!doctype html><style>body{margin:0;font:18px Arial}
    #legend{display:flex;position:absolute;left:20px;top:30px;visibility:${visible?'visible':'hidden'}}
    #caption{position:absolute;left:25px;top:32px}</style>
    <div id="legend" hidden><span id="key">Gallery legend</span></div><span id="caption">Selected gallery</span>`;
  for (const visible of [true,false]) {
    await page.setContent(legend(visible));
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`legend-${engine}-${visible?'broken':'good'}.png`)});
    assert.equal((await page.evaluate(collectTextCollisions)).candidates.some(c=>c.first.element==='#key'||c.second.element==='#key'),visible);
  }
  await page.setContent(`<style>#parent{visibility:hidden}#child{visibility:visible;position:absolute;left:20px;top:30px}#caption{position:absolute;left:25px;top:32px}</style><div id="parent"><span id="child">Visible child</span></div><span id="caption">Caption</span>`);
  assert.ok((await page.evaluate(collectTextCollisions)).candidates.some(c=>c.first.element==='#child'||c.second.element==='#child'));
  // An invisible ancestor can leave a descendant's geometry and background
  // intact. A faded paint layer must not report a collision.
  const fadedMark = opacity => `<style>body{margin:0;font:18px Arial}#caption{position:absolute;left:20px;top:32px}#layer{opacity:${opacity}}#mark{display:block;position:absolute;left:20px;top:30px;width:80px;height:30px;background:#555}</style><span id="caption">Gallery caption</span><div id="layer"><i id="mark" hidden></i></div>`;
  for(const opacity of [0,1]){
    await page.setContent(fadedMark(opacity));
    assert.equal((await page.evaluate(collectTextCollisions)).textAgainstPaint.some(c=>c.paint.element==='#mark'),opacity===1);
  }
  await page.setContent(`<style>#layer{opacity:0}dialog span{position:absolute;left:0;top:0}dialog span+span{left:12px}</style><div id="layer"><dialog><span>Visible modal label</span><span>Overlapping label</span></dialog></div>`);
  await page.locator('dialog').evaluate(el=>el.showModal());
  assert.ok((await page.evaluate(collectTextCollisions)).candidates.length,'top-layer text still paints through a faded ancestor');
  // Content outside a scrollport must not collide with a visible footer.
  const clipping = overflow => `<!doctype html><style>body{margin:0;font:18px Arial}
    #scroll{position:relative;width:220px;height:60px;overflow:${overflow}}
    #hidden-row{position:absolute;top:140px;left:10px}
    footer{position:absolute;top:140px;left:10px}
    </style><div id="scroll"><span id="hidden-row">Hidden row</span></div><footer>Footer text</footer>`;
  await page.setContent(clipping('auto'));
  assert.equal((await page.evaluate(collectTextCollisions)).candidates.length,0);
  await page.setContent(clipping('visible'));
  assert.ok((await page.evaluate(collectTextCollisions)).candidates.length);
  // Two identically styled and labelled controls can collide only at
  // short landscape or double text, without causing document overflow.
  const landscape=broken=>`<!doctype html><style>
    body{margin:12px;font:1rem Arial}main{position:relative}
    .label{display:block;line-height:1.2}
    ${broken?'@media(max-height:360px){.label{position:absolute;top:0}.label + .label{left:100px}}':'.label{margin-bottom:.5rem}'}
    </style><main><span class="label">CHECK SHUTTER</span><span class="label">CHECK SHUTTER</span></main>`;
  await page.setViewportSize({width:740,height:320});
  await page.setContent(landscape(true));
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`text-${engine}-broken-landscape.png`)});
  const crowded=await page.evaluate(collectTextCollisions);
  assert.ok(crowded.candidates.length, 'identical labels are distinct boxes');
  await page.setContent(landscape(false));
  assert.equal((await page.evaluate(collectTextCollisions)).candidates.length,0);
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`text-${engine}-good-landscape.png`)});
  await page.setContent(`<!doctype html><style>body{font:1rem Arial;margin:12px}
    main{position:relative}span{position:absolute;top:0}span+span{left:155px}
    </style><main><span>Shutter release</span><span>Exposure lock</span></main>`);
  assert.equal((await page.evaluate(collectTextCollisions)).candidates.length,0);
  assert.ok((await collectScaledTextCollisions(page)).candidates.length);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).fontSize),'16px');
  await page.setContent(landscape(false));
  assert.equal((await collectScaledTextCollisions(page)).candidates.length,0);
  // Opaque top-layer paint separates the background from panel text.
  // Check the actual open panel independently, with a
  // stable root and stable panel width in both good and broken cases.
  const overlay = broken => `<!doctype html><style>body{margin:0;font:18px Arial}
    #background{position:absolute;left:38px;top:40px}dialog{position:fixed;inset:20px auto auto 20px;margin:0;width:240px;height:130px;padding:16px}
    #a,#b{display:block;line-height:24px}${broken?'#b{position:absolute;left:16px;top:16px}':''}
    </style><button id="open" onclick="document.querySelector('dialog').showModal()">Open detail</button>
    <span id="background">Background caption</span><dialog id="panel"><span id="a">Printed detail</span><span id="b">Close-up label</span></dialog>`;
  const panelCheck={selector:'#panel',property:'textCollisions',expected:0};
  for(const broken of [false,true]){
    await page.setContent(overlay(broken));
    await assert.rejects(page.evaluate(collectTextCollisions,'#panel'));
    const report=await probeInteractions(page,{controls:['open'],cases:[{id:'detail',control:'open',
      before:[{selector:'#panel',property:'visible',expected:false}],actions:[{type:'click',selector:'#open',check:[panelCheck,{selector:'#panel',property:'overflowX',expected:0}]}],
      after:[{selector:'#panel',property:'visible',expected:true},{selector:'html',property:'overflowX',expected:0}]}]});
    assert.equal(report.status,broken?'failed':'passed');
    assert.equal((await page.evaluate(collectTextCollisions)).candidates.length>0,broken,'global scan retains actual panel overlap');
    const scoped=await page.evaluate(collectTextCollisions,'#panel');
    assert.equal(scoped.candidates.length>0,broken);
    assert.equal(report.cases[0].actions[0].checks[0].actual,scoped.candidates.length);
    assert.equal(report.cases[0].actions[0].checks[1].actual,0);
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`scoped-panel-${engine}-${broken?'broken':'good'}.png`)});
  }
  // Suppress only proven cross-layer coverage. Background-only and
  // panel-internal collisions remain, including when a native modal opens.
  const pair=(report,a,b)=>report.candidates.some(c=>[c.first.element,c.second.element].includes(a)&&
    [c.first.element,c.second.element].includes(b));
  const topMarkup=(mode,variant)=>{
    const tag=mode==='modal'?'dialog':'div',popover=mode==='popover'?' popover':'';
    const partial=variant==='partial',x=partial?3:32;
    const rootCss={transparent:'background:rgba(255,255,255,.5)',rounded:'border-radius:12px',
      transformed:'transform:translateX(2px)',zoomed:'zoom:1.05',masked:'mask-image:linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.5))',partial:'overflow:visible'}[variant]||'';
    const open=mode==='modal'?'panel.showModal()':mode==='popover'?'panel.showPopover()':"panel.hidden=false";
    const close=mode==='modal'?'panel.close()':mode==='popover'?'panel.hidePopover()':"panel.hidden=true";
    return `<!doctype html><meta name="viewport" content="width=device-width"><style>
      body{margin:0;font:1rem/1.2 Arial}button{min-height:44px;font:inherit}
      #behind,#behind2{position:absolute;left:${x}px;top:83px;white-space:nowrap}
      #behind2{left:${x+3}px;top:85px}
      #rear-paint{position:absolute;left:${x}px;top:83px;width:100px;height:32px;background:#666}
      #outside-a,#outside-b{position:absolute;left:125px;top:23px;white-space:nowrap}
      #outside-b{left:130px;top:25px}
      #panel{position:fixed;inset:70px auto auto 18px;margin:0;box-sizing:border-box;
        width:260px;height:180px;padding:12px;background:rgb(255,255,255);color:#222;
        border:1px solid #444;${rootCss}}
      #front,#inside{position:absolute;left:${partial?-16:13}px;top:12px;white-space:nowrap}
      #inside{left:15px;top:15px}
      #close{position:absolute;bottom:8px;left:12px}
      #second{position:fixed;inset:auto 10px 8px auto;margin:0;background:white}
      </style><button id="open">Open</button><i id="rear-paint"></i><span id="behind">Rear caption</span><span id="behind2">Second rear</span>
      <span id="outside-a">Outside A</span><span id="outside-b">Outside B</span>
      <${tag} id="panel"${popover}${mode==='ordinary'?' hidden':''}>
        <span id="front">Front caption</span>${variant==='internal'?'<span id="inside">Inside caption</span>':''}
        <button id="close">Close</button></${tag}>
      <dialog id="second"><button id="close-second">Close second</button></dialog>
      <script>const panel=document.querySelector('#panel'),second=document.querySelector('#second');
        document.querySelector('#open').onclick=()=>{${open};${variant==='multiple'?'second.showModal()':''}};
        document.querySelector('#close').onclick=()=>{${close}};
        document.querySelector('#close-second').onclick=()=>second.close();
      </script>`;
  };
  for(const [width,height] of [[320,720],[740,320]])for(const doubled of [false,true]){
    for(const [mode,variant] of [['modal','good'],['popover','good'],['modal','internal'],
      ['modal','transparent'],['popover','transparent'],['modal','partial'],['modal','rounded'],
      ['modal','transformed'],['modal','zoomed'],['modal','masked'],['modal','multiple'],['ordinary','good']]){
      const topical=await browser.newPage({viewport:{width,height},hasTouch:true});
      await topical.setContent(topMarkup(mode,variant));
      if(doubled)await topical.evaluate(()=>document.documentElement.style.fontSize='32px');
      await topical.locator('#open').tap();
      const report=await topical.evaluate(collectTextCollisions);
      const covered=mode!=='ordinary'&&['good','internal'].includes(variant);
      assert.equal(pair(report,'#front','#behind'),!covered,JSON.stringify({mode,variant,width,doubled,report}));
      assert.equal(report.textAgainstPaint.some(c=>c.text.element==='#front'&&c.paint.element==='#rear-paint'),!covered);
      assert.ok(pair(report,'#behind','#behind2'),'background-only candidate retained behind the panel');
      assert.ok(pair(report,'#outside-a','#outside-b'),'outside-page candidate retained');
      if(variant==='internal'){
        assert.ok(pair(report,'#front','#inside'),'true panel-internal candidate retained');
        assert.ok(pair(await topical.evaluate(collectTextCollisions,'#panel'),'#front','#inside'));
      }
      if(process.env.SEENRY_EVIDENCE_DIR&&['good','transparent','internal','partial'].includes(variant))
        await topical.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`top-layer-${engine}-${mode}-${variant}-${width}-${doubled}.png`)});
      if(variant==='multiple')await topical.locator('#close-second').tap();
      await topical.locator('#close').tap();
      const closed=await topical.evaluate(collectTextCollisions);
      assert.ok(!closed.candidates.some(c=>c.first.element==='#front'||c.second.element==='#front'));
      assert.ok(pair(closed,'#behind','#behind2'));
      await topical.close();
    }
  }
  await page.setContent(overlay(false));
  const hiddenReport=await probeInteractions(page,{controls:['open'],cases:[{id:'hidden',control:'open',
    before:[{selector:'#panel',property:'visible',expected:false}],actions:[{type:'key',key:'Escape',check:[panelCheck]}],
    after:[{selector:'#panel',property:'visible',expected:false}]}]});
  assert.equal(hiddenReport.status,'failed');
  assert.match(hiddenReport.cases[0].actions[0].checks[0].error,/rendered panel/);
  await assert.rejects(page.evaluate(collectTextCollisions,'span'));
  await page.setContent(`<button id="open">Check</button><section id="panel">${Array.from({length:501},(_,i)=>'<div>Row '+i+'</div>').join('')}</section>`);
  const limited=await probeInteractions(page,{controls:['open'],cases:[{id:'limited',control:'open',
    before:[{selector:'#panel',property:'visible',expected:true}],actions:[{type:'click',selector:'#open',check:[panelCheck]}],
    after:[{selector:'#panel',property:'visible',expected:true}]}]});
  assert.equal(limited.status,'failed');
  assert.match(limited.cases[0].actions[0].checks[0].error,/sample limit/);
  // A declared label may break without any pairwise text collision or root overflow.
  const integrity={integrityRoles:[{selector:'#label',token:'Ingredients'}]};
  for(const broken of [true,false]){
    await page.setViewportSize({width:320,height:600});
    await page.setContent('<style>body{margin:12px}h2{font:1.6rem Arial;width:210px;overflow-wrap:anywhere}'+(broken?'':'h2{width:296px}')+'</style><h2 id="label">Ingredients</h2>');
    assert.equal((await page.evaluate(collectTextCollisions,integrity))[0].status,'pass');
    let observed;
    const collision=await collectScaledTextCollisions(page,async()=>{
      observed=(await page.evaluate(collectTextCollisions,integrity))[0];
      if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,'integrity-'+engine+'-'+(broken?'broken':'good')+'.png')});
    });
    assert.equal(collision.candidates.length,0);
    assert.equal(observed.status,broken?'fail':'pass');
    assert.ok(broken?observed.lines>1:observed.lines===1);
  }
  await page.setContent('<style>#label{width:30px;overflow:hidden;white-space:nowrap}#hidden{opacity:0}</style><h2 id="label">Ingredients</h2><p id="hidden">Ingredients</p><p id="duplicate">Ingredients Ingredients</p><p id="split">Ingre<b>dients</b></p><p id="ordinary">Ingredients and supplies</p>');
  const roles=['#label','#hidden','#duplicate','#split','#missing','#ordinary'].map(selector=>({selector,token:'Ingredients'}));
  assert.deepEqual((await page.evaluate(collectTextCollisions,{integrityRoles:roles})).map(role=>role.status),['unchecked','unchecked','unchecked','unchecked','unchecked','pass']);
  // Mixed-direction accession: an actual input changes only CSS order,
  // leaving exact text, attr and one-line integrity unchanged.
  const visualRole={selector:'#accession',token:'MI-042',visualOrder:'ltr'};
  const visual={integrityRoles:[visualRole]};
  for(const [width,height] of [[320,720],[740,320]])for(const broken of [false,true]){
    const bidi=await browser.newPage({viewport:{width,height},hasTouch:true});
    await bidi.setContent(`<meta charset="utf-8"><style>body{margin:12px;font:1rem Arial}button{min-height:44px;font:inherit}p{line-height:2.2}bdi{white-space:nowrap}</style><button id="toggle">Show caption</button><p lang="ar" dir="rtl">رقم السجل: <bdi id="accession" dir="ltr">MI-042</bdi>.</p><script>document.querySelector('#toggle').onclick=()=>{if(${broken}){const e=document.querySelector('#accession');e.style.direction='rtl';e.style.unicodeBidi='bidi-override'}}</script>`);
    assert.equal((await bidi.evaluate(collectTextCollisions,visual))[0].status,'pass');
    await bidi.locator('#toggle').tap();
    assert.equal(await bidi.locator('#accession').textContent(),'MI-042');
    assert.equal(await bidi.locator('#accession').getAttribute('dir'),'ltr');
    assert.equal((await bidi.evaluate(collectTextCollisions,{integrityRoles:[{selector:'#accession',token:'MI-042'}]}))[0].status,'pass');
    const check=async()=>{
      const result=(await bidi.evaluate(collectTextCollisions,visual))[0];
      assert.equal(result.status,broken?'fail':'pass',JSON.stringify(result));
      assert.equal(result.observedOrder,broken?'rtl':'ltr');assert.equal(result.lines,1);
      assert.equal(result.characters.length,6);
    };
    await check();
    await collectScaledTextCollisions(bidi,async()=>{await check();if(process.env.SEENRY_EVIDENCE_DIR)await bidi.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,'visual-order-'+engine+'-'+width+'-'+(broken?'broken':'good')+'.png'),fullPage:true})});
    if(broken)assert.equal((await bidi.evaluate(collectTextCollisions,{integrityRoles:[{...visualRole,visualOrder:'rtl'}]}))[0].status,'pass');
    await bidi.close();
  }
  await page.setContent('<p dir="rtl"><bdi id="accession" dir="rtl">12-AB</bdi></p>');
  const mixed=(await page.evaluate(collectTextCollisions,{integrityRoles:[{selector:'#accession',token:'12-AB',visualOrder:'ltr'}]}))[0];
  assert.equal(mixed.status,'fail',JSON.stringify(mixed));assert.equal(mixed.observedOrder,'mixed');
  await page.setContent('<span id="accession" lang="ar">العربية</span>');
  assert.equal((await page.evaluate(collectTextCollisions,{integrityRoles:[{selector:'#accession',token:'العربية'}]}))[0].status,'pass');
  for(const [markup,token] of [
    ['<span id="accession" lang="ar">العربية</span>','العربية'],
    ['<span id="accession" style="display:inline-block;transform:scaleX(-1)">MI-042</span>','MI-042'],
    ['<span id="accession" style="display:inline-block;scale:-1 1">MI-042</span>','MI-042'],
    ['<span id="accession" style="font:1px monospace;letter-spacing:-.6px">MI-042</span>','MI-042'],
    ['<span id="accession" style="display:block;width:25px;overflow:hidden;white-space:nowrap">MI-042</span>','MI-042'],
  ]){
    await page.setContent(markup);
    const result=(await page.evaluate(collectTextCollisions,{integrityRoles:[{selector:'#accession',token,visualOrder:'ltr'}]}))[0];
    assert.equal(result.status,'unchecked',JSON.stringify(result));
  }
  await assert.rejects(page.evaluate(collectTextCollisions,{integrityRoles:[{...visualRole,visualOrder:'auto'}]}),/visualOrder/);
  // A two-sided specimen may retain its interactive 3D transform when
  // printed. Both sides must be flat, upright, and readable in print media.
  const print=broken=>`<!doctype html><style>
    body{margin:24px;background:white;font:18px Georgia}
    article{width:300px;height:145px;padding:18px;border:1px solid #48594a;margin:12px auto;background:#f2f0df;box-sizing:border-box}
    #reverse{transform:rotateY(180deg)}
    @media print {article{break-after:page} #reverse{transform:${broken?'rotateY(180deg)':'none'}}}
    </style><article id="front"><h2>FIELD PERMIT</h2><p>Plot 12 / Day access</p></article>
    <article id="reverse"><h2>RETURN BY 18:00</h2><p>Leave gate latched.</p></article>`;
  await page.setViewportSize({width:420,height:420});
  await page.emulateMedia({media:'print'});
  for(const broken of [true,false]){
    await page.setContent(print(broken));
    const report=await page.evaluate(collectMirroredText);
    assert.equal(report.candidates.length>0,broken);
    if(broken)assert.ok(report.candidates.some(c=>c.text==='RETURN BY 18:00'));
    if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`print-${engine}-${broken?'broken':'good'}.png`),fullPage:true});
  }
  for(const visible of [true,false]){
    await page.setContent(`<style>article{display:block;visibility:${visible?'visible':'hidden'};transform:scaleX(-1)}</style><article hidden>Mirrored reverse</article>`);
    assert.equal((await page.evaluate(collectMirroredText)).candidates.length>0,visible);
  }
  await page.setContent('<div style="transform:scaleX(-1)"><p style="transform:scaleX(-1)">Readable</p></div>');
  assert.equal((await page.evaluate(collectMirroredText)).candidates.length,0);
  console.log('Text collision probe: cross-element paint overlap at 320px, clean wide state and hidden content passed.');
} finally {await browser.close();}
