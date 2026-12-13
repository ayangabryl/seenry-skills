// Only explicitly requested local artwork is read. OCR runs offline on pixels, never alt text.
import {spawn} from 'node:child_process';
export function containsTitle(text,title){
 const tokens=s=>s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(' ')||'';
 const target=tokens(title);
 return !!target&&(' '+tokens(text)+' ').includes(' '+target+' ');
}
function recognize(png){
 return new Promise(resolve=>{
  const child=spawn('tesseract',['stdin','stdout','--psm','11'],{stdio:['pipe','pipe','ignore'],timeout:6000});
  let text='';
  child.stdout.setEncoding('utf8').on('data',chunk=>{text+=chunk;});
  child.on('error',()=>resolve(null));
  child.stdin.on('error',()=>resolve(null));
  child.on('close',code=>resolve(code===0?text:null));
  child.stdin.end(png);
 });
}
export async function printedIssues(page,titles,read=recognize){
 const issues=[];
 for(const [src,title] of Object.entries(titles)){
  if(typeof title!=='string'||!title.trim())throw Error('Supply the required printed title for each image.');
  const data=await page.evaluate(path=>{
   const image=[...document.images].find(img=>img.getAttribute('src')===path&&img.getClientRects().length&&img.checkVisibility?.({opacityProperty:true,visibilityProperty:true})!==false);
   if(!image?.naturalWidth||new URL(image.currentSrc).origin!==location.origin)return null;
   const canvas=document.createElement('canvas');
   const scale=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight));
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   try{
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL().split(',')[1];
   }catch{return null;}
  },src);
  const text=data?await read(Buffer.from(data,'base64')):null;
  if(!text||!containsTitle(text,title))issues.push('Verify printed title '+JSON.stringify(title)+' on '+src+' visually. '+(text?'OCR could not confirm it.':'Local image or Tesseract unavailable.')+' Keep the requested copy and use matching artwork.');
 }
 return issues;
}
