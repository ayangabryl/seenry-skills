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
