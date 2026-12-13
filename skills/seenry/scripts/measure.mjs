import {inspectHeroes} from './adaptive.mjs';
import {printedIssues} from './printed-text.mjs';
// Local project only. No uploads. Run from the project that supplies Playwright.
import {createRequire} from 'node:module';
import {checkBrief} from './brief-check.mjs';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const expected=process.argv[3]?JSON.parse(await readFile(process.argv[3],'utf8')):null;
const url=new URL(process.argv[2]);
if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)||!['http:','https:'].includes(url.protocol))throw Error('Use your local development URL.');
const {chromium}=createRequire(resolve('package.json'))('playwright');
const browser=await chromium.launch(process.env.SEENRY_CHROME?{channel:'chrome'}:{});
const dir='.seenry/review';
await mkdir(dir,{recursive:true});
try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  const response=await page.goto(url.href);
  if(!response.ok()||new URL(page.url()).origin!==url.origin)throw Error('Local page failed or redirected.');
  await page.evaluate(()=>document.fonts.ready);
  const data=await page.evaluate(()=>{
   const els=[...document.querySelectorAll('button,a[href],input,select,h1,h2,h3,p')].filter(e=>e.getClientRects().length);
   const clipped=els.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1&&['hidden','clip'].includes(getComputedStyle(e).overflowX));
   const boxes=els.filter(e=>e.matches('button,input,select')).slice(0,150).map(e=>e.getBoundingClientRect()).filter(b=>b.width>2&&b.height>2);
   let overlaps=0;
   boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>{if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)overlaps++;}));
   const inertActions=[...document.querySelectorAll('.cta,.btn,[role=button]')].filter(el=>el.getClientRects().length&&!el.closest('button,a[href]')&&!el.querySelector('button,a[href]')&&el.tabIndex<0).length;
   return {inertActions,width:innerWidth,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),clipped:clipped.length,overlaps,missingFonts:[...document.fonts].filter(f=>f.status==='error').length,keyboard:'unchecked',hierarchy:'unchecked',contrastFailures:null};
  });
  const heroIssues=await page.evaluate(inspectHeroes);
  if(heroIssues.length){
   data.briefMismatches=heroIssues.length;
   console.error('Hero checks at '+width+'px (keep private)',heroIssues);
  }
  const staged=await page.evaluate(()=>!!document.body.dataset.seenryRole);
  const hasEvidence=expected&&Object.keys(expected).some(k=>['flow','alignment','elements','heading','text','links','images','printedTitles','headingFont','font','copy'].includes(k)&&Object.keys(expected[k]||{}).length);
  if(staged||hasEvidence){
   const issues=await page.evaluate(checkBrief,expected||{});
   if(expected?.printedTitles)issues.push(...await printedIssues(page,expected.printedTitles));
   if(hasEvidence||issues.length)data.briefMismatches=(data.briefMismatches||0)+issues.length;
   if(issues.length)console.error('Local checks at '+width+'px (keep private)',issues);
  }
  await page.screenshot({path:dir+'/'+width+'.png',fullPage:true});
  console.log(JSON.stringify(data));
  await page.close();
 }
}finally{await browser.close()}
