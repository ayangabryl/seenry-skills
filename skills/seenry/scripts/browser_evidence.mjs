// Optional host adapter. Install Playwright in the project or pass its module file.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {loadPlaywright, openBrowser} from './browser.mjs';
import {collectScrollEvidence} from './scroll_evidence.mjs';
import {captureTransition,checkRotationContracts} from './transition_evidence.mjs';
import {needsTouch,probeInteractions,validateProbe} from './interaction_probe.mjs';
import decisionChecks from './decision_check.cjs';
import {collectTouchEvidence} from './touch_evidence.mjs';
import {collectContrastEvidence,collectGraphicContrastEvidence} from './measure.mjs';
import {collectFontEvidence} from './font_evidence.mjs';
import {collectTextCollisions, collectScaledTextCollisions} from './text_collisions.mjs';
import {applyRootEnlargement,readRootEnlargement} from './enlarged_root.mjs';
async function performAction(page,action){
  const locator=action.selector?page.locator(action.selector):null;
  if(action.type==='click')await locator.click({timeout:4000});
  else if(action.type==='tap')await locator.tap({timeout:4000});
  else if(action.type==='fill')await locator.fill(action.value,{timeout:4000});
  else if(action.type==='press'){if(locator)await locator.press(action.key,{timeout:4000});else await page.keyboard.press(action.key);}
  else if(action.type==='scroll')await page.evaluate(p=>scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*p,behavior:'instant'}),action.progress);
  else if(action.type==='wait')await page.waitForTimeout(Math.min(action.ms||200,2000));
  else if(action.type==='visible')await locator.waitFor({state:'visible',timeout:3000});
  else throw new Error('Unsupported action type: '+action.type);
}
const flags=Object.fromEntries(process.argv.slice(2).reduce((rows,value,i,all)=>value.startsWith('--')?[...rows,[value.slice(2),all[i+1]]]:rows,[]));
if(!flags.url||!flags.out)throw new Error('Use --url URL --out DIRECTORY [--playwright MODULE] [--scenario JSON]');
const out=path.resolve(flags.out);await mkdir(path.dirname(out),{recursive:true});
try{await mkdir(out);}catch(error){if(error.code==='EEXIST')throw new Error('Use a new output directory; preserve earlier captures and reports.');throw error;}
const scenario=flags.scenario?JSON.parse(await readFile(flags.scenario,'utf8')):{actions:[]};
if(scenario.probe)validateProbe(scenario.probe);
const scenarioTouch=(scenario.actions||[]).some(action=>action.type==='tap'||
  (action.type==='transition'&&(action.actions||[]).some(item=>item.type==='tap')));
if(scenario.enlargedProbe!==undefined&&typeof scenario.enlargedProbe!=='boolean')throw new Error('enlargedProbe must be a boolean');
if(scenario.enlargedProbe&&!scenario.probe)throw new Error('enlargedProbe needs an explicit probe scenario');
const engine=flags.browser||'chromium';
if(!['chromium','webkit'].includes(engine))throw new Error('Choose --browser chromium or webkit');
const viewports=scenario.viewports??[
  {name:'wide',width:1440,height:900,reduced:false},
  {name:'intermediate',width:1000,height:900,reduced:false},
  {name:'narrow',width:390,height:900,reduced:false},
  {name:'reflow',width:320,height:900,reduced:true}
];
if(!Array.isArray(viewports)||!viewports.length||viewports.length>12||new Set(viewports.map(v=>typeof v?.name==='string'?v.name.toLowerCase():null)).size!==viewports.length||
  viewports.some(v=>!v||typeof v.name!=='string'||!/^[-a-z0-9]{1,32}$/i.test(v.name)||!Number.isInteger(v.width)||v.width<1||v.width>2560||!Number.isInteger(v.height)||v.height<1||v.height>2560||('reduced' in v&&typeof v.reduced!=='boolean')))
  throw new Error('Provide 1–12 distinct named viewports with positive integer width and height (up to 2560) and optional reduced boolean.');
