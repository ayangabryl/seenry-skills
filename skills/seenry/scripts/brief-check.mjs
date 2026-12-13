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
 // Compare the rendered boxes. A declaration may be overridden or act on the wrong wrapper.
 for(const [selector,rule] of Object.entries(expected.elements||{})){
  const nodes=[...document.querySelectorAll(selector)].filter(visible);
  if(nodes.length!==1){issues.push('Expected one visible '+selector);continue}
  const el=nodes[0],style=getComputedStyle(el),box=el.getBoundingClientRect();
  if(rule.text!==undefined&&clean(el.innerText)!==clean(rule.text))issues.push('Restore exact text in '+selector);
  if(rule.weight!==undefined&&Number(style.fontWeight)!==rule.weight)issues.push('Restore font weight on '+selector);
  if(rule.maxWidth!==undefined&&box.width>rule.maxWidth+1)issues.push('Reduce width of '+selector);
  if(parseFloat(style.lineHeight)>parseFloat(style.fontSize)*4)issues.push('Check excessive line height on '+selector);
  if(box.left< -1||box.right>innerWidth+1)issues.push('Keep '+selector+' inside the viewport');
 }
 for(const pair of expected.alignment||[]){
  const [a,b]=[pair.first,pair.second].map(q=>{
   const nodes=[...document.querySelectorAll(q)].filter(visible);
   return nodes.length===1?nodes[0].getBoundingClientRect():null;
  });
  const mode=innerWidth<(pair.breakpoint??800)?pair.phone:pair.desktop;
  if(!mode)continue;
  const name=pair.first+' and '+pair.second;
  if(!a||!b){issues.push('Missing or ambiguous alignment targets '+name);continue}
  const x=Math.min(a.right,b.right)-Math.max(a.left,b.left);
  const y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
  const gap=pair.gap??0;
  const checks={left:Math.abs(a.left-b.left)<=1,right:Math.abs(a.right-b.right)<=1,
   before:a.right+gap<=b.left+1&&y>0,above:a.bottom+gap<=b.top+1&&x>0,
   stacked:y<=1-gap&&x>0,center:Math.abs(a.left+a.right-b.left-b.right)<=2};
  if(!Object.hasOwn(checks,mode)||!checks[mode])issues.push('Correct '+mode+' alignment of '+name);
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
