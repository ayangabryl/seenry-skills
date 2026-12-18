// Store only explicit owner comparisons. Notes, markup, screenshots and account ids
// never enter this project ledger. Hidden files are excluded from sync.
import {existsSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const reasons=new Set(['overall','typography','layout','color','imagery','clarity']);
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function decisions(sections,picks,reason){
  if(!reasons.has(reason))return [];
  return sections.filter(s=>s.choose && Object.hasOwn(picks,s.id)).flatMap(s=>{
    const options=s.frames.filter(f=>!f.pending && f.kind!=='placeholder').map(f=>({id:f.id,revision:f.rev}));
    return options.length>1 && options.some(x=>x.id===picks[s.id])?[{reason,selected:picks[s.id],options}]:[];
  });
}
export function remember(dir,events){
  const file=join(dir,'.preferences.json');
  const records=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
  let changed=false;
  for(const event of events){
    if(event.source!=='owner'||!Array.isArray(event.payload?.comparisons))continue;
    for(const {selected,options,reason} of event.payload.comparisons){
      if(!reasons.has(reason)||!Array.isArray(options)||options.length<2||!options.some(x=>x.id===selected))continue;
      const items=options.map(o=>hash([o.id,o.revision]));
      const key=hash([...items].sort());
      const winner=items[options.findIndex(o=>o.id===selected)];
      records[key]={reason,reference:selected,winner,alternatives:items.filter(x=>x!==winner),at:event.at};
      changed=true;
    }
  }
  if(!changed)return;
  const tmp=file+'.'+process.pid;
  writeFileSync(tmp,JSON.stringify(records,null,2)+'\n',{mode:0o600});
  renameSync(tmp,file);
}
