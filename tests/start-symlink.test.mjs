import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

const linked = () => { const dir = mkdtempSync(join(tmpdir(), 'seenry-start-')); symlinkSync(resolve('skills/seenry'), join(dir, 'seenry'), 'dir'); return join(dir, 'seenry', 'scripts'); };

test('start.mjs prints its guidance when run through a symlinked install', () => {
  const out = execFileSync(process.execPath, [join(linked(), 'start.mjs'), 'coffee shop home page'], {encoding: 'utf8'});
  assert.match(out, /Check for this task/);
  assert.match(out, /verify its destination/);
});

test('the parts generator and the crop tool also work through a symlinked install', () => {
  const scripts = linked();
  assert.match(execFileSync(process.execPath, [join(scripts, 'base.mjs'), '--help'], {encoding: 'utf8'}), /base\.mjs/);
  assert.match(execFileSync(process.execPath, [join(scripts, 'silhouette.mjs'), '--help'], {encoding: 'utf8'}), /silhouette\.mjs/);
  const crop = spawnSync(process.execPath, [join(scripts, 'crop.mjs')], {encoding: 'utf8'});
  assert.equal(crop.status, 2); assert.match(crop.stderr, /usage: crop\.mjs/);
});

test('no command compares the typed path, which is silent through a link', () => {
  for (const file of readdirSync('skills/seenry/scripts').filter(f => f.endsWith('.mjs'))) {
    const code = readFileSync(join('skills/seenry/scripts', file), 'utf8');
    assert.ok(!/import\.meta\.url\s*===|===\s*resolve\(process\.argv\[1\]\)/.test(code), file);
  }
});
