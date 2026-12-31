import test from 'node:test';import assert from 'node:assert/strict';
import {checkTransitionContracts,checkRotationContracts} from '../skills/seenry/scripts/transition_evidence.mjs';
const frame=(width,top=100,scroll=0)=>({scroll:{x:0,y:scroll},targets:[{label:'action',matches:1,rect:{left:20,right:20+width,top,bottom:top+44,width,height:44}}]});
const report={status:'captured',targets:[{label:'action'}],frames:[frame(160.59375),frame(105.640625)]};
const contract={id:'keep-action-width',target:'action',property:'width',coordinates:'viewport',maxTravel:0.5};
test('measured copy-label width jump fails; retained target passes',()=>{
  assert.equal(checkTransitionContracts(report,[contract]).status,'failed');
  assert.equal(checkTransitionContracts(report,[contract]).checks[0].observedTravel,54.953125);
  assert.equal(checkTransitionContracts({...report,frames:[frame(161),frame(161)]},[contract]).status,'passed');
});
test('missing evidence is not a passing motion contract',()=>{
  assert.equal(checkTransitionContracts({...report,frames:[frame(161)]},[contract]).status,'unverified');
  assert.equal(checkTransitionContracts({...report,status:'incomplete',frames:[frame(161),frame(161)]},[contract]).status,'unverified');
  assert.equal(checkTransitionContracts({...report,frames:[frame(161),{targets:[]}]},[contract]).status,'unverified');
});
test('document and viewport positions answer different scrolling questions',()=>{
  const scrolled={...report,frames:[frame(161),frame(161,80,20)]};
  assert.equal(checkTransitionContracts(scrolled,[{...contract,property:'top'}]).status,'failed');
  assert.equal(checkTransitionContracts(scrolled,[{...contract,property:'top',coordinates:'document'}]).status,'passed');
});
test('undeclared targets and unbounded numeric thresholds are rejected',()=>{
  assert.throws(()=>checkTransitionContracts(report,[{...contract,target:'missing'}]),/observed targets/);
  assert.throws(()=>checkTransitionContracts(report,[{...contract,maxTravel:NaN}]),/maximum travel/);
});

