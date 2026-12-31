/** Sample actual rendered state around host-owned actions. No product styles are changed. */
export async function captureTransition(page,{targets,durationMs=700,actions=[]}={}){
  if(!Array.isArray(targets)||!targets.length||targets.length>12)throw Error('Supply one to 12 observed targets');
  if(!Number.isFinite(durationMs)||durationMs<100||durationMs>5000)throw Error('Use 100–5000ms capture duration');
  const names=new Set();
  for(const t of targets){
    if(!t||typeof t.label!=='string'||!t.label||names.has(t.label)||typeof t.selector!=='string'||!t.selector)throw Error('Targets need unique labels and selectors');
    names.add(t.label);
    if(t.svgLocalMatrix!==undefined&&typeof t.svgLocalMatrix!=='boolean')throw Error('svgLocalMatrix must be a boolean');
    for(const key of['attributes','styles'])if(t[key]!==undefined&&(!Array.isArray(t[key])||t[key].length>8||t[key].some(x=>typeof x!=='string'||!x)))throw Error('Target fields must be bounded string lists');
  }
  if(!Array.isArray(actions)||actions.length>12||actions.some(a=>!Number.isFinite(a.atMs)||a.atMs<0||a.atMs>=durationMs||typeof a.run!=='function'))throw Error('Actions need an in-range atMs and a host callback');
  if(actions.some((a,i)=>i&&a.atMs<actions[i-1].atMs))throw Error('Actions must be in time order');
  const key='__seenry_probe_'+Date.now()+'_'+Math.random().toString(36).slice(2),performed=[];
  await page.evaluate(({key,targets,durationMs})=>{
    const started=performance.now(),state={frames:[],done:false,raf:null,timer:null,started};
    // CSSOM can report transform:none for a rendered SVG presentation
    // transform. Both screen matrices share a coordinate space; removing the
    // parent's matrix leaves the observed local SVG transform.
    const svgLocalMatrix=(element,rect)=>{
      if(element.namespaceURI!=='http://www.w3.org/2000/svg'||
         typeof element.getScreenCTM!=='function'||typeof element.parentElement?.getScreenCTM!=='function'||
         (!rect.width&&!rect.height)||getComputedStyle(element).visibility!=='visible')return null;
      for(let parent=element;parent;parent=parent.parentElement){
        const style=getComputedStyle(parent);
        if(style.display==='none'||Number(style.opacity)===0||style.contentVisibility==='hidden')return null;
        if(parent.matches('dialog:modal, :popover-open'))break;
      }
      try{
        const child=element.getScreenCTM(),parent=element.parentElement.getScreenCTM();
        if(!child||!parent||child.is2D===false||parent.is2D===false)return null;
        const local=parent.inverse().multiply(child);
        const values=[local.a,local.b,local.c,local.d,local.e,local.f];
        return local.is2D!==false&&values.every(Number.isFinite)?values:null;
      }catch{return null}
    };
    const sample=()=>({atMs:performance.now()-started,scroll:{x:scrollX,y:scrollY},targets:targets.map(t=>{
      const elements=document.querySelectorAll(t.selector);if(elements.length!==1)return{label:t.label,matches:elements.length};
      const e=elements[0],r=e.getBoundingClientRect(),css=getComputedStyle(e);
      const attributes=Object.fromEntries((t.attributes||[]).map(k=>{const value=e.getAttribute(k);return[k,value===null?null:value.slice(0,3000)]}));
      return{label:t.label,matches:1,rect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height},text:e.textContent.trim().slice(0,160),attributes,...(t.svgLocalMatrix?{svgLocalMatrix:svgLocalMatrix(e,r)}:{}),styles:Object.fromEntries((t.styles||['opacity','transform','background-color','color','border-color','box-shadow']).map(k=>[k,css.getPropertyValue(k)]))};
    })});
    const finish=()=>{if(state.done)return;state.frames.push(sample());state.done=true;cancelAnimationFrame(state.raf);clearTimeout(state.timer)};
    const tick=()=>{if(state.done)return;if(performance.now()-started>=durationMs){finish();return}state.frames.push(sample());state.raf=requestAnimationFrame(tick)};
    state.frames.push(sample());state.raf=requestAnimationFrame(tick);state.timer=setTimeout(finish,durationMs+150);state.stop=finish;window[key]=state;
  },{key,targets,durationMs});
  const nodeStarted=Date.now();let result;
  try{
    for(const action of actions){
      await page.waitForTimeout(Math.max(0,action.atMs-(Date.now()-nodeStarted)));
      const atMs=await page.evaluate(key=>performance.now()-window[key].started,key);
      try{await action.run(page);const completedAtMs=await page.evaluate(key=>performance.now()-window[key].started,key);performed.push({requestedAtMs:action.atMs,observedAtMs:atMs,completedAtMs,executed:true})}
      catch(error){performed.push({requestedAtMs:action.atMs,observedAtMs:atMs,executed:false,error:String(error)});break}
    }
    await page.waitForFunction(key=>window[key]?.done,key,{timeout:durationMs+2000});
    result=await page.evaluate(key=>({frames:window[key].frames}),key);
  }finally{
    await page.evaluate(key=>{window[key]?.stop?.();delete window[key]},key).catch(()=>{});
  }
  const report={schema:1,durationMs,targets,actions:performed,frames:result.frames,
    status:performed.some(a=>!a.executed||a.observedAtMs>durationMs||a.completedAtMs>durationMs)?'incomplete':'captured',
    limits:['Actual finite browser samples; no normal-speed human judgment or field-performance certification.','Executed actions are not proof of correct business results.','A missing/ambiguous target is recorded, not inferred to be stable.','The helper changes no product styles; only the supplied actions alter product state.','Only requested properties and attributes are sampled. No observed change does not establish that all animation is absent.','Attribute strings above 3000 characters are truncated.']};
  report.summary=summarizeTransition(report);return report;
}
export function summarizeTransition(report){
  return report.targets.map(t=>{
    const values=report.frames.map(f=>f.targets.find(x=>x.label===t.label)),present=values.filter(v=>v?.matches===1);
    const travel={};for(const edge of['left','top','right','bottom','width','height']){const numbers=present.map(v=>v.rect[edge]);travel[edge]=numbers.length?Math.max(...numbers)-Math.min(...numbers):null}
    const centerTravel={};for(const [axis,start,end] of[['x','left','right'],['y','top','bottom']]){const numbers=present.map(v=>(v.rect[start]+v.rect[end])/2);centerTravel[axis]=numbers.length?Math.max(...numbers)-Math.min(...numbers):null}
    const changedFields=field=>[...new Set(present.flatMap(v=>Object.keys(v[field])))].filter(k=>new Set(present.map(v=>v[field][k])).size>1);
    return{label:t.label,presentSamples:present.length,missingOrAmbiguousSamples:values.length-present.length,edgeTravel:travel,centerTravel,textChanged:new Set(present.map(v=>v.text)).size>1,changedAttributes:changedFields('attributes'),changedStyles:changedFields('styles')};
  });
}

