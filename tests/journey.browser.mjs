import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {journey} from '../skills/seenry/scripts/journey.mjs';
import {checkBrief} from '../skills/seenry/scripts/brief-check.mjs';
const {chromium}=await import(pathToFileURL(process.argv[process.argv.indexOf('--playwright')+1]));
const browser=await chromium.launch();
try {
 const {html,expected}=journey({kind:'product',title:'Tea',steps:[
  {heading:'Harvest',body:'First flush'},
  {heading:'Size',body:'Select weight',action:'/bag',method:'post',label:'Add',fields:[{name:'size',label:'Weight',options:['100g','200g']}]}
 ]});
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:800}});
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('https://example.invalid/');
  assert.deepEqual(await page.evaluate(checkBrief,expected),[]);
  await page.selectOption('select','200g');
  const [request]=await Promise.all([page.waitForRequest('https://example.invalid/bag'),page.click('button')]);
  assert.equal(request.postData(),'size=200g');
  for(const mutate of [
    ()=>document.querySelector('option:last-child').textContent='100g',
    ()=>document.querySelector('label').firstChild.textContent='Quantity',
    ()=>document.querySelector('form').noValidate=true,
    ()=>document.querySelector('button').formNoValidate=true,
    ()=>document.querySelector('section').append(document.querySelector('form')),
    ()=>{const [a,b]=document.querySelectorAll('p');[a.innerText,b.innerText]=[b.innerText,a.innerText]},
    ()=>document.body.append(document.querySelector('select')),
    ()=>document.querySelector('option:last-child').disabled=true,
    ()=>document.querySelector('form').action='/other',
    ()=>document.querySelector('main').append(document.querySelector('section')),
    ()=>document.body.insertAdjacentHTML('beforeend','<a href="/other">Other</a>')
  ]){
   await page.goto('https://example.invalid/');
   await page.evaluate(mutate);
   assert.ok((await page.evaluate(checkBrief,expected)).length>0);
  }
  await page.close();
 }
}finally{await browser.close()}
