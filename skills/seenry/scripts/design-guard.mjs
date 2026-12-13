// Shared by the MCP worker and offline skill. Never accept CSS, URLs or paths here.
export const fields={
 paper:['white','ivory','sand','mist','blush','midnight','charcoal','black'],
 ink:['neutral','plum','blue','red','green','brown'],
 accent:['neutral','red','lime','amber','orange','green','blue','yellow','pink','cyan','purple'],
 voice:['grotesk','book','mono'],weight:[400,500,600,700,800],
 scale:['compact','measured','poster'],rhythm:['tight','regular','spacious'],
 emphasis:['title','data','action'],layout:['axis','centered','split']
};
export const media=['listen','inspect','run','compare','read'];
function validate(plan){
 if(!plan||typeof plan!=='object'||Array.isArray(plan)||!Object.keys(plan).length)throw Error('Expected nonempty design choices');
 for(const [key,value] of Object.entries(plan)){
  if(!Object.hasOwn(fields,key)||!fields[key].includes(value))throw Error('Unsupported design choice');
 }
}
export function preserve(approved,changes,scope=Object.keys(changes)){
 validate(approved);validate(changes);
 if(!scope.length||scope.some(k=>!Object.hasOwn(changes,k)))return {status:'conflict',plan:{...approved},reason:'A requested field has no value. Keep the approved design.'};
 const patch=Object.fromEntries(scope.map(k=>[k,changes[k]]));
 const plan={...approved,...patch};
 if(plan.voice&&plan.voice!=='grotesk'&&plan.weight&&![400,700].includes(plan.weight)){
  return {status:'conflict',plan:{...approved},reason:'This preset face only offers 400 and 700. Keep the approved plan until a compatible face or weight is specified.'};
 }
 return {status:'applied',plan,locked:Object.keys(approved).filter(k=>!Object.hasOwn(patch,k)),ignored:Object.keys(changes).filter(k=>!Object.hasOwn(patch,k))};
}
export function chooseMedium(requested,available){
 if(!media.includes(requested)||!Array.isArray(available)||available.some(m=>!media.includes(m)))throw Error('Unsupported medium');
 const rejected=requested!=='read'&&!available.includes(requested);
 return {medium:rejected?'read':requested,rejected};
}

// Narrow local grammar for a single explicit preset edit. No substring matching,
// rewriting other instructions, resolving alternatives or interpreting reference text.
const names={
 accent:'accent(?: colou?r)?',ink:'ink|text colou?r',paper:'(?:page )?background|paper',
 weight:'(?:(?:headline|heading|font) )?weight',voice:'(?:headline )?(?:typeface|voice)',
 scale:'(?:headline )?scale',layout:'layout|composition',rhythm:'spacing|rhythm',emphasis:'emphasis|focus'
};
export function explicitEdit(brief){
 if(typeof brief!=='string'||brief.length>240)return null;
 const text=brief.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!]$/,'')
  .replace(/^please /,'').replace(/^(only |just )/,'').replace(/^(change|set|make) (?:just |only )/,'$1 ')
  .replace(/^keep the typography\. (?=change the background to )/,'')
  .replace(/^(center the layout) without changing the typography$/,'$1')
  .replace(/^(use [a-z]+ ink) for the text$/,'$1')
  .replace(/(?:,? only| and (?:leave|keep) everything else(?: unchanged)?)$/,'');
 const headline=text.match(/^make (?:the )?(?:heading|headline) (compact|measured|poster)$/);
 if(headline)return {scale:headline[1]};
 const wt=text.match(/^use (?:a )?([4-8]00) weight for (?:the )?(?:headline|heading)$/);
 if(wt)return {weight:Number(wt[1])};
 if(/^(?:center|centre) (?:the )?(?:layout|composition)$/.test(text))return {layout:'centered'};
 if(/^align (?:the )?layout (?:to the )?left$/.test(text))return {layout:'axis'};
 if(/^tighten (?:up )?(?:the )?spacing$/.test(text))return {rhythm:'tight'};
 const focus=text.match(/^(?:put (?:the )?(?:visual )?emphasis on|emphasi[sz]e|prioriti[sz]e) (?:the )?(title|data|action)$/);
 if(focus)return {emphasis:focus[1]};
 for(const [key,name] of Object.entries(names)){
  const token='('+fields[key].join('|')+')';
  const noun='(?:'+name+')';
  const pattern='^(?:(?:change|set|make) (?:the )?'+noun+' (?:to )?'+token+'|(?:use|switch to) (?:an? )?'+token+' (?:for (?:the )?)?'+noun+')$';
  const match=text.match(new RegExp(pattern));
  if(match){
   const value=match[1]||match[2];
   return {[key]:key==='weight'?Number(value):value};
  }
 }
 return null;
}
