// Runs in the local page through Playwright. Only the issue count may leave the device.
export function checkBrief(expected) {
 const clean=s=>String(s).replace(/\s+/g,' ').trim();
 const visible=n=>n.getClientRects().length>0&&n.checkVisibility?.({opacityProperty:true,visibilityProperty:true})!==false&&getComputedStyle(n).visibility!=='hidden';
 const root=document.querySelector('main')||document.body;
 const text=clean(root.innerText);
 const issues=[];
 const role=document.body.dataset.seenryRole;
 const required={menu:'section > h2 + dl > dt + dd',article:'article > p',transit:'table > tbody > tr > td',gallery:'.collection a img',pricing:'.plan h2',programme:'.programme li time',dashboard:'table tr td'};
 if(Object.hasOwn(required,role)&&![...root.querySelectorAll(required[role])].some(visible))issues.push('Restore the '+role+' layout structure: '+required[role]);
 if(role==='menu')for(const list of root.querySelectorAll('dl')){
  if(list.children.length%2||[...list.children].some((el,i)=>el.localName!==(i%2?'dd':'dt')))issues.push('Pair every dish dt with its own price dd.');
 }
 const titles=[...document.querySelectorAll('h1')].filter(visible);
 if(expected.heading&&(titles.length!==1||clean(titles[0].innerText)!==expected.heading))issues.push('Use exactly one h1 with exact text '+JSON.stringify(expected.heading));
 for(const value of expected.text||[])if(!text.includes(value))issues.push('Restore exact visible text '+JSON.stringify(value));
 for(const [href,label] of Object.entries(expected.links||{})){
  const links=[...root.querySelectorAll('a[href]')].filter(a=>visible(a)&&a.getAttribute('href')===href);
  if(!links.some(a=>!label||clean(a.innerText)===label))issues.push('Use href '+href+(label?' with exact link text '+JSON.stringify(label):''));
 }
 for(const path of expected.images||[]){
  if(![...root.querySelectorAll('img')].some(img=>visible(img)&&img.getAttribute('src')===path&&img.naturalWidth>0))issues.push('Load the image at '+path);
  if(text.includes(path))issues.push('Remove '+path+' from visible copy. Keep the img src.');
 }
 if(expected.copy){
  const words=s=>clean(s).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const allowed=new Set(words(expected.copy));
  const extra=[...new Set(words(text).filter(w=>!allowed.has(w)))];
  if(extra.length)issues.push('Remove invented words or numbers '+JSON.stringify(extra));
 }
 for(const tr of root.querySelectorAll('tr'))if(visible(tr)&&['flex','inline-flex'].includes(getComputedStyle(tr).display)&&innerWidth>=1024)issues.push('Restore aligned table columns at desktop width');
 if(expected.headingFont&&titles.some(h=>getComputedStyle(h).fontFamily.split(',')[0].trim().replace(/["']/g,'')!==expected.headingFont))issues.push('Apply the intended heading family '+expected.headingFont);
 if(expected.font&&!Array.from(document.fonts).some(f=>f.status==='loaded'&&f.family.replace(/["']/g,'')===expected.font))issues.push('Load the supplied font '+expected.font+' locally');
 return [...new Set(issues)];
}
