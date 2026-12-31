// Trusted, project-authored scenarios. No page-supplied code or aesthetic scoring.
import {collectTextCollisions} from './text_collisions.mjs';
import {observeInteraction} from './interaction_layout.mjs';
import {observeStability, recordStability, setupScroll, validateStability} from './interaction_stability.mjs';
import {validateRasterSamples,observeRasterSamples,sameRasterSampleValue} from './raster_samples.mjs';

class ProbeUnavailable extends Error {}
class ProbeClip extends Error {
  constructor(clips) {
    super('The rendered mark is behind a non-user-scrollable clipping boundary');
    this.clips = clips;
  }
}

const maxDownloadBytes = 64 * 1024;
const properties=new Set(['text','value','attribute','count','visible','checked','enabled','focused','focusWithin','fontFamily','overflowX','textCollisions','attributeSequence','svgPolygonArea','svgPolygonJoint','svgRectBounds','svgRectStrip','svgRectClearance','svgPathBounds','svgPathChord','svgLineDirection','svgLineEndpoints','svgTextBounds','svgTextSeparated','svgTextStrip','svgPathProximity','svgPathWithinFill','svgCircleClearance','textRangeAdvance','textWhitespace','svgCircleGrid','svgCircleRing','trackMarkPosition','trackSegmentPartition','rasterColorSamples','labelMarkSeparated']);
function string(value,label){if(typeof value!=='string'||!value.trim())throw new TypeError(`${label} needs a nonempty string`);}
function actions(list, setup = false) {
  if (!Array.isArray(list) || list.length > 12) throw new TypeError('Use at most 12 actions per sequence');
  for (const a of list) {
    if (a?.download !== undefined) {
      const d = a.download;
      if (setup || !['click','tap'].includes(a.type) || !d || Object.keys(d).some(k=>!['filename','text'].includes(k)) || typeof d.filename !== 'string' || !d.filename.trim() || d.filename.length > 255 || /[\\/]/.test(d.filename) || typeof d.text !== 'string' || Buffer.byteLength(d.text) > maxDownloadBytes) {
        throw new TypeError('Download verification needs a click or tap, exact filename and UTF-8 text up to 64 KiB');
      }
    }
    if (a?.at !== undefined && !['tap','cancelTap'].includes(a.type)) throw new TypeError('Use at only with tap or cancelTap');
    if (a?.check !== undefined) {
      if (setup) throw new TypeError('Put action checks on the exercised sequence');
      assertions(a.check);
    }
    if (a?.type === 'key') {
      if (a.selector !== undefined) throw new TypeError('A key action has no selector and uses current focus');
      string(a.key,'Key');
      continue;
    }
    if (a?.type === 'back') continue;
    if (a?.type === 'reveal') {
      if (!setup) throw new TypeError('Reveal is a setup-only action');
      string(a.selector,'Reveal selector');
      continue;
    }
    if (setup && a?.type === 'scroll') {
      string(a.selector, 'Scroll selector');
      const offsets = [a.top, a.left].filter(n => n !== undefined);
      if (!offsets.length || !offsets.every(Number.isFinite)) throw new TypeError('Scroll setup needs a numeric top or left');
      continue;
    }
    if (!a || !['click','tap','cancelTap','fill','press','select','check','uncheck'].includes(a.type)) throw new TypeError('Unsupported probe action');
    string(a.selector,'Action selector');
    if (a.at !== undefined || a.type === 'cancelTap') string(a.at,'Visible mark');
    if (['fill','select'].includes(a.type) && typeof a.value !== 'string') throw new TypeError('Action value must be a string');
    if (a.type === 'press') string(a.key,'Key');
  }
}
export function assertions(list) {
  if (!Array.isArray(list) || !list.length || list.length > 12) throw new TypeError('Supply 1–12 explicit assertions before and after the input');
  for (const a of list) {
    if (!a || !properties.has(a.property)) throw new TypeError('Unsupported assertion property');
    string(a.selector,'Assertion selector');
    if (a.property === 'attribute') string(a.name,'Attribute');
    if (a.property === 'attributeSequence') {
      string(a.name,'Sequence attribute');
      string(a.children,'Sequence descendant selector');
      if (!['dom','row-major'].includes(a.order) || !Array.isArray(a.expected) ||
          a.expected.length > 120 || a.expected.some(value=>typeof value !== 'string' || value.length > 120))
        throw new TypeError('Attribute sequence needs DOM or row-major order and up to 120 exact string values');
      continue;
    }
    if (a.property === 'svgRectBounds' || a.property === 'svgPathBounds') {
      if(a.property==='svgPathBounds'&&a.paint!==undefined)throw new TypeError('SVG path bounds needs solid filled paint');
      if(a.paint!==undefined&&!['fill','stroke'].includes(a.paint))
        throw new TypeError('SVG rectangle bounds paint must be fill or stroke');
      const value=a.expected, fields=['x','y','width','height'];
      if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==5||
         fields.some(key=>!Number.isFinite(value[key])||Math.abs(value[key])>1e7||
           Math.abs(value[key]-Math.round(value[key]*1000)/1000)>1e-9)||
         value.width<=0||value.height<=0||typeof value.withinViewport!=='boolean')
        throw new TypeError((a.property==='svgPathBounds'?'SVG path bounds':'SVG rectangle bounds')+' need x, y, positive width and height, up to three decimal places, and withinViewport');
      continue;
    }
    if (a.property === 'svgPathChord') {
      const value=a.expected;
      const point=p=>p&&typeof p==='object'&&!Array.isArray(p)&&Object.keys(p).length===2&&
        ['x','y'].every(key=>Number.isFinite(p[key])&&Math.abs(p[key])<=1e7&&
          Math.abs(p[key]-Math.round(p[key]*1000)/1000)<=1e-9);
      if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2||
         !point(value.start)||!point(value.end)||Math.hypot(value.end.x-value.start.x,value.end.y-value.start.y)<.001)
        throw new TypeError('SVG path chord needs distinct directed start and end points to three decimals');
      continue;
    }
    if (a.property === 'svgLineDirection') {
      const value=a.expected;
      if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==2||
         !Number.isFinite(value.degrees)||value.degrees<0||value.degrees>=360||
         Math.abs(value.degrees-Math.round(value.degrees*1000)/1000)>1e-9||
         typeof value.withinViewport!=='boolean')
        throw new TypeError('SVG line direction needs degrees in [0,360) with up to three decimal places and withinViewport');
      continue;
    }
    if (a.property === 'svgLineEndpoints') {
      const value=a.expected,fields=['startX','startY','endX','endY'];
      if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==5||
         fields.some(key=>!Number.isFinite(value[key])||Math.abs(value[key])>1e7||
           Math.abs(value[key]-Math.round(value[key]*1000)/1000)>1e-9)||
         (value.startX===value.endX&&value.startY===value.endY)||typeof value.withinViewport!=='boolean')
        throw new TypeError('SVG line endpoints need distinct directed start and end coordinates to three decimals and withinViewport');
      continue;
    }
    if (a.property === 'svgTextBounds') {
      const value=a.expected;
      if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==1||typeof value.withinViewport!=='boolean')
        throw new TypeError('SVG text bounds need a boolean withinViewport');
      continue;
    }
    if (a.property === 'textWhitespace') {
      const value=a.expected;
      if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==2||
         typeof value.text!=='string'||value.text.length<2||value.text.length>64||!/^[\x20-\x7e]+$/.test(value.text)||
         !value.text.includes(' ')||!value.text.trim()||!Number.isFinite(value.minSpaceEm)||value.minSpaceEm<.05||value.minSpaceEm>2||
         Math.abs(value.minSpaceEm-Math.round(value.minSpaceEm*1000)/1000)>1e-9)
        throw new TypeError('Text whitespace needs 2–64 printable ASCII characters including visible text and spaces, and minSpaceEm from 0.05 to 2');
      continue;
    }
    if (a.property === 'textRangeAdvance') {
      const value=a.expected;
      if(!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==1||
         !Number.isFinite(value.advanceEm)||value.advanceEm<=0||value.advanceEm>1000||
         Math.abs(value.advanceEm-Math.round(value.advanceEm*1e6)/1e6)>1e-12)
        throw new TypeError('Text range advance needs positive advanceEm up to 1000 and six decimal places');
      continue;
    }
    if (a.property === 'svgCircleRing') {
      string(a.children,'Ring circle selector');
      string(a.name,'Ring role attribute');
      const v=a.expected,coordinates=['centerX','centerY','ringRadius','markRadius','startAngleDeg'];
      if(!v||Array.isArray(v)||typeof v!=='object'||Object.keys(v).length!==6||
         coordinates.some(key=>!Number.isFinite(v[key])||Math.abs(v[key])>1e7||Math.abs(v[key]-Math.round(v[key]*1000)/1000)>1e-9)||
         v.ringRadius<.01||v.markRadius<.001||v.startAngleDeg<0||v.startAngleDeg>=360||
         !Array.isArray(v.values)||v.values.length<3||v.values.length>64||
         v.values.some(value=>typeof value!=='string'||!value.trim()||value.length>120)||
         2*v.ringRadius*Math.sin(Math.PI/v.values.length)<=2*v.markRadius+.002)
        throw new TypeError('SVG circle ring needs finite three-decimal centre, positive separated radii, initial angle in [0,360) and 3–64 exact role values');
      continue;
    }
    if (a.property === 'svgCircleGrid') {
      string(a.children,'Grid circle selector');
      const v=a.expected;
      if(!v||Array.isArray(v)||typeof v!=='object'||Object.keys(v).length!==5||
         ![v.rows,v.columns].every(n=>Number.isInteger(n)&&n>=2&&n<=256)||v.rows*v.columns>512||
         ![v.pitchX,v.pitchY].every(n=>Number.isFinite(n)&&n>=.01&&n<=1e7&&Math.abs(n-Math.round(n*1000)/1000)<=1e-9)||
         typeof v.withinViewport!=='boolean')
        throw new TypeError('SVG circle grid needs 2 or more rows and columns, up to 512 marks, positive three-decimal pitches and withinViewport');
      continue;
    }
    if (a.property === 'rasterColorSamples') {validateRasterSamples(a);continue;}
    if (a.property === 'svgPolygonJoint') {
      string(a.against,'Joint polygon selector');
      if(a.against===a.selector||typeof a.expected!=='boolean')
        throw new TypeError('SVG polygon joint needs a distinct polygon and boolean expectation');
      continue;
    }
    if (a.property === 'svgRectClearance') {
      string(a.against,'Reference rectangle selector');
      const value=a.expected,fields=['left','right','top','bottom'];
      if(a.against===a.selector||!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==fields.length||
         fields.some(key=>!Number.isFinite(value[key])||Math.abs(value[key])>2||
           Math.abs(value[key]-Math.round(value[key]*1e6)/1e6)>1e-12)||
         value.left+value.right>=1||value.top+value.bottom>=1)
        throw new TypeError('SVG rectangle clearance needs a distinct reference, four signed fractions from -2 to 2 to six decimals, and positive implied subject extents');
      continue;
    }
    if (a.property === 'svgRectStrip') {
      string(a.against,'Stock rectangle selector');
      string(a.children,'Strip rectangle selector');
      string(a.name,'Strip identity attribute');
      const value=a.expected,segments=value?.segments;
      if(a.against===a.selector||!['x','y'].includes(a.axis)||!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==1||
         !Array.isArray(segments)||segments.length<2||segments.length>32||
         segments.some((segment,index)=>!segment||Array.isArray(segment)||typeof segment!=='object'||Object.keys(segment).length!==2||
           typeof segment.id!=='string'||!segment.id.trim()||segment.id.length>120||
           !Number.isFinite(segment.end)||segment.end<=(index?segments[index-1]?.end:0)||segment.end>2||
           Math.abs(segment.end-Math.round(segment.end*1e6)/1e6)>1e-12)||
         new Set(segments.map(segment=>segment.id)).size!==segments.length)
        throw new TypeError('SVG rectangle strip needs a distinct stock rectangle, 2–32 distinct segment identities, physical x or y axis and increasing cumulative ends up to 2 to six decimals');
      continue;
    }
    if (a.property === 'trackSegmentPartition') {
      string(a.children,'Track segment selector');
      string(a.name,'Track segment identity attribute');
      const value=a.expected,segments=value?.segments;
      if(!['x','y'].includes(a.axis)||!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==1||
         !Array.isArray(segments)||segments.length<2||segments.length>32||
         segments.some((segment,index)=>!segment||Array.isArray(segment)||typeof segment!=='object'||Object.keys(segment).length!==2||
           typeof segment.id!=='string'||!segment.id.trim()||segment.id.length>120||
           !Number.isFinite(segment.end)||segment.end<=(index?segments[index-1]?.end:0)||segment.end>1||
           Math.abs(segment.end-Math.round(segment.end*1e6)/1e6)>1e-12)||
         new Set(segments.map(segment=>segment.id)).size!==segments.length||segments.at(-1).end!==1)
        throw new TypeError('Track partition needs 2–32 distinct segment identities, physical x or y axis and increasing cumulative ends to six decimals, ending at 1');
      continue;
    }
    if (a.property === 'trackMarkPosition') {
      string(a.against,'Track selector');
      const value=a.expected;
      if(a.against===a.selector||!['x','y'].includes(a.axis)||!value||Array.isArray(value)||
         typeof value!=='object'||Object.keys(value).length!==1||!Number.isFinite(value.fraction)||
         value.fraction<0||value.fraction>1||Math.abs(value.fraction-Math.round(value.fraction*1e6)/1e6)>1e-12)
        throw new TypeError('Track mark position needs a distinct track, physical x or y axis, and fraction in [0,1] with up to six decimal places');
      continue;
    }
    if (a.property === 'svgTextStrip') {
      string(a.children,'Text strip descendant selector');
      if(!['x','y'].includes(a.axis)||!Number.isFinite(a.minGapPx)||a.minGapPx<.5||a.minGapPx>64||
         !Array.isArray(a.expected)||a.expected.length<2||a.expected.length>32||
         a.expected.some(value=>typeof value!=='string'||!value.trim()||value.length>120))
        throw new TypeError('SVG text strip needs a physical x or y axis, minGapPx from 0.5 to 64 and 2–32 nonempty exact strings');
      continue;
    }
    if (a.property === 'svgCircleClearance') {
      string(a.against,'Reference circle selector');
      const value=a.expected,fields=['gap','subjectRadius','referenceRadius'];
      if(a.against===a.selector||!value||Array.isArray(value)||typeof value!=='object'||Object.keys(value).length!==fields.length||
         fields.some(key=>!Number.isFinite(value[key])||Math.abs(value[key])>1e7||Math.abs(value[key]-Math.round(value[key]*1000)/1000)>1e-9)||
         value.subjectRadius<=0||value.referenceRadius<=0)
        throw new TypeError('SVG circle clearance needs a distinct reference circle, signed gap and positive radii to three decimal places');
      continue;
    }
    if (a.property === 'svgPathWithinFill') {
      string(a.against,'Filled outline selector');
      if(a.against===a.selector||!Number.isFinite(a.maxOutside)||a.maxOutside<.5||a.maxOutside>64||typeof a.expected!=='boolean')
        throw new TypeError('SVG path within fill needs a distinct filled outline, maxOutside from 0.5 to 64 SVG units and a boolean expectation');
      continue;
    }
    if (a.property === 'svgPathProximity') {
      string(a.against,'Reference path selector');
      if(a.against===a.selector||!Number.isFinite(a.maxGap)||a.maxGap<.5||a.maxGap>64||typeof a.expected!=='boolean')
        throw new TypeError('SVG path proximity needs a distinct reference path, maxGap from 0.5 to 64 SVG units and a boolean expectation');
      continue;
    }
    if (a.property === 'labelMarkSeparated' || a.property === 'svgTextSeparated') {
      const textPair=a.property==='svgTextSeparated';
      string(a.against,textPair?'Other text selector':'Graphic selector');
      if(a.against===a.selector||!Number.isFinite(a.minGapPx)||a.minGapPx<.5||a.minGapPx>64)
        throw new TypeError(textPair?'SVG text separation needs a distinct text selector and minGapPx from 0.5 to 64':'Label separation needs a distinct graphic selector and minGapPx from 0.5 to 64');
    }
    if (a.property === 'svgPolygonArea' && (!Number.isSafeInteger(a.expected) || a.expected <= 0))
      throw new TypeError('Polygon area needs a positive safe integer');
    if (a.property === 'fontFamily') string(a.expected,'Computed font family');
    const kind = ['visible','checked','enabled','focused','focusWithin','labelMarkSeparated','svgTextSeparated'].includes(a.property) ? 'boolean'
      : ['count','overflowX','textCollisions','svgPolygonArea'].includes(a.property) ? 'number' : 'string';
    if (a.expected !== null && typeof a.expected !== kind) throw new TypeError('Expected value has the wrong type');
    if (a.expected === null && a.property !== 'attribute') throw new TypeError('Only an absent attribute uses null');
    if (kind === 'number' && (!Number.isInteger(a.expected) || a.expected < 0)) throw new TypeError('Numeric assertion must be a nonnegative integer');
  }
}
export function needsTouch(spec) {
  return !!spec?.cases?.some(c => [...(c.setup || []), ...c.actions].some(a => ['tap','cancelTap'].includes(a.type)));
}
export function validateProbe(spec){
 if(!spec||!Array.isArray(spec.controls)||!spec.controls.length||spec.controls.length>24||new Set(spec.controls).size!==spec.controls.length)throw new TypeError('Declare 1–24 distinct decisive control IDs');spec.controls.forEach(x=>string(x,'Control ID'));
 if(!Array.isArray(spec.cases)||!spec.cases.length||spec.cases.length>36)throw new TypeError('Supply 1–36 focused interaction cases');const ids=new Set();
 for(const c of spec.cases){string(c.id,'Case ID');if(ids.has(c.id))throw new TypeError('Case IDs must be distinct');ids.add(c.id);if(!spec.controls.includes(c.control))throw new TypeError('Case control is not declared');actions(c.setup||[], true);actions(c.actions);if(!c.actions.length)throw new TypeError('Each case must exercise its control');assertions(c.before);assertions(c.after);
   if (c.keep !== undefined) assertions(c.keep);
   if (c.stability !== undefined) validateStability(c.stability);
   if (c.afterReload !== undefined) assertions(c.afterReload);
   if (c.settle !== undefined) {
     const {timeoutMs, holdMs = 0} = c.settle ?? {};
     if (!c.settle || Object.keys(c.settle).some(k=>!['timeoutMs','holdMs'].includes(k))
         || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 5000
         || !Number.isInteger(holdMs) || holdMs < 0 || holdMs > 2000) {
       throw new TypeError('Settle needs timeoutMs from 1–5000 and optional holdMs from 0–2000');
     }
   }
 }
 return spec;
}
// Playwright can scroll an overflow:hidden ancestor to expose an otherwise
// inaccessible mark. Observe the actual scroll owners before allowing that tap.
function markTravel(target) {
  const root = document.scrollingElement, owners = [];
  for (let parent = target.parentElement || target.getRootNode()?.host; parent; parent = parent.parentElement || parent.getRootNode()?.host) {
    const css = getComputedStyle(parent);
    const body = parent === root && document.body ? getComputedStyle(document.body) : null;
    owners.push({parent,x:parent.scrollLeft,y:parent.scrollTop,
      overflowX:body && css.overflowX === 'visible' ? body.overflowX : css.overflowX,
      overflowY:body && css.overflowY === 'visible' ? body.overflowY : css.overflowY});
    if (parent.matches('dialog:modal')) break;
  }
  const locked = value => value === 'hidden' || value === 'clip';
  return () => {
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x,y), visibleMark = hit && target.contains(hit);
    const clips = [], travel = [];
    for (const entry of owners) {
      const {parent,overflowX,overflowY} = entry;
      const box = parent.getBoundingClientRect();
      const scaleX = parent.offsetWidth ? box.width / parent.offsetWidth : 1;
      const scaleY = parent.offsetHeight ? box.height / parent.offsetHeight : 1;
      const left = parent === root ? 0 : box.left + parent.clientLeft * scaleX;
      const top = parent === root ? 0 : box.top + parent.clientTop * scaleY;
      for (const [axis,overflow,current,before,point,min,span] of [
        ['x',overflowX,parent.scrollLeft,entry.x,x,left,parent.clientWidth * scaleX],
        ['y',overflowY,parent.scrollTop,entry.y,y,top,parent.clientHeight * scaleY]
      ]) {
        const moved = Math.abs(current-before);
        if (moved > .5) travel.push({root:parent===root,axis,overflow,travelPx:Math.round(moved*10)/10});
        if (locked(overflow) && (moved > .5 || (!visibleMark && (point < min || point >= min+span)))) {
          clips.push({axis,overflow,automaticTravelPx:Math.round(moved*10)/10});
        }
      }
    }
    if (clips.length) {
      for (const {parent,x,y} of owners.slice().reverse()) parent.scrollTo({left:x,top:y,behavior:'instant'});
    }
    return {clips,travel};
  };
}
// Verify the actual target after any deliberate reveal. The prior scroll
// owners are restored if browser auto-panning would bypass a locked clip.
async function revealHit(control,mark,opts,force=false) {
  const handle=await mark.elementHandle(opts);
  let travel;
  try {
    travel=await mark.evaluateHandle(markTravel);
    const alreadyHit=await control.evaluate((el,target)=>{
      const box=target.getBoundingClientRect();
      const hit=document.elementFromPoint(box.left+box.width/2,box.top+box.height/2);
      return hit&&el.contains(hit);
    },handle,opts);
    let travelError;
    if(force||!alreadyHit){
      try{await mark.scrollIntoViewIfNeeded(opts)}catch(error){travelError=error}
    }
    const movement=await travel.evaluate(check=>check());
    if(movement.clips.length)throw new ProbeClip(movement.clips);
    if(travelError)throw travelError;
    const point = await control.evaluate(async (owner, target) => {
      function center() {
        const box = target.getBoundingClientRect();
        if (!target.isConnected || !owner.isConnected || !box.width || !box.height) return null;
        for (let el = target; el; el = el.parentElement) {
          const css = getComputedStyle(el);
          if (css.opacity === '0' || css.visibility !== 'visible') return null;
        }
        const x = box.left + box.width / 2, y = box.top + box.height / 2;
        const hit = document.elementFromPoint(x, y);
        return hit && owner.contains(hit) ? {x, y} : null;
      }
      const first = center();
      await new Promise(requestAnimationFrame);
      const last = center();
      return first && last && first.x === last.x && first.y === last.y ? last : null;
    }, handle, opts);
    if(!point)throw Error('The revealed target must be stationary and hit the named control');
    return {center:point,travel:movement.travel};
  }finally{
    await travel?.dispose();
    await handle.dispose();
  }
}

