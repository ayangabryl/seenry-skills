import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {collectStudioTelemetry} from '../skills/seenry/scripts/measure.mjs';

const i=process.argv.indexOf('--playwright');
if(i<0)throw Error('Pass --playwright module');
const j=process.argv.indexOf('--engine');
const engine=j<0?'chromium':process.argv[j+1];
const playwright=await import(pathToFileURL(process.argv[i+1]).href);
const browser=await playwright[engine].launch();
const fixture=broken=>`<!doctype html><style>
 body{background:#fff;color:#222;margin:20px;font:16px Arial}
 button{background:white;color:#222;border:1px solid #888;min-width:44px;min-height:44px;font:inherit}
 #step{color:${broken?'#eee':'#222'}}
 #switcher,#opaque-host,#alpha-host,#isolated{position:relative;width:140px;height:48px;margin:20px 0}
 .wash{position:absolute;inset:0;background:#222;z-index:0;pointer-events:none}
 #selected{position:relative;z-index:1;width:140px;height:48px;background:transparent;color:${broken?'#222':'#fff'};border:none}
 #alpha-host .wash{background:rgba(0,0,0,.8)}
 #alpha,#isolated-label{position:relative;z-index:1;width:140px;height:48px;background:transparent;color:${broken?'#222':'#fff'};border:none}
 #isolated{isolation:isolate}#isolated .wash{z-index:-1}#isolated-label{color:#fff}
 #opaque{position:relative;z-index:1;background:#fff;color:#222;width:140px;height:48px}
 #disabled{color:#eee;background:#fff}#boundary{color:#2e2620;background:#9d8b6e}#offscreen{position:absolute;top:1600px}
 #gradient{background:linear-gradient(90deg,#000,#222);color:white}
 #vector{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect width='16' height='16' fill='black'/%3E%3C/svg%3E");color:#222}#filtered{filter:invert(1)}
 #photo{background-image:url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lYoAAAAASUVORK5CYII=");color:#eee}
 </style>
 <button id="step" aria-label="Increase">+</button>
 <div id="switcher"><i class="wash"></i><button id="selected">Selected</button></div>
 <div id="alpha-host"><i class="wash"></i><button id="alpha">Translucent</button></div>
 <div id="isolated"><i class="wash"></i><button id="isolated-label">Isolated</button></div>
 <div id="opaque-host"><i class="wash"></i><button id="opaque">Opaque</button></div>
 <button id="disabled" disabled>Disabled</button><button id="gradient">Gradient</button><button id="photo">Picture</button><button id="hidden" hidden>Hidden</button><button id="boundary">Boundary</button><button id="offscreen">Offscreen</button><button id="vector">Vector</button><button id="filtered">Filtered</button>`;
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 for(const broken of [true,false]){
  await page.setContent(fixture(broken));
  const report=await page.evaluate(collectStudioTelemetry);
  assert.equal(report.contrastFailures,broken?3:0);
  const explicit=await page.evaluate(collectStudioTelemetry,{contrastOnly:true,contrastRoles:['#step','#selected','#alpha','#isolated-label','#opaque','#disabled','#gradient','#photo','#hidden','#missing','#boundary','#offscreen']});
  assert.deepEqual(explicit.contrastRoles.map(r=>r.status),[broken?'fail':'pass',broken?'fail':'pass',broken?'fail':'pass','pass','pass','unchecked','pass','unchecked','unchecked','unchecked','fail','unchecked']);
  const complex=await page.evaluate(collectStudioTelemetry,{contrastOnly:true,contrastRoles:['#vector','#filtered']});
  assert.deepEqual(complex.contrastRoles.map(r=>r.status),['unchecked','unchecked']);
  assert.equal(explicit.contrastRoles[1].samples[0].method,'painted-sibling');
  assert.equal(explicit.contrastRoles[2].samples[0].method,'painted-sibling');
  assert.equal(explicit.contrastRoles[4].samples[0].method,'solid');
  assert.ok(explicit.contrastRoles[0].samples[0].ratio>0);
 }
 console.log('Contrast roles: single glyph, selected sibling paint, opaque surface, disabled/hidden/media and gradient',engine);
}finally{await browser.close()}
