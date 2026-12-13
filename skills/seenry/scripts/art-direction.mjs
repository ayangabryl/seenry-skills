import {fields as vocabulary,preserve,chooseMedium,explicitEdit} from './design-guard.mjs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';
export const artPrompt=`
Choose typography and composition for the actual content. Output one JSON object with exactly these keys. Pick one listed value per field.
idea: a single specific design decision and why it helps
paper: white, ivory, sand, mist, blush, midnight, charcoal, black
ink: neutral, plum, blue, red, green, brown
accent: neutral, lime, amber, red, orange, green, blue, yellow, pink, cyan, purple
voice: grotesk (project variable sans), book (Georgia), mono (system monospace)
weight: 400, 500, 600, 700 or 800 as a number
scale: compact, measured or poster
rhythm: tight, regular or spacious
emphasis: title, data or action
layout: axis (aligned edges), centered (balanced masthead) or split (title beside content)
Follow requested colors exactly. Use light paper unless the brief calls for darkness. Use poster for display work and compact or measured for tools. For a working dashboard or timetable, use grotesk or mono and align columns. The accent is the signature ink. Leave other words neutral for clarity. No CSS or markdown.
`.trim();
const papers={white:'#ffffff',ivory:'#f8f5e9',sand:'#ede1cd',mist:'#eef2f4',blush:'#ffede5',midnight:'#101124',charcoal:'#202122',black:'#090909'};
const pigments={
 neutral:['#171818','#faf8f3'],red:['#ae2314','#ff897c'],plum:['#3c1e36','#ffc8ed'],
 lime:['#356308','#cdff37'],amber:['#7e4400','#ffc145'],orange:['#a53200','#ffa369'],green:['#14543f','#78e9ac'],
 blue:['#153e98','#95beff'],yellow:['#684e00','#ffe74d'],pink:['#972662','#ff9edd'],cyan:['#005668','#57e9ed'],
 purple:['#512c97','#c8aaff'],brown:['#503422','#e7c6ab']
};
// Treat successful parsing and usable design decisions as separate outcomes.
// Keep the evidence local. Never attribute a filled-in choice to the model.
export function checkArt(input){
 let data=input;
 if(typeof data==='string'){
  const raw=data.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'');
  try{data=JSON.parse(raw)}
  catch{
   // Some small models omit quotes around field names. Only repair known keys
   // at the beginning of lines. Never evaluate code or guess missing values.
   const quoted=raw.replace(/^(\s*)(idea|paper|ink|accent|voice|weight|scale|rhythm|emphasis|layout)\s*:/gm,'$1"$2":');
   try{data=JSON.parse(quoted)}catch{data=null}
  }
 }
 const parsed=!!data&&typeof data==='object'&&!Array.isArray(data);
 const choices={},missing=[];
 for(const [key,allowed] of Object.entries(vocabulary)){
  let value=parsed?data[key]:undefined;
  if(typeof value==='string'){
   // Accept the exact annotated labels shown to the model in artPrompt.
   if(key==='voice'&&['grotesk (project variable sans)','book (Georgia)','mono (system monospace)'].includes(value))value=value.split(' ')[0];
   if(key==='layout'&&['axis (aligned edges)','centered (balanced masthead)','split (title beside content)'].includes(value))value=value.split(' ')[0];
  }
  if(allowed.includes(value))choices[key]=value;
  else missing.push(key);
 }
 return {parsed,choices,missing,complete:missing.length===0};
}
// Use the facts of the project when a small model cannot produce a complete plan.
// Prefer the existing design system in a real app. These choices are for standalone previews.
export function reviseArt(before,proposal,scope){
 const old=checkArt(before),next=checkArt(proposal);
 if(!old.complete)throw Error('Incomplete approved plan');
 if(!scope.length||scope.some(k=>typeof k!=='string'||!Object.hasOwn(next.choices,k)))throw Error('Missing requested choice');
 const changes=Object.fromEntries(scope.map(k=>[k,next.choices[k]]));
 const result=preserve(old.choices,changes);
 if(result.status==='conflict')throw Error(result.reason);
 return {...result,ignored:result.locked.filter(k=>Object.hasOwn(next.choices,k)&&next.choices[k]!==old.choices[k])};
}
export function completeArt(raw,direction,spec={}){
 const audit=checkArt(raw);
 const kind=direction.visitorPath?.journey||spec.kind||direction.surface;
 const steps=Array.isArray(spec.steps)?spec.steps:[];
 const dense=kind==='app'||kind==='dashboard'||steps.some(s=>s.fields?.length>1);
 const reading=kind==='docs'||kind==='editorial'||steps.some(s=>s.code);
 const illustrated=steps.some(s=>s.image?.src);
 const long=String(spec.title||'').length>28;
 const display=!long&&!dense&&!reading&&!illustrated&&['campaign','portfolio'].includes(kind);
 const action=steps.some(s=>s.action||s.href);
 const fallback={
  paper:'white',ink:'neutral',accent:illustrated?'neutral':reading||dense?'blue':'green',
  voice:'grotesk',weight:500,scale:dense||reading||long?'compact':display?'poster':'measured',
  rhythm:dense?'tight':illustrated||display?'spacious':'regular',
  emphasis:dense?'data':action?'action':'title',
  layout:illustrated&&!dense&&!reading?'split':'axis'
 };
 return {plan:{...fallback,...audit.choices},modelFields:Object.keys(audit.choices),fallbackFields:audit.missing};
}

