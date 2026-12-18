// Browser probes run after screenshots. Do not edit the user's stylesheet.
import {digest} from './preferences.mjs';
import {readFileSync} from 'node:fs';
const load = name => JSON.parse(readFileSync(new URL('../references/'+name+'.json',import.meta.url)));
export function models() {
  return {tree:load('restraint').tree,weights:load('section-model').weights};
}
export function inspectRestraint({tree,weights}) {
  const css = el => getComputedStyle(el);
  const rect = el => el.getBoundingClientRect();
  const visible = el => rect(el).width>0 && rect(el).height>0 && css(el).visibility==='visible' && Number(css(el).opacity)>0;
  const id = el => {
    const name=el.id ? '#'+CSS.escape(el.id) : el.localName+(el.classList.length?'.'+CSS.escape(el.classList[0]):'');
    if(document.querySelectorAll(name).length===1)return name;
    const path=[];
    for(let e=el;e&&e.parentElement;e=e.parentElement)path.unshift(e.localName+':nth-child('+([...e.parentElement.children].indexOf(e)+1)+')');
    return 'html>'+path.join('>');
  };
  const faces = el => css(el).fontFamily;
  const risk = features => {
    let node=tree;
    while(Array.isArray(node)) node=node[features[node[0]]<node[1]?2:3];
    return node;
  };
  const rows=[], rules=[], tips=[];
  const scope=document.querySelector('main') || document.body;
  const body=[...scope.querySelectorAll('p')].find(e=>visible(e)&&e.innerText.length>30);
  const sandbox=document.createElement('div');
  sandbox.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;contain:strict;width:1px;height:1px';
  document.body.append(sandbox);
  try {
    for(const el of [...scope.querySelectorAll('h1,h2,p,button')].filter(visible).slice(0,24)){
      if(!el.innerText.trim() || el.querySelector('img,svg,video,canvas') || /[^\u0000-\u024f\u2000-\u206f]/.test(el.innerText))continue;
      const s=css(el),size=parseFloat(s.fontSize),weight=parseFloat(s.fontWeight);
      const role=el.matches('button')?5:el.matches('p')?3:1;
      const width=el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight);
      if(width<60 || !size || !weight)continue;
      const tracking=(parseFloat(s.letterSpacing)||0)/size;
      const probe=document.createElement('div');
      for(const k of ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','fontStyle','textTransform','wordSpacing','fontFeatureSettings','fontVariationSettings','fontKerning','fontOpticalSizing'])probe.style[k]=s[k];
      probe.style.whiteSpace='pre-line';
      probe.textContent=el.innerText;
      sandbox.append(probe);
      function measure(w=width,face=s.fontFamily,wt=weight,space=tracking){
        Object.assign(probe.style,{width:w+'px',fontFamily:face,fontWeight:String(wt),letterSpacing:space+'em'});
        const range=document.createRange();range.selectNodeContents(probe);
        const sizes=[...range.getClientRects()].map(r=>r.width).filter(v=>v>0);
        return {lines:sizes.length,widest:Math.max(0,...sizes),last:sizes.at(-1)||0};
      }
      const base=measure(), stress=measure(width*.88);
      const predicted=risk([base.lines,base.widest/width,base.last/width,width/size,weight,tracking,role]);
      const fragile=stress.lines>base.lines || stress.widest>width*.88+.5;
      const row={selector:id(el),tag:el.localName,role,face:faces(el),size,weight,tracking,width,base,stress,predicted,fragile};
      if(role===1){
        row.regular=measure(width,s.fontFamily,400);
        row.medium=measure(width,s.fontFamily,500);
        row.natural=measure(width,s.fontFamily,weight,0);
        if(body && faces(body)!==faces(el)){row.readingFace=faces(body);row.single=measure(width,row.readingFace);}
        if(el.matches('h1') && (row.single || tracking<-.04)){
          const trials=[];
          if(row.single)trials.push('try '+faces(body).split(',')[0]+' at the same weight ('+row.single.lines+' lines)');
          if(tracking<-.04)trials.push('compare normal tracking ('+row.natural.lines+' lines)');
          tips.push(id(el)+' at '+weight+' and '+tracking.toFixed(3)+'em, '+base.lines+' lines. '+trials.join(', ')+'. Change one thing at a time.');
        }
      }
      if(fragile && (role!==3 || predicted>=.5 || stress.lines>base.lines+1)) tips.push(id(el)+' at 12% less room goes from '+base.lines+' to '+stress.lines+' lines. Check the actual wrap before changing type.');
      rows.push(row);probe.remove();
    }
  } finally {sandbox.remove();}
  for(const el of [...scope.querySelectorAll('div,section,header,footer,aside,article,h2,h3,p')].slice(0,600)){
    if(!visible(el)||el.closest('nav,table,button,[role=separator],[role=tablist],[data-seenry-keep-rule]'))continue;
    const s=css(el),a=el.previousElementSibling;
    if(!a || !visible(a) || !(parseFloat(s.borderTopWidth)>0) || parseFloat(s.borderTopWidth)>2 ||
       parseFloat(s.borderLeftWidth)>0 || parseFloat(s.borderRightWidth)>0 || rect(el).width<150)continue;
    const gap=rect(el).top-rect(a).bottom+parseFloat(s.paddingTop)+parseFloat(css(a).paddingBottom);
    if(gap<0)continue;
    const prev=css(a),fs=Math.min(parseFloat(prev.fontSize),parseFloat(s.fontSize));
    if(!fs)continue;
    const em=gap/fs;
    const textPair=[a,el].every(e=>e.matches('p,h2,h3,ul,ol'));
    const features=[em,(parseFloat(s.fontSize)-parseFloat(prev.fontSize))/fs,(+s.fontWeight-prev.fontWeight)/400,1];
    const section=textPair ? features.reduce((sum,v,i)=>sum+v*weights[i],0)>=0 : null;
    const candidate=em>=2 || section===true;
    rules.push({selector:id(el),gap,section,candidate});
    if(candidate)tips.unshift(id(el)+' has '+Math.round(gap)+'px of separation before counting its top border. Hide just that rule and check whether the groups remain clear.');
  }
  return {rows,rules,tips:[...new Set(tips)].slice(0,3)};
}

