// node preferences.mjs choices.json [--dir .seenry] [--review .seenry/review]
// One vote per rendered pair per project. Reimports replace a previous choice.
import {readFileSync,existsSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

export const digest=buf=>createHash('sha256').update(buf).digest('hex');
const names={'one-family':'the heading in the body face','no-rule':'the version without the top divider','natural':'normal heading tracking','weight-400':'the 400 headline','weight-500':'the 500 headline'};
export function importChoices(votes,folder,previous={}){
  const out={...previous};
  if(!votes||Array.isArray(votes)||typeof votes!=='object'||!Object.keys(votes).length)throw Error('No choices to import');
  for(const [file,row] of Object.entries(votes)){
    const match=/^review-(390|1440)-(one-family|no-rule|natural|weight-400|weight-500)\.png$/.exec(file);
    if(!match || String(row.width)!==match[1])throw Error('Invalid comparison');
    const base='full-'+match[1]+'.png',order=row.order;
    if(!Array.isArray(order)||order.length!==2||!order.includes(base)||!order.includes(file))throw Error('Invalid order');
    const choice=row.choice===base?-1:row.choice===file?1:row.choice==='tie'?0:row.choice==='neither'?2:null;
    if(choice===null)throw Error('Unknown ballot choice');
    const hashes=[base,file].map(f=>digest(readFileSync(join(folder,f))));
    if(row.hashes && hashes.some((v,i)=>v!==row.hashes[i]))throw Error('Review changed since export. Use the original PNGs.');
    if(hashes[0]===hashes[1] && Math.abs(choice)===1)throw Error('Cannot prefer pixel-identical files');
    out[digest(hashes.join(':')+':'+match[2])]={action:match[2],width:match[1],choice};
  }
  return out;
}
export function summarize(records){
  const groups={};
  for(const {action,choice} of Object.values(records)){
    if(!Object.hasOwn(names,action)||![-1,0,1,2].includes(choice))throw Error('Invalid project history');
    (groups[action]??=[]).push(choice);
  }
  return groups;
}
export function learn(groups){
  const result={};
  for(const [action,values] of Object.entries(groups)){
    const wins=values.filter(x=>x===1).length, n=wins+values.filter(x=>x===-1).length;
    let w=0;
    for(let i=0;i<15;i++){
      const p=1/(1+Math.exp(-w));
      w+=(wins-n*p-2*w)/(n*p*(1-p)+2);
    }
    result[action]={weight:+w.toFixed(7),decisive:n,rejections:values.filter(x=>x===2).length,ties:values.filter(x=>x===0).length};
  }
  return result;
}
export function canvasGuidance(dir){
  const file=join(dir,'canvas','.preferences.json');
  if(!existsSync(file))return [];
  const reasons=new Set(['layout','color','imagery','typography','clarity','overall']);
  const records=Object.values(JSON.parse(readFileSync(file,'utf8'))).reverse();
  const prior=new Set(),lines=[];
  for(const row of records){
    if(!reasons.has(row.reason)||typeof row.reference!=='string'||prior.has(row.reason))continue;
    prior.add(row.reason);
    const ref=row.reference.replace(/[^a-zA-Z0-9._/-]/g,'').slice(0,120);
    if(ref)lines.push('Earlier canvas pick for '+row.reason+' · '+ref+' (reference only, follow the current brief first).');
  }
  return lines.slice(0,2);
}
export function guidance(dir,available){
  const file=join(dir,'preferences.json');
  if(!existsSync(file))return [];
  const model=learn(summarize(JSON.parse(readFileSync(file,'utf8')).records));
  const lines=[];
  for(const [key,item] of Object.entries(model)){
    if(available && !available.some(f=>f.endsWith('-'+key+'.png')))continue;
    if(item.rejections)lines.push(key==='one-family'?'Both headline treatments were rejected. Try a different face or composition. Do not infer a preference for either.':'Both options for '+names[key]+' were rejected. Explore a different approach.');
    if(item.weight)lines.push('Project feedback ('+item.decisive+' decisive): '+(item.weight>0?'favor ':'favor the original over ')+names[key]+'. Verify on this page.');
  }
  return lines.slice(0,3);
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const args=process.argv.slice(2);
  const flag=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
  const dir=resolve(flag('--dir','.seenry')),folder=resolve(flag('--review',join(dir,'review')));
  const file=join(dir,'preferences.json');
  const read=f=>JSON.parse(readFileSync(f,'utf8'));
  const records=importChoices(read(args[0]),folder,existsSync(file)?read(file).records:{});
  mkdirSync(dir,{recursive:true});
  const tmp=file+'.'+process.pid;
  writeFileSync(tmp,JSON.stringify({version:1,records,model:learn(summarize(records))},null,2)+'\n',{mode:0o600});
  renameSync(tmp,file);
  console.log(guidance(dir).join('\n')||'Recorded without directional preference.');
}