// Model output is data, never executable CSS. Match whole words such as "tomato-red".
function choice(raw,options,fallback){
 const words=String(raw).toLowerCase().split(/[^a-z]+/);
 return words.find(word=>options.includes(word))??fallback;
}
export function resolveArt(plan,direction={},required={}){
 const role=direction.implementation?.role;
 const utility=['dashboard','transit'].includes(role);
 plan={...plan,...required};
 const settings=direction.explicit||{};
 const pick=axis=>direction.corrections?.find(c=>c.axis===axis&&c.scope==='project')?.preference;
 let paper=choice(plan.paper,Object.keys(papers),'white');
 const dark=['midnight','charcoal','black'];
 if(!required.paper&&settings.pages==='light'&&dark.includes(paper))paper='white';
 if(!required.paper&&settings.pages==='dark'&&!dark.includes(paper))paper='charcoal';
 const tone=Number(dark.includes(paper));
 const color=raw=>pigments[settings.colour==='none'&&!required.ink&&!required.accent?'neutral':choice(raw,Object.keys(pigments),'neutral')][tone];
 const accent=color(plan.accent);
 const ink=color(utility&&!required.ink?'neutral':plan.ink);
 const face=required.voice?'':settings.typefaces||pick('type')||(utility&&!String(plan.voice).startsWith('mono')?'sans':'');
 const voice=face==='serif'?'book':['sans','sans serif'].includes(face)?'grotesk':choice(plan.voice,['mono','book','grotesk'],'grotesk');
 const scale=required.scale?choice(required.scale,['compact','poster','measured'],'measured'):settings.headlines==='quiet'?'compact':settings.headlines==='big'?'poster':settings.headlines==='medium'?'measured':pick('scale')==='restrained'?'compact':pick('scale')==='oversized'?'poster':choice(plan.scale,['compact','poster','measured'],'measured');
 const rhythm=required.rhythm?choice(required.rhythm,['tight','regular','spacious'],'regular'):settings.room==='dense'?'tight':settings.room==='airy'?'spacious':settings.room==='balanced'?'regular':pick('density')==='compact'?'tight':pick('density')==='roomy'?'spacious':choice(plan.rhythm,['tight','regular','spacious'],'regular');
 const layout=required.layout?choice(required.layout,['centered','axis','split'],'axis'):pick('alignment')==='left'?'axis':pick('alignment')==='center'?'centered':choice(plan.layout,['centered','axis','split'],'axis');
 const weight=required.weight&&[400,500,600,700,800].includes(required.weight)?required.weight:pick('weight')==='bold'?700:pick('weight')==='regular'?400:[400,500,600,700,800].includes(Number(plan.weight))?Number(plan.weight):500;
 return {paper:papers[paper],ink,accent,voice,scale,rhythm,layout,weight:voice==='grotesk'?weight:weight>=600?700:400,emphasis:choice(plan.emphasis,['title','data','action'],'title')};
}
export function artCSS(plan,direction,required={}){
 const {paper,ink,accent,voice,scale,rhythm,layout,weight,emphasis}=resolveArt(plan,direction,required);
 const role=direction.implementation.role;
 const utility=['dashboard','transit'].includes(role);
 const split=layout==='split'&&!utility&&role!=='pricing';
 const centered=layout==='centered'&&!utility;
 const gap={tight:28,regular:48,spacious:72}[rhythm];
 const family={book:'Georgia,serif',mono:'ui-monospace,monospace',grotesk:'inherit'}[voice];
 const display=scale==='poster'&&!utility;
 const size=display?'clamp(46px,10vw,152px)':scale==='compact'?'clamp(30px,4vw,60px)':'clamp(38px,6.4vw,96px)';
 const button=emphasis==='action'?accent:ink;
 return `body{background:${paper};color:${ink}}
 main{margin-block:clamp(32px,${gap/8}vw,${gap*1.7}px)}
 main h1{font-family:${family};font-size:${size};font-weight:${weight};letter-spacing:${voice==='mono'?'-.03em':voice==='book'?'-.045em':'-.05em'};line-height:${voice==='book'?1.03:1};color:${emphasis==='title'?accent:ink}}
 main h1,main>p,main section h2:not(.collection h2){text-align:${centered?'center':'left'}}
 main h1,main article{margin-inline:${centered?'auto':'0'}}
 main>p,main th,.collection p{color:${ink}}
 main .collection h2{color:${emphasis==='data'?accent:ink}}
 main .metric,main dd,main time,main td:${role==='transit'?'first':'last'}-child,main .plan p:first-of-type{color:${emphasis==='data'?accent:ink};font-variant-numeric:tabular-nums}
 main>a,main .programme a,main .plan a{color:${button};text-decoration-thickness:1px;text-underline-offset:.23em}
 main .programme a,main .plan a,main .programme+a{background:${button};color:${paper};border-radius:4px}
 main>a{margin-inline:${centered?'auto':'0'};width:fit-content;display:block}
 main .collection a:hover h2,main a:hover{text-decoration:underline;text-underline-offset:.22em}main a:focus-visible{outline:3px solid ${ink};outline-offset:5px}
 main .metric{margin-bottom:${gap}px}main td,main th{padding-block:${Math.round(gap/3)}px}
 main .programme{align-items:start}main .programme a{grid-column:2}main .programme,main .collection{margin-top:${gap}px}
 ${role==='menu'?'main section{margin-block:'+gap+'px}main dl{row-gap:'+Math.round(gap/3)+'px}':''}
 ${role==='article'&&voice==='book'?'main article{font-family:Georgia,serif;font-size:clamp(20px,1.8vw,27px);line-height:1.5;max-width:52ch}':''}
 ${split?`@media(min-width:1000px){main{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);column-gap:6%;max-width:1200px;align-items:start}main>*{grid-column:2}main h1{grid-column:1;grid-row:1/span 2;font-size:clamp(42px,${display?6:4.8}vw,${display?94:72}px)}main .programme{align-items:start}main .programme a{grid-column:2}main .programme,main .collection{margin-top:0}main .programme{display:block}main .programme ol{margin-top:32px}main .collection{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}}`:''}`;
}

