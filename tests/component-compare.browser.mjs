// node tests/component-compare.browser.mjs [--playwright /path/to/playwright/index.mjs]
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compareComponents} from '../skills/seenry/scripts/component_compare.mjs';

const dir = mkdtempSync(join(tmpdir(), 'seenry-parts-'));
const run = (expected, args, script = 'component_compare') => {
  const r = spawnSync(process.execPath, ['skills/seenry/scripts/' + script + '.mjs', ...args, ...process.argv.slice(2)],
    {encoding: 'utf8', timeout: 90000});
  assert.equal(r.status, expected, String(r.error || r.stdout + r.stderr));
  assert.doesNotMatch(r.stdout + r.stderr, /private|secret|example\.invalid|#missing/i);
  return r.stdout + r.stderr;
};

try {
  const peer = join(dir, 'private-peer.html'), page = join(dir, 'private-page.html'), saved = join(dir, 'before.json');
  const fixture = (label, extra = '', attrs = '') => `<!doctype html>
    <style>
      button { font: 500 16px/22px "Private Face", sans-serif; background: #eee; border: none;
        border-radius: 8px; padding: 8px 14px; height: 40px; display: inline-flex; gap: 6px;
        transition: opacity .15s ease-out, color .18s; }
      @media (max-width: 420px) { button {font-size:14px; padding:6px 10px} }
      [data-theme=dark] button { background: #222; color: #fff }
      button[aria-pressed=true] { background: red }
      ${extra}
    </style>
    <button class="private-action" aria-label="Secret label">${label}</button>
    <div style="display:none"><button class="private-action">Hidden duplicate</button></div>
    <button aria-pressed="false" ${attrs}>Private state</button>
    <input type="email" value="secret@example.invalid">
    <a href="/private?token=secret">Private link</a>`;
  writeFileSync(peer, fixture('A'));
  writeFileSync(page, fixture('Longer private label', `
    body { padding: 16px }
    button {transition: color 180ms, opacity 150ms ease-out}
    a { color: green }`));
  const matches = ['--match', 'save=.private-action', '--match', 'pin=button[aria-pressed]', '--match', 'email=input'];
  const views = ['--themes', 'light,dark', ...matches];
  // Different copy, widths, placement, inactive duplicates and unrelated changes are fine.
  assert.match(run(0, [page, '--against', peer, ...views]), /Matched 12/);
  assert.match(run(0, [page, '--save', saved, ...views]), /Saved 12/);
  const snapshot = readFileSync(saved, 'utf8');
  assert.doesNotMatch(snapshot, /private|secret|example\.invalid|button\[|\.html|aria-label|selector/i);
  const before = JSON.parse(snapshot);
  assert.notEqual(before.samples['save@390x844/light'].style.fontSize, before.samples['save@1440x900/light'].style.fontSize);
  assert.notEqual(before.samples['save@390x844/light'].style.backgroundColor, before.samples['save@390x844/dark'].style.backgroundColor);
  assert.deepEqual(compareComponents(before, before), []);

  // A regression affecting just one phone theme must survive identical desktop renders.
  writeFileSync(page, fixture('Edited', `
    @media (max-width: 420px) {
      [data-theme=dark] .private-action {
        font-size: 15px; padding: 7px; border-radius: 10px; transition: opacity .3s ease-in;
      }
    }
    input { pointer-events: none }`).replace('aria-pressed="false"', 'aria-pressed="true"'));
  const drift = run(1, [page, '--against', saved, '--widths', '1440,390', ...views]);
  assert.match(drift, /save@390x844\/dark .*fontSize 14px → 15px.*padding.*borderRadius.*transition/);
  assert.doesNotMatch(drift, /save@1440|save@390x844\/light/);
  assert.match(drift, /pin@.*state differs.*pressed false → true/);
  assert.doesNotMatch(drift, /pin@.*backgroundColor/);
  assert.match(drift, /email@.*pointerEvents auto → none/);

  // Do not silently compare a subset, or mistake a missing part for agreement.
  for (const mutate of [
    s => { s.schema = 'seenry-components-1'; },
    s => delete s.samples['pin@390x844/light'], s => delete s.samples['save@390x844/light'].style.fontSize,
    s => { s.samples['different@390x844/light'] = s.samples['pin@390x844/light']; delete s.samples['pin@390x844/light']; },
  ]) {
    const partial = JSON.parse(snapshot); mutate(partial);
    assert.throws(() => compareComponents(partial, before), /incompatible snapshot/i);
  }
  const one = [page, '--widths', '390', '--match'];
  assert.match(run(2, [...one, 'save=button', '--against', peer]), /found 2/);
  assert.match(run(2, [...one, 'save=#missing', '--against', saved], 'existing_check'), /found 0/);
  assert.match(run(2, [...one, 'save=input', '--against', peer, '--match', 'save=button']), /distinct/);
  assert.match(run(2, [...one, 'save=input', '--against', 'https://example.invalid/private']), /local development URL/);
  assert.match(run(2, [...one, 'save=input', '--against', peer, '--states', 'focus,focus']), /distinct states/);

  // A resting match cannot certify hover paint or an accessible keyboard ring.
  const states = [...one, 'save=.private-action', '--states', 'rest,hover,focus'];
  const controls = (extra = '', attrs = '') => fixture('Save', `
    .private-action:hover { color: purple; transform: translateY(-2px) }
    .private-action:focus-visible { outline: 3px solid green; outline-offset: 2px }
    ${extra}
  `).replace('<button class="private-action"', '<a href="#">First</a><button ' + attrs + ' class="private-action"');
  const interactive = join(dir, 'interactive.json');
  writeFileSync(page, controls());
  assert.match(run(0, [...states, '--save', interactive]), /Saved 3/);
  const data = readFileSync(interactive, 'utf8');
  assert.doesNotMatch(data, /private|secret|example\.invalid|button\[|\.html|aria-label|selector/i);
  const {samples} = JSON.parse(data);
  assert.equal(samples['save@390x844/light/focus'].state.focusVisible, 'true');
  assert.equal(samples['save@390x844/light/hover'].state.hovered, 'true');
  assert.equal(samples['save@390x844/light'].state.hovered, 'false');
  assert.match(run(2, [...one, 'save=.private-action', '--against', interactive]), /incompatible snapshot/);
  writeFileSync(page, controls(`
    .private-action:hover { color: orange; transform: none }
    .private-action:focus-visible { outline: none }
  `));
  const inputDrift = run(1, [...states, '--against', interactive]);
  assert.match(inputDrift, /light\/hover .*color .*transform/);
  assert.match(inputDrift, /light\/focus .*outline .*→ -/);
  assert.doesNotMatch(inputDrift, /light |state differs/);
  writeFileSync(page, controls('', 'tabindex="-1"'));
  assert.match(run(2, [...one, 'save=.private-action', '--states', 'focus', '--against', interactive]), /100 Tab/);
  writeFileSync(page, controls('', 'aria-invalid="true" aria-busy="true"'));
  assert.match(run(1, [...states, '--against', interactive]), /state differs .*invalid - → true, busy - → true/);
  console.log('Matched named parts across pages and edits, isolated state changes and rejected incomplete evidence.');
} finally { rmSync(dir, {recursive: true, force: true}); }