// A range's native thumb inset and its marks need not agree. Tap the actual
// rendered mark, never a guessed fraction or scripted value.
async function tapMark(page,control,selector,opts,cancel=false) {
  const mark=page.locator(selector);
  if(await mark.count()!==1||!await mark.isVisible()||!await control.isEnabled())
    throw Error('Tap needs one visible mark and an enabled control');
  const {center:point}=await revealHit(control,mark,opts);
  if(!cancel){await page.touchscreen.tap(point.x,point.y);return;}
  // Chromium exposes real touch cancellation through its input protocol.
  // An engine without this interface leaves the case unchecked.
  if(page.context().browser()?.browserType().name()!=='chromium')throw new ProbeUnavailable('Native touch cancellation is unavailable in this engine');
  const session=await page.context().newCDPSession(page);
  try{
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await page.evaluate(()=>new Promise(requestAnimationFrame));
  }finally{
    try{await session.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});}
    finally{await session.detach();}
  }
}

async function act(page, action, stats) {
  if (action.type === 'key') {
    const focused = page.locator(':focus');
    const press = () => page.keyboard.press(action.key);
    if (await focused.count() === 1) return observeInteraction(page, focused, stats, press);
    return press();
  }
  if (action.type === 'scroll') return setupScroll(page, action);
  if (action.type === 'reveal') {
    const target=page.locator(action.selector);
    // A preceding setup navigation may render its actual target asynchronously.
    // Wait before taking any scroll baseline; strict locator matching remains.
    try{await target.waitFor({state:'visible',timeout:2500});}
    catch{throw new ProbeUnavailable('Reveal needs one rendered setup target');}
    if(await target.count()!==1||!await target.isVisible())throw new ProbeUnavailable('Reveal needs one rendered setup target');
    return revealHit(target,target,{timeout:2500},true);
  }
  if (action.type === 'back') {
    // Only URL-changing history entries in this fresh fixture can prove Back.
    const from = page.url();
    await page.goBack({waitUntil:'domcontentloaded', timeout:2500});
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    if (page.url() === from || new URL(page.url()).origin !== new URL(from).origin) throw Error('No verified local history change');
    return;
  }
  const el = page.locator(action.selector);
  if (await el.count() !== 1) throw Error(`Action selector must match exactly once: ${action.selector}`);
  const opts = {timeout: 2500};
  await observeInteraction(page, el, stats, async () => {
    switch (action.type) {
      case 'click': return el.click(opts);
      case 'tap': return action.at ? tapMark(page, el, action.at, opts) : el.tap(opts);
      case 'cancelTap': return tapMark(page, el, action.at, opts, true);
      case 'fill': return el.fill(action.value, opts);
      case 'press': return el.press(action.key, opts);
      case 'select': return el.selectOption(action.value, opts);
      case 'check': return el.check(opts);
      case 'uncheck': return el.uncheck(opts);
    }
  });
}
// Only the caller's guarded local fixture can authorize file verification.
// Compare exact UTF-8 bytes; never include the actual text or file in reports.
async function verifyDownload(page, action, stats, allowDownloads) {
  if (!allowDownloads) throw new ProbeUnavailable('Local download verification unavailable');
  const source = new URL(page.url());
  if (!['http:','https:'].includes(source.protocol) || !['localhost','127.0.0.1','[::1]'].includes(source.hostname)) throw new ProbeUnavailable('Download verification needs a local fixture');
  const origin = source.origin;
  const event = page.waitForEvent('download', {timeout:5000}).catch(()=>null);
  await act(page, action, stats);
  const download = await event;
  if (!download) return {status:'missing',passed:false};
  const url = new URL(download.url());
  if (url.origin !== origin && url.protocol !== 'data:') {
    await download.cancel();
    throw new ProbeUnavailable('Download was outside the local fixture');
  }
  let timer;
  const compare = async () => {
    const stream = await download.createReadStream();
    const chunks = [];
    let bytes = 0;
    for await (const chunk of stream) {
      bytes += chunk.length;
      if (bytes > maxDownloadBytes) {
        stream.destroy();
        return {status:'oversize',passed:false};
      }
      chunks.push(chunk);
    }
    const filenameMatches = download.suggestedFilename() === action.download.filename;
    const contentMatches = Buffer.concat(chunks).equals(Buffer.from(action.download.text,'utf8'));
    return {status:'compared',bytes,filenameMatches,contentMatches,passed:filenameMatches&&contentMatches};
  };
  try {
    return await Promise.race([compare(),new Promise(resolve=>{timer=setTimeout(()=>resolve({status:'timeout',passed:false}),5000)})]);
  } catch {
    return {status:'unavailable',passed:false};
  } finally {
    clearTimeout(timer);
    await download.cancel().catch(()=>{});
    await download.delete().catch(()=>{});
  }
}

// This measures a bounded, explicitly selected local sequence. Visual
// row-major order uses actual box positions, not CSS order declarations.
function observeAttributeSequence(root,{children,name,order}) {
  const rendered = element => {
    if (getComputedStyle(element).visibility !== 'visible' || !element.getClientRects().length) return false;
    for (let parent=element;parent;parent=parent.parentElement) {
      const style=getComputedStyle(parent);
      if(style.display==='none'||Number(style.opacity)===0||style.contentVisibility==='hidden')return false;
      if(parent.matches('dialog:modal, :popover-open'))break;
    }
    return true;
  };
  if(!rendered(root))throw Error('Sequence needs a rendered selected root');
  const matches=[...root.querySelectorAll(children)];
  if(matches.length>120)throw Error('Ordered sequence exceeded its sample limit');
  const items=matches.map(element=>{
    if(!rendered(element))throw Error('Sequence matched a hidden descendant');
    const value=element.getAttribute(name);
    if(value===null||value.length>120)throw Error('Sequence needs a bounded exact attribute on every descendant');
    const rect=element.getBoundingClientRect();
    if(!rect.width&&!rect.height)throw Error('Sequence matched an empty rendered box');
    for(let parent=element.parentElement;parent;parent=parent.parentElement){
      const style=getComputedStyle(parent),bounds=parent.getBoundingClientRect();
      const sx=parent.offsetWidth?bounds.width/parent.offsetWidth:1,sy=parent.offsetHeight?bounds.height/parent.offsetHeight:1;
      const left=bounds.left+parent.clientLeft*sx,top=bounds.top+parent.clientTop*sy;
      if((['hidden','clip'].includes(style.overflowX)&&(rect.left<left-.5||rect.right>left+parent.clientWidth*sx+.5))||
         (['hidden','clip'].includes(style.overflowY)&&(rect.top<top-.5||rect.bottom>top+parent.clientHeight*sy+.5)))
        throw Error('Sequence descendant is clipped by a locked boundary');
      if(parent.matches('dialog:modal, :popover-open'))break;
    }
    return {value,rect};
  });
  if(order==='dom')return items.map(item=>item.value);
  // Overlapping marks do not have a reliable physical slot order.
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
    const a=items[i].rect,b=items[j].rect;
    if((Math.abs(a.left-b.left)<=.5&&Math.abs(a.top-b.top)<=.5)||
       (Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1))
      throw Error('Sequence contains overlapping or indistinguishable slots');
  }
  const rows=[];
  items.sort((a,b)=>a.rect.top-b.rect.top||a.rect.left-b.rect.left);
  for(const item of items){
    const row=rows.at(-1);
    if(row&&Math.abs(item.rect.top-row.top)<=1){
      row.items.push(item);row.bottom=Math.max(row.bottom,item.rect.bottom);
    }else{
      if(row&&item.rect.top<row.bottom-1)throw Error('Sequence has staggered overlapping rows');
      rows.push({top:item.rect.top,bottom:item.rect.bottom,items:[item]});
    }
  }
  return rows.flatMap(row=>row.items.sort((a,b)=>a.rect.left-b.rect.left).map(item=>item.value));
}