// Do not show the model the previous JSON. Small models tend to copy it verbatim.
export function alternatePrompt(first,direction){
 const a=resolveArt(first,direction);
 const utility=['dashboard','transit'].includes(direction.implementation?.role);
 const options=values=>values.filter(v=>v!==a.layout&&v!==a.scale&&v!==a.rhythm).join(' or ');
 return artPrompt.replace(/^layout:.*$/m,'layout: '+(utility?'axis':options(['split','axis','centered'])))
  .replace(/^scale:.*$/m,'scale: '+options(utility?['compact','measured']:['poster','compact','measured']))
  .replace(/^rhythm:.*$/m,'rhythm: '+options(['regular','spacious','tight']))
  +'\nUse the alternative scale and spacing listed. Preserve explicit brief constraints.';
}
function isMain(){
 try{return !!process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))}
 catch{return false}
}
if(isMain()){
 const [direction,plan,required]=process.argv.slice(2);
 const read=async file=>JSON.parse(await readFile(file,'utf8'));
 if(direction==='--edit'){
  try{
   const patch=explicitEdit(await readFile(required,'utf8'));
   if(!patch)throw Error('No single unambiguous preset edit. Preserve the approved plan and review the brief.');
   const result=reviseArt(await readFile(plan,'utf8'),patch,Object.keys(patch));
   console.log(JSON.stringify(result.plan));
  }catch(err){console.error(err.message);process.exitCode=2}
 }else if(direction==='--revise'){
  try{
   const result=reviseArt(await readFile(plan,'utf8'),await readFile(required,'utf8'),process.argv.slice(5));
   console.error(JSON.stringify({ignored:result.ignored}));
   console.log(JSON.stringify(result.plan));
  }catch(err){console.error(err.message);process.exitCode=2}
 }else if(direction==='--medium'){
  const inventory=await read(required);
  const available=[];
  const {stat}=await import('node:fs/promises');
  for(const [key,path] of Object.entries(inventory)){
   if(typeof path!=='string'||!path)continue;
   const file=await stat(path).catch(()=>null);
   if(file?.isFile()&&file.size>0)available.push(key);
  }
  console.log(JSON.stringify(chooseMedium(plan,available)));
 }else if(direction==='--check'){
  const audit=checkArt(await readFile(plan,'utf8'));
  console.log(JSON.stringify(audit));
  if(!audit.complete)process.exitCode=2;
 }else if(direction==='--complete'){
  const d=await read(plan);
  const evidence=completeArt(await readFile(required,'utf8'),d.structuredContent??d,process.argv[5]?await read(process.argv[5]):{});
  console.error(JSON.stringify({modelFields:evidence.modelFields,fallbackFields:evidence.fallbackFields}));
  console.log(JSON.stringify(evidence.plan));
 }else if(!direction)console.log(artPrompt);
 else{
  const d=await read(direction);
  const source=d.structuredContent??d;
  const audit=checkArt(await readFile(plan,'utf8'));
  if(!audit.complete){
   console.error('Incomplete design choices: '+audit.missing.join(', ')+'. Retry the missing choices or use --complete. No CSS emitted.');
   process.exitCode=2;
  }else console.log(required==='--alternate'?alternatePrompt(audit.choices,source):artCSS(audit.choices,source,required?await read(required):{}));
 }
}
