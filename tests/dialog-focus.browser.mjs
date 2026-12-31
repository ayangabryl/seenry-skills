import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {probeInteractions} from '../skills/seenry/scripts/interaction_probe.mjs';
import {outcomeStatus} from '../skills/seenry/scripts/measure.mjs';
import {applyRootEnlargement} from '../skills/seenry/scripts/enlarged_root.mjs';
const args=process.argv.slice(2),opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const pw=await import(pathToFileURL(opt('playwright')).href),browser=await pw[engine].launch();
const text=expected=>({selector:'#result',property:'text',expected}),focus=selector=>({selector,property:'focused',expected:true});
const server=createServer((req,res)=>{const broken=req.url.includes('broken');res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:16px;font:1rem/1.5 Arial;color:#44362a;background:#f5e7d0}button,input{min-height:44px;font:inherit;max-width:100%}dialog{max-width:85vw;max-height:85dvh;overflow:auto}</style><h1>Paint coverage</h1><button id="open">Coverage detail</button><dialog id="extra"><h2>Exact coverage</h2><p>One can covers 15000 cm².</p><button id="close">Close</button></dialog><label>Panel width <input id="width" value="150"></label><p id="result">150 cm</p><script>const dlg=document.querySelector('#extra'),open=document.querySelector('#open'),input=document.querySelector('#width');open.onclick=()=>dlg.showModal();function close(){if(${broken})input.addEventListener('input',()=>setTimeout(()=>open.focus({preventScroll:true}),100),{once:true});dlg.close();open.focus({preventScroll:true})}document.querySelector('#close').onclick=close;dlg.oncancel=e=>{e.preventDefault();close()};dlg.onclose=()=>{if(document.activeElement===document.body||dlg.contains(document.activeElement))open.focus({preventScroll:true})};input.oninput=()=>{document.querySelector('#result').textContent=input.value+' cm'}</script>`)});
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 for(const [width,height,doubled]of [[320,680,false],[740,390,true]])for(const broken of [false,true])for(const closeAction of [{type:'tap',selector:'#close'},{type:'key',key:'Escape'}]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});if(doubled)await page.addInitScript(applyRootEnlargement);await page.goto('http://127.0.0.1:'+server.address().port+'/'+(broken?'broken':'good'));
  const spec={controls:['edit'],cases:[{id:'edit',control:'edit',before:[text('150 cm')],actions:[{type:'tap',selector:'#open'},{...closeAction,check:[focus('#open')]},{type:'fill',selector:'#width',value:'151'}],settle:{timeoutMs:1500,holdMs:350},after:[text('151 cm'),focus('#width')]}]};
  const report=await probeInteractions(page,spec),c=report.cases[0];assert.equal(c.status,broken?'failed-result':'passed',JSON.stringify(c));assert.equal(c.settle.status,broken?'interrupted':'held',JSON.stringify(c));assert.ok(c.after[0].passed);assert.equal(c.after[1].passed,!broken);assert.equal(outcomeStatus(report),broken?'fail':'pass');await page.close();
 }
 console.log('Dialog focus: actual close and Escape, immediate next input, late focus theft rejected in '+engine);
}finally{server.close();await browser.close()}
