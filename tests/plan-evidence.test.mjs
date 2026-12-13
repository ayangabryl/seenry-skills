import test from 'node:test';
import assert from 'node:assert/strict';
import {checkArt,completeArt,resolveArt} from '../skills/seenry/scripts/art-direction.mjs';
test('valid page JSON is not evidence of a visual decision',()=>{
 const echo=JSON.stringify({kind:'product',steps:[{heading:'Desk clock'}]});
 const audit=checkArt(echo);
 assert.equal(audit.parsed,true);
 assert.equal(audit.complete,false);
 assert.equal(audit.missing.length,9);
 for(const raw of [echo,'broken',null,[],{layout:'axis or split',paper:'white;color:red',weight:'400'}]){
  const result=completeArt(raw,{}, {kind:'product',steps:[{image:{src:'/one.png'}}]});
  assert.deepEqual(result.modelFields,[]);
  assert.equal(result.plan.layout,'split');
  assert.ok(checkArt(result.plan).complete);
 }
});
test('preserve valid fields and keep explicit project settings ahead of suggestions',()=>{
 const direction={explicit:{pages:'dark'},implementation:{role:'dashboard'}};
 const result=completeArt('```json\n{"paper":"white","ink":"blue","scale":"massive"}\n```',direction,{kind:'app'});
 assert.deepEqual(result.modelFields,['paper','ink']);
 assert.equal(result.fallbackFields.length,7);
 assert.equal(result.plan.scale,'compact');
 assert.equal(resolveArt(result.plan,direction).paper,'#202122');
 assert.equal(resolveArt(result.plan,direction,{paper:'mist'}).paper,'#eef2f4');
 assert.deepEqual(completeArt(result.plan,direction).fallbackFields,[]);
});
test('recover only exact prompt labels and unquoted known keys, never guesses or arbitrary code',()=>{
 const raw='{\n voice: "book (Georgia)",\n layout: "axis (aligned edges)",\n ink: "red, green"\n}';
 assert.deepEqual(checkArt(raw).choices,{voice:'book',layout:'axis'});
 assert.deepEqual(checkArt('{\n ink: function(){return "red"}\n}').choices,{});
 assert.deepEqual(checkArt({voice:'book (unexpected)',layout:'axis centered'}).choices,{});
});

import {reviseArt} from '../skills/seenry/scripts/art-direction.mjs';
import {preserve,chooseMedium} from '../skills/seenry/scripts/design-guard.mjs';
test('limit proposed revisions to requested keys and refuse invalid changes',()=>{
 const plan={paper:'black',ink:'neutral',accent:'lime',voice:'grotesk',weight:500,scale:'poster',rhythm:'regular',emphasis:'title',layout:'axis'};
 const result=reviseArt(plan,{accent:'red',weight:700},['accent']);
 assert.deepEqual(result.plan,{...plan,accent:'red'});
 assert.deepEqual(result.ignored,['weight']);
 for(const keys of [[],['weight'],['__proto__'],['constructor'],['voice']])assert.throws(()=>reviseArt(plan,{accent:'blue',voice:'book'},keys));
 assert.throws(()=>reviseArt(plan,{accent:'red;'},['accent']));
 assert.equal(preserve({voice:'book'},{weight:600}).status,'conflict');
 assert.deepEqual(chooseMedium('listen',[]),{medium:'read',rejected:true});
 assert.deepEqual(chooseMedium('listen',['listen']),{medium:'listen',rejected:false});
 assert.throws(()=>chooseMedium('run',['/file']));
});

import {explicitEdit} from '../skills/seenry/scripts/design-guard.mjs';
test('only propose a literal preset for a single clear edit',()=>{
 assert.deepEqual(explicitEdit('Please set the accent colour to pink.'),{accent:'pink'});
 assert.deepEqual(explicitEdit('Use a 500 weight for the headline and leave everything else.'),{weight:500});
 assert.deepEqual(explicitEdit('Use a black background.'),{paper:'black'});
 for(const brief of ['Not a red accent','Use red or blue for the accent','Set the accent to red and change the weight','Use a black background on the footer','Make it elegant','Use 450 weight',null])assert.equal(explicitEdit(brief),null);
});

import {execFileSync} from 'node:child_process';
import {mkdtempSync,symlinkSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
test('run all three entry points through a linked agent skill',t=>{
 const root=mkdtempSync(join(tmpdir(),'seenry-revision-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const folder=join(root,'agent');
 symlinkSync(resolve('skills/seenry'),folder,process.platform==='win32'?'junction':'dir');
 const run=(script,...args)=>execFileSync(process.execPath,[join(folder,'scripts',script+'.mjs'),...args],{cwd:root,encoding:'utf8'});
 assert.match(run('art-direction'),/Choose typography/);
 writeFileSync(join(root,'input.json'),JSON.stringify({implementation:{markup:'<main></main>',foundationCSS:'main{}'}}));
 assert.ok(JSON.parse(run('compose','input.json')));
 writeFileSync(join(root,'path.json'),JSON.stringify({kind:'campaign',title:'Workshops',steps:[{heading:'June',body:'Register now',label:'Register',href:'/register'}]}));
 assert.equal(run('journey','path.json','--kind').trim(),'campaign');
});

import {adapt,heroCSS,contrast} from '../skills/seenry/scripts/adaptive.mjs';
import {intent} from '../skills/seenry/scripts/intent.mjs';
test('adaptive styling rejects drift and protects explicit choices',()=>{
 const base={paper:'#ffffff',ink:'#191919',button:'#2255aa',label:'#ffffff',weight:500};
 const result=adapt({base,locked:['ink'],proposal:{ink:'#222222',button:'red;}',label:'#000000',paper:'FAFAFA',weight:450}});
 assert.deepEqual(result.plan,{...base,weight:450,paper:'#FAFAFA'});
 assert.equal(result.mode,'repaired');
 assert.equal(result.source.ink,'locked');
 assert.equal(result.reasons.label,'outside direction');
 assert.equal(adapt({base,proposal:null}).mode,'baseline');
 assert.throws(()=>adapt({base:{...base,ink:'red'}}));
 assert.equal(contrast('#000000','#ffffff'),21);
 assert.match(heroCSS(result,{art:'left'}),/order:-1/);
 assert.throws(()=>heroCSS({...result,plan:{...base,weight:'1;}'}}));
 assert.equal(intent('Single music release campaign with one audio excerpt to play').journey,'campaign');
});
test('repair the smallest failing color subset and stop on conflicting baseline',()=>{
 const base={paper:'#ffffff',ink:'#757575',button:'#222222',label:'#ffffff',weight:500};
 const result=adapt({base,proposal:{...base,ink:'#808080',weight:510}});
 assert.equal(result.reasons.ink,'contrast');
 assert.equal(result.plan.weight,510);
 assert.equal(result.plan.ink,base.ink);
 assert.equal(adapt({base,proposal:base}).mode,'retained');
 const conflict=adapt({base:{...base,button:'#ffffff'}});
 assert.equal(conflict.status,'conflict');assert.throws(()=>heroCSS(conflict));
});
