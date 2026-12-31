import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';

const args=process.argv.slice(2),flag=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?flag('browser'):'chromium';
const tmp=await mkdtemp(join(tmpdir(),'seenry-asset-'));
const font=await readFile(resolve('skills/seenry/assets/base/fonts/Inter-latin-opsz.woff2'));
let retryFontRequests=0;
const server=createServer((req,res)=>{
  if(req.url==='/retry-failed.woff2'&&++retryFontRequests>1){res.writeHead(404);res.end('Missing');return;}
  if(req.url==='/fixture.woff2'||req.url==='/retry-failed.woff2'){
    res.setHeader('Content-Type','font/woff2');res.end(font);return;
  }
  const broken=req.url==='/broken';
  const fontPath=req.url==='/retry-failed'?'/retry-failed.woff2':'/fixture.woff2';
  res.setHeader('Content-Type','text/html');
  res.end(`<!doctype html><meta name="viewport" content="width=device-width">
    <style>@font-face{font-family:Inter;src:url('${fontPath}');font-weight:100 900;font-display:swap}
    body{font:1rem Inter,sans-serif}button{font:inherit;min-height:44px}</style>
    <button id="save">Choose 45 minutes</button><output id="result"></output>
    <script>const result=document.querySelector('output');
    result.textContent=localStorage.getItem('minutes')||'15';
    document.querySelector('button').onclick=()=>{result.textContent='45';
      if(!${broken}||[...document.fonts].some(f=>f.family==='Inter'&&f.status==='loaded'))localStorage.setItem('minutes','45')};</script>`);
});
const text=expected=>({selector:'#result',property:'text',expected});
try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  for(const variant of ['good','broken','unused','retry-failed']){
    const scenario=join(tmp,variant+'.json'),out=join(tmp,variant);
    await writeFile(scenario,JSON.stringify({viewports:[{name:'landscape',width:740,height:320,reduced:true}],traverse:false,
      fontRoles:['#save','#result'],assetFailureProbe:{path:variant==='unused'?'/unused.woff2':variant==='retry-failed'?'/retry-failed.woff2':'/fixture.woff2',enlarged:true},
      probe:{controls:['save'],cases:[{id:'save while fallback is visible',control:'save',before:[text('15')],
        actions:[{type:'tap',selector:'#save'}],after:[text('45')],afterReload:[text('45')]}]}}));
    const command=[resolve('skills/seenry/scripts/browser_evidence.mjs'),'--url','http://127.0.0.1:'+server.address().port+'/'+variant,
      '--out',out,'--scenario',scenario,'--playwright',flag('playwright'),'--browser',engine];
    await new Promise((done,reject)=>{
      const child=spawn(process.execPath,command,{stdio:['ignore','pipe','pipe']});let output='';
      child.stdout.on('data',v=>output+=v);child.stderr.on('data',v=>output+=v);
      child.on('error',reject);child.on('close',code=>code===0?done():reject(Error(output)));
    });
    const entry=JSON.parse(await readFile(join(out,'report.json'),'utf8')).results[0];
    assert.equal(entry.interactionProbe.status,'passed');
    const failure=entry.assetFailureInteractionProbe;
    assert.ok(failure,'Explicit asset failure needs a separate real replay');
    assert.equal(failure.status,variant==='good'?'passed':variant==='unused'?'unverified':'failed');
    assert.equal(failure.openingScale.actualSizePx,32);
    assert.equal(failure.assetFailure.blockedRequests>0,variant!=='unused');
    assert.equal(failure.assetFailure.successfulRetries>0,variant==='good'||variant==='broken');
    assert.equal(failure.assetFailure.failedRetries>0,variant==='retry-failed');
    assert.equal(failure.cases[0].reopened[0].actual,variant==='broken'?'15':'45');
    const beforeFace=failure.cases[0].beforeReload.fontRoles[0].faces[0].status,afterFace=failure.cases[0].fontRoles[0].faces[0].status;
    const unavailable=engine==='chromium'?['error']:['error','unloaded'];
    if(variant==='unused')assert.equal(beforeFace,'loaded');else assert.ok(unavailable.includes(beforeFace),beforeFace);
    if(variant==='retry-failed')assert.ok(unavailable.includes(afterFace),afterFace);else assert.equal(afterFace,'loaded');
    if(engine==='chromium'&&variant!=='unused'){
      assert.equal(failure.cases[0].beforeReload.fontRoles[0].platformFonts.some(f=>f.isCustomFont),false);
      assert.equal(failure.cases[0].fontRoles[0].platformFonts.some(f=>f.isCustomFont),variant!=='retry-failed');
    }
    for(const file of ['opening.png','before-reload-0.png','probe-0.png'])assert.ok((await stat(join(out,'landscape','asset-failure-probe',file))).size>0);
  }
  console.log('Local asset failure replay: actual fallback state, retry and retained result; missing attempted asset is unverified.',engine);
}finally{server.close();await rm(tmp,{recursive:true,force:true})}
