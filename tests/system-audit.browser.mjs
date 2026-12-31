import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {collectSystemAudit} from '../skills/seenry/scripts/system_audit.mjs';

const index=process.argv.indexOf('--playwright');
if(index<0)throw new Error('Pass --playwright /absolute/path/to/playwright/index.mjs');
const {chromium}=await import(pathToFileURL(process.argv[index+1]).href);
const browser=await chromium.launch({headless:true,...(process.env.SEENRY_CHROME_PATH?{executablePath:process.env.SEENRY_CHROME_PATH}:{})});
try {
  const page=await browser.newPage({viewport:{width:800,height:600}});
  await page.setContent(`<style>
    body{margin:0;font:16px/24px Arial}
    .card{margin:32px;padding:8px;border-radius:24px;background:#eee;display:flex;gap:16px}
    .card img{width:96px;height:96px;border-radius:24px;background:#999;display:block}
    .good{margin:32px;padding:8px;border-radius:24px;background:#ddd}
    .good div{border-radius:16px;background:#bbb;height:40px}
    .bad-space{padding:15px 10px;margin:32px}
    h3{font-size:17px;font-weight:600;margin:0}p{font-size:15px;margin:0}small{font-size:12px;font-weight:500}em{font-size:13px;font-weight:700}
  </style>
  <section class="card" data-component="player"><img alt=""><div><h3>The Visit</h3><p>Agar Agar</p><small>3:49</small><em>HD</em></div></section>
  <div class="good"><div></div></div>
  <div class="bad-space">Off grid</div><button style="width:40px">Sign in now</button>`);
  const audit=await page.evaluate(collectSystemAudit,{base:4});
  assert.ok(audit.offGrid.some(x=>x.element==='div.bad-space'&&x.value==='15px'));
  assert.ok(audit.offGrid.some(x=>x.element==='div.bad-space'&&x.value==='10px'));
  assert.ok(!audit.offGrid.some(x=>x.element==='section.card'));
  const player=audit.perComponent.find(x=>x.component==='player');
  assert.deepEqual(player.sizes,[12,13,15,17]);
  assert.equal(player.overLimit,true);
  assert.ok(audit.nestedRadius.some(x=>x.parent==='section.card'&&x.childRadius===24&&x.expected===16));
  assert.ok(!audit.nestedRadius.some(x=>x.parent==='div.good'));
  assert.ok(audit.radii.some(x=>x.value==='24px'));
  assert.ok(audit.wrappedControls.some(x=>x.text==='Sign in now'&&x.lines>1&&!x.content));
  await page.setContent(`<style>body{margin:0;font:15px/20px Arial}
    .c{margin:24px;width:360px;padding:16px;border-radius:24px;background:#eee;display:grid;grid-template-columns:96px 1fr;gap:16px}
    .m{width:96px;height:96px;border-radius:8px;background:linear-gradient(#999,#777)}.bar{grid-column:1/-1;height:4px;background:#333;margin-left:4px}
    h3{margin:0;font:600 15px/20px Arial}.ok h3{text-box:trim-both cap alphabetic}.ok .bar{margin-left:0}
  </style><div class="c" data-component="loose"><div class="m"></div><h3>Title</h3><div class="bar"></div></div>
  <div class="c ok" data-component="tight"><div class="m"></div><h3>Title</h3><div class="bar"></div></div>`);
  const aligned=await page.evaluate(collectSystemAudit,{base:4});
  const loose=aligned.perComponent.find(x=>x.component==='loose').alignment, tight=aligned.perComponent.find(x=>x.component==='tight').alignment;
  assert.ok(loose.anchors.find(a=>a.relation==='beside').topOffset>1);
  assert.ok(loose.nearMisses.some(m=>m.side==='left'&&Math.abs(m.off-4)<0.2));
  assert.ok(Math.abs(tight.anchors.find(a=>a.relation==='beside').topOffset)<=1);
  assert.equal(tight.anchors.find(a=>a.relation==='below').leftOffset,0);
  assert.equal(tight.nearMisses.length,0);
  assert.equal(tight.insets.left,16);
  assert.equal(audit.horizontalOverflow,false);
  // A sprite instance contributes its painted bounds, just like the inline glyph.
  await page.setContent(`<style>[data-component]{display:flex;gap:8px}</style>
    <div data-component="inline"><svg width="18" height="18" viewBox="0 0 18 18">
      <rect x="2" y="2" width="14" height="14"/></svg><span>Inbox</span></div>
    <div data-component="instance"><svg width="18" height="18" viewBox="0 0 18 18">
      <defs><rect id="glyph" width="14" height="14"/><use href="#glyph"/></defs>
      <use href="#glyph" x="2" y="2"/></svg><span>Inbox</span></div>`);
  const [inline,instance]=(await page.evaluate(collectSystemAudit)).perComponent;
  assert.equal(inline.alignment.insets.left,2);
  assert.deepEqual(instance.alignment,inline.alignment);
  await page.locator('defs').evaluate(defs=>defs.insertAdjacentHTML('afterend',
    '<g opacity="0"><use href="#glyph"/></g><rect visibility="hidden" width="18" height="18"/>'));
  assert.deepEqual((await page.evaluate(collectSystemAudit)).perComponent[1].alignment,inline.alignment);
  await page.setContent(`<style>body{font-family:Arial}</style>
    <span>Base</span><b style="font-weight:500">Tab</b>
    <span id="title" style="font-variation-settings:'wght' 520">Title</span>
    <span style="font-family:serif;font-weight:550">Other family</span>
    <span hidden style="font-weight:700">Hidden</span>`);
  const {weightChecks} = await page.evaluate(collectSystemAudit);
  assert.equal(weightChecks.length,1);
  assert.deepEqual(weightChecks[0].steps.map(s=>Number(s.value)),[400,500,520]);
  assert.deepEqual(weightChecks[0].steps[2].examples,['#title']);
  await page.locator('#title').evaluate(el=>el.style.fontVariationSettings='"wght" 600');
  assert.deepEqual((await page.evaluate(collectSystemAudit)).weightChecks,[]);
  // One scale: name the drifted value and the one it should join. A name above a role is not a wrapped label.
  await page.setContent(`<style>body{margin:0;font:14px/20px Arial}b,i,u{display:block;font-weight:400;font-style:normal;text-decoration:none}
    i{font-size:13.5px}u{font-size:20px}.box{width:200px;height:40px;margin:8px;background:#eee;border-radius:8px}.odd{border-radius:9px}.dot{width:10px;height:10px;border-radius:50%;background:#333}
    button{height:32px;border:0;font:inherit}.tall{height:35px}.row{display:flex;gap:8px;align-items:center}.who{height:auto}.who span{display:block}</style>
    <b>One</b><b>Two</b><b>Three</b><i>Close</i><u>Title</u>
    <div class="box"></div><div class="box"></div><div class="box odd"></div><div class="dot"></div>
    <div class="row"><button>Save</button><button class="tall">Share</button></div><button>Keep</button>
    <button class="who"><span>Ada Osei</span><span>Host</span></button>`);
  const drifted=await page.evaluate(collectSystemAudit,{base:2}), merge=kind=>drifted.scaleChecks.find(c=>c.kind===kind)?.merges.map(m=>[m.from,m.into]);
  assert.deepEqual(merge('text sizes'),[[13.5,14]]);
  assert.deepEqual(merge('corner radii'),[[9,8]]);
  assert.deepEqual(merge('control heights'),[[35,32]]);
  assert.deepEqual(drifted.unevenControls.map(u=>[u.a,u.aHeight,u.b,u.bHeight]),[['Save',32,'Share',35]]);
  assert.deepEqual(drifted.wrappedControls,[]);
  // The same page on one scale has nothing to say.
  await page.addStyleTag({content:'i{font-size:14px}.odd{border-radius:8px}.tall{height:32px}'});
  const steady=await page.evaluate(collectSystemAudit,{base:2});
  assert.deepEqual(steady.scaleChecks,[]);assert.deepEqual(steady.unevenControls,[]);
  // A product shown inside a page keeps its own sizes: each is read against itself, and drift inside it is still named.
  await page.setContent(`<style>body{margin:0;font:16px/24px Arial}h1{font-size:64px;line-height:72px}.frame{font-size:13px;line-height:20px}.frame b{font-size:14px}.frame i{font-size:14.5px}</style>
    <h1>Name</h1><p>One</p><p>Two</p><div class="frame"><span>Row</span><span>Row</span><b>Head</b><b>Head</b><i>Odd</i></div>`);
  const shown=await page.evaluate(collectSystemAudit,{base:2});
  assert.deepEqual(shown.scaleChecks.map(c=>[c.kind,c.values,c.merges.map(m=>[m.from,m.into])]),[['text sizes in the product',[13,14,14.5],[[14.5,14]]]]);
  // A title, a caption and prose can have separate optical sizes. A drifted
  // caption still compares to its peers, never to a more common body size.
  await page.setContent(`<style>
    body { font: 17px/1.4 serif } h2 { font-size:18px } figcaption { font-size:16px }
    .caption { font-size:16.75px } .other { font:18px sans-serif }
    nav { display:flex;gap:13px } aside { display:flex;flex-direction:column;gap:15px }
  </style>
  <h2>Title</h2><p>Prose</p><p>More</p><p class="other">Different typeface</p>
  <figcaption>First</figcaption><figcaption>Second</figcaption>
  <nav><a>Work</a><a>Index</a></nav><aside><a>New</a><a>Old</a></aside>`);
  const editorial=await page.evaluate(collectSystemAudit,{base:2});
  assert.deepEqual(editorial.scaleChecks,[]);
  assert.deepEqual(editorial.offGrid.filter(g=>g.property.endsWith('gap')).map(g=>[g.element,g.property]),[['nav','column-gap'],['aside','row-gap']]);
  await page.locator('figcaption').last().evaluate(el=>el.classList.add('caption'));
  await page.locator('figcaption').first().evaluate(el=>el.after(el.cloneNode(true)));
  const caption=await page.evaluate(collectSystemAudit,{base:2});
  assert.deepEqual(caption.scaleChecks.flatMap(c=>c.merges.map(m=>[m.from,m.into])),[[16.8,16]]);
  // Counters compare to other counters, even inside a button with a different label size.
  await page.setContent(`<style>button{font:14px Arial}.badge,[role=status]{font-size:13.5px}</style>
    <button>Inbox <span role="status" class="badge">14</span></button><button>Sent</button><button>Drafts</button>`);
  const counters=await page.evaluate(collectSystemAudit);
  assert.deepEqual(counters.fontSizes.map(s=>[s.value,s.count]),[['14px',3],['13.5px',1]]);
  assert.ok(!counters.scaleChecks.some(c=>c.kind==='text sizes'));
  await page.locator('button').nth(1).evaluate(el=>el.insertAdjacentHTML('beforeend','<span class="badge"><b>3</b></span>'));
  await page.locator('button').last().evaluate(el=>el.insertAdjacentHTML('beforeend','<span role="status" id="unread" style="font-size:13.8px">5</span>'));
  const counterDrift=(await page.evaluate(collectSystemAudit)).scaleChecks.find(c=>c.kind==='text sizes');
  assert.deepEqual(counterDrift.merges,[{from:13.8,into:13.5,count:1,example:'#unread'}]);
  // Each corner answers to the corner around it: a header flush with the top shares its two, a footer its own.
  await page.setContent(`<style>body{margin:0}.p{position:relative;width:300px;height:200px;margin:20px;border-radius:20px;background:#eee}.p div{position:absolute;left:0;right:0;height:60px;background:#ccc}
    .top{top:0;border-radius:20px 20px 0 0}.foot{bottom:0;border-radius:4px 4px 20px 20px}.bad .foot{border-radius:4px 4px 8px 8px}</style>
    <div class="p"><div class="top"></div><div class="foot"></div></div><div class="p bad"><div class="top"></div><div class="foot"></div></div>`);
  assert.deepEqual((await page.evaluate(collectSystemAudit,{base:2})).nestedRadius.map(n=>[n.parent,n.child,n.childRadius,n.expected]),[['div.p.bad','div.foot',8,20]]);
  console.log('system audit: ok');
} finally { await browser.close(); }

// A request-free document can hit network idle in the middle of parsing.
const dir = mkdtempSync(join(tmpdir(), 'seenry-parsing-'));
try {
  const file = join(dir, 'page.html'), json = join(dir, 'report.json');
  const chunk = '<script>{const until=performance.now()+100;while(performance.now()<until){}}</script>' + '<!--x-->'.repeat(400);
  writeFileSync(file, '<!doctype html><h1>Heading</h1>' + chunk.repeat(13) + '<p style="font:16px sans-serif">Later content</p>');
  execFileSync(process.execPath, ['skills/seenry/scripts/audit_page.mjs', file, '--widths', '320',
    '--json', json, '--playwright', process.argv[index + 1]], {timeout: 60000});
  const {system} = JSON.parse(readFileSync(json, 'utf8')).widths[320];
  assert.equal(system.totals.fontSizes, 2);
  assert.equal(system.totals.families, 2);
} finally { rmSync(dir, {recursive: true, force: true}); }