// Measure filled SVG geometry relative to its nearest viewport, using the
// same rendered visibility and planar-transform guards for both shapes.
function observeSvgShape(element, kind) {
  const livePolygon=(node,label)=>{
    // WebKit can retain an old animatedPoints list after a real attribute
    // change. Verify a candidate against the live geometry path, not the
    // attribute text or bounding box. The base list is a valid fallback only
    // if every edge agrees with that same rendered path.
    const totalLength=node.getTotalLength();
    const matchesPath=points=>{
      if(!points||points.numberOfItems<3||points.numberOfItems>64||!Number.isFinite(totalLength)||totalLength<=0)return null;
      const candidate=Array.from({length:points.numberOfItems},(_,i)=>{
        const {x,y}=points.getItem(i);
        return {x,y};
      });
      const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
      const tolerance=Math.min(.01,Math.max(.001,totalLength*1e-7));
      let offset=0;
      for(let i=0;i<candidate.length;i++){
        const a=candidate[i],b=candidate[(i+1)%candidate.length],length=distance(a,b);
        const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
        if(!Number.isFinite(length)||!(distance(a,node.getPointAtLength(offset))<=tolerance)||
           !(distance(midpoint,node.getPointAtLength(offset+length/2))<=tolerance))return null;
        offset+=length;
      }
      return Math.abs(offset-totalLength)<=tolerance?candidate:null;
    };
    const points=matchesPath(node.animatedPoints)||matchesPath(node.points);
    if(!points)throw Error(label+' needs 3–64 SVG vertices matching the rendered geometry path');
    return points;
  };
  const orientation=(a,b,c)=>{
    const p=(b.x-a.x)*(c.y-a.y),q=(b.y-a.y)*(c.x-a.x);
    const cross=p-q,tolerance=16*Number.EPSILON*(Math.abs(p)+Math.abs(q));
    return Math.abs(cross)<=tolerance?0:Math.sign(cross);
  };
  const inBounds=(a,b,c)=>{
    const tolerance=16*Number.EPSILON*Math.max(1,Math.abs(a.x),Math.abs(a.y),Math.abs(b.x),Math.abs(b.y),Math.abs(c.x),Math.abs(c.y));
    return c.x>=Math.min(a.x,b.x)-tolerance&&c.x<=Math.max(a.x,b.x)+tolerance&&
      c.y>=Math.min(a.y,b.y)-tolerance&&c.y<=Math.max(a.y,b.y)+tolerance;
  };
  const intersects=(a,b,c,d)=>{
    const ac=orientation(a,b,c),ad=orientation(a,b,d),ca=orientation(c,d,a),cb=orientation(c,d,b);
    return (ac*ad<0&&ca*cb<0)||(!ac&&inBounds(a,b,c))||(!ad&&inBounds(a,b,d))||
      (!ca&&inBounds(c,d,a))||(!cb&&inBounds(c,d,b));
  };
  const validateSimplePolygon=(vertices,label)=>{
    const n=vertices.length;
    for(let i=0;i<n;i++){
      const a=vertices[i],b=vertices[(i+1)%n],previous=vertices[(i+n-1)%n];
      if(!orientation(previous,a,b))throw Error(label+' needs a simple polygon without degenerate or collinear turns');
      for(let j=i+2;j<n;j++){
        if(i===0&&j===n-1)continue; // the first and last edges share a vertex
        if(intersects(a,b,vertices[j],vertices[(j+1)%n]))
          throw Error(label+' needs a simple polygon without intersecting or touching edges');
      }
    }
    return vertices;
  };
  if(kind?.circleRing){
    const {children,name,centerX,centerY,ringRadius,markRadius,startAngleDeg,count}=kind.circleRing;
    if(element.namespaceURI!=='http://www.w3.org/2000/svg'||element.localName!=='svg'||!element.hasAttribute('viewBox'))
      throw Error('SVG circle ring needs one explicit SVG viewport');
    const viewport=element.getScreenCTM();
    if(!viewport||viewport.is2D===false||![viewport.a,viewport.b,viewport.c,viewport.d].every(Number.isFinite)||
       viewport.a<=0||viewport.d<=0||Math.abs(viewport.b)>1e-8||Math.abs(viewport.c)>1e-8||
       Math.abs(viewport.a-viewport.d)>Math.max(viewport.a,viewport.d)*1e-8)
      throw Error('SVG circle ring needs an upright uniformly scaled physical viewport');
    const roles=Array.from(element.querySelectorAll(children));
    if(roles.length>64||roles.some(role=>role.namespaceURI!==element.namespaceURI||role.localName!=='circle'||role.ownerSVGElement!==element))
      throw Error('SVG circle ring needs up to 64 circles in the same nearest viewport');
    const pitch=360/count,normalize=angle=>(angle%360+360)%360;
    const angleDistance=(a,b)=>Math.abs(normalize(a-b+180)-180);
    const coordinates=roles.map(role=>{
      const mark=observeSvgShape(role,{circleGeometry:true});
      const x=mark.x-centerX,y=mark.y-centerY,radial=Math.hypot(x,y);
      if(radial<.001)throw Error('SVG circle ring has an ambiguous mark at its centre');
      const angle=normalize(Math.atan2(x,-y)*180/Math.PI),relative=normalize(angle-startAngleDeg);
      const slot=Math.round(relative/pitch)%count;
      return {...mark,radial,angle,slot,value:role.getAttribute(name),angleError:angleDistance(angle,startAngleDeg+slot*pitch)};
    }).sort((a,b)=>a.slot-b.slot);
    const round=n=>Math.round(n*1000)/1000,roundError=n=>Math.round(n*1e6)/1e6;
    const values=coordinates.map(point=>point.value),slots=coordinates.map(point=>point.slot);
    const max=(fn)=>coordinates.length?Math.max(...coordinates.map(fn)):null;
    const maxRadialError=max(point=>Math.abs(point.radial-ringRadius));
    const maxRadiusError=max(point=>Math.abs(point.radius-markRadius));
    const maxAngleErrorDeg=max(point=>point.angleError);
    const gapsDeg=coordinates.length>1?coordinates.map((point,i)=>normalize(coordinates[(i+1)%coordinates.length].angle-point.angle)):[];
    const maxGapErrorDeg=gapsDeg.length?Math.max(...gapsDeg.map(gap=>Math.abs(gap-pitch))):null;
    let minClearance=null;
    for(let i=0;i<coordinates.length;i++)for(let j=i+1;j<coordinates.length;j++){
      const a=coordinates[i],b=coordinates[j],clearance=Math.hypot(a.x-b.x,a.y-b.y)-a.radius-b.radius;
      minClearance=minClearance===null?clearance:Math.min(minClearance,clearance);
    }
    const tolerance=.002;
    const regular=coordinates.length===count&&slots.every((slot,index)=>slot===index)&&
      maxRadialError<=tolerance&&maxRadiusError<=tolerance&&maxAngleErrorDeg<=tolerance&&
      maxGapErrorDeg<=2*tolerance&&minClearance>0;
    return {centerX,centerY,ringRadius,markRadius,startAngleDeg,values,slots,count:coordinates.length,regular,withinViewport:coordinates.length>0,
      maxRadialError:maxRadialError===null?null:roundError(maxRadialError),maxRadiusError:maxRadiusError===null?null:roundError(maxRadiusError),
      maxAngleErrorDeg:maxAngleErrorDeg===null?null:roundError(maxAngleErrorDeg),maxGapErrorDeg:maxGapErrorDeg===null?null:roundError(maxGapErrorDeg),
      centres:coordinates.map(point=>[round(point.x),round(point.y)]),radii:coordinates.map(point=>round(point.radius)),
      radialDistances:coordinates.map(point=>round(point.radial)),gapsDeg:gapsDeg.map(round),minClearance:minClearance===null?null:round(minClearance)};
  }
  if(kind?.polygonJoint){
    const matches=document.querySelectorAll(kind.polygonJoint.against);
    if(matches.length!==1||matches[0]===element)throw Error('SVG polygon joint needs one distinct reference polygon');
    const other=matches[0];
    if(!element.ownerSVGElement||element.ownerSVGElement!==other.ownerSVGElement)
      throw Error('SVG polygon joint needs polygons in the same nearest SVG viewport');
    const subject=observeSvgShape(element,{jointPolygon:true}),reference=observeSvgShape(other,{jointPolygon:true});
    const a=subject.vertices,b=reference.vertices,tolerance=.001;
    const distance=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y),matchesAt=[];
    for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)if(distance(a[i],b[j])<=tolerance)matchesAt.push({i,j});
    const matchedSubject=new Set(matchesAt.map(pair=>pair.i)),matchedReference=new Set(matchesAt.map(pair=>pair.j));
    const matchingEndpoints=matchesAt.length;
    const empty={joint:false,matchingEndpoints,edgeLength:null,edgeLengthPx:null,edge:null,otherIntersections:null,interiorContacts:null,witnesses:[]};
    if(matchedSubject.size!==matchingEndpoints||matchedReference.size!==matchingEndpoints)
      throw Error('SVG polygon joint has ambiguous matching vertices');
    if(matchingEndpoints!==2)return empty;
    const [first,second]=matchesAt,edgeIndex=(vertices,u,v)=>(u+1)%vertices.length===v?u:(v+1)%vertices.length===u?v:-1;
    const ai=edgeIndex(a,first.i,second.i),bi=edgeIndex(b,first.j,second.j);
    if(ai<0||bi<0)return empty;
    const u=a[ai],v=a[(ai+1)%a.length],edgeLength=distance(u,v),screen=element.ownerSVGElement.getScreenCTM();
    const edgeLengthPx=Math.hypot(screen.a*(v.x-u.x)+screen.c*(v.y-u.y),screen.b*(v.x-u.x)+screen.d*(v.y-u.y));
    if(edgeLength<=tolerance||!Number.isFinite(edgeLengthPx)||edgeLengthPx<.5)
      throw Error('SVG polygon joint needs a distinguishable nondegenerate common edge');
    const onEdge=(p,q,r)=>orientation(p,q,r)===0&&inBounds(p,q,r);
    const includes=(index,vertex,size)=>index===vertex||(index+1)%size===vertex;
    let otherIntersections=0;
    for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
      if(i===ai&&j===bi)continue;
      const p=a[i],q=a[(i+1)%a.length],r=b[j],s=b[(j+1)%b.length];
      if(!intersects(p,q,r,s))continue;
      const allowed=matchesAt.filter(pair=>includes(i,pair.i,a.length)&&includes(j,pair.j,b.length));
      if(allowed.length!==1){otherIntersections++;continue;}
      const pair=allowed[0],otherA=pair.i===i?q:p,otherB=pair.j===j?s:r;
      if(onEdge(p,q,otherB)||onEdge(r,s,otherA)){otherIntersections++;continue;}
      // Matching vertices within the allowance do not imply that almost
      // parallel neighboring edges meet at that vertex. Locate the actual
      // crossing before accepting it as an endpoint-only contact.
      const dx=q.x-p.x,dy=q.y-p.y,ex=s.x-r.x,ey=s.y-r.y,denominator=dx*ey-dy*ex;
      if(denominator!==0){
        const t=((r.x-p.x)*ey-(r.y-p.y)*ex)/denominator,crossing={x:p.x+t*dx,y:p.y+t*dy};
        if(![crossing.x,crossing.y].every(Number.isFinite)||distance(crossing,a[pair.i])>tolerance||distance(crossing,b[pair.j])>tolerance)otherIntersections++;
      }
    }
    const inside=(node,geometry,point)=>node.isPointInFill(new DOMPoint(point.x,point.y).matrixTransform(geometry.inverse));
    const interiorContacts=a.filter((point,i)=>!matchedSubject.has(i)&&inside(other,reference,point)).length+
      b.filter((point,j)=>!matchedReference.has(j)&&inside(element,subject,point)).length;
    const normal={x:-(v.y-u.y)/edgeLength,y:(v.x-u.x)/edgeLength},witnesses=[];
    for(const fraction of [.2,.5,.8]){
      const centre={x:u.x+(v.x-u.x)*fraction,y:u.y+(v.y-u.y)*fraction};
      let witness=null;
      for(const offset of [Math.min(.05,edgeLength/20),Math.min(.005,edgeLength/50)]){
        if(offset<=tolerance)continue;
        const points=[-1,1].map(sign=>({x:centre.x+sign*normal.x*offset,y:centre.y+sign*normal.y*offset}));
        const one=points.map(p=>inside(element,subject,p)),two=points.map(p=>inside(other,reference,p));
        if(one[0]!==one[1]&&two[0]!==two[1]){witness={fraction,offset,subject:one,reference:two,opposite:one[0]!==two[0]};break;}
      }
      if(!witness&&!otherIntersections&&!interiorContacts)
        throw Error('SVG polygon joint has ambiguous filled interiors beside the shared edge');
      witnesses.push(witness);
    }
    return {joint:otherIntersections===0&&interiorContacts===0&&witnesses.every(w=>w?.opposite===true),
      matchingEndpoints,edgeLength,edgeLengthPx,edge:[u,v],otherIntersections,interiorContacts,witnesses};
  }
  if(kind?.rectClearance){
    const matches=document.querySelectorAll(kind.rectClearance.against);
    if(matches.length!==1||matches[0]===element)throw Error('SVG rectangle clearance needs one distinct reference rectangle');
    const referenceNode=matches[0];
    if(!element.ownerSVGElement||element.ownerSVGElement!==referenceNode.ownerSVGElement)
      throw Error('SVG rectangle clearance needs rectangles in the same nearest SVG viewport');
    const subject=observeSvgShape(element,{rectGeometry:'clearance'}),reference=observeSvgShape(referenceNode,{rectGeometry:'clearance'});
    const width=reference.right-reference.left,height=reference.bottom-reference.top;
    if(width<.01||height<.01||reference.widthPx<8||reference.heightPx<8)
      throw Error('SVG rectangle clearance needs distinguishable reference spans of at least 8 CSS pixels');
    return {left:(subject.left-reference.left)/width,right:(reference.right-subject.right)/width,
      top:(subject.top-reference.top)/height,bottom:(reference.bottom-subject.bottom)/height,
      subject,reference,withinViewport:true};
  }
  if(kind?.rectStrip){
    const {against,children,axis,name}=kind.rectStrip;
    if(element.namespaceURI!=='http://www.w3.org/2000/svg'||element.localName!=='svg'||!element.hasAttribute('viewBox'))
      throw Error('SVG rectangle strip needs one explicit SVG viewport');
    const matches=document.querySelectorAll(against),roles=Array.from(element.querySelectorAll(children));
    if(matches.length!==1||matches[0].ownerSVGElement!==element||roles.includes(matches[0]))
      throw Error('SVG rectangle strip needs one distinct stock rectangle in the same nearest viewport');
    if(roles.length>32||roles.some(role=>role.namespaceURI!==element.namespaceURI||role.localName!=='rect'||role.ownerSVGElement!==element))
      throw Error('SVG rectangle strip needs up to 32 rectangle roles in the same nearest viewport');
    const stock=observeSvgShape(matches[0],{rectGeometry:'strip'});
    const [start,end,crossStart,crossEnd]=axis==='x'?['left','right','top','bottom']:['top','bottom','left','right'];
    const span=stock[end]-stock[start],crossSpan=stock[crossEnd]-stock[crossStart];
    const spanPx=axis==='x'?stock.widthPx:stock.heightPx,crossSpanPx=axis==='x'?stock.heightPx:stock.widthPx;
    if(span<.01||spanPx<8||crossSpanPx<.5)
      throw Error('SVG rectangle strip needs a distinguishable stock span of at least 8 CSS pixels');
    const items=roles.map(role=>{
      const id=role.getAttribute(name),box=observeSvgShape(role,{rectGeometry:'strip'});
      if(!id?.trim()||id.length>120)throw Error('SVG rectangle strip needs exact nonempty segment identities');
      return {id,start:(box[start]-stock[start])/span,end:(box[end]-stock[start])/span,
        crossStart:(box[crossStart]-stock[crossStart])/crossSpan,crossEnd:(box[crossEnd]-stock[crossStart])/crossSpan};
    }).sort((a,b)=>a.start-b.start);
    const gaps=items.map((item,index)=>item.start-(index?items[index-1].end:0));
    const tolerance=1e-5;
    const contiguous=items.length>=2&&gaps.every(gap=>Math.abs(gap)<=tolerance)&&
      items.every(item=>item.end>item.start&&item.end<=2+tolerance);
    const aligned=items.length>=2&&items.every(item=>Math.abs(item.crossStart)<=tolerance&&Math.abs(item.crossEnd-1)<=tolerance);
    return {segments:items.map(({id,start,end})=>({id,start,end})),gaps,aligned,contiguous,
      stockSpan:span,stockSpanPx:spanPx,crossSpanPx,withinViewport:true};
  }
  if(kind?.textStrip){
    const {children,axis,minGapPx}=kind.textStrip;
    if(element.namespaceURI!=='http://www.w3.org/2000/svg'||element.localName!=='svg'||!element.hasAttribute('viewBox'))
      throw Error('SVG text strip needs one explicit SVG viewport');
    const roles=Array.from(element.querySelectorAll(children));
    if(roles.length>32||roles.some(role=>role.namespaceURI!==element.namespaceURI||role.localName!=='text'||role.ownerSVGElement!==element))
      throw Error('SVG text strip needs up to 32 text roles in the same nearest viewport');
    const items=roles.map(role=>{
      const value=role.textContent.trim(),style=getComputedStyle(role);
      if(!value||value.length>120||role.childElementCount||
         (style.textTransform&&style.textTransform!=='none'))
        throw Error('SVG text strip needs bounded plain text roles without transformed text content');
      if(!observeSvgShape(role,'text').withinViewport)throw Error('SVG text strip needs contained annotations');
      const rect=role.getBoundingClientRect();
      if(![rect.left,rect.top,rect.right,rect.bottom].every(Number.isFinite)||rect.width<=0||rect.height<=0)
        throw Error('SVG text strip needs positive finite rendered text rectangles');
      return {value,start:axis==='x'?rect.left:rect.top,end:axis==='x'?rect.right:rect.bottom,
        crossStart:axis==='x'?rect.top:rect.left,crossEnd:axis==='x'?rect.bottom:rect.right};
    }).sort((a,b)=>a.start-b.start);
    const values=items.map(item=>item.value),round=n=>Math.round(n*1000)/1000;
    if(items.length<2)return {values,gapsPx:[],minGapPx:null,crossSpanPx:0,aligned:false,separated:false};
    const gapsPx=items.slice(1).map((item,i)=>round(item.start-items[i].end));
    const crossSpanPx=round(Math.min(...items.map(item=>item.crossEnd))-Math.max(...items.map(item=>item.crossStart)));
    const minimum=Math.min(...gapsPx);
    return {values,gapsPx,minGapPx:minimum,crossSpanPx,aligned:crossSpanPx>=.5,separated:minimum>=minGapPx};
  }
  if(kind?.circleClearance){
    const matches=document.querySelectorAll(kind.circleClearance.against);
    if(matches.length!==1||matches[0]===element)throw Error('SVG circle clearance needs one distinct reference circle');
    const other=matches[0];
    if(!element.ownerSVGElement||element.ownerSVGElement!==other.ownerSVGElement)
      throw Error('SVG circle clearance needs circles in the same nearest SVG viewport');
    const subject=observeSvgShape(element,{circleGeometry:true}),reference=observeSvgShape(other,{circleGeometry:true});
    const round=n=>{const value=Math.round(n*1000)/1000;return value===0?0:value};
    const gap=round(Math.hypot(subject.x-reference.x,subject.y-reference.y)-subject.radius-reference.radius);
    return {gap,subjectRadius:round(subject.radius),referenceRadius:round(reference.radius),
      subjectCenter:[round(subject.x),round(subject.y)],referenceCenter:[round(reference.x),round(reference.y)]};
  }
  if(kind?.pathWithinFill){
    const {against,maxOutside}=kind.pathWithinFill,matches=document.querySelectorAll(against);
    if(matches.length!==1||matches[0]===element)throw Error('SVG path within fill needs one distinct filled outline');
    const outline=matches[0];
    if(!element.ownerSVGElement||element.ownerSVGElement!==outline.ownerSVGElement)
      throw Error('SVG path within fill needs paths in the same nearest SVG viewport');
    const sampleInterval=Math.min(.5,maxOutside/2);
    const subject=observeSvgShape(element,{pathSample:true,sampleInterval});
    const reference=observeSvgShape(outline,{pathSample:true,fillBoundary:true,sampleInterval});
    if(subject.points.length*reference.points.length>4000000)
      throw Error('SVG path within fill exceeds the pair sampling limit');
    const insideAt=p=>outline.isPointInFill(new DOMPoint(p.x,p.y).matrixTransform(reference.inverse));
    const witnessRadius=Math.min(.05,sampleInterval/4),witnesses=new Map();
    const hasNearbyInterior=index=>{
      if(witnesses.has(index))return witnesses.get(index);
      const q=reference.points[index],sample=angle=>insideAt({x:q.x+witnessRadius*Math.cos(angle),y:q.y+witnessRadius*Math.sin(angle)});
      // A retraced spur can be near an outside sample while having no filled
      // interior nearby. Require actual noncollinear interior witnesses.
      let found=false;
      for(let i=0;i<16&&!found;i++){
        const angle=i*Math.PI/8;
        found=sample(angle)&&(sample(angle+.1)||sample(angle-.1));
      }
      witnesses.set(index,found);
      return found;
    };
    let distance=0,outsideSamples=0;
    for(const p of subject.points){
      if(insideAt(p))continue;
      outsideSamples++;
      let nearest=Infinity,index=0;
      for(let i=0;i<reference.points.length;i++){
        const q=reference.points[i],squared=(p.x-q.x)**2+(p.y-q.y)**2;
        if(squared<nearest){nearest=squared;index=i;}
      }
      const gap=Math.sqrt(nearest);
      distance=Math.max(distance,gap);
      if(gap<=maxOutside+reference.halfStep+.01&&!hasNearbyInterior(index))
        throw Error('SVG path within fill needs nearby actual filled interior at an accepted boundary sample');
    }
    const lower=Math.max(0,distance-reference.halfStep-.01);
    const upper=distance+subject.halfStep+.01+(outsideSamples?witnessRadius:0);
    if(lower<=maxOutside&&upper>maxOutside)throw Error('SVG path within fill is ambiguous within the sampling allowance: '+lower.toFixed(3)+'–'+upper.toFixed(3)+' SVG units');
    return {within:upper<=maxOutside,distance,lower,upper,outsideSamples,subjectSamples:subject.points.length,referenceSamples:reference.points.length};
  }
  if(kind?.pathProximity){
    const {against,maxGap}=kind.pathProximity,matches=document.querySelectorAll(against);
    if(matches.length!==1||matches[0]===element)throw Error('SVG path proximity needs one distinct reference path');
    const other=matches[0];
    if(!element.ownerSVGElement||element.ownerSVGElement!==other.ownerSVGElement)
      throw Error('SVG path proximity needs paths in the same nearest SVG viewport');
    const sampleInterval=Math.min(.5,maxGap/2);
    const subject=observeSvgShape(element,{pathSample:true,sampleInterval}),reference=observeSvgShape(other,{pathSample:true,sampleInterval});
    if(subject.points.length*reference.points.length>4000000)
      throw Error('SVG path proximity exceeds the pair sampling limit');
    let distance=0;
    for(const p of subject.points){
      let nearest=Infinity;
      for(const q of reference.points)nearest=Math.min(nearest,(p.x-q.x)**2+(p.y-q.y)**2);
      distance=Math.max(distance,Math.sqrt(nearest));
    }
    // Every location on a continuous arc is within half a sample interval
    // of a sampled location under the conservative planar stretch bound.
    // Account for browser geometry precision as well as both sample gaps.
    const lower=Math.max(0,distance-reference.halfStep-.01),upper=distance+subject.halfStep+.01;
    if(lower<=maxGap&&upper>maxGap)throw Error('SVG path proximity is ambiguous within the sampling allowance: '+lower.toFixed(3)+'–'+upper.toFixed(3)+' SVG units');
    return {near:upper<=maxGap,distance,lower,upper,subjectSamples:subject.points.length,referenceSamples:reference.points.length};
  }
  if(kind?.textSeparation){
    const {against,minGapPx}=kind.textSeparation,matches=document.querySelectorAll(against);
    if(matches.length!==1||matches[0]===element)throw Error('SVG text separation needs a distinct text selector matching exactly once');
    const other=matches[0];
    if(!element.ownerSVGElement||element.ownerSVGElement!==other.ownerSVGElement)
      throw Error('SVG text separation needs two annotations in the same nearest SVG viewport');
    const annotations=[observeSvgShape(element,'text'),observeSvgShape(other,'text')];
    if(annotations.some(a=>!a.withinViewport))throw Error('SVG text separation needs two contained annotations');
    const [a,b]=[element,other].map(node=>node.getBoundingClientRect());
    const finiteBox=r=>[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.width>0&&r.height>0;
    if(!finiteBox(a)||!finiteBox(b))throw Error('SVG text separation needs finite rendered text rectangles');
    const gapPx=Math.round(Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),
      Math.max(0,a.top-b.bottom,b.top-a.bottom))*1000)/1000;
    return {separated:gapPx>=minGapPx,gapPx};
  }
  if(kind?.grid){
    if(element.namespaceURI!=='http://www.w3.org/2000/svg'||element.localName!=='svg'||!element.hasAttribute('viewBox'))
      throw Error('Circle grid needs a single SVG viewport with explicit viewBox');
    const circles=Array.from(element.querySelectorAll(kind.grid));
    if(circles.length>512||circles.some(c=>c.localName!=='circle'||c.ownerSVGElement!==element))
      throw Error('Circle grid needs up to 512 circles in the same nearest SVG viewport');
    const boxes=circles.map(c=>observeSvgShape(c,'circle'));
    const points=boxes.map(b=>({x:b.x+b.width/2,y:b.y+b.height/2}));
    // Group nearly equal computed centres; the tolerance accounts for the
    // three-decimal local geometry precision, not visible CSS displacement.
    const tolerance=.002;
    const round=n=>Math.round(n*1000)/1000;
    const axis=key=>{
      const groups=[];
      for(const point of [...points].sort((a,b)=>a[key]-b[key])){
        const last=groups.at(-1);
        if(last&&point[key]-last.start<=tolerance)last.points.push(point);
        else groups.push({start:point[key],points:[point]});
      }
      const centres=groups.map((group,index)=>{
        for(const point of group.points)point[key+'Index']=index;
        return group.points.reduce((sum,p)=>sum+p[key],0)/group.points.length;
      });
      const count=centres.length;
      const rawPitch=count>1?(centres.at(-1)-centres[0])/(count-1):null;
      const pitch=rawPitch===null?null:round(rawPitch);
      return {count,pitch,regular:count>1&&pitch>=.01&&centres.every((value,index)=>
        Math.abs(value-centres[0]-index*rawPitch)<=tolerance)};
    };
    const x=axis('x'),y=axis('y');
    const occupied=new Set(points.map(p=>p.xIndex+':'+p.yIndex));
    const count=boxes.length;
    const regular=x.regular&&y.regular&&occupied.size===count&&count===x.count*y.count;
    return {rows:y.count,columns:x.count,pitchX:x.pitch,pitchY:y.pitch,
      withinViewport:count>0&&boxes.every(b=>b.withinViewport),regular,count};
  }
  const jointPolygon=kind?.jointPolygon===true,strictRect=kind?.rectGeometry==='strip'||kind?.rectGeometry==='clearance',strokeRect=kind?.rectPaint==='stroke',endpoints=kind?.lineEndpoints===true,line=kind==='line'||endpoints,text=kind==='text',pathChord=kind?.pathChord===true,path=kind?.pathSample===true||pathChord,circleGeometry=kind?.circleGeometry===true,fillBoundary=kind?.fillBoundary===true,pathBounds=kind?.pathBounds===true;
  const strokePaint=strokeRect||line||(path&&!fillBoundary);
  const bounded=jointPolygon||strictRect||kind==='rect'||kind==='circle'||strokeRect||line||text||path||circleGeometry||pathBounds;
  const strictGeometry=jointPolygon||strictRect||line||text||path||circleGeometry||pathBounds;
  const label=jointPolygon?'SVG polygon joint':strictRect?'SVG rectangle '+kind.rectGeometry:pathBounds?'SVG path bounds':pathChord?'SVG path chord':circleGeometry?'SVG circle clearance':fillBoundary?'SVG filled outline':path?'SVG path proximity':endpoints?'SVG line endpoints':line?'Line direction':text?'SVG text bounds':kind==='circle'?'Circle bounds':bounded?'Rectangle bounds':'Area';
  const shape=jointPolygon?'polygon':strictRect?'rect':circleGeometry?'circle':path||pathBounds?'path':strokeRect?'rect':line?'line':bounded?kind:'polygon';
  if(element.namespaceURI!=='http://www.w3.org/2000/svg'||element.localName!==shape||!element.ownerSVGElement)
    throw Error(label+' needs one SVG '+shape+' in an SVG viewport');
  const svg=element.ownerSVGElement, style=getComputedStyle(element), rect=element.getBoundingClientRect();
  if(path||pathBounds){
    const d=style.d&&style.d!=='none'?style.d:element.getAttribute('d');
    const pathAnimation=Array.from(document.querySelectorAll('animate[attributeName="d"],set[attributeName="d"]'))
      .some(animation=>animation.targetElement===element||animation.parentElement===element);
    const moves=d?.match(/[Mm]/g)?.length||0;
    if(!d||d.length>65536||moves<1||moves>(pathBounds?64:1)||pathAnimation)
      throw Error(label+' needs '+(pathBounds?'bounded path data':'one continuous path')+' without explicit path-data animation');
    if(pathChord&&(/[Zz]/.test(d)||[style.markerStart,style.markerMid,style.markerEnd].some(value=>value&&value!=='none')))
      throw Error(label+' needs one open path without marker decorations');
    if(fillBoundary){
      if(d.match(/[Zz]/g)?.length!==1||!/[Zz]\s*["']?\s*\)?$/.test(d.trim()))
        throw Error(label+' needs one closed outline');
    }else if(path&&(style.strokeDasharray!=='none'||style.fill!=='none'||(style.vectorEffect&&style.vectorEffect!=='none')))
      throw Error(label+' needs one continuous solid-stroked unfilled path');
  }
  if(text){
    if(!element.textContent.trim()||!element.getNumberOfChars())throw Error(label+' need a nonempty text annotation');
    const spans=Array.from(element.querySelectorAll('*'));
    if(spans.length>64||spans.some(span=>span.namespaceURI!==element.namespaceURI||span.localName!=='tspan'))
      throw Error(label+' support only plain text and bounded tspan annotations');
    for(const span of spans){
      const css=getComputedStyle(span),alpha=css.fill.match(/\/\s*([\d.]+)%?\s*\)$/);
      if(css.display==='none'||css.visibility!=='visible'||Number(css.opacity)===0||Number(css.fillOpacity)===0||
         !CSS.supports('color',css.fill)||css.fill==='transparent'||/rgba\([^)]*,\s*0(?:\.0+)?\s*\)/.test(css.fill)||
         (alpha&&Number(alpha[1])===0)||parseFloat(css.fontSize)<=0||css.clipPath!=='none'||
         (css.maskImage&&css.maskImage!=='none')||(css.mask&&css.mask!=='none')||(css.filter&&css.filter!=='none')||
         [css.transform,css.rotate,css.scale,css.translate].some(value=>value&&value!=='none'))
        throw Error(label+' cannot verify hidden, clipped or independently transformed text spans');
    }
  }
  const visibleSolid=(paint,opacity)=>{
    const alpha=paint.match(/\/\s*([\d.]+)%?\s*\)$/);
    return CSS.supports('color',paint)&&paint!=='transparent'&&!/rgba\([^)]*,\s*0(?:\.0+)?\s*\)/.test(paint)&&
      !(alpha&&Number(alpha[1])===0)&&Number.isFinite(opacity)&&opacity>0;
  };
  const useStroke=strokePaint||(circleGeometry&&!visibleSolid(style.fill,Number(style.fillOpacity)));
  const paint=useStroke?style.stroke:style.fill;
  const paintOpacity=Number(useStroke?style.strokeOpacity:style.fillOpacity);
  const strokeWidth=useStroke?parseFloat(style.strokeWidth):0;
  const slashAlpha=(useStroke||text)?paint.match(/\/\s*([\d.]+)%?\s*\)$/):null;
  if(strictRect||jointPolygon||pathChord){
    const commaAlpha=paint.match(/^rgba\([^)]*,\s*([\d.]+%?)\s*\)$/),slashAlpha=paint.match(/\/\s*([\d.]+%?)\s*\)$/);
    const alpha=(commaAlpha||slashAlpha)?.[1]??'1';
    const opaque=alpha.endsWith('%')?parseFloat(alpha)===100:Number(alpha)===1;
    const rounded=strictRect&&([style.rx,style.ry].some(value=>value&&value!=='auto'&&parseFloat(value)!==0)||
      element.rx.animVal.value!==0||element.ry.animVal.value!==0);
    if(!visibleSolid(paint,paintOpacity)||!opaque||paintOpacity!==1||rounded)
      throw Error(label+' needs a visible opaque solid '+(strictRect?'square-cornered ':'')+(pathChord?'stroke':'fill'));
  }
  if((fillBoundary||pathBounds)&&!visibleSolid(paint,paintOpacity))throw Error(label+' needs a visible solid fill');
  if(circleGeometry&&(!visibleSolid(paint,paintOpacity)||
     (useStroke&&(style.strokeDasharray!=='none'||!Number.isFinite(strokeWidth)||strokeWidth<=0))))
    throw Error(label+' needs solid visible circle fill or stroke');
  if(style.visibility!=='visible'||paint==='none'||paint==='transparent'||
     /rgba\([^)]*,\s*0(?:\.0+)?\s*\)/.test(paint)||paintOpacity===0||
     (text&&(!CSS.supports('color',paint)||(slashAlpha&&Number(slashAlpha[1])===0)||!Number.isFinite(paintOpacity)))||
     (useStroke&&(!CSS.supports('color',paint)||(slashAlpha&&Number(slashAlpha[1])===0)||
       !Number.isFinite(paintOpacity)||!Number.isFinite(strokeWidth)||strokeWidth<=0))||
     !element.getClientRects().length||((line||path)?Math.max(rect.width,rect.height)<=0:rect.width<=0||rect.height<=0))
    throw Error(label+' needs a rendered '+(useStroke?'stroked':'filled')+' '+shape);
  let clipRect=rect,strokeRadius=0;
  if(pathChord){
    const join=style.strokeLinejoin,cap=style.strokeLinecap,miter=Number(style.strokeMiterlimit);
    if(!style.strokeWidth.endsWith('px')||!['miter','round','bevel'].includes(join)||!['butt','round','square'].includes(cap)||
       !Number.isFinite(miter)||miter<1||miter>100)
      throw Error(label+' needs a resolved stroke width and bounded ordinary joins and caps');
    // Conservative paint envelope, including sharp joins and square caps.
    strokeRadius=strokeWidth/2*Math.max(join==='miter'?miter:1,cap==='square'?Math.SQRT2:1);
    const physical=element.getScreenCTM();
    if(!physical||physical.is2D===false||![physical.a,physical.b,physical.c,physical.d].every(Number.isFinite))
      throw Error(label+' needs a finite planar stroke transform');
    const padX=strokeRadius*Math.hypot(physical.a,physical.c),padY=strokeRadius*Math.hypot(physical.b,physical.d);
    clipRect={left:rect.left-padX,right:rect.right+padX,top:rect.top-padY,bottom:rect.bottom+padY};
  }
  let planarClip=false;
  for(let parent=element;parent;parent=parent.parentElement){
    const css=getComputedStyle(parent);
    if(css.display==='none'||Number(css.opacity)===0||css.contentVisibility==='hidden')
      throw Error(label+' needs a visible '+shape);
    if((strictRect||jointPolygon||pathChord)&&(Number(css.opacity)!==1||css.mixBlendMode!=='normal'))
      throw Error(label+' needs opaque unblended '+shape+' geometry');
    const nonplanarGeometry=strictGeometry&&((css.perspective&&css.perspective!=='none')||
      (css.rotate&&css.rotate!=='none'&&css.rotate.trim().split(/\s+/).length>1)||
      [css.scale,css.translate].some(value=>value&&value!=='none'&&value.trim().split(/\s+/).length>2));
    if(css.clipPath!=='none'||(css.clip&&css.clip!=='auto')||(css.maskImage&&css.maskImage!=='none')||
       (css.mask&&css.mask!=='none')||css.transform.startsWith('matrix3d(')||nonplanarGeometry||(strictGeometry&&css.filter&&css.filter!=='none'))
      throw Error(label+' cannot verify clipped, masked, filtered or nonplanar shapes');
    if(strictGeometry&&parent!==element&&parent!==svg&&parent.namespaceURI==='http://www.w3.org/1999/xhtml'){
      const rootStyle=getComputedStyle(document.documentElement);
      const rootBoundary=parent===document.scrollingElement||(parent===document.body&&
        rootStyle.overflowX==='visible'&&rootStyle.overflowY==='visible');
      const paintContainment=/\b(?:paint|strict|content)\b/.test(css.contain)||css.contentVisibility==='auto';
      const clipX=paintContainment||['hidden','clip','auto','scroll'].includes(css.overflowX);
      const clipY=paintContainment||['hidden','clip','auto','scroll'].includes(css.overflowY);
      if(!rootBoundary&&(clipX||clipY)){
        planarClip=true;
        const boundary=parent.getBoundingClientRect(),sx=boundary.width/parent.offsetWidth,sy=boundary.height/parent.offsetHeight;
        const left=boundary.left+parent.clientLeft*sx,top=boundary.top+parent.clientTop*sy;
        const right=left+parent.clientWidth*sx,bottom=top+parent.clientHeight*sy;
        if(![left,right,top,bottom,sx,sy].every(Number.isFinite)||sx<=0||sy<=0||
           (clipX&&(clipRect.left<left-.5||clipRect.right>right+.5))||(clipY&&(clipRect.top<top-.5||clipRect.bottom>bottom+.5)))
          throw Error(label+' cross an independently clipped ancestor box');
        const radius=(value,span,scale)=>value.endsWith('%')?parseFloat(value)*span/100*scale:parseFloat(value)*scale;
        const corners=['TopLeft','TopRight','BottomRight','BottomLeft'].map(edge=>{
          const [x,y=x]=css['border'+edge+'Radius'].split(/\s+/);
          return [radius(x,parent.offsetWidth,sx),radius(y,parent.offsetHeight,sy)];
        });
        const [tl,tr,br,bl]=corners;
        if(corners.flat().some(n=>!Number.isFinite(n))||(clipX&&clipY&&((clipRect.left<left+tl[0]&&clipRect.top<top+tl[1])||
           (clipRect.right>right-tr[0]&&clipRect.top<top+tr[1])||(clipRect.right>right-br[0]&&clipRect.bottom>bottom-br[1])||
           (clipRect.left<left+bl[0]&&clipRect.bottom>bottom-bl[1]))))
          throw Error(label+' cross an ambiguous rounded clipping boundary');
      }
    }
    if(planarClip){
      const transform=css.transform==='none'?null:new DOMMatrixReadOnly(css.transform);
      const scale=css.scale&&css.scale!=='none'?css.scale.trim().split(/\s+/).map(Number):[];
      if((transform&&(!transform.is2D||Math.abs(transform.b)>1e-8||Math.abs(transform.c)>1e-8||transform.a<=0||transform.d<=0))||
         (css.rotate&&css.rotate!=='none'&&css.rotate!=='0deg')||scale.some(n=>!Number.isFinite(n)||n<=0)||
         (css.offsetPath&&css.offsetPath!=='none'))throw Error(label+' need an axis-aligned positive ancestor clip');
    }
    if(parent!==element&&(!bounded||parent!==svg)){
      const bounds=parent.getBoundingClientRect();
      if((['hidden','clip'].includes(css.overflowX)&&(clipRect.left<bounds.left-.5||clipRect.right>bounds.right+.5))||
         (['hidden','clip'].includes(css.overflowY)&&(clipRect.top<bounds.top-.5||clipRect.bottom>bounds.bottom+.5)))
        throw Error(label+' shape crosses a locked clipping boundary');
    }
    if(parent.matches('dialog:modal, :popover-open'))break;
  }
  const viewport=svg.getScreenCTM(), screenMatrix=element.getScreenCTM();
  if(!viewport||!screenMatrix||viewport.is2D===false||screenMatrix.is2D===false)
    throw Error(label+' needs finite planar SVG matrices');
  const matrix=viewport.inverse().multiply(screenMatrix);
  const determinant=matrix.a*matrix.d-matrix.b*matrix.c;
  if(![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f,determinant].every(Number.isFinite)||
     Math.abs(determinant)<1e-12)
    throw Error(label+' needs a nonsingular local SVG matrix');
  if(bounded){
    // A viewBox is the explicit local coordinate system for a proportional
    // diagram. Its CSS viewport may additionally crop it (e.g. slice).
    const vb=svg.viewBox?.animVal;
    if(!svg.hasAttribute('viewBox')||!vb||
       ![vb.x,vb.y,vb.width,vb.height].every(Number.isFinite)||vb.width<=0||vb.height<=0)
      throw Error(label+' need an explicit positive SVG viewBox');
    const aligned=m=>Math.abs(m.b)<=1e-8&&Math.abs(m.c)<=1e-8;
    if((!line&&!text&&!path&&!circleGeometry&&!jointPolygon&&!aligned(matrix))||!aligned(viewport))
      throw Error(label+' need '+(line||text||path||circleGeometry||jointPolygon?'an axis-aligned viewport matrix':'axis-aligned local and viewport matrices'));
    if(strictRect&&(matrix.a<=0||matrix.d<=0||viewport.a<=0||viewport.d<=0))
      throw Error(label+' needs positive upright axis-aligned matrices');
    const box=element.getBBox();
    const boxCorners=[[box.x,box.y],[box.x+box.width,box.y],
      [box.x,box.y+box.height],[box.x+box.width,box.y+box.height]];
    let points=jointPolygon?livePolygon(element,label).map(({x,y})=>[x,y]):boxCorners;
    if(line){
      // Use the live path rather than nominal x1/y1/x2/y2 attributes.
      const length=element.getTotalLength();
      if(!Number.isFinite(length)||length<=0)throw Error('Line direction needs a nonempty rendered path');
      const a=element.getPointAtLength(0),b=element.getPointAtLength(length);
      const tolerance=Math.min(.01,Math.max(.001,length*1e-6));
      if(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-length)>tolerance||
         [Math.min(a.x,b.x)-box.x,Math.min(a.y,b.y)-box.y,
          Math.abs(b.x-a.x)-box.width,Math.abs(b.y-a.y)-box.height].some(v=>!Number.isFinite(v)||Math.abs(v)>tolerance))
        throw Error('Line direction cannot reconcile its endpoints with the live path bounds');
      points=[[a.x,a.y],[b.x,b.y]];
    }
    const project=(m,source=points)=>source.map(([x,y])=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}));
    const boundsFor=points=>({
      left:Math.min(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),
      right:Math.max(...points.map(p=>p.x)),bottom:Math.max(...points.map(p=>p.y))
    });
    const localPoints=project(matrix),screenPoints=project(screenMatrix);
    let local=boundsFor(localPoints),screen=boundsFor(screenPoints),circle;
    if(circleGeometry){
      const scaleX=Math.hypot(matrix.a,matrix.b),scaleY=Math.hypot(matrix.c,matrix.d);
      if(Math.abs(scaleX-scaleY)>Math.max(scaleX,scaleY)*1e-8||
         Math.abs(matrix.a*matrix.c+matrix.b*matrix.d)>scaleX*scaleY*1e-8)
        throw Error(label+' needs a local planar similarity transform');
      if(![box.x,box.y,box.width,box.height].every(Number.isFinite)||box.width<=0||box.height<=0||Math.abs(box.width-box.height)>.001)
        throw Error(label+' needs a finite circular rendered geometry box');
      const radius=(box.width+box.height)/4,centre=[[box.x+box.width/2,box.y+box.height/2]];
      const [c]=project(matrix,centre),[v]=project(screenMatrix,centre);
      const r=radius*scaleX,rx=radius*Math.hypot(screenMatrix.a,screenMatrix.c),ry=radius*Math.hypot(screenMatrix.b,screenMatrix.d);
      if(![r,rx,ry].every(Number.isFinite)||r<.001||r>1e7||Math.min(rx,ry)<.25)
        throw Error(label+' needs a distinguishable rendered circular mark');
      local={left:c.x-r,top:c.y-r,right:c.x+r,bottom:c.y+r};
      screen={left:v.x-rx,top:v.y-ry,right:v.x+rx,bottom:v.y+ry};
      circle={x:c.x,y:c.y,radius:r};
    }
    if(Object.values(local).some(v=>!Number.isFinite(v)||Math.abs(v)>1e7)||
       ((line||path)?Math.hypot(local.right-local.left,local.bottom-local.top)<.001:
         local.right<=local.left||local.bottom<=local.top))
      throw Error(label+' exceeded supported finite geometry');
    const reconciles=bounds=>Object.keys(bounds).every(key=>Number.isFinite(bounds[key])&&Math.abs(bounds[key]-rect[key])<=.5);
    // A browser can report the transformed local bounding rectangle for a
    // rotated SVG line, larger than the actual projected segment. Reconcile
    // either known representation, using only the true endpoints below.
    if(!reconciles(screen)&&!((line||circleGeometry||jointPolygon)&&reconciles(boundsFor(project(screenMatrix,boxCorners)))))
      throw Error(label+' cannot reconcile the rendered border box');
    if(pathChord){
      const expand=(bounds,m)=>{
        const x=strokeRadius*Math.hypot(m.a,m.c),y=strokeRadius*Math.hypot(m.b,m.d);
        return {left:bounds.left-x,right:bounds.right+x,top:bounds.top-y,bottom:bounds.bottom+y};
      };
      local=expand(local,matrix);
      screen=expand(screen,screenMatrix);
    }
    const viewBox={left:vb.x,top:vb.y,right:vb.x+vb.width,bottom:vb.y+vb.height};
    const inside=(outer,inner,tolerance)=>inner.left>=outer.left-tolerance&&inner.top>=outer.top-tolerance&&
      inner.right<=outer.right+tolerance&&inner.bottom<=outer.bottom+tolerance;
    const css=getComputedStyle(svg);
    const inset=edge=>(parseFloat(css['border'+edge+'Width'])||0)+(parseFloat(css['padding'+edge])||0);
    const leftInset=inset('Left'),rightInset=inset('Right'),topInset=inset('Top'),bottomInset=inset('Bottom');
    const horizontal=leftInset+rightInset,vertical=topInset+bottomInset;
    let contained;
    if(svg.ownerSVGElement){
      // A nested SVG's DOMRect may be just its painted children, not its
      // viewport. Resolve the viewport lengths and meet/slice alignment
      // in its own user coordinates instead of treating that DOMRect as a clip.
      const length=(axis,cssValue)=>cssValue==='auto'?svg[axis].animVal.value:
        cssValue.endsWith('px')?parseFloat(cssValue):NaN;
      const w=length('width',css.width),h=length('height',css.height),aspect=svg.preserveAspectRatio?.animVal;
      if(horizontal||vertical||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||!aspect||
         aspect.align<1||aspect.align>10||![1,2].includes(aspect.meetOrSlice))
        throw Error(label+' need a supported nested SVG viewport');
      if(aspect.align===1)contained=true;
      else{
        const scale=aspect.meetOrSlice===2?Math.max(w/vb.width,h/vb.height):Math.min(w/vb.width,h/vb.height);
        const alignedWidth=w/scale,alignedHeight=h/scale,place=aspect.align-2;
        const left=vb.x-(alignedWidth-vb.width)*(place%3)/2;
        const top=vb.y-(alignedHeight-vb.height)*Math.floor(place/3)/2;
        contained=inside({left,top,right:left+alignedWidth,bottom:top+alignedHeight},local,.0005);
      }
    }else{
      const svgRect=svg.getBoundingClientRect();
      const outerWidth=parseFloat(css.width)+(css.boxSizing==='border-box'?0:horizontal);
      const outerHeight=parseFloat(css.height)+(css.boxSizing==='border-box'?0:vertical);
      if(!Number.isFinite(outerWidth)||!Number.isFinite(outerHeight)||outerWidth<=horizontal||outerHeight<=vertical)
        throw Error(label+' need a rendered SVG viewport box');
      const sx=svgRect.width/outerWidth,sy=svgRect.height/outerHeight;
      const visible={left:svgRect.left+(viewport.a>0?leftInset:rightInset)*sx,
        right:svgRect.right-(viewport.a>0?rightInset:leftInset)*sx,
        top:svgRect.top+(viewport.d>0?topInset:bottomInset)*sy,
        bottom:svgRect.bottom-(viewport.d>0?bottomInset:topInset)*sy};
      contained=inside(visible,screen,.5);
    }
    const round=n=>Math.round(n*1000)/1000;
    const withinViewport=inside(viewBox,local,.0005)&&contained;
    if(jointPolygon){
      if(!withinViewport||Math.min(screen.right-screen.left,screen.bottom-screen.top)<.5||typeof element.isPointInFill!=='function')
        throw Error(label+' needs contained distinguishable filled geometry');
      validateSimplePolygon(localPoints,label);
      return {vertices:localPoints,inverse:matrix.inverse()};
    }
    if(strictRect){
      if(!withinViewport||Math.min(screen.right-screen.left,screen.bottom-screen.top)<.25)
        throw Error(label+' needs contained distinguishable rectangle geometry');
      return {...local,widthPx:screen.right-screen.left,heightPx:screen.bottom-screen.top};
    }
    if(pathBounds){
      if(Math.min(rect.width,rect.height)<.5)throw Error(label+' needs distinguishable rendered filled geometry');
      const length=element.getTotalLength(),stretch=Math.max(Math.abs(matrix.a),Math.abs(matrix.d));
      const steps=Math.ceil(length*stretch/.25),inverse=matrix.inverse();
      if(!Number.isFinite(length)||length<=0||!Number.isFinite(stretch)||steps<1||steps>8192||typeof element.isPointInFill!=='function')
        throw Error(label+' exceeds the bounded filled-path observation limit');
      const samples=Array.from({length:steps+1},(_,i)=>{
        const p=element.getPointAtLength(length*i/steps);
        return {x:matrix.a*p.x+matrix.c*p.y+matrix.e,y:matrix.b*p.x+matrix.d*p.y+matrix.f};
      });
      if(samples.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error(label+' needs finite path samples');
      const witnessRadius=.05,edgeLimit=.2,insideAt=p=>element.isPointInFill(new DOMPoint(p.x,p.y).matrixTransform(inverse));
      const edgeDistances=[];
      for(const [axis,edge] of [['x',local.left],['x',local.right],['y',local.top],['y',local.bottom]]){
        const candidates=samples.filter(p=>Math.abs(p[axis]-edge)<=edgeLimit).sort((a,b)=>Math.abs(a[axis]-edge)-Math.abs(b[axis]-edge));
        const cross=axis==='x'?'y':'x',spatial=[...candidates].sort((a,b)=>a[cross]-b[cross]);
        const distributedCount=Math.min(64,spatial.length);
        const distributed=Array.from({length:distributedCount},(_,i)=>spatial[Math.round(i*(spatial.length-1)/Math.max(1,distributedCount-1))]);
        const probes=new Set([...candidates.slice(0,64),...distributed]);
        let best=Infinity;
        // A path box can include retraced or cancelled subpaths. Bound both
        // the closest and spatially distributed candidates, and look for
        // nearby non-collinear filled interior witnesses at each extent.
        for(const p of probes){
          const witness=angle=>({x:p.x+witnessRadius*Math.cos(angle),y:p.y+witnessRadius*Math.sin(angle)});
          for(let i=0;i<16;i++){
            const angle=i*Math.PI/8,a=witness(angle),b=witness(angle+.1);
            if(insideAt(a)&&insideAt(b))best=Math.min(best,Math.max(Math.abs(a[axis]-edge),Math.abs(b[axis]-edge)));
            if(best<=edgeLimit)break;
          }
          if(best<=edgeLimit)break;
        }
        if(best>edgeLimit)throw Error(label+' needs actual filled interior near every geometric extent');
        edgeDistances.push(round(best));
      }
      const x=round(local.left),y=round(local.top),width=round(local.right-local.left),height=round(local.bottom-local.top);
      if(width<=0||height<=0||width>1e7||height>1e7)throw Error(label+' exceed supported size precision');
      return {x,y,width,height,withinViewport,edgeWitnessDistances:edgeDistances,subjectSamples:samples.length};
    }
    if(circleGeometry){
      if(!withinViewport)throw Error(label+' needs contained circular geometry');
      return circle;
    }
    if(pathChord){
      if(!withinViewport)throw Error(label+' needs contained stroked geometry');
      const length=element.getTotalLength(),start=element.getPointAtLength(0),end=element.getPointAtLength(length);
      if(!Number.isFinite(length)||length<=0||typeof element.isPointInStroke!=='function'||
         [start.x,start.y,end.x,end.y].some(n=>!Number.isFinite(n)))
        throw Error(label+' needs a finite live open path');
      const minimumScale=Math.abs(screenMatrix.a*screenMatrix.d-screenMatrix.b*screenMatrix.c)/
        ((Math.hypot(screenMatrix.a+screenMatrix.d,screenMatrix.b-screenMatrix.c)+
          Math.hypot(screenMatrix.a-screenMatrix.d,screenMatrix.b+screenMatrix.c))/2);
      if(!Number.isFinite(minimumScale)||strokeWidth*minimumScale<.5)
        throw Error(label+' needs distinguishable physical stroke paint');
      const source=[[start.x,start.y],[end.x,end.y]], [a,b]=project(matrix,source),[u,v]=project(screenMatrix,source);
      const chordPx=Math.hypot(v.x-u.x,v.y-u.y);
      if(!Number.isFinite(chordPx)||chordPx<.5||Math.hypot(b.x-a.x,b.y-a.y)<.001)
        throw Error(label+' needs distinguishable directed endpoints');
      for(const fraction of [.1,.5,.9]){
        const point=element.getPointAtLength(length*fraction);
        if(!element.isPointInStroke(point))throw Error(label+' needs actual stroke witnesses along the path');
      }
      const startPoint={x:round(a.x),y:round(a.y)},endPoint={x:round(b.x),y:round(b.y)};
      if(Math.hypot(endPoint.x-startPoint.x,endPoint.y-startPoint.y)<.001-1e-9)
        throw Error(label+' endpoints are indistinguishable at local precision');
      return {start:startPoint,end:endPoint,
        dx:round(b.x-a.x),dy:round(b.y-a.y),chordPx,length};
    }
    if(path){
      if(!withinViewport)throw Error(label+' needs contained path geometry');
      const length=element.getTotalLength();
      // Largest singular value of the two-dimensional linear transform.
      const stretch=(Math.hypot(matrix.a+matrix.d,matrix.b-matrix.c)+Math.hypot(matrix.a-matrix.d,matrix.b+matrix.c))/2;
      const steps=Math.ceil(length*stretch/kind.sampleInterval);
      if(!Number.isFinite(length)||length<=0||!Number.isFinite(stretch)||steps<1||steps>8192)
        throw Error(label+' exceeds the bounded arc sampling limit');
      const points=Array.from({length:steps+1},(_,i)=>{
        const p=element.getPointAtLength(length*i/steps);
        return {x:matrix.a*p.x+matrix.c*p.y+matrix.e,y:matrix.b*p.x+matrix.d*p.y+matrix.f};
      });
      if(points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>1e7||Math.abs(p.y)>1e7))
        throw Error(label+' has invalid sampled coordinates');
      const halfStep=length*stretch/(2*steps);
      if(fillBoundary){
        const first=element.getPointAtLength(0),last=element.getPointAtLength(length);
        if(Math.hypot(first.x-last.x,first.y-last.y)>.001||typeof element.isPointInFill!=='function')
          throw Error(label+' needs one closed rendered fill boundary');
        let interior=false;
        for(let y=1;y<10&&!interior;y++)for(let x=1;x<10&&!interior;x++)
          interior=element.isPointInFill(new DOMPoint(box.x+box.width*x/10,box.y+box.height*y/10));
        if(!interior)throw Error(label+' needs a distinguishable filled interior');
        return {points,halfStep,inverse:matrix.inverse()};
      }
      return {points,halfStep};
    }
    if(line){
      const [a,b]=localPoints,[u,v]=screenPoints;
      if(Math.hypot(v.x-u.x,v.y-u.y)<.5)
        throw Error('Line direction needs a distinguishable rendered segment');
      if(endpoints){
        const startX=round(a.x),startY=round(a.y),endX=round(b.x),endY=round(b.y);
        if(startX===endX&&startY===endY)throw Error(label+' are indistinguishable at local precision');
        return {startX,startY,endX,endY,withinViewport};
      }
      const degrees=(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+360)%360;
      return {degrees:round(degrees)%360,withinViewport};
    }
    const x=round(local.left),y=round(local.top),width=round(local.right-local.left),height=round(local.bottom-local.top);
    if(width<=0||height<=0||width>1e7||height>1e7)throw Error(label+' exceed supported size precision');
    return {x,y,width,height,withinViewport};
  }
  const vertices=livePolygon(element,'Area').map(({x,y})=>({
    x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f
  }));
  if(vertices.some(({x,y})=>!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1e7||Math.abs(y)>1e7))
    throw Error('Area vertices exceeded finite coordinate bounds');
  validateSimplePolygon(vertices,'Area');
  const origin=vertices[0];
  let twice=0;
  for(let i=1;i<vertices.length-1;i++){
    const a=vertices[i],b=vertices[i+1];
    twice+=(a.x-origin.x)*(b.y-origin.y)-(a.y-origin.y)*(b.x-origin.x);
  }
  const area=Math.round(Math.abs(twice)/2);
  if(!Number.isSafeInteger(area)||area<=0)throw Error('Area is outside the supported positive integer range');
  return area;
}

