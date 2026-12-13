// Local aid for small models. Accept trusted project fragments only. No network calls.
import {artPrompt} from './art-direction.mjs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {realpathSync} from 'node:fs';
export function phases(direction){
 const {markup,foundationCSS}=direction.implementation;
 if(!markup||!foundationCSS)throw Error('No matching composition. Use the project components.');
 return {
  art:artPrompt,
  content:'Write only semantic HTML. '+markup+' No CSS, script, invented text or footer. The first two tags must be <main><h1>. Keep all user strings and root-relative paths exactly as written. The period after a name ends a sentence and is not part of the name.',
  style:'For interaction states only, write CSS. First a:hover with text-decoration-thickness and text-underline-offset. Then a:focus-visible with outline and outline-offset. No other selectors or properties. Apply visual decisions separately with art-direction.mjs.\nExisting CSS: '+foundationCSS+'\nComposition: '+direction.composition
 };
}
export function assemble(direction,fragment,states='',font=''){
 const {foundationCSS}=direction.implementation;
 if(!foundationCSS||!/^\s*<main\b[^>]*>[\s\S]*<\/main>\s*$/i.test(fragment)||/<\/?(?:html|style|script|head|body)\b/i.test(fragment))throw Error('Expected a main fragment without document or script tags.');
 if(/<|@import|url\s*\(/i.test(states+foundationCSS))throw Error('Local CSS rules only.');
 if(font&&!/^\/(?!\/)[\w./-]+\.woff2$/.test(font))throw Error('Expected a root-relative path to a local variable WOFF2.');
 const face=font?'@font-face{font-family:Project;src:url("'+font+'") format("woff2");font-weight:100 900;font-display:swap}body{font-family:Project,system-ui,sans-serif}':'body{font-family:system-ui,sans-serif}';
 const role=direction.implementation.role;
 const marker=['menu','article','transit','gallery','pricing','programme','dashboard'].includes(role)?' data-seenry-role="'+role+'"':'';
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Preview</title><style>'+face+foundationCSS+states+'</style><body'+marker+'>'+fragment+'</body></html>';
}
function isMain(){
 try{return !!process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))}
 catch{return false}
}
if(isMain()){
 const [file,html,css,font]=process.argv.slice(2);
 const result=JSON.parse(await readFile(file,'utf8')),direction=result.structuredContent??result;
 console.log(html?assemble(direction,await readFile(html,'utf8'),css?await readFile(css,'utf8'):'',font):JSON.stringify(phases(direction)));
}