// Generate matched evidence on the disposable, reduced-motion page. Limit to one
// headline and one separator per viewport. Restore each inline property exactly.
export async function reviewAlternatives(page,dir,width) {
  const {join}=await import('node:path');
  const result=await page.evaluate(inspectRestraint,models());
  const h=result.rows.find(row=>row.tag==='h1');
  const line=result.rules.find(rule=>rule.candidate);
  result.files=[];
  result.hashes={};
  const baseHash=digest(readFileSync(join(dir,'full-'+width+'.png')));
  const capture=async(name,selector,key,value)=>{
    const target=page.locator(selector);
    if(await target.count()!==1)return;
    const old=await target.evaluate(el=>el.getAttribute('style'));
    try {
      if(key)await target.evaluate((el,{key,value})=>el.style.setProperty(key,value,'important'),{key,value});
      await page.evaluate(()=>document.fonts.ready);
      const file='review-'+width+'-'+name+'.png';
      const png=await page.screenshot({path:join(dir,file),animations:'disabled',fullPage:true});
      if (digest(png)!==baseHash){result.files.push(file);result.hashes[file]=[baseHash,digest(png)];}
    } finally {
      if(key)await target.evaluate((el,old)=>old===null?el.removeAttribute('style'):el.setAttribute('style',old),old);
    }
  };
  if(h){
    if(h.single)await capture('one-family',h.selector,'font-family',h.readingFace);
    if(Math.abs(h.tracking)>.025)await capture('natural',h.selector,'letter-spacing','normal');
    for(const weight of [400,500])if(h.weight!==weight)await capture('weight-'+weight,h.selector,'font-weight',String(weight));
  }
  if(line)await capture('no-rule',line.selector,'border-top-color','transparent');
  return result;
}

export function prompts(widths) {
  const seen=new Set(), lines=[];
  for(const [width,result] of Object.entries(widths)){
    for(const tip of result.restraint?.tips||[]){
      const key=tip.split(' ')[0];
      if(!seen.has(key))lines.push(width+'px '+tip);
      seen.add(key);
    }
  }
  return lines.slice(0,3);
}

// Keep methods hidden until the reviewer has picked. No network or account writes.
export function comparison(widths) {
  const trials=Object.entries(widths).flatMap(([width,v])=>(v.restraint?.files||[])
    .filter(f=>/^review-(390|1440)-(natural|weight-400|weight-500|no-rule|one-family)\.png$/.test(f))
    .map(file=>({file,width,hashes:v.restraint.hashes?.[file],original:'full-'+width+'.png'})));
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Typography review</title><style>
body{font:16px/1.5 system-ui;margin:20px;color:#242424}nav,header{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
header{justify-content:space-between}main{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:12px 0}img{width:100%;display:block}button{font:inherit;padding:6px 14px;background:#eee;border:0;border-radius:6px;cursor:pointer}button:hover{background:#ddd}figure{margin:0}figcaption{font-weight:600}output{display:block;padding-top:12px}main.phone{max-width:800px;margin-inline:auto} @media(max-width:600px){main{grid-template-columns:1fr}}
</style><header><strong>Which version is easier to read and feels right for the product?</strong><span id="count"></span></header>
<main><figure><figcaption>A</figcaption><img alt="First alternative"></figure><figure><figcaption>B</figcaption><img alt="Second alternative"></figure></main>
<nav><button data-pick="0">A</button><button data-pick="1">B</button><button data-pick="tie">No difference</button><button data-pick="neither">Neither works</button><button id="next">Next</button><button id="save">Export choices</button></nav><output aria-live="polite"></output>
<script>
const trials=${JSON.stringify(trials)},votes={},q=s=>document.querySelector(s);
let i=0;
for(const t of trials)t.order=Math.random()<.5?[t.original,t.file]:[t.file,t.original];
function show(){
 const t=trials[i];if(!t)return;
 q('#count').textContent=(i+1)+' / '+trials.length+' · '+t.width+'px';
 q('main').className=t.width==='390'?'phone':'';
 document.querySelectorAll('img').forEach((el,k)=>el.src=t.order[k]);
 q('output').textContent=votes[t.file]?'A = '+t.order[0]+' · B = '+t.order[1]+' · Selected '+votes[t.file].choice:'Votes remain in this tab until exported.';
}
document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
 const t=trials[i];votes[t.file]={width:t.width,order:t.order,hashes:t.hashes,choice:t.order[b.dataset.pick]||b.dataset.pick};show();
});
q('#next').onclick=()=>{i=(i+1)%trials.length;show();scrollTo(0,0)};
q('#save').onclick=()=>{const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(votes,null,2)],{type:'application/json'}));link.download='choices.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)};
show();
</script></html>`;
}