// Explicit leaf-text / SVG-shape geometry only. This compares rendered
// axis-aligned text-fragment and shape boxes, not empty SVG viewport space.
function observeTextGeometry(label,{against,minGapPx,advance,whitespace}) {
  const singleLine=advance||whitespace!==undefined;
  const html='http://www.w3.org/1999/xhtml',svg='http://www.w3.org/2000/svg';
  if(label.namespaceURI!==html||label.childElementCount||!label.textContent.trim())
    throw Error('Text geometry needs one leaf HTML text element');
  if(singleLine&&(label.childNodes.length!==1||label.firstChild.nodeType!==Node.TEXT_NODE||label.textContent.length>(advance?256:64)))
    throw Error(advance?'Text range advance needs one plain text node up to 256 characters':'Text whitespace needs one plain text node up to 64 characters');
  if(whitespace!==undefined&&!/^[\x20-\x7e]+$/.test(label.textContent))throw Error('Text whitespace needs printable ASCII text');
  const paintVisible=value=>value&&CSS.supports('color',value)&&value!=='transparent'&&
    !/rgba\([^)]*,\s*0(?:\.0+)?\s*\)/.test(value)&&!/\/\s*0(?:\.0+)?%?\s*\)$/.test(value);
  const labelStyle=getComputedStyle(label),fontSizePx=parseFloat(labelStyle.fontSize);
  if(!paintVisible(labelStyle.webkitTextFillColor||labelStyle.color)||!Number.isFinite(fontSizePx)||fontSizePx<=0)
    throw Error('Text geometry needs visible text paint');
  if(singleLine&&(labelStyle.writingMode!=='horizontal-tb'||fontSizePx<1||fontSizePx>10000))
    throw Error(advance?'Text range advance needs a bounded horizontal font size':'Text whitespace needs a bounded horizontal font size');
  if(whitespace!==undefined&&(labelStyle.direction!=='ltr'||/override|plaintext/.test(labelStyle.unicodeBidi)||
     (labelStyle.textTransform&&labelStyle.textTransform!=='none')))
    throw Error('Text whitespace needs ordinary left-to-right untransformed text');
  if(whitespace!==undefined&&['::before','::after'].some(pseudo=>!['none','normal','\"\"',"''"].includes(getComputedStyle(label,pseudo).content)))
    throw Error('Text whitespace needs a leaf without generated content');
  const range=document.createRange();range.selectNodeContents(label);
  const rectangles=Array.from(range.getClientRects()),fragments=rectangles.filter(r=>r.width>0&&r.height>0);
  const finiteBox=r=>[r.left,r.right,r.top,r.bottom,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0;
  if(!fragments.length||fragments.length>64||!fragments.every(finiteBox))
    throw Error('Text geometry needs finite rendered text boxes');
  if(advance&&(rectangles.length!==1||fragments.length!==1||fragments[0].width<.5||fragments[0].width>1e5))
    throw Error('Text range advance needs one bounded unfragmented rendered line');
  const checkVisible=(node,boxes)=>{
    for(let parent=node;parent;parent=parent.parentElement){
      const css=getComputedStyle(parent);
      if(css.display==='none'||css.visibility!=='visible'||Number(css.opacity)===0||css.contentVisibility==='hidden')
        throw Error('Text geometry needs visible label and mark');
      if(css.clipPath!=='none'||(css.clip&&css.clip!=='auto')||(css.maskImage&&css.maskImage!=='none')||
         (css.mask&&css.mask!=='none')||(css.filter&&css.filter!=='none')||css.transform.startsWith('matrix3d(')||
         (css.perspective&&css.perspective!=='none'))
        throw Error('Text geometry cannot verify clipped, masked, filtered or nonplanar geometry');
      if(singleLine&&(parent.namespaceURI!==html||[css.transform,css.scale,css.rotate,css.translate,css.offsetPath].some(v=>v&&v!=='none')||
         (css.zoom&&css.zoom!=='normal'&&Number(css.zoom)!==1)))
        throw Error(advance?'Text range advance needs an untransformed horizontal HTML coordinate system':'Text whitespace needs an untransformed horizontal HTML coordinate system');
      const ownTextBox=parent===label&&!['inline','contents'].includes(css.display);
      if(parent!==node||ownTextBox){
        const locked=value=>['hidden','clip'].includes(value),clipped=value=>locked(value)||['auto','scroll'].includes(value);
        const rootCSS=getComputedStyle(document.documentElement);
        const rootBoundary=parent===document.scrollingElement||(parent===document.body&&
          rootCSS.overflowX==='visible'&&rootCSS.overflowY==='visible');
        if(rootBoundary){
          if(boxes.some(box=>(locked(css.overflowX)&&(box.left<-.5||box.right>document.documentElement.clientWidth+.5))||
            (locked(css.overflowY)&&(box.top<-.5||box.bottom>document.documentElement.clientHeight+.5))))
            throw Error('Text geometry crosses a locked viewport');
        }else{
          const paintContainment=/\b(?:paint|strict|content)\b/.test(css.contain)||css.contentVisibility==='auto';
          const clipX=paintContainment||clipped(css.overflowX),clipY=paintContainment||clipped(css.overflowY);
          if(clipX||clipY){
            const boundary=parent.getBoundingClientRect(),isHTML=parent.namespaceURI===html;
            const sx=isHTML?boundary.width/parent.offsetWidth:1,sy=isHTML?boundary.height/parent.offsetHeight:1;
            const left=isHTML?boundary.left+parent.clientLeft*sx:boundary.left,top=isHTML?boundary.top+parent.clientTop*sy:boundary.top;
            const right=isHTML?left+parent.clientWidth*sx:boundary.right,bottom=isHTML?top+parent.clientHeight*sy:boundary.bottom;
            if(![left,top,right,bottom,sx,sy].every(Number.isFinite)||sx<=0||sy<=0||
              boxes.some(box=>(clipX&&(box.left<left-.5||box.right>right+.5))||(clipY&&(box.top<top-.5||box.bottom>bottom+.5))))
              throw Error('Text geometry crosses an independent clipping boundary');
          }
        }
      }
      if(parent.matches('dialog:modal, :popover-open'))break;
    }
  };
  checkVisible(label,fragments);
  if(whitespace!==undefined){
    const raw=label.textContent,node=label.firstChild,positions=[];
    for(let index=0;index<raw.length;index++){
      const character=document.createRange();character.setStart(node,index);character.setEnd(node,index+1);
      const boxes=Array.from(character.getClientRects());
      if(boxes.length>1)throw Error('Text whitespace needs unfragmented character ranges');
      const box=boxes[0];
      if(raw[index]===' '&&(!box||box.width===0)){
        positions.push({index,space:true,box:null,advanceEm:0});continue;
      }
      if(!box||!finiteBox(box))throw Error('Text whitespace needs finite visible character boxes');
      positions.push({index,space:raw[index]===' ',box,advanceEm:box.width/fontSizePx});
    }
    const visible=positions.filter(item=>item.box),boxes=visible.map(item=>item.box);
    if(!boxes.length||Math.min(...boxes.map(box=>box.bottom))-Math.max(...boxes.map(box=>box.top))<.5)
      throw Error('Text whitespace needs one physical rendered line');
    checkVisible(label,boxes);
    const tolerance=1;
    const ordered=visible.every((item,i)=>i===0||(item.box.left>=visible[i-1].box.left-tolerance&&item.box.right>=visible[i-1].box.right-tolerance));
    const spaces=positions.filter(item=>item.space).map(item=>{
      const previous=positions[item.index-1]?.box,next=positions[item.index+1]?.box,box=item.box;
      const clear=box?Math.max(0,Math.min(box.right,next?.left??box.right)-Math.max(box.left,previous?.right??box.left)):0;
      return {index:item.index,advanceEm:item.advanceEm,clearAdvanceEm:clear/fontSizePx,distinct:clear>=.5};
    });
    const preserved=ordered&&spaces.length>0&&spaces.every(space=>space.distinct&&space.advanceEm>=whitespace&&space.clearAdvanceEm>=whitespace);
    return {text:raw,minSpaceEm:whitespace,fontSizePx,ordered,preserved,spaces,
      positions:positions.map(item=>({index:item.index,leftPx:item.box?item.box.left-fragments[0].left:null,widthPx:item.box?.width??0}))};
  }
  if(advance){
    const widthPx=fragments[0].width;
    return {widthPx,fontSizePx,advanceEm:widthPx/fontSizePx};
  }
  const targets=document.querySelectorAll(against);
  if(targets.length!==1)throw Error('Graphic selector must match exactly once');
  const mark=targets[0];
  if(mark.namespaceURI!==svg||!['path','polygon','polyline','rect','circle','ellipse','line'].includes(mark.localName))
    throw Error('Label separation needs one SVG geometry shape');
  const markStyle=getComputedStyle(mark);
  if(!(paintVisible(markStyle.fill)&&Number(markStyle.fillOpacity)>0)&&
     !(paintVisible(markStyle.stroke)&&Number(markStyle.strokeOpacity)>0&&parseFloat(markStyle.strokeWidth)>0))
    throw Error('Label separation needs visible graphic paint');
  const shape=mark.getBoundingClientRect();
  if(!finiteBox(shape))throw Error('Label separation needs a finite rendered shape box');
  const matrix=mark.getScreenCTM(),determinant=matrix&&matrix.a*matrix.d-matrix.b*matrix.c;
  if(!matrix||matrix.is2D===false||![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f,determinant].every(Number.isFinite)||Math.abs(determinant)<1e-12)
    throw Error('Label separation needs nonsingular planar rendered SVG geometry');
  checkVisible(mark,[shape]);
  const clearance=r=>Math.hypot(Math.max(0,shape.left-r.right,r.left-shape.right),
    Math.max(0,shape.top-r.bottom,r.top-shape.bottom));
  const gapPx=Math.round(Math.min(...fragments.map(clearance))*1000)/1000;
  return {separated:gapPx>=minGapPx,gapPx};
}

