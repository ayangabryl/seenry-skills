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
