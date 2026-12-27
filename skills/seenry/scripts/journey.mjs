// Local semantic pass. Project data owns copy, actions and field values. No model HTML.
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';

function text(value) {
 if(typeof value!=='string'||!value.trim())throw Error('Missing approved text');
 return value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
}
function path(value) {
 if(typeof value!=='string'||!/^\/(?!\/)/.test(value)||/[\\\s\x00-\x1f]/.test(value))throw Error('Use an approved root-relative path');
 return text(value);
}
function field(f,names){
 if(!/^[a-z][\w-]*$/i.test(f.name)||typeof f.name!=='string'||names.has(f.name))throw Error('Missing or duplicate field name');
 names.add(f.name);
 const name=text(f.name);
 if(f.type==='hidden')return '<input type="hidden" name="'+name+'" value="'+text(f.value)+'">';
 let control;
 if(f.options){
  if(!Array.isArray(f.options)||!f.options.length||new Set(f.options).size!==f.options.length)throw Error('Expected distinct choices');
  control='<select required name="'+name+'">'+f.options.map(v=>'<option value="'+text(v)+'">'+text(v)+'</option>').join('')+'</select>';
 }else{
  if(!['email','text','search'].includes(f.type))throw Error('Unsupported control');
  control='<input required type="'+f.type+'" name="'+name+'">';
 }
 return '<label>'+text(f.label)+control+'</label>';
}
// Explicit project intent wins. Resolve the common guide vs acquisition ambiguity
// only when a single acquisition is the only action and there is no runnable step.
export function resolveJourney({kind,suggested,steps}){
 if(kind)return kind;
 if(suggested==='docs'&&Array.isArray(steps)&&!steps.some(step=>step.code)){
  const actions=steps.filter(step=>step.href||step.action);
  if(actions.length===1&&/^download\b/i.test(actions[0].label)&&/\.(pdf|epub|zip)(?:[?#]|$)/i.test(actions[0].href||''))return 'campaign';
 }
 return suggested;
}
export function journey(input){
 const {steps,title}=input;
 const kind=resolveJourney(input);
 if(!['marketing','campaign','product','docs','portfolio','app'].includes(kind)||!Array.isArray(steps)||!steps.length)throw Error('Provide a journey and approved steps');
 const expected={heading:title,text:[],links:{},images:[],flow:{order:[],sections:[],forms:[],targets:[],strict:true}};
 const flow=expected.flow;
 const nav=[],actions=new Set();
 const sections=steps.map((step,i)=>{
  const {heading,body,image,code,href,action,fields,method,label}=step;
  const id='step-'+(i+1);
  flow.order.push('#'+id);
  flow.sections.push({id,heading,body,code,href,label,image});
  if(kind==='marketing'){
   nav.push('<a href="#'+id+'">'+text(heading)+'</a>');
   flow.targets.push('#'+id);
  }
  expected.text.push(heading,body);
  let markup='<section id="'+id+'"><h2>'+text(heading)+'</h2><p>'+text(body)+'</p>';
  if(image){
   expected.images.push(image.src);
   markup+='<img src="'+path(image.src)+'" alt="'+text(image.alt)+'">';
  }
  if(code){expected.text.push(code);markup+='<pre><code>'+text(code)+'</code></pre>'}
  if(href&&action)throw Error('Separate a link and form into their own steps');
  if(href){
   markup+='<a href="'+path(href)+'">'+text(label)+'</a>';
   expected.links[href]=label;
   actions.add('link '+href);
  }
  if(action){
   if(!['get','post'].includes(method)||!Array.isArray(fields))throw Error('Specify the native form method and fields');
   const names=new Set();
   markup+='<form action="'+path(action)+'" method="'+method+'">'+fields.map(f=>field(f,names)).join('')+'<button type="submit">'+text(label)+'</button></form>';
   flow.forms.push({action,method,fields,label,id});
   actions.add(method+' '+action);
  }
  return markup+'</section>';
 });
 if(kind==='campaign'&&actions.size!==1)throw Error('Scope this campaign to one conversion destination');
 if(['product','marketing','app','portfolio'].includes(kind)&&!actions.size)throw Error('Supply a verified next action');
 return {kind,html:'<main><h1>'+text(title)+'</h1>'+(nav.length?'<nav>'+nav.join(' ')+'</nav>':'')+sections.join('')+'</main>',expected};
}
// Local preview only. Use allowlisted model decisions instead of arbitrary generated CSS.
export function spacingCSS(raw){
 const rules=[];
 for(const [,selector,body] of raw.matchAll(/(?<![^{}])([^{}]+)\{([^{}]*)\}/g)){
  const parts=selector.split(',').map(s=>s.trim());
  if(!parts.every(s=>/^(?:#step-[1-9]\d*|section|p|h2|nav|form)$/.test(s)))continue;
  const styles=[];
  for(const decl of body.split(';')){
   const [key,value,...rest]=decl.split(':').map(s=>s.trim());
   if(!value||rest.length)continue;
   const m=/^(\d+(?:\.\d+)?)(px|rem|em)?(?:\s+0)?$/.exec(value);
   if(!m)continue;
   const size=Number(m[1])*(m[2]==='px'?1:16);
   if(/^(margin|padding)(-top|-bottom|-block)?$/.test(key)&&size<=96&&(m[2]||size===0)){
    styles.push((key.includes('-')?key:key+'-block')+':'+size+'px');
   }
   if(key==='font-size'&&size>=16&&size<=40&&m[2]&&parts.every(s=>s==='h2'||s==='p'))styles.push('font-size:'+size+'px');
  }
  if(styles.length)rules.push(parts.join(',')+'{'+styles.join(';')+'}');
 }
 return rules.join('\n');
}

function isMain(){
 try{return !!process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))}
 catch{return false}
}
if(isMain()){
 const raw=await readFile(process.argv[2],'utf8');
 if(process.argv.includes('--spacing')){console.log(spacingCSS(raw));}
 else{
  const result=journey(JSON.parse(raw));
  console.log(process.argv.includes('--kind')?result.kind:process.argv.includes('--expected')?JSON.stringify(result.expected):result.html);
 }
}