// Explicit HTML boxes. The mark can sit in a separate lane or overhang an
// endpoint. Its centre on the declared physical axis is the only measurement.
function observeTrackGeometry(mark,{against,axis,partition}) {
  const html='http://www.w3.org/1999/xhtml';
  const visibleColor=color=>CSS.supports('color',color)&&color!=='transparent'&&
    !/rgba\([^)]*,\s*0(?:\.0+)?\s*\)/.test(color)&&
    !/\/\s*0(?:\.0+)?%?\s*\)$/.test(color);
  const box=node=>{
    if(node.namespaceURI!==html||node.getClientRects().length!==1||
       (node.checkVisibility&&!node.checkVisibility({visibilityProperty:true,opacityProperty:true,contentVisibilityAuto:true})))
      throw Error('Track position needs one visible, unfragmented HTML box for each role');
    const css=getComputedStyle(node),rect=node.getBoundingClientRect();
    const hasBorder=['Top','Right','Bottom','Left'].some(edge=>
      !['none','hidden'].includes(css['border'+edge+'Style'])&&parseFloat(css['border'+edge+'Width'])>0&&
      visibleColor(css['border'+edge+'Color']));
    const colorClip=css.backgroundClip.split(',').at(-1).trim();
    if(!(visibleColor(css.backgroundColor)&&['border-box','padding-box','content-box'].includes(colorClip))&&!hasBorder)
      throw Error('Track position needs a visible solid background or border for each role');
    if(![rect.left,rect.right,rect.top,rect.bottom,rect.width,rect.height].every(Number.isFinite)||
       rect.width<.5||rect.height<.5)
      throw Error('Track position needs finite nonempty rendered boxes');
    for(let parent=node;parent;parent=parent.parentElement){
      if(parent.namespaceURI!==html)throw Error('Track position needs an HTML coordinate system');
      const style=getComputedStyle(parent);
      if(style.display==='none'||style.visibility!=='visible'||Number(style.opacity)===0||style.contentVisibility==='hidden')
        throw Error('Track position needs visible mark and track');
      if(style.clipPath!=='none'||(style.clip&&style.clip!=='auto')||(style.maskImage&&style.maskImage!=='none')||
         (style.mask&&style.mask!=='none')||(style.filter&&style.filter!=='none'))
        throw Error('Track position cannot verify clipped, masked or filtered boxes');
      const matrix=style.transform==='none'?null:new DOMMatrixReadOnly(style.transform);
      const scale=style.scale&&style.scale!=='none'?style.scale.trim().split(/\s+/).map(Number):[];
      // Standalone translate is axis-aligned when limited to x/y; keep CSS
      // expressions as one component rather than counting their inner spaces.
      const translate=style.translate&&style.translate!=='none'?style.translate.match(/(?:[a-z]+\([^()]*\)|[^\s()]+)/g)||[]:[];
      if((matrix&&(!matrix.is2D||![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f].every(Number.isFinite)||
          Math.abs(matrix.b)>1e-8||Math.abs(matrix.c)>1e-8||matrix.a<=0||matrix.d<=0))||
         (style.perspective&&style.perspective!=='none')||(style.offsetPath&&style.offsetPath!=='none')||
         (style.rotate&&style.rotate!=='none'&&style.rotate!=='0deg')||
         scale.length>2||scale.some(n=>!Number.isFinite(n)||n<=0)||translate.length>2)
        throw Error('Track position needs a positive axis-aligned planar coordinate system');
      if(parent!==node){
        const locked=value=>['hidden','clip'].includes(value);
        const clipped=value=>locked(value)||['auto','scroll'].includes(value);
        const rootStyle=getComputedStyle(document.documentElement);
        const rootBoundary=parent===document.scrollingElement||(parent===document.body&&
          rootStyle.overflowX==='visible'&&rootStyle.overflowY==='visible');
        if(rootBoundary){
          if((locked(style.overflowX)&&(rect.left<-.5||rect.right>document.documentElement.clientWidth+.5))||
             (locked(style.overflowY)&&(rect.top<-.5||rect.bottom>document.documentElement.clientHeight+.5)))
            throw Error('Track position crosses a locked viewport');
        }else if(clipped(style.overflowX)||clipped(style.overflowY)){
          const boundary=parent.getBoundingClientRect();
          const sx=boundary.width/parent.offsetWidth,sy=boundary.height/parent.offsetHeight;
          const left=boundary.left+parent.clientLeft*sx,top=boundary.top+parent.clientTop*sy;
          if((clipped(style.overflowX)&&(!Number.isFinite(sx)||rect.left<left-.5||rect.right>left+parent.clientWidth*sx+.5))||
             (clipped(style.overflowY)&&(!Number.isFinite(sy)||rect.top<top-.5||rect.bottom>top+parent.clientHeight*sy+.5)))
            throw Error('Track position crosses a clipped ancestor box');
        }
      }
      if(parent.matches('dialog:modal, :popover-open'))break;
    }
    return rect;
  };
  if(partition){
    const track=mark,t=box(track),css=getComputedStyle(track);
    const edges=['Top','Right','Bottom','Left'];
    const corners=['TopLeft','TopRight','BottomLeft','BottomRight'];
    const rectangular=style=>corners.every(corner=>style['border'+corner+'Radius'].split(/\s+/).every(value=>parseFloat(value)===0));
    const border=Object.fromEntries(edges.map(edge=>[edge,parseFloat(css['border'+edge+'Width'])]));
    const outerWidth=parseFloat(css.width)+(css.boxSizing==='border-box'?0:border.Left+border.Right);
    const outerHeight=parseFloat(css.height)+(css.boxSizing==='border-box'?0:border.Top+border.Bottom);
    if(!rectangular(css)||edges.some(edge=>parseFloat(css['padding'+edge])!==0)||
       ![outerWidth,outerHeight,...Object.values(border)].every(Number.isFinite)||
       outerWidth<=border.Left+border.Right||outerHeight<=border.Top+border.Bottom)
      throw Error('Track partition needs a rectangular track with zero padding and finite content box');
    const sx=t.width/outerWidth,sy=t.height/outerHeight;
    if(Math.abs(outerWidth-border.Left-border.Right-track.clientWidth)>1||Math.abs(outerHeight-border.Top-border.Bottom-track.clientHeight)>1)
      throw Error('Track partition cannot verify a track with scrollbar or ambiguous content box');
    const inner={left:t.left+border.Left*sx,right:t.right-border.Right*sx,
      top:t.top+border.Top*sy,bottom:t.bottom-border.Bottom*sy};
    const [start,end,crossStart,crossEnd]=axis==='x'?['left','right','top','bottom']:['top','bottom','left','right'];
    const span=inner[end]-inner[start];
    if(!Number.isFinite(span)||span<8||span>1e5||inner[crossEnd]-inner[crossStart]<.5)
      throw Error('Track partition needs a distinguishable bounded content span of at least 8 CSS pixels');
    const nodes=Array.from(track.querySelectorAll(partition.children));
    if(nodes.length<2||nodes.length>32||nodes.some(node=>node.parentElement!==track)||
       Array.from(track.children).some(node=>!nodes.includes(node)&&getComputedStyle(node).display!=='none'))
      throw Error('Track partition needs all 2–32 direct rendered segment boxes');
    const boxes=nodes.map(node=>{
      const id=node.getAttribute(partition.name),style=getComputedStyle(node),rect=box(node);
      if(!id?.trim()||id.length>120)throw Error('Track partition needs exact nonempty segment identities');
      if(!rectangular(style)||style.backgroundImage!=='none'||style.backgroundClip!=='border-box'||!/^rgb\(/.test(style.backgroundColor)||
         Number(style.opacity)!==1||style.mixBlendMode!=='normal')
        throw Error('Track partition needs solid rectangular segment fills');
      return {id,rect};
    }).sort((a,b)=>a.rect[start]-b.rect[start]);
    if(new Set(boxes.map(item=>item.id)).size!==boxes.length)
      throw Error('Track partition needs distinct segment identities');
    const near=(a,b)=>Math.abs(a-b)<=.5+1e-9;
    const contiguous=boxes.every(({rect},index)=>near(rect[start],index?boxes[index-1].rect[end]:inner[start])&&
      near(rect[crossStart],inner[crossStart])&&near(rect[crossEnd],inner[crossEnd]))&&near(boxes.at(-1).rect[end],inner[end]);
    return {segments:boxes.map(({id,rect})=>({id,start:(rect[start]-inner[start])/span,end:(rect[end]-inner[start])/span})),
      trackSpanPx:span,contiguous};
  }
  const matches=document.querySelectorAll(against);
  if(matches.length!==1||matches[0]===mark)throw Error('Track selector must resolve to one distinct element');
  const track=matches[0];
  const t=box(track),m=box(mark);
  const span=axis==='x'?t.width:t.height;
  const offset=axis==='x'?(m.left+m.right)/2-t.left:(m.top+m.bottom)/2-t.top;
  if(span<8||span>1e7||!Number.isFinite(offset)||Math.abs(offset)>1e7)
    throw Error('Track position needs a distinguishable bounded span of at least 8 CSS pixels');
  return {fraction:offset/span,trackSpanPx:span,
    withinTrack:offset>=-.5&&offset<=span+.5};
}

