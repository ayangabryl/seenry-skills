import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';

const args=process.argv.slice(2),flag=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?flag('browser'):'chromium';
const tmp=await mkdtemp(join(tmpdir(),'seenry-enlarged-'));
const server=createServer((req,res)=>{
 const bad=req.url==='/broken',lost=req.url==='/lost';
 res.setHeader('Content-Type','text/html');
 res.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
 <style>html{font-size:16px}body{margin:12px}button{min-height:44px}#panel{width:240px;overflow:auto;border:1px solid}#choice{width:${bad?'10rem':'100%'}}</style>
 <button id="open">Open decision</button><output id="result"></output>
 <section id="panel" role="dialog" hidden><div id="choice">Choice A</div><button id="save">Save</button></section>
 <script>result.textContent=localStorage.getItem('decision')||'Waiting';
 document.querySelector('#open').onclick=()=>{panel.hidden=false;if(${lost})document.documentElement.style.setProperty('font-size','16px','important')};
 save.onclick=()=>{localStorage.setItem('decision','Ready');result.textContent='Ready';panel.hidden=true};
 </script>`);
});
const text=expected=>({selector:'#result',property:'text',expected});
const visible=expected=>({selector:'#panel',property:'visible',expected});
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const scenario=join(tmp,'scenario.json');
 await writeFile(scenario,JSON.stringify({viewports:[{name:'landscape',width:740,height:320,reduced:true}],traverse:false,enlargedText:true,enlargedProbe:true,probe:{
  controls:['open','save'],cases:[
   {id:'open decision',control:'open',before:[text('Waiting'),visible(false)],actions:[{type:'tap',selector:'#open',check:[{selector:'#panel',property:'overflowX',expected:0}]}],after:[visible(true)]},
   {id:'save decision',control:'save',before:[visible(true)],actions:[{type:'tap',selector:'#save'}],after:[text('Ready'),visible(false)],afterReload:[text('Ready')]}
  ]
 }}));
 for(const name of ['good','broken','lost']){
  const out=join(tmp,name),command=[resolve('skills/seenry/scripts/browser_evidence.mjs'),'--url','http://127.0.0.1:'+server.address().port+'/'+name,'--out',out,'--scenario',scenario,'--playwright',flag('playwright'),'--browser',engine];
  await new Promise((done,reject)=>{
   const child=spawn(process.execPath,command,{stdio:['ignore','pipe','pipe']});let output='';
   child.stdout.on('data',v=>output+=v);child.stderr.on('data',v=>output+=v);
   child.on('error',reject);child.on('close',code=>code===0?done():reject(Error(output)));
  });
  const entry=JSON.parse(await readFile(join(out,'report.json'),'utf8')).results[0];
  assert.equal(entry.interactionProbe.status,'passed');
  const enlarged=entry.enlargedInteractionProbe;
  assert.equal(enlarged.status,name==='good'?'passed':name==='broken'?'failed':'unverified');
  assert.equal(enlarged.openingScale.actualSizePx,32);
  assert.equal(enlarged.cases[0].actions[0].checks[0].actual,name==='broken'?80:0);
  assert.equal(enlarged.cases[0].enlargedScale.actualSizePx,name==='lost'?16:32);
  assert.equal(enlarged.cases[1].reopened[0].actual,'Ready');
  assert.equal(enlarged.cases[1].enlargedScale.actualSizePx,32);
  for(const file of ['opening.png','probe-0.png','probe-1.png'])assert.ok((await stat(join(out,'landscape','enlarged-probe',file))).size>0);
 }
 console.log('Fresh enlarged probe: actual 740×320 route, clipped opened panel, scale loss, isolated storage and scaled reload',engine);
}finally{server.close();await rm(tmp,{recursive:true,force:true})}
