import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {loadPlaywright,openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {collectFontEvidence} from '../skills/seenry/scripts/font_evidence.mjs';
const args=process.argv.slice(2), flag=k=>args[args.indexOf('--'+k)+1];
const engine=args.includes('--browser')?flag('browser'):'chromium';
const pw=await loadPlaywright(args.includes('--playwright')?flag('playwright'):undefined);
const font=await readFile(new URL('../skills/seenry-canvas/assets/fonts/Inter-latin-opsz.woff2',import.meta.url));
const server=createServer((req,res)=>{
  if(req.url==='/inter.woff2'){res.setHeader('Content-Type','font/woff2');res.end(font);return}
  if(req.url==='/missing.woff2'){res.statusCode=404;res.end('Missing');return}
  const broken=req.url==='/broken';
  res.setHeader('Content-Type','text/html');
  res.end(`<!doctype html><style>
    @font-face{font-family:Trial;src:url(/inter.woff2);font-display:swap;${broken?'unicode-range:U+0041;':''}}
    @font-face{font-family:Missing;src:url(/missing.woff2);font-display:swap}
    body{font-size:24px}#warm,#role{font-family:Trial,serif}#missing{font-family:Missing,serif}
  </style><p id="warm">AAA</p><p id="role">ZZZ</p><p id="missing">Local asset absent</p><p hidden id="hidden">Hidden</p>`);
});
const b=await openBrowser(pw,engine);
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 const page=await b.newPage();
 for(const broken of [true,false]){
  await page.goto(url+(broken?'/broken':'/good'));
  await page.evaluate(()=>document.fonts.ready);
  const [role,missing,hidden,unknown]=await collectFontEvidence(page,['#role','#missing','#hidden','#unknown']);
  assert.equal(role.family,'Trial');
  assert.equal(role.faces[0].status,'loaded');
  assert.equal(missing.family,'Missing');
  assert.equal(missing.faces[0].status,'error');
  assert.equal(hidden.status,'unchecked');assert.equal(unknown.status,'unchecked');
  if(engine==='chromium'){
   assert.equal(role.status,'observed');
   assert.equal(role.platformFonts.some(f=>f.isCustomFont&&f.glyphCount>0),!broken);
   assert.ok(missing.platformFonts.every(f=>!f.isCustomFont));
  }else{
   assert.equal(role.status,'declared-only');assert.equal(role.platformFonts,null);
  }
  assert.doesNotMatch(JSON.stringify([role,missing]),/ZZZ|Local asset absent/);
 }
 await assert.rejects(()=>collectFontEvidence(page,['#role','#role']),TypeError);
 console.log('Font evidence: loaded but unused face, actual custom glyphs, missing local resource and explicit engine limits.');
}finally{await b.close();server.close()}
