import {readFile} from 'node:fs/promises';
import {adapt,heroCSS} from './adaptive.mjs';
const [config,file,flag]=process.argv.slice(2);
const spec=JSON.parse(await readFile(config,'utf8'));
let proposal={};
if(file&&file!=='-'){
 const raw=(await readFile(file,'utf8')).trim().replace(/^```(?:json)?\s*|\s*```$/gi,'');
 try{proposal=JSON.parse(raw)}catch{console.error('Invalid JSON. Checking the approved baseline only.')}
}
const result=adapt({base:spec.base,locked:spec.locked,proposal});
if(result.status!=='ready'){console.error(JSON.stringify(result));process.exitCode=2}
else if(flag==='--css'){
 console.error(JSON.stringify(result));
 console.log(heroCSS(result,spec));
}else console.log(JSON.stringify(result));
