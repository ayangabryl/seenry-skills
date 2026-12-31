import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp, readFile, writeFile, rm, stat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';

const args = process.argv.slice(2);
const flag = key => args[args.indexOf('--'+key)+1];
const playwright = flag('playwright');
if (!args.includes('--playwright')) throw Error('Pass --playwright module');
const engine = args.includes('--browser') ? flag('browser') : 'chromium';
const tmp = await mkdtemp(join(tmpdir(),'seenry-evidence-'));
const server = createServer((req,res)=>{
  if (req.url.startsWith('/export-')) {
    const content = req.url === '/export-good' ? 'synthetic,8\r\n' : 'synthetic,9\r\n';
    res.setHeader('Content-Type','text/html');
    res.end(`<html><button id="export" style="min-height:44px">Export</button><output>Ready</output><script>
    document.querySelector('button').onclick=()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([${JSON.stringify(content)}],{type:'text/csv'}));link.download='fixture.csv';link.click();document.querySelector('output').textContent='Ready'};
    </script></html>`);
    return;
  }
  const broken = req.url === '/broken';
  res.setHeader('Content-Type','text/html');
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <style>body{font:1rem system-ui}button{font:inherit;min-height:44px}#label{font-size:1.6rem;width:210px;overflow-wrap:anywhere}#caption{line-height:2.2}#accession{white-space:nowrap}</style>
    <button id="choose">Choose 45 minutes</button><button id="next">Next</button><output id="result"></output><h2 id="label">Ingredients</h2><svg id="map" viewBox="0 0 120 65" style="background:white;width:120px;height:65px;display:block"><circle id="ring" cx="60" cy="32" r="20" fill="none" stroke="#eee" stroke-width="3"/></svg><p id="caption" lang="ar" dir="rtl">رقم السجل: <bdi id="accession" dir="ltr">MI-042</bdi>.</p>
    <script>
    const result=document.querySelector('output');
    result.textContent=localStorage.getItem('minutes')||'15';
    const label=document.querySelector('#label');if(result.textContent==='45')label.style.width='360px';
    const accession=document.querySelector('#accession');function reverseOrder(){accession.style.direction='rtl';accession.style.unicodeBidi='bidi-override'}if(localStorage.order==='reversed')reverseOrder();
    const ring=document.querySelector('#ring');ring.setAttribute('stroke',result.textContent==='45'?'#222':'#eee');
    document.querySelector('button').onclick=()=>setTimeout(()=>{
      result.textContent='45';label.style.width='360px';ring.setAttribute('stroke','#222');
      if(!${broken})localStorage.setItem('minutes','45');else{localStorage.setItem('order','reversed');reverseOrder()}
    },90)
    </script>`);
});
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const scenario=join(tmp,'scenario.json');
  const result=expected=>({selector:'#result',property:'text',expected});
  await writeFile(scenario,JSON.stringify({
    viewports:[{name:'landscape',width:740,height:320,reduced:true}],
    enlargedText:true,enlargedProbe:true,traverse:false,textIntegrityRoles:[{selector:'#label',token:'Ingredients'},{selector:'#accession',token:'MI-042',visualOrder:'ltr'}],graphicContrastRoles:[{selector:'#ring',paint:'stroke',backing:'#map'}],fontRoles:['#choose','#result'],touchRoles:['#choose'],contrastRoles:['#choose','#result'],
    probe:{controls:['choose'],cases:[{
      id:'saved minutes',control:'choose',before:[result('15')],
      actions:[{type:'tap',selector:'#choose',check:[{selector:'html',property:'overflowX',expected:0}]},{type:'press',selector:'#choose',key:'Tab',check:[{selector:'#next',property:'focused',expected:true}]},{type:'key',key:'Shift+Tab',check:[{selector:'#choose',property:'focused',expected:true}]}],settle:{timeoutMs:1000,holdMs:100},
      after:[result('45')],afterReload:[result('45')]
    }]}
  }));
  for(const broken of [true,false]){
    const out=join(tmp,broken?'broken':'good');
    const program=resolve('skills/seenry/scripts/browser_evidence.mjs');
    const command=[program,'--url','http://127.0.0.1:'+server.address().port+(broken?'/broken':'/good'),
      '--out',out,'--scenario',scenario,'--playwright',playwright,'--browser',engine];
    await new Promise((done,reject)=>{
      const child=spawn(process.execPath,command,{stdio:['ignore','pipe','pipe']});
      let output='';
      child.stdout.on('data',chunk=>output+=chunk);
      child.stderr.on('data',chunk=>output+=chunk);
      child.on('error',reject);
      child.on('close',code=>code===0?done():reject(Error(output)));
    });
    const report=JSON.parse(await readFile(join(out,'report.json'),'utf8'));
    assert.equal(report.engine,engine);
    assert.equal(report.results.length,1);
    const entry=report.results[0];
    assert.equal(entry.name,'landscape');
    assert.equal(entry.measurements.width,740);
    assert.equal(entry.measurements.height,320);
    assert.equal(entry.measurements.enlargedTextCollisions.candidates.length,0);
    assert.equal(entry.measurements.fontRoles.length,2);
    assert.equal(entry.measurements.touchRoles[0].status,'pass');
    assert.equal(entry.measurements.contrastRoles[0].status,'pass');
    assert.equal(entry.measurements.textIntegrityRoles[0].status,'pass');
    assert.equal(entry.measurements.enlargedTextIntegrityRoles[0].status,'fail');
    assert.equal(entry.enlargedInteractionProbe.openingTextIntegrityRoles[0].status,'fail');
    assert.equal(entry.enlargedInteractionProbe.cases[0].textIntegrityRoles[0].status,broken?'fail':'pass');
    assert.equal(entry.interactionProbe.cases[0].textIntegrityRoles[0].status,'pass');
    assert.equal(entry.measurements.textIntegrityRoles[1].status,'pass');
    assert.equal(entry.measurements.enlargedTextIntegrityRoles[1].status,'pass');
    assert.equal(entry.interactionProbe.cases[0].textIntegrityRoles[1].status,broken?'fail':'pass');
    assert.equal(entry.enlargedInteractionProbe.cases[0].textIntegrityRoles[1].status,broken?'fail':'pass');
    assert.equal(entry.interactionProbe.cases[0].textIntegrityRoles[1].observedOrder,broken?'rtl':'ltr');
    assert.equal(entry.measurements.graphicContrastRoles[0].status,'fail');
    assert.equal(entry.interactionProbe.cases[0].graphicContrastRoles[0].status,broken?'fail':'pass');
    assert.equal(entry.enlargedInteractionProbe.openingGraphicContrastRoles[0].status,'fail');
    assert.equal(entry.enlargedInteractionProbe.cases[0].graphicContrastRoles[0].status,broken?'fail':'pass');
    assert.equal(entry.interactionProbe.cases[0].contrastRoles[1].status,'pass');
    assert.equal(entry.interactionProbe.cases[0].touchRoles[0].status,'pass');
    assert.equal(entry.measurements.fontRoles[0].status,engine==='chromium'?'observed':'declared-only');
    assert.equal(entry.interactionProbe.cases[0].fontRoles[1].status,engine==='chromium'?'observed':'declared-only');
    assert.equal(entry.interactionProbe.status,broken?'failed':'passed');
    assert.equal(entry.interactionProbe.observations.focusSequenceFailures,0);
    assert.equal(entry.interactionProbe.cases[0].actions[0].checks[0].actual,0);
    assert.equal(entry.interactionProbe.cases[0].actions[2].checks[0].actual,true);
    assert.equal(entry.interactionProbe.cases[0].reopened[0].actual,broken?'15':'45');
    assert.equal(entry.interactionProbe.cases[0].settle.status,'held');
    for(const file of ['opening.png','enlarged-text.png','probe-0.png'])assert.ok((await stat(join(out,'landscape',file))).size>0);
  }
  const downloadScenario={viewports:[{name:'short',width:740,height:320}],traverse:false,enlargedProbe:true,
    probe:{controls:['export'],cases:[{id:'export',control:'export',before:[{selector:'output',property:'text',expected:'Ready'}],
      actions:[{type:'tap',selector:'#export',download:{filename:'fixture.csv',text:'synthetic,8\r\n'}}],after:[{selector:'output',property:'text',expected:'Ready'}]}]}};
  await writeFile(scenario,JSON.stringify(downloadScenario));
  for(const good of [false,true]){
    const name=good?'export-good':'export-bad',out=join(tmp,name);
    const command=[resolve('skills/seenry/scripts/browser_evidence.mjs'),'--url','http://127.0.0.1:'+server.address().port+'/'+name,
      '--out',out,'--scenario',scenario,'--playwright',playwright,'--browser',engine];
    await new Promise((done,reject)=>{
      const child=spawn(process.execPath,command,{stdio:['ignore','pipe','pipe']});
      let output='';
      child.stdout.on('data',chunk=>output+=chunk);child.stderr.on('data',chunk=>output+=chunk);
      child.on('error',reject);child.on('close',code=>code===0?done():reject(Error(output)));
    });
    const report=JSON.parse(await readFile(join(out,'report.json'),'utf8'));
    for(const probe of [report.results[0].interactionProbe,report.results[0].enlargedInteractionProbe]){
      assert.equal(probe.status,good?'passed':'failed');
      const result=probe.cases[0].actions[0].download;
      assert.deepEqual(result,{status:'compared',bytes:13,filenameMatches:true,contentMatches:good,passed:good});
      assert.doesNotMatch(JSON.stringify(probe),/synthetic,[89]/);
    }
  }
  console.log('Durable evidence: landscape, doubled text, touch, asynchronous result and actual reload verified.');
}finally{
  server.close();
  await rm(tmp,{recursive:true,force:true});
}
