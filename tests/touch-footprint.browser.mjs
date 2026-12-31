import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {loadPlaywright,openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {measureUrl} from '../skills/seenry/scripts/measure.mjs';
import {collectTouchEvidence} from '../skills/seenry/scripts/touch_evidence.mjs';

const args=process.argv.slice(2),flag=k=>args[args.indexOf('--'+k)+1];
const engine=args.includes('--browser')?flag('browser'):'chromium';
const pw=await loadPlaywright(args.includes('--playwright')?flag('playwright'):undefined);
const markup=kind=>`<!doctype html><meta name="viewport" content="width=device-width">
<style>
body{margin:0;min-height:1600px;font:16px system-ui}
.host{position:relative;margin:20px;width:280px;height:${kind==='clipped'?24:80}px;overflow:${kind==='clipped'?'hidden':'visible'}}
button{position:absolute;width:20px;height:20px;top:${kind==='clipped'?2:30}px;padding:0;border:0;background:#456;color:white}
button:before{content:'';position:absolute;inset:-12px}
#a{left:50px}#b{left:${kind==='overlap'?80:110}px}
label{display:flex;align-items:center;gap:8px;min-height:48px;width:160px}
#distant{top:1200px;left:30px}
</style><div class="host"><button id="a">A</button><button id="b">B</button></div>
<output>None</output><label><input type="checkbox" id="check"> Include detail</label>
<button id="distant">D</button>
<script>for(const el of document.querySelectorAll('button'))el.onclick=()=>document.querySelector('output').textContent=el.id</script>`;
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(markup(req.url.slice(1)))});
const b=await openBrowser(pw,engine);
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const p=await b.newPage({viewport:{width:390,height:640},hasTouch:true});
 for(const kind of ['good','overlap','clipped']){
  await p.goto(url+kind);
  const [a,bRole,label,distant]=await p.evaluate(collectTouchEvidence,['#a','#b','label','#distant']);
  assert.equal(a.status,kind==='good'?'pass':'fail',JSON.stringify(a));
  assert.equal(label.status,'pass');
  assert.equal(distant.status,'unchecked');
  if(kind==='good')assert.equal(bRole.status,'pass');
  if(kind==='clipped')assert.ok(a.hitHeightPx<44);
  if(kind==='overlap')assert.ok(a.hitWidthPx<44);
  // Tap at a real point inside A's claimed halo, where a neighboring
  // control can steal it. In the clipped case the point hits the page.
  const box=await p.locator('#a').boundingBox();
  await p.touchscreen.tap(box.x+box.width/2+(kind==='clipped'?0:20),box.y+box.height/2+(kind==='clipped'?20:0));
  const actual=await p.locator('output').textContent();
  if(kind==='clipped'&&engine==='webkit'){
    // WebKit can adjust nearby touch input to a small target even when
    // CSS hit testing shows the claimed halo is clipped.
    console.log('WebKit clipped-edge tap observed:',actual);
  }else assert.equal(actual,{good:'a',overlap:'b',clipped:'None'}[kind]);
  await p.locator('label').tap();
  assert.equal(await p.locator('#check').isChecked(),true);
  await p.locator('#distant').scrollIntoViewIfNeeded();
  const [reached]=await p.evaluate(collectTouchEvidence,['#distant']);
  assert.equal(reached.status,'pass');
  await p.locator('#distant').tap();
  assert.equal(await p.locator('output').textContent(),'distant');
 }
 // The shipped small controls previously credited halos that overlapped
 // neighboring actions. Reserve physical touch dimensions on coarse/narrow.
 const css=await readFile(new URL('../skills/seenry/assets/base/base.css',import.meta.url),'utf8');
 await p.setContent(`<style>${css}</style><div style="display:flex;gap:2px;padding:16px">
 <button class="btn" data-size="sm" data-icon id="left">A</button><button class="btn" data-size="sm" data-icon id="right">B</button></div>
 <div style="display:grid;justify-items:start;gap:2px;padding:16px"><div class="segmented" data-size="sm" role="group">
 <button id="option" aria-pressed="true">First choice</button><button id="second" aria-pressed="false">Second</button></div>
 <button class="btn" data-size="sm" id="below">Continue</button></div>`);
 const base=await p.evaluate(collectTouchEvidence,['#left','#right','#option','#below']);
 assert.ok(base.every(r=>r.status==='pass'),JSON.stringify(base));
 if(engine==='chromium'){
  const [good]=await measureUrl({browser:b,url:url+'good',widths:[390],screenshots:false});
  const [bad]=await measureUrl({browser:b,url:url+'overlap',widths:[390],screenshots:false});
  assert.ok(bad.mobile.touchTargetFailures>good.mobile.touchTargetFailures,JSON.stringify({good:good.mobile,bad:bad.mobile}));
  assert.ok(bad.mobile.touchTargetHitFailures>0);
  const [clipped]=await measureUrl({browser:b,url:url+'clipped',widths:[390],screenshots:false});
  assert.ok(clipped.mobile.touchTargetFailures>good.mobile.touchTargetFailures);
 }
 console.log('Touch footprint: actual halo, stolen neighbor, clipped target, label and distant control verified.');
}finally{await b.close();server.close()}