/** Check only geometry promises explicitly chosen for this transition. */
export function checkTransitionContracts(report, contracts){
  const properties=new Set(['left','right','top','bottom','width','height','centerX','centerY']);
  if(!report||!Array.isArray(report.frames)||!Array.isArray(report.targets)||!Array.isArray(contracts)||!contracts.length||contracts.length>24)throw new TypeError('Supply a transition report and 1–24 explicit geometry contracts');
  const ids=new Set(),labels=new Set(report.targets.map(t=>t.label));
  for(const c of contracts){
    if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||!labels.has(c.target)||!properties.has(c.property)||!['viewport','document'].includes(c.coordinates)||!Number.isFinite(c.maxTravel)||c.maxTravel<0)throw new TypeError('Use unique contract IDs, observed targets, a geometry property, coordinate space and nonnegative maximum travel');
    ids.add(c.id);
  }
  const checks=contracts.map(c=>{
    const values=report.frames.map(frame=>{
      const t=frame.targets?.find(x=>x.label===c.target);if(t?.matches!==1||!t.rect)return null;
      let value=c.property==='centerX'?(t.rect.left+t.rect.right)/2:c.property==='centerY'?(t.rect.top+t.rect.bottom)/2:t.rect[c.property];
      if(c.coordinates==='document'&&!['width','height'].includes(c.property)){
        const axis=['left','right','centerX'].includes(c.property)?'x':'y';
        if(!Number.isFinite(frame.scroll?.[axis]))return null;
        value+=frame.scroll[axis];
      }
      return Number.isFinite(value)?value:null;
    });
    const valid=values.filter(x=>x!==null),travel=valid.length>1?Math.max(...valid)-Math.min(...valid):null;
    const complete=report.status==='captured'&&valid.length===values.length&&valid.length>=2;
    // An observed excess stays a failure even if later samples are missing.
    return {...c,observedTravel:travel,samples:valid.length,missingSamples:values.length-valid.length,
      result:travel!==null&&travel>c.maxTravel?'failed':complete?'passed':'unverified'};
  });
  return {status:checks.some(c=>c.result==='failed')?'failed':checks.every(c=>c.result==='passed')?'passed':'unverified',checks,
    limits:['These are task-authored geometry promises, not default rules for every animation.',
      'A rotating element may change its bounding edges while keeping its center fixed; choose the intended property.',
      'Document coordinates compensate root scrolling only. Fixed, sticky and nested scrolling need an appropriate declared coordinate space.',
      'Finite samples can miss changes between frames. Passing geometry does not establish perceptual smoothness, task correctness or visual acceptance.']};
}