export function sameAssertionValue(property,actual,expected) {
  if(property==='attributeSequence')return Array.isArray(actual)&&Array.isArray(expected)&&
    actual.length===expected.length&&actual.every((value,index)=>value===expected[index]);
  if(property==='svgCircleRing')return !!actual&&!!expected&&actual.regular===true&&actual.withinViewport===true&&expected.regular!==false&&
    ['centerX','centerY','ringRadius','markRadius','startAngleDeg'].every(key=>actual[key]===expected[key])&&
    Array.isArray(actual.values)&&Array.isArray(expected.values)&&actual.values.length===expected.values.length&&
    actual.values.every((value,index)=>value===expected.values[index]);
  if(property==='svgCircleGrid')return !!actual&&!!expected&&actual.regular===true&&expected.regular!==false&&
    ['rows','columns','pitchX','pitchY','withinViewport'].every(key=>actual[key]===expected[key]);
  if(property==='svgPathChord'){
    const point=p=>p&&['x','y'].every(key=>Number.isFinite(p[key])&&Math.abs(p[key])<=1e7);
    const valid=v=>!!v&&!!point(v.start)&&!!point(v.end)&&Math.hypot(v.end.x-v.start.x,v.end.y-v.start.y)>=.001-1e-9;
    return valid(actual)&&valid(expected)&&['start','end'].every(side=>['x','y'].every(key=>
      Math.abs(actual[side][key]-expected[side][key])<=.001+1e-9));
  }
  if(property==='svgLineDirection'){
    if(!actual||!expected||actual.withinViewport!==expected.withinViewport||
       ![actual.degrees,expected.degrees].every(n=>Number.isFinite(n)&&n>=0&&n<360))return false;
    const difference=Math.abs(actual.degrees-expected.degrees);
    return Math.min(difference,360-difference)<=.001+1e-9;
  }
  if(property==='svgLineEndpoints'){
    if(!actual||!expected||typeof expected.withinViewport!=='boolean'||actual.withinViewport!==expected.withinViewport)return false;
    const valid=value=>['startX','startY','endX','endY'].every(key=>Number.isFinite(value[key])&&Math.abs(value[key])<=1e7)&&
      (value.startX!==value.endX||value.startY!==value.endY);
    return valid(actual)&&valid(expected)&&['startX','startY','endX','endY'].every(key=>Math.abs(actual[key]-expected[key])<=.001+1e-9);
  }
  if(property==='svgTextStrip'){
    const values=Array.isArray(expected)?expected:expected?.values;
    return !!actual?.aligned&&!!actual.separated&&(Array.isArray(expected)||!!expected?.aligned&&!!expected.separated)&&
      Array.isArray(actual.values)&&Array.isArray(values)&&actual.values.length===values.length&&
      actual.values.every((value,i)=>value===values[i]);
  }
  if(property==='svgCircleClearance')return !!actual&&!!expected&&
    ['gap','subjectRadius','referenceRadius'].every(key=>Number.isFinite(actual[key])&&Number.isFinite(expected[key])&&
      Math.abs(actual[key]-expected[key])<=.001+1e-9)&&actual.subjectRadius>0&&actual.referenceRadius>0&&
    expected.subjectRadius>0&&expected.referenceRadius>0;
  if(property==='svgTextBounds')return !!actual&&!!expected&&typeof expected.withinViewport==='boolean'&&
    [actual.x,actual.y,actual.width,actual.height].every(Number.isFinite)&&actual.width>0&&actual.height>0&&actual.withinViewport===expected.withinViewport;
  if(property==='textWhitespace')return !!actual&&!!expected&&actual.preserved===true&&expected.preserved!==false&&
    typeof actual.text==='string'&&actual.text===expected.text&&actual.minSpaceEm===expected.minSpaceEm;
  if(property==='textRangeAdvance'){
    if(!actual||!expected||![actual.widthPx,actual.fontSizePx,actual.advanceEm,expected.advanceEm].every(Number.isFinite)||
       actual.widthPx<.5||actual.fontSizePx<1||actual.advanceEm<=0||expected.advanceEm<=0)return false;
    const secondSize=expected.fontSizePx;
    if(secondSize!==undefined&&(!Number.isFinite(secondSize)||secondSize<1))return false;
    const tolerance=1/actual.fontSizePx+(secondSize===undefined?0:1/secondSize);
    return Math.abs(actual.advanceEm-expected.advanceEm)<=tolerance+Number.EPSILON*8;
  }
  if(property==='rasterColorSamples')return sameRasterSampleValue(actual,expected);
  if(property==='svgRectClearance'){
    const fields=['left','right','top','bottom'];
    const measurable=value=>value?.withinViewport===true&&
      [value.reference?.widthPx,value.reference?.heightPx,value.subject?.widthPx,value.subject?.heightPx,
        ...fields.map(key=>value[key])].every(Number.isFinite)&&
      value.reference.widthPx>=8&&value.reference.heightPx>=8&&value.subject.widthPx>=.25&&value.subject.heightPx>=.25&&
      value.left+value.right<1&&value.top+value.bottom<1;
    if(!measurable(actual)||!expected)return false;
    const observed=expected.reference!==undefined;
    if(observed&&!measurable(expected))return false;
    const tolerance=observed?2e-5:1e-5;
    return fields.every(key=>Number.isFinite(expected[key])&&Math.abs(actual[key]-expected[key])<=tolerance);
  }
  if(property==='svgRectStrip'){
    const measurable=value=>value?.contiguous===true&&value.aligned===true&&value.withinViewport===true&&
      [value.stockSpan,value.stockSpanPx,value.crossSpanPx].every(Number.isFinite)&&
      value.stockSpan>=.01&&value.stockSpanPx>=8&&value.crossSpanPx>=.5;
    if(!measurable(actual)||!Array.isArray(actual.segments)||!Array.isArray(expected?.segments)||
       actual.segments.length<2||actual.segments.length>32||actual.segments.length!==expected.segments.length)return false;
    const observed=expected.stockSpan!==undefined;
    if(observed&&!measurable(expected))return false;
    const tolerance=observed?2e-5:1e-5;
    return actual.segments.every((segment,index)=>{
      const other=expected.segments[index];
      if(!segment||!other)return false;
      const start=observed?other.start:index?expected.segments[index-1]?.end:0;
      return segment.id===other.id&&[segment.start,segment.end,start,other.end].every(Number.isFinite)&&
        Math.abs(segment.start-start)<=tolerance&&Math.abs(segment.end-other.end)<=tolerance;
    });
  }
  if(property==='trackSegmentPartition'){
    if(!actual?.contiguous||!Number.isFinite(actual.trackSpanPx)||actual.trackSpanPx<8||
       !Array.isArray(actual.segments)||!Array.isArray(expected?.segments)||actual.segments.length<2||actual.segments.length>32||actual.segments.length!==expected.segments.length)return false;
    const secondSpan=expected.trackSpanPx;
    if(secondSpan!==undefined&&(!expected.contiguous||!Number.isFinite(secondSpan)||secondSpan<8))return false;
    const tolerance=.5/actual.trackSpanPx+(secondSpan===undefined?0:.5/secondSpan)+Number.EPSILON*8;
    return actual.segments.every((segment,index)=>{
      const other=expected.segments[index];
      if(!segment||!other)return false;
      const start=secondSpan===undefined?(index?expected.segments[index-1]?.end:0):other.start;
      return segment.id===other.id&&[segment.start,segment.end,start,other.end].every(Number.isFinite)&&
        Math.abs(segment.start-start)<=tolerance&&Math.abs(segment.end-other.end)<=tolerance;
    });
  }
  if(property==='trackMarkPosition'){
    if(!actual||!expected||actual.withinTrack!==true||!Number.isFinite(actual.fraction)||
       !Number.isFinite(expected.fraction)||!Number.isFinite(actual.trackSpanPx)||actual.trackSpanPx<8)return false;
    const secondSpan=expected.trackSpanPx;
    if(secondSpan!==undefined&&(!Number.isFinite(secondSpan)||secondSpan<8||expected.withinTrack!==true))return false;
    // A declared fraction is exact. Two actual observations each carry a
    // half-pixel uncertainty at their own measured track lengths.
    const tolerance=.5/actual.trackSpanPx+(secondSpan===undefined?0:.5/secondSpan);
    return Math.abs(actual.fraction-expected.fraction)<=tolerance+Number.EPSILON*8;
  }
  if(property==='svgRectBounds'||property==='svgPathBounds')return !!actual&&!!expected&&
    ['x','y','width','height','withinViewport'].every(key=>actual[key]===expected[key]);
  return Object.is(actual,expected);
}

