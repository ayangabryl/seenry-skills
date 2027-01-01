import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import test from 'node:test';
import {MISSING, loadPlaywright, openBrowser} from '../skills/seenry/scripts/browser.mjs';

const without = async (names, run) => { const kept = names.map(n => [n, process.env[n]]); for (const n of names) delete process.env[n]; try { return await run(); } finally { for (const [n, v] of kept) if (v !== undefined) process.env[n] = v; } };
const missing = () => { throw new Error("browserType.launch: Executable doesn't exist at /x\nnpx playwright install"); };

test('a check with no browser of its own uses the Chrome on this computer', () => without(['SEENRY_CHROME_PATH'], async () => {
  const asked = [], fake = {chromium: {launch: async o => { asked.push(o.channel || 'own'); return o.channel === 'msedge' ? 'edge' : missing(); }}};
  assert.equal(await openBrowser(fake), 'edge'); assert.deepEqual(asked, ['own', 'chrome', 'msedge']);
  await assert.rejects(openBrowser({chromium: {launch: async () => missing()}}), /npx playwright install chromium.*SEENRY_CHROME_PATH/);
  await assert.rejects(openBrowser({webkit: {launch: async () => missing()}}, 'webkit'), /npx playwright install webkit$/);
  await assert.rejects(openBrowser({chromium: {launch: async () => { throw new Error('Permission denied'); }}}), /Permission denied/);
}));

test('Playwright can be named by its file, its folder or a project that has it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-pw-')), pack = join(dir, 'node_modules/playwright');
  try {
    mkdirSync(pack, {recursive: true}); writeFileSync(join(pack, 'package.json'), '{"name":"playwright","type":"module","main":"index.mjs"}'); writeFileSync(join(pack, 'index.mjs'), 'export const chromium = {name: "found"};');
    for (const path of [dir, pack, join(pack, 'index.mjs')]) assert.equal((await loadPlaywright(path)).chromium.name, 'found', path);
    await assert.rejects(loadPlaywright(join(dir, 'nowhere')), /No Playwright at .*nowhere/);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('a global NODE_PATH copy cannot shadow a project, skill or explicit browser runtime', () => {
  const root = mkdtempSync(join(tmpdir(), 'seenry-resolution-'));
  try {
    const project = join(root, 'project'), skill = join(root, 'skill');
    mkdirSync(project); mkdirSync(skill);
    copyFileSync(new URL('../skills/seenry/scripts/browser.mjs', import.meta.url), join(skill, 'browser.mjs'));
    const runtime = (location, name, label) => {
      const folder = join(location, 'node_modules', name);
      mkdirSync(folder, {recursive:true});
      writeFileSync(join(folder, 'index.js'), 'exports.chromium = {name: ' + JSON.stringify(label) + '};');
      return folder;
    };
    const global = join(root, 'global');
    runtime(global, 'playwright', 'global');
    const check = (expected, explicit = '', arg = '') => {
      const code = "import {loadPlaywright} from '../skill/browser.mjs'; console.log((await loadPlaywright(process.argv[1])).chromium.name)";
      const r = spawnSync(process.execPath, ['--input-type=module', '-e', code, arg], {
        cwd:project, encoding:'utf8', env:{...process.env, NODE_PATH:join(global, 'node_modules'), SEENRY_PLAYWRIGHT:explicit}
      });
      assert.equal(r.status, 0, r.stderr);
      assert.equal(r.stdout.trim(), expected);
    };
    check('global');
    const pinned = runtime(skill, 'playwright', 'skill');
    check('skill');
    runtime(project, 'playwright-core', 'project');
    check('project');
    check('skill', pinned);
    check('project', pinned, project);
  } finally { rmSync(root, {recursive:true, force:true}); }
});

test('an audit that cannot start says what to do, not where it crashed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-pw-'));
  try {
    writeFileSync(join(dir, 'page.html'), '<h1>Hello</h1>');
    const run = spawnSync(process.execPath, [resolve('skills/seenry/scripts/audit_page.mjs'), 'page.html', '--playwright', 'nowhere'], {cwd: dir, encoding: 'utf8'});
    assert.equal(run.status, 2); assert.match(run.stderr, /^No Playwright at .*nowhere\. Pass its folder or its index\.mjs\.\n$/);
    for (const route of ['npm i -D playwright', '--playwright <path>', 'SEENRY_PLAYWRIGHT=<path>', 'Google Chrome']) assert.ok(MISSING.includes(route), route);
  } finally { rmSync(dir, {recursive: true, force: true}); }
});

test('Chromium reviews keep the host scrollbar behaviour without changing other engines or caller overrides', async () => {
  const fake = {launch: async options => options};
  const pw = {chromium: fake, webkit: fake};
  assert.deepEqual((await openBrowser(pw)).ignoreDefaultArgs, ['--hide-scrollbars']);
  assert.equal((await openBrowser(pw, 'webkit')).ignoreDefaultArgs, undefined);
  assert.deepEqual((await openBrowser(pw, 'chromium', {ignoreDefaultArgs: []})).ignoreDefaultArgs, []);
});
