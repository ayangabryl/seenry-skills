import assert from 'node:assert/strict';
import {loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';
import {drawSilhouette} from '../skills/seenry/scripts/silhouette.mjs';

const browser = await openBrowser(await loadPlaywright());
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  await page.setContent('<style>body{margin:0;font:20px monospace} section{height:950px;background:#ff0}button{width:160px} svg{width:180px;height:90px}</style><section><p>AAAA</p><button>First</button><svg><circle r="24"/></svg></section><h2>Second</h2>');
  const first = await page.evaluate(drawSilhouette);
  assert.ok(Buffer.from(first, 'base64').length > 100);
  await page.evaluate(() => {
    document.querySelector('p').textContent = 'ZZZZ';
    document.querySelector('button').textContent = 'Other';
    document.querySelector('svg').innerHTML = '<rect width="100" height="50"/>';
    document.querySelector('section').style.backgroundColor = '#123456';
    document.body.style.color = 'red';
  });
  assert.equal(await page.evaluate(drawSilhouette), first, 'reskin keeps geometry');
  await page.addStyleTag({content:'h2{margin-left:46px}'});
  const next = await page.evaluate(drawSilhouette);
  assert.notEqual(next, first, 'include the next screen');
  await page.addStyleTag({content:'section{display:flex;flex-direction:column-reverse;justify-content:end}'});
  assert.notEqual(await page.evaluate(drawSilhouette), next, 'opening order matters');
  console.log('Silhouettes preserved layout across restyling and exposed a different order and next screen.');
} finally {
  await browser.close();
}