async function observe(page, a) {
  const el = page.locator(a.selector), count = await el.count();
  if (a.property === 'count') return count;
  if (count !== 1) throw Error('Assertion selector must match exactly once: '+a.selector);
  // A valid font file can still be skipped by an invalid shorthand or a
  // control's default UA style. Check the computed first family, per state.
  if (a.property === 'fontFamily') return el.evaluate(node => {
    const family = getComputedStyle(node).fontFamily.match(/^(?:"([^"]+)"|'([^']+)'|([^,]+))/);
    return (family?.[1] || family?.[2] || family?.[3] || '').trim();
  });
  if (a.property === 'text') return (await el.textContent()).trim();
  if (a.property === 'value') return el.inputValue();
  if (a.property === 'attribute') return el.getAttribute(a.name);
  if (a.property === 'svgPolygonJoint') return el.evaluate(observeSvgShape,{polygonJoint:{against:a.against}});
  if (a.property === 'svgPolygonArea') return el.evaluate(observeSvgShape,'polygon');
  if (a.property === 'svgPathChord') return el.evaluate(observeSvgShape,{pathChord:true});
  if (a.property === 'svgPathBounds') return el.evaluate(observeSvgShape,{pathBounds:true});
  if (a.property === 'svgRectClearance') return el.evaluate(observeSvgShape,{rectClearance:{against:a.against}});
  if (a.property === 'svgRectStrip') return el.evaluate(observeSvgShape,{rectStrip:{against:a.against,children:a.children,axis:a.axis,name:a.name}});
  if (a.property === 'svgRectBounds') return el.evaluate(observeSvgShape,a.paint==='stroke'?{rectPaint:'stroke'}:'rect');
  if (a.property === 'svgLineDirection') return el.evaluate(observeSvgShape,'line');
  if (a.property === 'svgLineEndpoints') return el.evaluate(observeSvgShape,{lineEndpoints:true});
  if (a.property === 'svgTextBounds') return el.evaluate(observeSvgShape,'text');
  if (a.property === 'svgCircleClearance') return el.evaluate(observeSvgShape,{circleClearance:{against:a.against}});
  if (a.property === 'svgPathWithinFill') return el.evaluate(observeSvgShape,{pathWithinFill:{against:a.against,maxOutside:a.maxOutside}});
  if (a.property === 'svgPathProximity') return el.evaluate(observeSvgShape,{pathProximity:{against:a.against,maxGap:a.maxGap}});
  if (a.property === 'svgTextStrip') return el.evaluate(observeSvgShape,{textStrip:{children:a.children,axis:a.axis,minGapPx:a.minGapPx}});
  if (a.property === 'svgTextSeparated') return el.evaluate(observeSvgShape,{textSeparation:{against:a.against,minGapPx:a.minGapPx}});
  if (a.property === 'svgCircleRing') {
    const {centerX,centerY,ringRadius,markRadius,startAngleDeg,values}=a.expected;
    return el.evaluate(observeSvgShape,{circleRing:{children:a.children,name:a.name,centerX,centerY,ringRadius,markRadius,startAngleDeg,count:values.length}});
  }
  if (a.property === 'svgCircleGrid') return el.evaluate(observeSvgShape,{grid:a.children});
  if (a.property === 'rasterColorSamples') return observeRasterSamples(page,el,a.points);
  if (a.property === 'trackMarkPosition') return el.evaluate(observeTrackGeometry,{against:a.against,axis:a.axis});
  if (a.property === 'trackSegmentPartition') return el.evaluate(observeTrackGeometry,{axis:a.axis,partition:{children:a.children,name:a.name}});
  if (a.property === 'textRangeAdvance') return el.evaluate(observeTextGeometry,{advance:true});
  if (a.property === 'textWhitespace') return el.evaluate(observeTextGeometry,{whitespace:a.expected.minSpaceEm});
  if (a.property === 'labelMarkSeparated') return el.evaluate(observeTextGeometry,{against:a.against,minGapPx:a.minGapPx});
  if (a.property === 'attributeSequence') return el.evaluate(observeAttributeSequence,{children:a.children,name:a.name,order:a.order});
  if (a.property === 'visible') return el.isVisible();
  if (a.property === 'checked') return el.isChecked();
  if (a.property === 'focused') return el.evaluate(node => node.matches(':focus'));
  if (a.property === 'focusWithin') return el.evaluate(node => node.matches(':focus-within'));
  if (a.property === 'textCollisions') {
    const report = await page.evaluate(collectTextCollisions,a.selector);
    if (report.truncated) throw Error('Selected panel collision scan exceeded its sample limit');
    return report.candidates.length;
  }
  if (a.property === 'overflowX') return el.evaluate(node => {
    // A hidden or collapsed panel has no meaningful horizontal boundary.
    if (!node.getClientRects().length || node.clientWidth <= 0) throw Error('Overflow check needs a rendered box');
    if (getComputedStyle(node).visibility !== 'visible') throw Error('Overflow check needs a visible box');
    for (let ancestor = node; ancestor; ancestor = ancestor.parentElement) {
      if (getComputedStyle(ancestor).opacity === '0') throw Error('Overflow check needs a visible box');
    }
    return Math.max(0, node.scrollWidth - node.clientWidth);
  });
  return el.isEnabled();
}
export async function verify(page, list) {
  const result = [];
  for (const a of list) {
    try {
      const observed = await observe(page,a);
      const clearance = a.property==='labelMarkSeparated'||a.property==='svgTextSeparated';
      const proximity=a.property==='svgPathProximity',withinFill=a.property==='svgPathWithinFill',joint=a.property==='svgPolygonJoint';
      const actual = clearance?observed.separated:proximity?observed.near:withinFill?observed.within:joint?observed.joint:observed;
      result.push({...a,actual,...(clearance?{gapPx:observed.gapPx}:{}),...((proximity||withinFill)?{distance:observed.distance,lower:observed.lower,upper:observed.upper,subjectSamples:observed.subjectSamples,referenceSamples:observed.referenceSamples}:{}),...(withinFill?{outsideSamples:observed.outsideSamples}:{}),...(joint?{matchingEndpoints:observed.matchingEndpoints,edgeLength:observed.edgeLength,edgeLengthPx:observed.edgeLengthPx,edge:observed.edge,otherIntersections:observed.otherIntersections,interiorContacts:observed.interiorContacts,witnesses:observed.witnesses}:{}),passed:sameAssertionValue(a.property,actual,a.expected)});
    } catch (error) {
      result.push({...a, passed:false, error:String(error)});
    }
  }
  return result;
}
// Wait for explicitly requested asynchronous results. Once the result appears,
// all after/keep assertions must survive the requested hold window. A stale
// response that arrives during the hold fails even if the UI later recovers.
async function settleResult(page, list, {timeoutMs, holdMs = 0}) {
  const start = performance.now();
  const until = start + timeoutMs;
  let holdUntil;
  while (true) {
    const after = await verify(page,list);
    const now = performance.now();
    const passed = after.every(a=>a.passed);
    if (holdUntil !== undefined && !passed) return {status:'interrupted',elapsedMs:Math.round(now-start),after};
    if (passed) {
      if (holdUntil === undefined && now > until) return {status:'timeout',elapsedMs:Math.round(now-start),after};
      holdUntil ??= now + holdMs;
      if (now >= holdUntil) return {status:'held',elapsedMs:Math.round(now-start),after};
    } else if (now >= until) return {status:'timeout',elapsedMs:Math.round(now-start),after};
    await page.waitForTimeout(Math.max(1,Math.min(50,(holdUntil ?? until)-now)));
  }
}

