// node tests/component-crops.browser.mjs --playwright /path/to/playwright/index.mjs [--browser webkit]
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const work = mkdtempSync(join(tmpdir(), 'seenry-crops-'));
const run = (...args) => spawnSync(process.execPath, ['skills/seenry/scripts/audit_page.mjs',
  ...args, ...process.argv.slice(2)], {encoding:'utf8', timeout:30000});
try {
  const report = join(work, 'result.json');
  const file = join(work, 'example.html');
  writeFileSync(file, `<!DOCTYPE html><style>
    #total{width:88px;height:40px} #line{width:60px;height:44px}
    #total.active{width:108px;background:#9cd}
    #opened{display:none;width:40px;height:40px;place-items:center;border:0;padding:0}
    #total.active~#opened{display:grid}
  </style>
  <button id="bad" aria-label="Export this month as CSV">Export CSV</button>
  <button aria-label="Open case 14">Open <span>case</span><span hidden>Hidden</span></button>
  <button aria-label="Next"><svg><title>Arrow</title></svg></button>
  <button aria-labelledby="total" aria-label="Override">Count</button>
  <div id="total">Two left</div><button id="line" aria-label="Next release" onclick="document.querySelector('#total').className='active';this.textContent='Undo'">Next</button>
  <button id="opened" aria-label="Collapse"><svg width="20" height="20"><circle cx="5" cy="10" r="3"/></svg></button>`);
  const valid = [file, '--widths', '320', '--shots', work, '--json', report];
  const result = run(...valid, '--crop', '#total', '--crop', '#line', '--activate', '#line');
  assert.equal(result.status, 0, result.stderr);
  const names = JSON.parse(readFileSync(report)).widths[320].labelChecks;
  assert.deepEqual(names.before, ['#bad']);
  assert.deepEqual(names.after, ['#bad','#line']);
  const sample = JSON.parse(readFileSync(report)).widths[320];
  assert.ok(!sample.optical.iconOnly.some(f => f.element === '#opened'));
  assert.ok(sample.opticalAfter.iconOnly.some(f => f.element === '#opened'));
  assert.ok(sample.findings.close.some(text => /Collapse.*\(after\)/.test(text)));
  const {before, after} = JSON.parse(readFileSync(report)).widths[320].crops;
  assert.deepEqual(before.map(r=>r.selector), ['#total','#line']);
  assert.equal(after[1].selector, '#line');
  const png = record => readFileSync(join(work, record.file));
  assert.equal(png(before[0]).readUInt32BE(16), 176);
  assert.equal(png(after[0]).readUInt32BE(16), 216);
  assert.notDeepEqual(png(before[1]), png(after[1]));
  const changed = run(...valid, '--activate', '#line', '--after', '#total.active');
  assert.equal(changed.status, 0, changed.stderr);
  assert.equal(JSON.parse(readFileSync(report)).widths[320].crops.after[0].selector, '#total.active');
  // A control that only exists at another width is reported, not fatal. Text hidden from assistive tech is not part of a name.
  const narrow = join(work, 'narrow.html');
  writeFileSync(narrow, '<!DOCTYPE html><style>@media (max-width: 400px) { #wide { display: none } }</style><button id="wide">Panel</button><button aria-label="Ada, host"><span aria-hidden="true">AO</span> Ada, host</button>');
  const hidden = run(narrow, '--widths', '320', '--shots', work, '--json', report, '--crop', 'button[aria-label]', '--activate', '#wide');
  assert.equal(hidden.status, 0, hidden.stderr); assert.match(hidden.stdout, /#wide is hidden at this width/);
  assert.deepEqual(JSON.parse(readFileSync(report)).widths[320].labelChecks.before, []);
  assert.match(run('https://example.invalid', '--shots', work, '--activate', 'button', '--after', '.result').stderr, /local HTML file/);
  assert.match(run(file, '--crop', 'button').stderr, /--shots DIR/);
  assert.match(run(...valid, '--after', 'button').stderr, /--activate CSS/);
  assert.match(run(...valid, '--crop', 'body > *').stderr, /strict mode violation/);
  console.log('Captured both local states at 2× and rejected ambiguous or remote actions.');
} finally {
  rmSync(work, {recursive:true, force:true});
}