// A CSS 2D matrix exposes the direction of its first basis vector. Reject
// reflection, skew and perspective, where an angle alone is misleading.
function planarRotationDegrees(values) {
  if(!Array.isArray(values)||values.length!==6||!values.every(Number.isFinite))return null;
  const [a,b,c,d]=values,sx=Math.hypot(a,b),sy=Math.hypot(c,d);
  if(sx<1e-6||sy<1e-6||a*d-b*c<=0||Math.abs((a*c+b*d)/(sx*sy))>.005)return null;
  return (Math.atan2(b,a)*180/Math.PI+360)%360;
}
function rotationDegrees(transform) {
  if(transform==='none')return 0;
  const match=typeof transform==='string'&&/^matrix\(([^)]+)\)$/.exec(transform);
  if(!match)return null;
  const fields=match[1].split(',').map(value=>value.trim());
  if(fields.length!==6||fields.some(value=>!value||!Number.isFinite(Number(value))))return null;
  return planarRotationDegrees(fields.map(Number));
}

const angleDelta=(first,second)=>((second-first+540)%360)-180;

/** Check sampled planar rotation within an explicitly marked, contiguous phase. */
export function checkRotationContracts(report,contracts) {
  if(!report||!Array.isArray(report.frames)||!Array.isArray(report.targets)||
      !Array.isArray(contracts)||!contracts.length||contracts.length>24)
    throw new TypeError('Supply a transition report and 1–24 explicit rotation contracts');
  const labels=new Set(report.targets.map(target=>target.label)),ids=new Set();
  const bounded=(value,max)=>Number.isFinite(value)&&value>=0&&value<=max;
  const targetAt=(frame,label)=>frame.targets?.find(target=>target.label===label);
  const checks=contracts.map(contract=>{
    const phase=contract?.phase,interrupt=contract?.interruptedBefore,source=contract?.matrixSource===undefined?'css':contract.matrixSource;
    if(!contract||typeof contract.id!=='string'||!contract.id||ids.has(contract.id)||
       !labels.has(contract.target)||!phase||!labels.has(phase.target)||
       typeof phase.attribute!=='string'||!phase.attribute||typeof phase.value!=='string'||
       !['clockwise','counterclockwise'].includes(contract.direction)||!['css','svg-local'].includes(source)||
       !bounded(contract.minDegrees,3600)||contract.minDegrees===0||
       !bounded(contract.maxOppositeDegrees,180))
      throw new TypeError('Rotation needs unique IDs, observed targets, an exact phase marker, a direction and bounded degrees');
    if(interrupt!==undefined&&(!interrupt||!bounded(interrupt.angleDegrees,360)||interrupt.angleDegrees===360||
       !bounded(interrupt.minRemainingDegrees,180)||interrupt.minRemainingDegrees===0))
      throw new TypeError('Interrupted rotation needs a target angle in [0,360) and positive remaining degrees');
    ids.add(contract.id);
    const markers=report.frames.map(frame=>{
      const target=targetAt(frame,phase.target);
      return target?.matches===1&&Object.hasOwn(target.attributes||{},phase.attribute)?
        target.attributes[phase.attribute]:undefined;
    });
    const indices=markers.flatMap((value,index)=>value===phase.value?[index]:[]);
    const empty=reason=>({...contract,matrixSource:source,result:'unverified',reason,samples:0});
    if(source==='svg-local'&&!report.targets.some(target=>target.label===contract.target&&target.svgLocalMatrix===true))return empty('SVG local matrix capture was not requested');
    if(!indices.length)return empty('Requested phase was not observed');
    const first=indices[0],last=indices.at(-1);
    if(indices.length!==last-first+1)return empty('Requested phase is not one contiguous run');
    const angles=indices.map(index=>{
      const target=targetAt(report.frames[index],contract.target);
      if(target?.matches!==1)return null;
      return source==='svg-local'?planarRotationDegrees(target.svgLocalMatrix):rotationDegrees(target.styles?.transform);
    });
    let requested=0,opposite=0,movingSamples=0,ambiguousIntervals=0;
    const sign=contract.direction==='clockwise'?1:-1;
    for(let index=1;index<angles.length;index++){
      const a=angles[index-1],b=angles[index];
      const gap=report.frames[indices[index]].atMs-report.frames[indices[index-1]].atMs;
      if(a===null||b===null||!Number.isFinite(gap)||gap<=0||gap>100){ambiguousIntervals++;continue}
      const delta=angleDelta(a,b);
      if(Math.abs(delta)>=179.9){ambiguousIntervals++;continue}
      // Ignore matrix serialization noise around a stationary angle.
      if(Math.abs(delta)<=.1)continue;
      movingSamples++;
      if(delta*sign>0)requested+=Math.abs(delta);
      else opposite+=Math.abs(delta);
    }
    const valid=angles.filter(value=>value!==null);
    const remaining=interrupt&&valid.length?Math.min(...valid.map(angle=>Math.abs(angleDelta(angle,interrupt.angleDegrees)))):undefined;
    const phaseEnded=last+1<markers.length&&markers[last+1]!==undefined&&markers[last+1]!==phase.value;
    const complete=report.status==='captured'&&markers.every(value=>value!==undefined)&&
      valid.length===angles.length&&valid.length>=3&&ambiguousIntervals===0&&(!interrupt||phaseEnded);
    const failed=opposite>contract.maxOppositeDegrees||
      (interrupt&&remaining!==undefined&&remaining<interrupt.minRemainingDegrees)||
      (complete&&(requested<contract.minDegrees||movingSamples<2));
    return {...contract,matrixSource:source,result:failed?'failed':complete?'passed':'unverified',
      samples:valid.length,missingSamples:angles.length-valid.length,ambiguousIntervals,movingSamples,
      observedDegrees:requested,oppositeDegrees:opposite,firstAngle:valid[0]??null,lastAngle:valid.at(-1)??null,
      ...(interrupt?{phaseEnded,minimumObservedRemainingDegrees:remaining??null}:{})};
  });
  return {status:checks.some(check=>check.result==='failed')?'failed':checks.every(check=>check.result==='passed')?'passed':'unverified',checks,
    limits:[
      'Only explicit contiguous phase markers and actual sampled CSS or declared SVG local 2D matrices are checked.',
      'Signed movement follows each shortest sampled angular interval; full turns between samples, 3D, reflection, skew, arbitrary parent motion and physical motion are not certified.',
      'An interruption checks remaining angle in observed phase frames before the marker changes. A gap between frames can miss reaching an endpoint.',
      'Instant or reduced-motion controls require separate endpoint evidence. Rotation direction does not establish task correctness or visual quality.'
    ]};
}
