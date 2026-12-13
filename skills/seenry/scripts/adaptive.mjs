// The host owns the brief and the baseline. Only the proposal comes from the model.
// No files, raw CSS, markup, brand names or text enter this decision.
export const keys=['paper','ink','button','label','weight'];
const hex=/^#[0-9a-f]{6}$/i;
function valid(k,v){
 return k==='weight'?Number.isInteger(v)&&v>=100&&v<=900:typeof v==='string'&&hex.test(v);
}
function rgb(s){
 return s.slice(1).match(/../g).map(pair=>{
  const x=parseInt(pair,16)/255;
  return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
 });
}
export function contrast(a,b){
 const lum=s=>rgb(s).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],.05);
 const x=lum(a),y=lum(b);
 return Math.max(x,y)/Math.min(x,y);
}
// OKLab distance limits drift from the supplied palette, including lightness.
function lab(color){
 const [r,g,b]=rgb(color);
 const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
 const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
 const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
function close(a,b){
 const target=lab(a);
 return Math.hypot(...lab(b).map((v,i)=>v-target[i]))<=.085;
}
export function adapt({base,proposal={},locked=[]}){
 if(!base||!keys.every(k=>valid(k,base[k]))||!Array.isArray(locked)||locked.some(k=>!keys.includes(k)))throw Error('Invalid approved design settings');
 const plan={},reasons={},source={};
 for(const key of keys){
  const raw=proposal?.[key],ref=base[key];
  const value=key!=='weight'&&typeof raw==='string'&&/^[a-f0-9]{6}$/i.test(raw)?'#'+raw:raw;
  if(locked.includes(key))source[key]='locked';
  else if(!valid(key,value))reasons[key]='missing or invalid';
  else if(key==='weight'?Math.abs(value-ref)>50:!close(ref,value))reasons[key]='outside direction';
  source[key]??=reasons[key]?'baseline':'model';
  plan[key]=source[key]==='model'?value:ref;
 }
 const checks=[['paper','ink',4.5],['button','label',4.5],['paper','button',3]];
 const fails=p=>checks.filter(([a,b,min])=>contrast(p[a],p[b])<min);
 // Never silently change approved colors if the baseline is itself incompatible.
 if(fails(base).length)return {status:'conflict',conflicts:fails(base).map(([a,b])=>[a,b]),reason:'Check approved solid color contrast before compiling.'};
 // Search the sixteen possible color subsets, keeping as many model values as possible.
 if(fails(plan).length){
  let best=null,count=5;
  for(let mask=1;mask<16;mask++){
   const candidate={...plan},changes=[];
   for(let i=0;i<4;i++)if((mask>>i)&1){
    const k=keys[i];
    if(candidate[k]!==base[k])changes.push(k);
    candidate[k]=base[k];
   }
   if(changes.length<count&&!fails(candidate).length){best=changes;count=changes.length}
  }
  for(const k of best){plan[k]=base[k];source[k]='baseline';reasons[k]='contrast'}
 }
 const accepted=keys.filter(k=>source[k]==='model').length;
 const mode=!accepted?'baseline':Object.keys(reasons).length?'repaired':'retained';
 return {status:'ready',mode,plan,source,reasons,contrast:checks.map(([a,b])=>({pair:[a,b],ratio:+contrast(plan[a],plan[b]).toFixed(2)}))};
}

// Only style opted-in standalone content. Unknown project styles stay out of scope.
export function heroCSS(result,{art='right',compact=false}={}){
 if(result?.status!=='ready'||!['left','right','none'].includes(art))throw Error('Missing compatible direction');
 const t=result.plan;
 if(!keys.every(k=>valid(k,t[k])))throw Error('Invalid design choices');
 const h='[data-seenry-hero]',image=art!=='none';
 return `${h}{box-sizing:border-box;background:${t.paper};color:${t.ink};display:grid;grid-template-columns:${image?'repeat(2,minmax(0,1fr))':'minmax(0,1fr)'};align-items:center;gap:5vw;padding:clamp(24px,5vw,88px) 6vw}
${h}>.copy{min-width:0;overflow-wrap:anywhere;max-width:68rem}
${h} h1{color:inherit;margin:0;font-size:clamp(3.5rem,${compact?5.3:image?7.2:8.6}vw,9rem);line-height:${compact?1.05:1};font-weight:${t.weight};letter-spacing:-.05em;text-wrap:balance}
${h} .copy p{font-size:clamp(1.0625rem,1.5vw,1.5rem);line-height:1.42;max-width:40ch;margin:1.25em 0;letter-spacing:-.02em;color:inherit}
${h} .cta{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.6em;max-width:100%;padding:.8em 1.4em;min-height:48px;background:${t.button};color:${t.label};border:none;border-radius:2em;font:inherit;font-weight:550;text-decoration:none;cursor:pointer}
${h} .cta:focus-visible{outline:3px solid ${t.ink};outline-offset:4px}
${h} .cta:hover{text-decoration:underline;text-underline-offset:.2em}
${image?h+'>.art{width:100%;height:auto;max-height:72svh;object-fit:contain;display:block;order:'+(art==='left'?'-1':'1')+'}':''}
@media(max-width:760px){${h}{grid-template-columns:minmax(0,1fr);gap:24px;padding:24px 6vw}
${h} h1{font-size:clamp(2.25rem,${compact?9.5:12}vw,4.75rem)}
${h}>.art{max-height:43svh;order:1}}`;
}

// Runs inside the browser. Never serialize DOM text, screenshots or image paths.
export function inspectHeroes(){
 const issues=[];
 for(const root of document.querySelectorAll('[data-seenry-hero]')){
  const title=root.querySelector('h1'),cta=root.querySelector('.cta'),art=root.querySelector('.art');
  const visible=el=>el&&el.getClientRects().length&&el.checkVisibility?.({opacityProperty:true,visibilityProperty:true})!==false;
  if(!visible(title)||!visible(cta))issues.push('Restore a visible title and action.');
  if(cta){
   if(!cta.matches('a[href],button')||cta.matches(':disabled,[aria-disabled=true]'))issues.push('Restore the native action.');
   if(cta.getBoundingClientRect().height<44)issues.push('Enlarge the action.');
  }
  if(art&&(!visible(art)||(art.matches('img')&&(!art.complete||!art.naturalWidth||!art.hasAttribute('alt')))))issues.push('Inspect missing hero artwork or alternative text.');
  for(const control of root.querySelectorAll('button,a[href],[role=button]')){
   if(/\p{Extended_Pictographic}/u.test(control.innerText))issues.push('Check the control for emoji. Use an SVG icon for UI actions.');
  }
  const nodes=[title,cta,art,...root.querySelectorAll('.copy p')].filter(visible);
  const bounds=nodes.map(el=>el.getBoundingClientRect());
  for(const [i,a] of bounds.entries()){
   if(a.left< -1||a.right>innerWidth+1)issues.push('Restore horizontal fit.');
   for(const b of bounds.slice(i+1)){
    if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)issues.push('Separate overlapping hero elements.');
   }
  }
 }
 return issues;
}
