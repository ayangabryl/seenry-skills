import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {cp,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {checkTransitionContracts} from '../skills/seenry/scripts/transition_evidence.mjs';

const args=process.argv.slice(2);
const opt=key=>args[args.indexOf('--'+key)+1];
if(!args.includes('--playwright'))throw Error('Pass --playwright module');
const engine=args.includes('--browser')?opt('browser'):'chromium';
const tmp=await mkdtemp(join(tmpdir(),'seenry-rotation-'));
const server=createServer((req,res)=>{
  const broken=req.url==='/broken';
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>'+
    'body{margin:20px;background:#eee9d6;color:#2b2a23;font:18px Arial}button{min-height:44px;padding:0 14px;font:inherit}'+
    '#dial{margin:24px auto;width:160px;height:160px;border-radius:50%;background:#514d3b;border:4px solid #a4915d;position:relative;transition:transform 480ms linear}'+
    '#dial:before{content:"";position:absolute;background:#f0d796;width:12px;height:24px;left:74px;top:8px}'+
    '</style><button id="forward">Clockwise</button> <button id="reverse">Reverse</button><div id="dial" data-turn="idle"></div><script>'+
    'const dial=document.getElementById("dial");'+
    'document.getElementById("forward").onclick=()=>{dial.dataset.turn="forward";dial.style.transform="rotate('+(broken?-270:270)+'deg)"};'+
    'document.getElementById("reverse").onclick=()=>{dial.dataset.turn="reverse";dial.style.transform="rotate(45deg)"};'+
    '</script>');
});
try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const phase=value=>({target:'dial',attribute:'data-turn',value});
  const contracts=[
    {id:'forward',target:'dial',phase:phase('forward'),direction:'clockwise',minDegrees:15,maxOppositeDegrees:1,interruptedBefore:{angleDegrees:270,minRemainingDegrees:20}},
    {id:'reverse',target:'dial',phase:phase('reverse'),direction:'counterclockwise',minDegrees:15,maxOppositeDegrees:1}
  ];
  const scenario=join(tmp,'scenario.json');
  await writeFile(scenario,JSON.stringify({viewports:[{name:'narrow',width:390,height:844}],traverse:false,
    actions:[{type:'transition',targets:[{label:'dial',selector:'#dial',attributes:['data-turn'],styles:['transform']}],
      durationMs:1500,actions:[{type:'tap',selector:'#forward',atMs:0},{type:'tap',selector:'#reverse',atMs:280}],rotationContracts:contracts}]}));
  for(const broken of [true,false]){
    const name=broken?'broken':'good',out=join(tmp,name);
    await new Promise((done,reject)=>{
      const child=spawn(process.execPath,[resolve('skills/seenry/scripts/browser_evidence.mjs'),'--url','http://127.0.0.1:'+server.address().port+'/'+name,
        '--out',out,'--scenario',scenario,'--playwright',opt('playwright'),'--browser',engine],{stdio:['ignore','pipe','pipe']});
      let log='';
      child.stdout.on('data',chunk=>log+=chunk);child.stderr.on('data',chunk=>log+=chunk);
      child.on('error',reject);child.on('close',code=>code===0?done():reject(Error(log)));
    });
    const report=JSON.parse(await readFile(join(out,'report.json'),'utf8'));
    const step=report.results[0].steps[0];
    assert.equal(step.executed,true,step.error);
    const trace=JSON.parse(await readFile(join(out,'narrow','transition-0.json'),'utf8'));
    assert.equal(trace.status,'captured');
    assert.equal(trace.rotationChecks.status,broken?'failed':'passed');
    assert.equal(step.rotationChecks.status,trace.rotationChecks.status);
    assert.equal(checkTransitionContracts(trace,[{id:'center',target:'dial',property:'centerX',coordinates:'document',maxTravel:1}]).status,'passed');
    if(broken)assert.ok(trace.rotationChecks.checks[0].oppositeDegrees>15);
    else{
      assert.ok(trace.rotationChecks.checks.every(check=>check.movingSamples>=2));
      assert.ok(trace.rotationChecks.checks[0].minimumObservedRemainingDegrees>=20);
    }
    if(process.env.SEENRY_EVIDENCE_DIR)await cp(out,join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+name),{recursive:true});
  }
  console.log('Rotation contracts: real touch, stable center, wrong direction, sampled interruption and reversal verified in '+engine);
}finally{server.close();await rm(tmp,{recursive:true,force:true})}