const source=new URL(flags.url);
const local=['http:','https:'].includes(source.protocol)&&['localhost','127.0.0.1','[::1]'].includes(source.hostname);
const assetFailureSpec=scenario.assetFailureProbe;
if(assetFailureSpec!==undefined){
  const spec=assetFailureSpec;
  const url=typeof spec?.path==='string'?new URL(spec.path,source):null;
  if(!spec||Object.keys(spec).some(k=>!['path','enlarged'].includes(k))||
     !url||spec.path.length>512||!spec.path.startsWith('/')||spec.path.startsWith('//')||
     url.origin!==source.origin||url.pathname!==spec.path||spec.path===source.pathname||
     ('enlarged' in spec&&typeof spec.enlarged!=='boolean')||!scenario.probe?.cases.some(c=>c.afterReload)){
    throw Error('assetFailureProbe needs one exact local asset pathname, optional enlarged boolean and an explicit probe reload');
  }
}
// Shared local read guard for ordinary and fresh local task replays.
async function readGuard(context,assetPath) {
  let blockedAction=false;
  const assetFailure=assetPath?{path:assetPath,blockedRequests:0,retryAttempted:false,retryRequests:0,successfulRetries:0,failedRetries:0}:undefined;
  const retries=new WeakSet();
  if(assetFailure){
    context.on('response',response=>{
      if(!retries.has(response.request()))return;
      if(response.ok())assetFailure.successfulRetries++;
      else assetFailure.failedRetries++;
    });
    context.on('requestfailed',request=>{if(retries.has(request))assetFailure.failedRetries++});
  }
  if(local)await context.route('**/*',route=>{
    const request=route.request();
    const url=new URL(request.url());
    if(url.origin===source.origin&&['GET','HEAD'].includes(request.method())){
      if(assetFailure&&url.pathname===assetPath&&!request.isNavigationRequest()&&request.method()==='GET'){
        if(!assetFailure.retryAttempted){assetFailure.blockedRequests++;return route.abort();}
        assetFailure.retryRequests++;retries.add(request);
      }
      return route.continue();
    }
    if(request.isNavigationRequest()||!['GET','HEAD'].includes(request.method()))blockedAction=true;
    return route.abort();
  });
  return {
    blocked:()=>blockedAction,
    assetFailure,
    reload:local?async page=>{
      if(blockedAction||new URL(page.url()).origin!==source.origin)return false;
      if(assetFailure)assetFailure.retryAttempted=true;
      const response=await page.reload({waitUntil:'networkidle',timeout:5000});
      if(assetFailure)await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
      return !!response?.ok()&&!blockedAction&&new URL(page.url()).origin===source.origin;
    }:undefined
  };
}
const readIntegrity=page=>page.evaluate(collectTextCollisions,{integrityRoles:scenario.textIntegrityRoles});
async function stateGeometry(page) {
  return {rootOverflowPx:await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth)),
    textCollisions:await page.evaluate(collectTextCollisions)};
}
async function captureProbe(page,folder,guard,enlarged=false) {
  const recordIndex=record=>scenario.probe.cases.findIndex(c=>c.id===record.id);
  const report=await probeInteractions(page,scenario.probe,{allowDownloads:local,reload:guard.reload?()=>guard.reload(page):undefined,
    onBeforeReload:guard.assetFailure?async record=>{
      record.beforeReload={geometry:await stateGeometry(page),...(enlarged?{enlargedScale:await page.evaluate(readRootEnlargement)}:{}),
        ...(scenario.fontRoles?{fontRoles:await collectFontEvidence(page,scenario.fontRoles)}:{}),
        ...(scenario.graphicContrastRoles?{graphicContrastRoles:await collectGraphicContrastEvidence(page,scenario.graphicContrastRoles)}:{}),...(scenario.textIntegrityRoles?{textIntegrityRoles:await readIntegrity(page)}:{})};
      await page.screenshot({path:path.join(folder,`before-reload-${recordIndex(record)}.png`),fullPage:true});
    }:undefined,
    onCase:async record=>{
    await page.screenshot({path:path.join(folder,`probe-${recordIndex(record)}.png`)});
    if(scenario.fontRoles)record.fontRoles=await collectFontEvidence(page,scenario.fontRoles);
    if(scenario.touchRoles)record.touchRoles=await page.evaluate(collectTouchEvidence,scenario.touchRoles);
    if(scenario.contrastRoles)record.contrastRoles=await collectContrastEvidence(page,scenario.contrastRoles);
    if(scenario.graphicContrastRoles)record.graphicContrastRoles=await collectGraphicContrastEvidence(page,scenario.graphicContrastRoles);
    if(scenario.textIntegrityRoles)record.textIntegrityRoles=await readIntegrity(page);
    if(enlarged){
      record.enlargedScale=await page.evaluate(readRootEnlargement);
    }
    if(enlarged||guard.assetFailure)record.geometry=await stateGeometry(page);
  }});
  if(guard.blocked()){report.status='unverified';report.blockedAction=true}
  if(enlarged && report.cases.some(c=>c.enlargedScale?.status!=='verified'||(c.beforeReload&&c.beforeReload.enlargedScale?.status!=='verified'))) {
    report.status='unverified';report.scaleLost=true;
  }
  return report;
}
async function freshProbe(browser,folder,{width,height,reduced},{enlarged=false,assetPath}={}) {
  if(!local)return {status:'unverified',reason:'Fresh task replay requires a local same-origin read fixture'};
  const target=path.join(folder,assetPath?'asset-failure-probe':'enlarged-probe');await mkdir(target);
  const context=await browser.newContext({hasTouch:needsTouch(scenario.probe),viewport:{width,height},
    reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block',acceptDownloads:true});
  try{
    const guard=await readGuard(context,assetPath),page=await context.newPage();
    if(enlarged)await page.addInitScript(applyRootEnlargement);
    const response=await page.goto(flags.url,{waitUntil:'load',timeout:30000});
    if(!response?.ok()||guard.blocked()||new URL(page.url()).origin!==source.origin)
      return {status:'unverified',reason:'Local replay opening is unavailable'};
    if(enlarged)await page.evaluate(applyRootEnlargement);
    await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
    const openingScale=enlarged?await page.evaluate(readRootEnlargement):undefined,openingGeometry=await stateGeometry(page);
    const openingFontRoles=assetPath&&scenario.fontRoles?await collectFontEvidence(page,scenario.fontRoles):undefined;
    const openingGraphicContrastRoles=scenario.graphicContrastRoles?await collectGraphicContrastEvidence(page,scenario.graphicContrastRoles):undefined;
    const openingTextIntegrityRoles=scenario.textIntegrityRoles?await readIntegrity(page):undefined;
    await page.screenshot({path:path.join(target,'opening.png'),fullPage:true});
    if(enlarged&&openingScale.status!=='verified')return {status:'unverified',openingScale,openingGeometry};
    const report=await captureProbe(page,target,guard,enlarged);
    const assetFailure=guard.assetFailure;
    if(assetFailure){
      if(!assetFailure.blockedRequests)report.status='unverified';
      else if(report.status==='passed'&&!assetFailure.successfulRetries)
        report.status=assetFailure.failedRetries?'failed':'unverified';
    }
    return {...report,openingScale,openingGeometry,openingFontRoles,openingGraphicContrastRoles,openingTextIntegrityRoles,assetFailure};
  }catch(error){return {status:'unverified',reason:String(error)}}
  finally{await context.close()}
}
const browser=await openBrowser(await loadPlaywright(flags.playwright),engine,{...(flags['executable-path']?{executablePath:flags['executable-path']}:{})});const results=[];
try{
  for(const {name,width,height,reduced=false} of viewports){
    const folder=path.join(out,name);await mkdir(folder,{recursive:true});
    const context=await browser.newContext({hasTouch:needsTouch(scenario.probe)||scenarioTouch,viewport:{width,height},reducedMotion:reduced?'reduce':'no-preference',recordVideo:{dir:folder,size:{width,height}},acceptDownloads:true,...(local&&scenario.probe?{serviceWorkers:'block'}:{})});
    const page=await context.newPage();const errors=[],responses=[],steps=[];
    page.on('pageerror',e=>errors.push(String(e)));page.on('requestfailed',r=>responses.push({url:r.url(),error:r.failure()?.errorText}));
    page.on('response',r=>{if(r.status()>=400)responses.push({url:r.url(),status:r.status()});});
    try{
      await page.goto(flags.url,{waitUntil:'load',timeout:30000});
      await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,3000))]));
      await page.waitForTimeout(350);
      await page.screenshot({path:path.join(folder,'opening.png')});
      await page.screenshot({path:path.join(folder,'page.png'),fullPage:true});
      const measurements=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
        horizontalOverflow:document.documentElement.scrollWidth>innerWidth+1?[...document.querySelectorAll('body *')].filter(element=>{
          const style=getComputedStyle(element),rect=element.getBoundingClientRect();
          return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0&&rect.right>innerWidth+1;
        }).slice(0,16).map(element=>({tag:element.tagName.toLowerCase(),id:element.id||null,className:typeof element.className==='string'?element.className:null,right:Math.round(element.getBoundingClientRect().right),text:element.textContent?.trim().slice(0,70)||''})):[],
        hiddenFocusable:[...document.querySelectorAll('[aria-hidden="true"]')].filter(region=>!region.closest('[inert],[hidden]')).map(region=>{
          const selector='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
          const controls=[...region.querySelectorAll(selector)].filter(element=>{
            if(element.closest('[inert],[hidden]'))return false;
            const style=getComputedStyle(element),rect=element.getBoundingClientRect();
            return style.display!=='none'&&style.visibility!=='hidden'&&rect.width>0&&rect.height>0;
          });
          return {tag:region.tagName.toLowerCase(),id:region.id||null,controls:controls.length,examples:controls.slice(0,3).map(element=>element.id||element.getAttribute('aria-label')||element.textContent?.trim().slice(0,40)||element.tagName.toLowerCase())};
        }).filter(region=>region.controls>0).slice(0,12),
        offscreenFocusable:[...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(element=>{
          if(element.closest('[inert],[hidden]'))return false;
          const style=getComputedStyle(element),rect=element.getBoundingClientRect();
          if(style.display==='none'||style.visibility==='hidden'||rect.width<=0||rect.height<=0)return false;
          if(rect.right<0||rect.left>innerWidth)return true;
          if(rect.bottom>=0&&rect.top<=innerHeight)return false;
          for(let parent=element;parent;parent=parent.parentElement)if(getComputedStyle(parent).position==='fixed')return true;
          return false;
        }).slice(0,16).map(element=>({tag:element.tagName.toLowerCase(),id:element.id||null,text:element.textContent?.trim().slice(0,40)||'',left:Math.round(element.getBoundingClientRect().left),top:Math.round(element.getBoundingClientRect().top)})),
        images:[...document.images].map(i=>({src:i.currentSrc,loaded:i.complete&&i.naturalWidth>0,width:i.naturalWidth,height:i.naturalHeight})),
        headings:[...document.querySelectorAll('h1,h2,h3')].map(e=>({level:e.tagName,text:e.textContent.trim()})),
        animations:document.getAnimations().map(a=>({state:a.playState,iterations:a.effect?.getTiming().iterations})),
        fonts:document.fonts.status,
        visualSignals:(()=>{
          const visible=[...document.querySelectorAll('main *,header *,nav *,footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight});
          const label=e=>({tag:e.tagName,id:e.id||null,text:e.textContent.trim().slice(0,80)});
          return {
            uppercaseLabels:visible.filter(e=>e.children.length===0&&/^[A-Z\s\d/·:.-]{4,48}$/.test(e.textContent.trim())&&/[A-Z]{3}/.test(e.textContent)).slice(0,30).map(label),
            shadowedSurfaces:visible.filter(e=>getComputedStyle(e).boxShadow!=='none').slice(0,30).map(e=>({...label(e),shadow:getComputedStyle(e).boxShadow})),
            repeatedGrids:visible.filter(e=>getComputedStyle(e).display==='grid'&&e.children.length>=3).slice(0,20).map(e=>({...label(e),children:e.children.length,columns:getComputedStyle(e).gridTemplateColumns})),
            textRoles:[...new Set(visible.filter(e=>e.children.length===0&&e.textContent.trim()).map(e=>{const s=getComputedStyle(e);return s.fontFamily+' / '+s.fontSize+' / '+s.fontWeight}))].slice(0,30),
            limit:'Opening viewport signals for contextual review; none is automatically a design failure or AI-authorship evidence.'
          };
        })()}));
      measurements.height=height;
      measurements.textCollisions=await page.evaluate(collectTextCollisions);
      if(scenario.fontRoles)measurements.fontRoles=await collectFontEvidence(page,scenario.fontRoles);
      if(scenario.touchRoles)measurements.touchRoles=await page.evaluate(collectTouchEvidence,scenario.touchRoles);
      if(scenario.contrastRoles)measurements.contrastRoles=await collectContrastEvidence(page,scenario.contrastRoles);
      if(scenario.graphicContrastRoles)measurements.graphicContrastRoles=await collectGraphicContrastEvidence(page,scenario.graphicContrastRoles);
      if(scenario.textIntegrityRoles)measurements.textIntegrityRoles=await readIntegrity(page);
      if(scenario.enlargedText===true) measurements.enlargedTextCollisions=await collectScaledTextCollisions(page,async()=>{
        if(scenario.textIntegrityRoles)measurements.enlargedTextIntegrityRoles=await readIntegrity(page);
        await page.screenshot({path:path.join(folder,'enlarged-text.png'),fullPage:true});
      });
      if(scenario.enlargedText===true&&scenario.textIntegrityRoles&&!measurements.enlargedTextIntegrityRoles)
        measurements.enlargedTextIntegrityRoles=scenario.textIntegrityRoles.map(role=>({...role,status:'unchecked',reason:'Enlarged scale unavailable'}));
      const traversal=scenario.traverse===false?{status:'skipped',reason:'Explicit scenario choice'}:await collectScrollEvidence(page,{capture:async step=>{
        await page.screenshot({path:path.join(folder,`scroll-${step.index}.png`)});
      }});
      await page.screenshot({path:path.join(folder,'page-after-scroll.png'),fullPage:true});
      for(const [index,action] of (scenario.actions||[]).entries()){
        try{
          let transition;
          if(action.type==='transition'){
            transition=await captureTransition(page,{targets:action.targets,durationMs:action.durationMs,
              actions:(action.actions||[]).map(item=>({atMs:item.atMs??0,run:()=>performAction(page,item)}))});
            if(action.rotationContracts)transition.rotationChecks=checkRotationContracts(transition,action.rotationContracts);
            await writeFile(path.join(folder,`transition-${index}.json`),JSON.stringify(transition,null,2));
            if(transition.status!=='captured')throw new Error(`Transition capture incomplete; inspect transition-${index}.json`);
          }else if(action.type==='decision-check'){
            const checked=await decisionChecks.check(page,{rules:action.rules});
            await writeFile(path.join(folder,`decision-${index}.json`),JSON.stringify(checked,null,2));
            if(checked.status!=='matched-decisions')throw new Error(`Project decisions ${checked.status}; inspect decision-${index}.json`);
          }else await performAction(page,action);
          steps.push({index,action,executed:true,textCollisions:await page.evaluate(collectTextCollisions),...(scenario.fontRoles?{fontRoles:await collectFontEvidence(page,scenario.fontRoles)}:{}),...(scenario.touchRoles?{touchRoles:await page.evaluate(collectTouchEvidence,scenario.touchRoles)}:{}),...(scenario.contrastRoles?{contrastRoles:await collectContrastEvidence(page,scenario.contrastRoles)}:{}),...(scenario.graphicContrastRoles?{graphicContrastRoles:await collectGraphicContrastEvidence(page,scenario.graphicContrastRoles)}:{}),...(scenario.textIntegrityRoles?{textIntegrityRoles:await readIntegrity(page)}:{}),...(transition?{transitionArtifact:`transition-${index}.json`,transitionSummary:transition.summary,transitionActions:transition.actions,...(transition.rotationChecks?{rotationChecks:transition.rotationChecks}:{})}:{})});
          await page.screenshot({path:path.join(folder,`step-${index}.png`)});
        }catch(error){steps.push({index,action,executed:false,error:String(error)});}
      }
      let interactionProbe=null;
      if(scenario.probe)interactionProbe=await captureProbe(page,folder,await readGuard(context));
      const enlargedInteractionProbe=scenario.enlargedProbe?await freshProbe(browser,folder,{width,height,reduced},{enlarged:true}):undefined;
      const assetFailureInteractionProbe=assetFailureSpec?await freshProbe(browser,folder,{width,height,reduced},{enlarged:assetFailureSpec.enlarged,assetPath:assetFailureSpec.path}):undefined;
      await page.addStyleTag({content:'*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}'});
      const spacing=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
      await page.screenshot({path:path.join(folder,'text-spacing.png'),fullPage:true});
      results.push({name,measurements,traversal,textSpacing:spacing,interactionProbe,...(enlargedInteractionProbe?{enlargedInteractionProbe}:{}),...(assetFailureInteractionProbe?{assetFailureInteractionProbe}:{}),errors,responses,steps});
    }catch(error){results.push({name,error:String(error),errors,responses,steps});}
    finally{await context.close();}
  }
}finally{await browser.close();}
await writeFile(path.join(out,'report.json'),JSON.stringify({schema:3,url:flags.url,engine,results,
  limitations:['Browser emulation only; videos recorded but not automatically watched.','Text intersection candidates need screenshot review; they are not defect verdicts.','Executed actions are not assertions of correct business results.','No visual-quality, screen-reader or field-performance certification.']},null,2));
console.log(JSON.stringify({out,viewports:results.length,actionFailures:results.flatMap(r=>r.steps||[]).filter(x=>!x.executed).length}));
