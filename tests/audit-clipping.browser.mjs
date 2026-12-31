// node tests/audit-clipping.browser.mjs --playwright /path/to/playwright/index.mjs [--browser webkit]
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const work = mkdtempSync(join(tmpdir(), 'seenry-clipping-'));
const file = join(work, 'brief.html'), report = join(work, 'result.json');
const audit = (...args) => spawnSync(process.execPath, ['skills/seenry/scripts/audit_page.mjs', file,
  '--json', report, '--strict', ...args, ...process.argv.slice(2)], {encoding:'utf8', timeout:90000});
const read = () => JSON.parse(readFileSync(report)).widths;
try {
  writeFileSync(file, `<!doctype html><style>
    body { margin:0; font:16px/24px monospace }
    button { font:inherit; border:0; padding:0; background:none }
    #row { overflow:hidden; white-space:nowrap; width:300px }
    #bio { overflow:clip; width:180px }
    #edit { overflow:hidden; display:block; width:120px; white-space:nowrap }
    @media (max-width:350px) { #row { width:80px } #bio { height:24px } }
  </style>
  <div id="row"><button id="send"><span id="destination">Private destination</span></button></div>
  <div id="bio">More than a single line of descriptive copy</div>
  <button id="edit" onclick="this.textContent='Save all changes now'">Edit</button>`);
  const result = audit('--widths', '320,390', '--shots', work, '--activate', '#edit', '--crop', '#edit');
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stdout, /candidate issue/, result.stderr);
  assert.match(result.stdout, /clipping\s+#destination \(before\).*#row/);
  assert.match(result.stdout, /clipping\s+#edit \(after\)/);
  const pages = read();
  assert.equal(pages[320].system.horizontalOverflow, false);
  assert.equal(pages[320].layout.enlargedClippedCount, 0);
  const narrow = pages[320].clipping.before;
  assert.equal(narrow.truncated, false);
  assert.deepEqual(narrow.issues.map(i => [i.element, i.container, i.axis]),
    [['#destination','#row','x'], ['#bio','#bio','y']]);
  assert.ok(narrow.issues.every(i => i.overflowPx > 5));
  assert.doesNotMatch(JSON.stringify(narrow), /Private/);
  assert.deepEqual(pages[390].clipping.before.issues, []);
  assert.deepEqual(pages[390].clipping.after.issues.map(i => i.element), ['#edit']);
  assert.deepEqual(pages[320].clipping.after.issues.map(i => i.element), ['#destination', '#bio', '#edit']);

  // Intentional truncation, scrollable rails, hidden labels, decorative
  // overflow, display leading and copy outside the chosen root.
  writeFileSync(file, `<!doctype html><style>
    body { margin:0; font:16px/24px monospace }
    div { overflow:hidden; width:84px; white-space:nowrap }
    .art::after { display:block; width:600px; content:"" }
    .clamp { display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; white-space:normal }
    .tight { line-height:1 }
  </style>
  <div id="outside">Not in scope</div>
  <main>
    <div style="text-overflow:ellipsis"><span>Summary statement</span></div>
    <div class="clamp">This description is clamped</div>
    <div><div style="overflow:auto">Scroll horizontally</div></div>
    <div style="opacity:0">Hidden label</div>
    <div style="width:1px;height:1px">Accessible name</div>
    <div data-audit-ignore>Ignored on purpose</div>
    <div><span style="display:block;margin-left:160px">Offstage</span></div>
    <div class="tight">Small</div>
    <div class="art">Title</div>
  </main>`);
  const intentional = audit('--widths', '320', '--root', 'main');
  assert.equal(intentional.status, 0, intentional.stderr + intentional.stdout);
  assert.deepEqual(read()[320].clipping.before.issues, []);
  writeFileSync(file, `<!doctype html><style>
    p { margin:0; font:16px/24px monospace; white-space:pre-line }
    @media (max-height: 400px) { p { overflow:hidden; height:24px } }
  </style><p id="schedule">Central station\nLast train 22:40</p>`);
  const landscape = audit('--widths','844','--height','390');
  assert.equal(landscape.status,1,landscape.stderr + landscape.stdout);
  assert.equal(read()[844].system.viewport.height,390);
  assert.equal(read()[844].clipping.before.issues[0].element,'#schedule');
  assert.equal(audit('--widths','844','--height','0').status,2);
  writeFileSync(file, `<!doctype html><style>
    input { box-sizing:border-box; width:160px; padding:0 8px; font:16px monospace }
    @media(max-width:340px) { input { padding:0 45px } }
  </style><input id="lookup" type="search" placeholder="Secret term">
  <input placeholder="Short"><input placeholder="Another hint" value="Set">
  <input placeholder="A hidden hint" hidden><input placeholder="Intentional" style="text-overflow:ellipsis">`);
  const hints = audit('--widths','320,390');
  assert.equal(hints.status,1,hints.stderr + hints.stdout);
  assert.match(hints.stdout,/#lookup .*placeholder/);
  assert.doesNotMatch(hints.stdout,/Secret term/);
  assert.deepEqual(read()[320].clipping.before.issues.map(i=>[i.element,i.kind]),[['#lookup','placeholder']]);
  assert.deepEqual(read()[390].clipping.before.issues,[]);

  // The document fits in both states. A short panel can still spill when
  // opened, even when an intentional inner scroller stays inside its bounds.
  writeFileSync(file, `<!doctype html><style>
    html { font-size:16px }
    dialog, [role=dialog] { width:240px; padding:0; border:0; overflow:auto }
    .rail { overflow:auto } .rail div { width:640px }
    .line { width:10rem }
    dialog button { display:block; width:110px; font:1rem monospace; white-space:nowrap; overflow:hidden }
    @media(max-width:350px) { #summary div { width:248px } }
    @media(min-width:351px) { .line { max-width:100% } dialog button { width:100% } }
  </style>
  <button id="open" onclick="document.querySelector('#summary').hidden=true;document.querySelector('dialog').showModal()">Open</button>
  <div id="summary" role="dialog"><div>Summary</div></div>
  <div role="dialog" aria-hidden="true"><div style="width:600px">Hidden</div></div>
  <dialog><div class="line">Private</div><div class="rail"><div>Scrollable</div></div>
    <button>Continue</button></dialog>`);
  const panels = audit('--widths','320,390','--shots',work,'--activate','#open','--after','dialog');
  assert.equal(panels.status, 1, panels.stderr);
  assert.match(panels.stdout, /Dialog overflows by 8px at the default size/);
  assert.match(panels.stdout, /Dialog overflows by 80px at double text size \(after\)/);
  const panelPages = read();
  assert.equal(panelPages[320].layout.panelOverflowPx, 8);
  const opened = panelPages[320].layoutAfter;
  assert.equal(opened.enlargedOverflowPx, 0);
  assert.equal(opened.panelOverflowPx, 0);
  assert.equal(opened.enlargedPanelOverflowPx, 80);
  assert.equal(opened.enlargedClippedCount, 1);
  assert.doesNotMatch(JSON.stringify(opened), /Private|Continue|Scrollable/);
  assert.equal(panelPages[390].layoutAfter.enlargedPanelOverflowPx, 0);
  assert.equal(panelPages[390].layoutAfter.enlargedClippedCount, 0);
  assert.ok(!panelPages[390].findings.faults.some(message => message.includes('Dialog overflows')));
  // One declaration creates a whole column of lines. Removing their ink
  // for comparison must leave the original in place for the next action.
  writeFileSync(file, `<!doctype html><style>
    body {margin:0;font:16px/24px Arial}
    main section, dialog li {border-block-end:1px solid black;padding:12px}
    dialog {width:240px}
  </style>
  <main><section>Monday</section><section>Tuesday</section><section>Wednesday</section></main>
  <button id="show" onclick="if(getComputedStyle(document.querySelector('section')).borderBottomColor==='rgb(0, 0, 0)')document.querySelector('dialog').showModal()">Show times</button>
  <dialog><ul><li>Morning</li><li>Afternoon</li><li>Evening</li></ul></dialog>`);
  const comparison = audit('--widths','390','--shots',work,'--activate','#show','--after','dialog');
  assert.ok([0,1].includes(comparison.status),comparison.stderr);
  const row = read()[390];
  assert.equal(row.layout.repeatedRuleGroupCount,1);
  assert.equal(row.layoutAfter.repeatedRuleGroupCount,1,'only the active dialog list counts');
  assert.deepEqual(row.rulePreviews.map(pair=>pair.state),['before','after']);
  for (const pair of row.rulePreviews) {
    const original=readFileSync(join(work,pair.original)), alternate=readFileSync(join(work,pair.comparison));
    assert.deepEqual(original.subarray(16,24),alternate.subarray(16,24),'image dimensions must stay fixed');
    assert.notDeepEqual(original,alternate,'the comparison should change the visible lines');
  }
  assert.equal(JSON.stringify(row.layout).includes('Wednesday'),false);
  for (const widths of ['uh', '320,', '390,no', '-300', '0', '360.5']) {
    assert.equal(audit('--widths', widths).status, 2);
  }
  console.log('Checked scoped text clipping across widths and after control activation.');
} finally {
  rmSync(work, {recursive:true, force:true});
}