const matrix=degrees=>{
  const radians=degrees*Math.PI/180;
  return 'matrix('+[Math.cos(radians),Math.sin(radians),-Math.sin(radians),Math.cos(radians),0,0].join(',')+')';
};
const rotationFrame=(angle,phase,atMs)=>({atMs,targets:[{label:'dial',matches:1,styles:{transform:matrix(angle)},attributes:{'data-turn':phase}}]});
const rotationReport=frames=>({status:'captured',targets:[{label:'dial'}],frames});
const clockwise={id:'forward',target:'dial',phase:{target:'dial',attribute:'data-turn',value:'forward'},direction:'clockwise',minDegrees:15,maxOppositeDegrees:1};
test('actual rotation crosses the angular seam with the expected direction',()=>{
  const report=rotationReport([rotationFrame(350,'forward',0),rotationFrame(0,'forward',16),rotationFrame(12,'forward',32),rotationFrame(18,'reverse',48)]);
  const result=checkRotationContracts(report,[clockwise]);
  assert.equal(result.status,'passed');
  assert.ok(Math.abs(result.checks[0].observedDegrees-22)<.001);
  assert.equal(result.checks[0].oppositeDegrees,0);
  assert.equal(checkRotationContracts(report,[{...clockwise,direction:'counterclockwise'}]).status,'failed');
});
test('interruption must leave observed angle before a distinct target, and change phase',()=>{
  const report=rotationReport([rotationFrame(0,'forward',0),rotationFrame(20,'forward',16),rotationFrame(65,'forward',32),rotationFrame(63,'reverse',48),rotationFrame(45,'reverse',64)]);
  const contract={...clockwise,interruptedBefore:{angleDegrees:90,minRemainingDegrees:10}};
  assert.equal(checkRotationContracts(report,[contract]).status,'passed');
  assert.equal(checkRotationContracts(report,[{...contract,interruptedBefore:{angleDegrees:65,minRemainingDegrees:1}}]).status,'failed');
  assert.equal(checkRotationContracts({...report,frames:report.frames.slice(0,3)},[contract]).status,'unverified');
});
test('stationary or single jump cannot pass a multi-frame direction contract',()=>{
  const stationary=rotationReport([rotationFrame(0,'forward',0),rotationFrame(0,'forward',16),rotationFrame(0,'forward',32)]);
  assert.equal(checkRotationContracts(stationary,[clockwise]).status,'failed');
  const jump=rotationReport([rotationFrame(0,'forward',0),rotationFrame(40,'forward',16),rotationFrame(40,'forward',32)]);
  assert.equal(checkRotationContracts(jump,[clockwise]).status,'failed');
  assert.equal(checkRotationContracts({...jump,frames:jump.frames.slice(0,2)},[clockwise]).status,'unverified');
});
test('missing, separated, reflected, 3D, and undersampled phase evidence is unchecked',()=>{
  const frames=[rotationFrame(0,'forward',0),rotationFrame(20,'forward',16),rotationFrame(40,'forward',32)];
  const altered=transform=>({...frames[1],targets:[{...frames[1].targets[0],styles:{transform}}]});
  for(const middle of [altered('matrix(-1,0,0,1,0,0)'),altered('matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)'),altered('matrix(1,0,.5,1,0,0)'),{...frames[1],targets:[]}])
    assert.equal(checkRotationContracts(rotationReport([frames[0],middle,frames[2]]),[clockwise]).status,'unverified');
  assert.equal(checkRotationContracts(rotationReport([frames[0],rotationFrame(12,'reverse',16),frames[2]]),[clockwise]).status,'unverified');
  assert.equal(checkRotationContracts(rotationReport([frames[0],rotationFrame(20,'forward',150),rotationFrame(40,'forward',166)]),[clockwise]).status,'unverified');
  assert.equal(checkRotationContracts(rotationReport([rotationFrame(0,'forward',0),rotationFrame(180,'forward',16),rotationFrame(200,'forward',32)]),[clockwise]).status,'unverified');
  assert.equal(checkRotationContracts({...rotationReport(frames),status:'incomplete'},[clockwise]).status,'unverified');
  assert.equal(checkRotationContracts({...rotationReport([rotationFrame(40,'forward',0),rotationFrame(20,'forward',16),rotationFrame(0,'forward',32)]),status:'incomplete'},[clockwise]).status,'failed');
});
test('rotation declarations validate bounded degrees, unique targets and marker',()=>{
  const report=rotationReport([rotationFrame(0,'forward',0)]);
  assert.throws(()=>checkRotationContracts(report,[{...clockwise,target:'missing'}]),/observed targets/);
  assert.throws(()=>checkRotationContracts(report,[{...clockwise,minDegrees:NaN}]),/bounded degrees/);
  assert.throws(()=>checkRotationContracts(report,[{...clockwise,interruptedBefore:{angleDegrees:360,minRemainingDegrees:2}}]),/target angle/);
  assert.throws(()=>checkRotationContracts(report,[clockwise,clockwise]),/unique IDs/);
});

test('declared SVG local matrix measures a presentation rotation without CSS transform',()=>{
  const frames=[0,20,40].map((angle,i)=>{
    const frame=rotationFrame(angle,'forward',i*16),target=frame.targets[0];
    target.svgLocalMatrix=matrix(angle).slice(7,-1).split(',').map(Number);
    target.styles.transform='none';
    return frame;
  });
  const report={...rotationReport(frames),targets:[{label:'dial',svgLocalMatrix:true}]};
  const svg={...clockwise,matrixSource:'svg-local'};
  assert.equal(checkRotationContracts(report,[svg]).status,'passed');
  assert.equal(checkRotationContracts(report,[clockwise]).status,'failed');
  assert.equal(checkRotationContracts(report,[{...svg,direction:'counterclockwise'}]).status,'failed');
  assert.equal(checkRotationContracts(rotationReport(frames),[svg]).status,'unverified');
  const missing={...frames[1],targets:[{...frames[1].targets[0],svgLocalMatrix:null}]};
  assert.equal(checkRotationContracts({...report,frames:[frames[0],missing,frames[2]]},[svg]).status,'unverified');
  assert.throws(()=>checkRotationContracts(report,[{...svg,matrixSource:'attribute-string'}]),/bounded degrees/);
  assert.throws(()=>checkRotationContracts(report,[{...svg,matrixSource:null}]),/bounded degrees/);
});
