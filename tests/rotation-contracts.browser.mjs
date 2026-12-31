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
  const broken=req.url.endsWith('broken'),svg=req.url.startsWith('/svg-');
  res.setHeader('Content-Type','text/html');
  if(svg){
    res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:20px;background:#eee9d6;color:#2b2a23;font:18px Arial}button{min-height:44px;padding:0 14px;font:inherit}svg{display:block;width:300px;max-width:100%;height:auto}</style>'+
      '<button id="forward">Clockwise</button> <button id="reverse">Reverse</button><svg id="canvas" viewBox="0 0 300 240"><g id="hidden" opacity="0" transform="translate(20 20) rotate(30)"><rect width="20" height="20"/></g><g transform="translate(150 120) rotate(25) scale(1.1 .8)"><g id="dial" data-turn="idle" transform="rotate(0)"><circle r="70" fill="#514d3b" stroke="#a4915d" stroke-width="3"/><rect x="-6" y="-61" width="12" height="24" fill="#f0d796"/></g></g></svg><script>'+
      'const dial=document.getElementById("dial");let angle=0,version=0;function turn(phase,target){dial.dataset.turn=phase;const token=++version,start=performance.now(),before=angle;function draw(now){if(token!==version)return;const t=Math.max(0,Math.min(1,(now-start)/650));angle=before+(target-before)*t;dial.setAttribute("transform","rotate("+angle+")");if(t<1)requestAnimationFrame(draw)}draw(start)}'+
      'document.getElementById("forward").onclick=()=>turn("forward",'+(broken?-270:270)+');document.getElementById("reverse").onclick=()=>turn("reverse",45);'+
      '</script>');
    return;
  }
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><style>'+
    'body{margin:20px;background:#eee9d6;color:#2b2a23;font:18px Arial}button{min-height:44px;padding:0 14px;font:inherit}'+
    '#dial{margin:24px auto;width:160px;height:160px;border-radius:50%;background:#514d3b;border:4px solid #a4915d;position:relative;transition:transform 650ms linear}'+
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
  for(const svg of [false,true])for(const broken of [true,false]){
    const name=(svg?'svg-':'')+(broken?'broken':'good'),out=join(tmp,name);
    const rotationContracts=svg?contracts.map(contract=>({...contract,matrixSource:'svg-local'})):contracts;
    const targets=[{label:'dial',selector:'#dial',attributes:['data-turn'],styles:['transform'],...(svg?{svgLocalMatrix:true}:{})}];
    if(svg)targets.push({label:'root',selector:'#canvas',svgLocalMatrix:true},{label:'hidden',selector:'#hidden',svgLocalMatrix:true});
    await writeFile(scenario,JSON.stringify({viewports:[{name:'narrow',width:390,height:844}],traverse:false,
      actions:[{type:'transition',targets,
        durationMs:1900,actions:[{type:'tap',selector:'#forward',atMs:0},{type:'tap',selector:'#reverse',atMs:400}],rotationContracts}]}));
    await new Promise((done,reject)=>{
      const child=spawn(process.execPath,[resolve('skills/seenry/scripts/browser_evidence.mjs'),'--url','http://127.0.0.1:'+server.address().port+'/'+name,
        '--out',out,'--scenario',scenario,'--playwright',opt('playwright'),'--browser',engine],{stdio:['ignore','pipe','pipe']});
      let log='';
      child.stdout.on('data',chunk=>log+=chunk);child.stderr.on('data',chunk=>log+=chunk);
      child.on('error',reject);child.on('close',code=>code===0?done():reject(Error(log)));
    });
    if(process.env.SEENRY_EVIDENCE_DIR)await cp(out,join(process.env.SEENRY_EVIDENCE_DIR,engine+'-'+name),{recursive:true});
    const report=JSON.parse(await readFile(join(out,'report.json'),'utf8'));
    const step=report.results[0].steps[0];
    assert.equal(step.executed,true,step.error);
    const trace=JSON.parse(await readFile(join(out,'narrow','transition-0.json'),'utf8'));
    assert.equal(trace.status,'captured');
    assert.equal(trace.rotationChecks.status,broken?'failed':'passed');
    assert.equal(step.rotationChecks.status,trace.rotationChecks.status);
    assert.equal(checkTransitionContracts(trace,[{id:'center',target:'dial',property:'centerX',coordinates:'document',maxTravel:1}]).status,'passed');
    if(svg){
      const observed=trace.frames[0].targets[0].svgLocalMatrix;
      assert.ok(observed&&observed.every((value,i)=>Math.abs(value-[1,0,0,1,0,0][i])<.005),'SVG parent transform is removed');
      assert.ok(trace.frames.every(frame=>frame.targets.slice(1).every(target=>target.svgLocalMatrix===null)),'Root and faded SVG are unavailable');
    }
    if(broken)assert.ok(trace.rotationChecks.checks[0].oppositeDegrees>15);
    else{
      assert.ok(trace.rotationChecks.checks.every(check=>check.movingSamples>=2));
      assert.ok(trace.rotationChecks.checks[0].minimumObservedRemainingDegrees>=20);
    }
  }
  console.log('Rotation contracts: real touch, stable center, wrong direction, sampled CSS/SVG interruption and reversal verified in '+engine);
}finally{server.close();await rm(tmp,{recursive:true,force:true})}