export async function probeInteractions(page,spec,{onCase, onBeforeReload, reload, observations = {}, allowDownloads = false}={}){
 validateProbe(spec);const cases=[];
 for(const c of spec.cases){const record={id:c.id,control:c.control,setup:[],actions:[],before:[],after:[],status:'unverified'};
  try{
   for(const action of c.setup||[]){const result=await act(page,action,observations);record.setup.push({action,executed:true,...(action.type==='reveal'?{reveal:result}:{})});}
   // Keep is an explicit invariant, never evidence of a changed outcome.
   const keep = c.keep ?? [];
   record.before = await verify(page, [...c.before, ...keep]);
   if (record.before.some(a => !a.passed)) {
     record.status = 'failed-precondition';
   } else {
     const perform = async () => {
       for (const action of c.actions) {
         let step;
         if (action.download) {
           const {download, ...input} = action;
           const verification = await verifyDownload(page, action, observations, allowDownloads);
           step = {action:input,executed:true,download:verification};
         } else {
           await act(page, action, observations);
           step = {action, executed:true};
         }
         if (action.check) {
           step.checks = await verify(page, action.check);
           for (const a of step.checks) {
             if (['focused','focusWithin'].includes(a.property) && !a.error) {
               observations.focusSequenceFailures = (observations.focusSequenceFailures ?? 0) + Number(!a.passed);
             }
           }
         }
         record.actions.push(step);
       }
       if (c.settle) {
         const {after, ...settle} = await settleResult(page,[...c.after,...keep],c.settle);
         record.settle = settle;
         record.after = after;
       }
     };
     if (c.stability) record.stability = await observeStability(page, c.stability, perform);
     else await perform();
     if (!c.settle) record.after = await verify(page, [...c.after, ...keep]);
     record.status = record.actions.every(step => (!step.download || step.download.passed) && (step.checks || []).every(a=>a.passed)) && record.after.every(a => a.passed) && (!c.settle || record.settle?.status === 'held') ? 'passed' : 'failed-result';
     if (c.afterReload && record.status === 'passed') {
       // Only the caller with a read-only local context can authorize a reload.
       if (reload && onBeforeReload) await onBeforeReload(record);
       if (!reload || !await reload()) record.status = 'unverified';
       else {
         record.reopened = await verify(page, [...c.afterReload, ...keep]);
         if (record.reopened.some(a => !a.passed)) record.status = 'failed-result';
       }
     }
     // The independently requested reload still runs after a successful result.
     if (record.stability?.status === 'fail') record.status = 'failed-result';
     else if (record.stability?.status === 'unchecked' && record.status === 'passed') record.status = 'unverified';
   }
  }catch(error){record.status=error instanceof ProbeUnavailable?'unverified':'failed-action';record.error=String(error);if(error instanceof ProbeClip)record.blockingClip=error.clips;}
  if (c.stability) {
    record.stability ??= {status:'unchecked'};
    recordStability(observations, record.stability);
  }
  if(onCase)await onCase(record);cases.push(record);
 }
 const exercised=[...new Set(cases.filter(c=>c.actions.length).map(c=>c.control))],missing=spec.controls.filter(c=>!exercised.includes(c));
 const unchecked = c => c.status === 'unverified';
 const failed = cases.some(c => c.status !== 'passed' && !unchecked(c));
 const status = failed ? 'failed' : missing.length || cases.some(unchecked) ? 'unverified' : 'passed';
 return {schema:1,url:page.url(),viewport:page.viewportSize(),status,controls:spec.controls,exercised,missing,cases,observations,
  limits:['Covers only declared controls, cases and expected values; the author must identify the meaningful task.','Assertions run after actual input; action checks sample each requested step without forcing keyboard focus. Explicit settle windows sample asynchronous results. Explicit local download checks compare bounded UTF-8 bytes; use the application runner for deeper network and file invariants.','A passed probe is neither visual acceptance nor proof of complete product behavior.']};
}
