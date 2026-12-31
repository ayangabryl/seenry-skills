// Browser-side helper for a fresh local task replay. Store the original size
// on the actual document root so a reload gets a new baseline and repeated
// calls cannot accidentally make 200% text become 400%.
export function applyRootEnlargement() {
  if (window !== window.top) return;
  const apply = () => {
    const root = document.documentElement;
    const key = Symbol.for('seenry.local.enlargedRoot');
    if (root[key]) return;
    const size = parseFloat(getComputedStyle(root).fontSize);
    if (!(size > 0)) return;
    Object.defineProperty(root,key,{value:{baseSizePx:size,targetSizePx:size*2}});
    root.style.setProperty('font-size',size*2+'px','important');
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});
  else apply();
}

export function readRootEnlargement() {
  const root=document.documentElement;
  const baseline=root[Symbol.for('seenry.local.enlargedRoot')];
  const actualSizePx=parseFloat(getComputedStyle(root).fontSize);
  if(!baseline)return {status:'unchecked',actualSizePx,reason:'Fresh document enlargement was unavailable'};
  const status=Math.abs(actualSizePx-baseline.targetSizePx)<=.5?'verified':'unchecked';
  return {status,...baseline,actualSizePx};
}
