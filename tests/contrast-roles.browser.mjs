import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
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
 const graphic=broken=>`<!doctype html><style>body{margin:12px}svg{background:#fff;width:280px;height:160px}#map{background:#e1e6d4}#complex{background:linear-gradient(#fff,#aaa)}#filtered{filter:invert(1)}</style>
   <svg id="map" viewBox="0 0 280 160"><circle id="ring" cx="40" cy="40" r="20" fill="none" stroke="${broken?'#f7f4e5':'#9c653a'}" stroke-width="3"/>
   <path id="line" d="M90 15V80" stroke="#222" stroke-width="2"/><circle id="faded" cx="140" cy="40" r="14" fill="none" stroke="#222" stroke-opacity=".2" stroke-width="3"/>
   <circle id="hidden" cx="170" cy="40" r="14" fill="#222" style="display:none"/><rect id="filtered" x="190" y="20" width="30" height="30" fill="#222"/></svg>
   <svg id="white" viewBox="0 0 280 160"><rect id="boundary" x="20" y="20" width="40" height="40" fill="#959595"/><circle id="absent" cx="100" cy="40" r="14" fill="none" stroke="none"/></svg>
   <svg id="complex" viewBox="0 0 280 160"><circle id="gradient-backed" cx="40" cy="40" r="20" fill="#222"/></svg>`;
 const graphicRoles=[{selector:'#ring',paint:'stroke',backing:'#map'},{selector:'#line',paint:'stroke',backing:'#map'},{selector:'#faded',paint:'stroke',backing:'#map'},
  {selector:'#hidden',paint:'fill',backing:'#map'},{selector:'#filtered',paint:'fill',backing:'#map'},{selector:'#boundary',paint:'fill',backing:'#white'},
  {selector:'#absent',paint:'stroke',backing:'#white'},{selector:'#gradient-backed',paint:'fill',backing:'#complex'}, {selector:'#ring',paint:'stroke',backing:'#white'}];
 for(const broken of [true,false]){
  await page.setContent(graphic(broken));
  const measured=await page.evaluate(collectStudioTelemetry,{graphicContrastOnly:true,graphicContrastRoles:graphicRoles});
  assert.ok(measured.graphicContrastRoles,'Explicit graphic roles need actual solid SVG paint comparison');
  assert.deepEqual(measured.graphicContrastRoles.map(r=>r.status),[broken?'fail':'pass','pass','fail','unchecked','unchecked','fail','unchecked','unchecked','unchecked']);
  assert.equal(measured.graphicContrastRoles[0].minimum,3);
  assert.equal(measured.graphicContrastRoles[0].method,'declared-solid-svg-backing');
  assert.ok(measured.graphicContrastRoles[5].ratio<3);
  if(process.env.SEENRY_EVIDENCE_DIR)await page.screenshot({path:join(process.env.SEENRY_EVIDENCE_DIR,`graphic-${engine}-${broken?'broken':'good'}.png`)});
 }
 console.log('Contrast roles: single glyph, selected sibling paint, opaque surface, disabled/hidden/media and gradient',engine);
}finally{await browser.close()}
