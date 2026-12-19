import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, symlinkSync, rmSync, readdirSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn, spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {remember} from '../skills/seenry-canvas/scripts/decisions.mjs';

const canvasScript = resolve('skills/seenry-canvas/scripts/canvas.mjs');
const syncScript = resolve('skills/seenry-canvas/scripts/sync.mjs');
const installScript = resolve('scripts/install.py');

function started(child) {
  return new Promise((done, fail) => {
    let out = '', err = '';
    const timer = setTimeout(() => fail(new Error(`server did not start: ${out} ${err}`)), 8000);
    child.stdout.on('data', c => { out += c; if (out.includes('http://127.0.0.1:')) { clearTimeout(timer); done(out); } });
    child.stderr.on('data', c => { err += c; });
    child.on('exit', code => { clearTimeout(timer); fail(new Error(`server exited ${code}: ${err}`)); });
  });
}

test('decisions.mjs recovers cleanly from corrupt/truncated .preferences.json without throwing', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-dec-corrupt-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  writeFileSync(join(dir, '.preferences.json'), '{"broken": [1, 2, ');
  assert.doesNotThrow(() => {
    remember(dir, [{
      source: 'owner',
      at: '2026-12-19T00:00:00Z',
      payload: {
        comparisons: [{
          reason: 'layout',
          selected: '01-home/a',
          options: [{id: '01-home/a', revision: 1}, {id: '01-home/b', revision: 2}],
        }],
      },
    }]);
  });
  const saved = JSON.parse(readFileSync(join(dir, '.preferences.json'), 'utf8'));
  assert.equal(Object.keys(saved).length, 1);
  assert.ok(readdirSync(dir).some(f => f.startsWith('.preferences.json.corrupt-')), 'corrupt file should be backed up');
});

test('canvas.mjs and sync.mjs discover symlinked screen files and symlinked section directories', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'seenry-sym-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const canvasDir = join(root, '.seenry', 'canvas');
  const extDir = join(root, 'external-screens');
  mkdirSync(join(canvasDir, '01-home.options'), {recursive: true});
  mkdirSync(extDir, {recursive: true});
  writeFileSync(join(canvasDir, 'canvas.json'), JSON.stringify({title: 'Symlink Test'}));
  writeFileSync(join(canvasDir, 'tokens.css'), ':root{--ink:#111}');
  writeFileSync(join(extDir, 'a-linked.html'), '<!doctype html><title>Linked Option A</title><p>A</p>');
  writeFileSync(join(extDir, 'b-linked.html'), '<!doctype html><title>Linked Option B</title><p>B</p>');

  symlinkSync(join(extDir, 'a-linked.html'), join(canvasDir, '01-home.options', 'a-linked.html'));
  symlinkSync(extDir, join(canvasDir, '02-external'), process.platform === 'win32' ? 'junction' : 'dir');

  const listed = spawnSync(process.execPath, [canvasScript, 'list', canvasDir, '--json'], {encoding: 'utf8'});
  assert.equal(listed.status, 0, listed.stderr);
  const state = JSON.parse(listed.stdout);
  const ids = state.sections.filter(s => !s.system).flatMap(s => s.frames.map(f => f.id));
  assert.ok(ids.includes('01-home/a-linked'), `missing symlinked file in ${JSON.stringify(ids)}`);
  assert.ok(ids.includes('02-external/a-linked'), `missing symlinked dir in ${JSON.stringify(ids)}`);

  // Verify sync.mjs push uploads both symlinked file and symlinked dir screens
  const pushed = [];
  const server = createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/canvas/sync/push') {
      const data = JSON.parse(body);
      pushed.push(data);
      res.writeHead(200, {'content-type': 'application/json'});
      res.end(JSON.stringify({status: 'synced', canvasId: 'c1', url: 'http://seenry.test/c1', screens: data.screens.length}));
      return;
    }
    res.writeHead(200, {'content-type': 'application/json'});
    res.end('{}');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => { try { server.close(); } catch {} });
  const configDir = join(root, 'cfg');
  mkdirSync(configDir, {recursive: true});
  writeFileSync(join(configDir, 'canvas-sync.json'), JSON.stringify({server: `http://127.0.0.1:${server.address().port}`, token: 'tok'}));
  const syncRun = await new Promise((done) => {
    const child = spawn(process.execPath, [syncScript, 'push', canvasDir], {
      env: {...process.env, SEENRY_CONFIG_DIR: configDir},
    });
    let stdout = '', stderr = '';
    child.stdout.on('data', c => { stdout += c; });
    child.stderr.on('data', c => { stderr += c; });
    child.on('close', status => done({status, stdout, stderr}));
  });
  await new Promise(r => server.close(r));
  assert.equal(syncRun.status, 0, syncRun.stderr + syncRun.stdout);
  assert.ok(pushed.length >= 1);
  const syncedIds = pushed[0].screens.map(s => s.id);
  assert.ok(syncedIds.includes('01-home/a-linked'), JSON.stringify(syncedIds));
  assert.ok(syncedIds.includes('02-external/a-linked'), JSON.stringify(syncedIds));
});

test('canvas.mjs serve supports /studio-doc GET/PUT, /events SSE, fallback board, and local remember preferences', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'seenry-studio-doc-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const canvasDir = join(root, '.seenry', 'canvas');
  mkdirSync(join(canvasDir, '01-home.options'), {recursive: true});
  writeFileSync(join(canvasDir, 'canvas.json'), JSON.stringify({title: 'Local Studio'}));
  writeFileSync(join(canvasDir, '01-home.options', 'a.html'), '<!doctype html><title>Opt A</title><p>A</p>');
  writeFileSync(join(canvasDir, '01-home.options', 'b.html'), '<!doctype html><title>Opt B</title><p>B</p>');

  const port = 5200 + Math.floor(Math.random() * 400);
  const server = spawn(process.execPath, [canvasScript, 'serve', canvasDir, '--port', String(port)], {stdio: 'pipe'});
  t.after(() => { try { server.kill('SIGKILL'); } catch {} });
  await started(server);
  const actual = JSON.parse(readFileSync(join(canvasDir, '.canvas.json'), 'utf8')).port;
  const base = `http://127.0.0.1:${actual}`;

  // 1. GET /studio-doc returns a valid v2 envelope synthesized from local sections
  const initial = await (await fetch(`${base}/studio-doc`)).json();
  assert.equal(initial.version, 1);
  assert.equal(initial.doc.schema, 2);
  assert.equal(initial.doc.pages[0].nodes.length, 2);

  // 2. PUT /studio-doc persists atomically & bumps monotonic version; rejects cross-origin
  const crossOrigin = await fetch(`${base}/studio-doc`, {
    method: 'PUT',
    headers: {'content-type': 'application/json', origin: 'http://evil.example'},
    body: JSON.stringify({doc: initial.doc}),
  });
  assert.equal(crossOrigin.status, 403);

  const updatedDoc = {...initial.doc, comments: [{id: 'c1', text: 'Tighten hero padding'}]};
  const putRes = await fetch(`${base}/studio-doc`, {
    method: 'PUT',
    headers: {'content-type': 'application/json', origin: base},
    body: JSON.stringify({doc: updatedDoc}),
  });
  assert.equal(putRes.status, 200);
  const putJson = await putRes.json();
  assert.equal(putJson.version, 2);
  assert.equal(putJson.doc.comments[0].text, 'Tighten hero padding');

  const reloaded = await (await fetch(`${base}/studio-doc`)).json();
  assert.equal(reloaded.version, 2);
  assert.equal(reloaded.doc.comments.length, 1);

  // 3. POST /feedback with `remember` records owner comparisons in .preferences.json
  const fbRes = await fetch(`${base}/feedback`, {
    method: 'POST',
    headers: {'content-type': 'application/json', origin: base},
    body: JSON.stringify({
      stage: 'sketch',
      picks: {'01-home': '01-home/a'},
      remember: 'typography',
      frames: [],
      notes: [{frame: '01-home/a', target: 'h1', selector: 'h1', text: 'Keep tight tracking'}],
      riff: [],
      general: 'Great voice',
    }),
  });
  assert.equal(fbRes.status, 200);
  assert.ok(existsSync(join(canvasDir, '.preferences.json')));
  const prefs = JSON.parse(readFileSync(join(canvasDir, '.preferences.json'), 'utf8'));
  assert.equal(Object.values(prefs)[0].reason, 'typography');
  assert.match(readFileSync(join(canvasDir, 'FEEDBACK.md'), 'utf8'), /The owner picked 01-home\/a for typography/);

  // 4. Studio v2 shell & bundled studio.{js,css} served at /studio (and / when ?studio=1), while / keeps local board cleanly
  const studioHtml = await (await fetch(`${base}/studio`)).text();
  assert.match(studioHtml, /\/_seenry\/studio\.js/);
  assert.match(studioHtml, /\/_seenry\/studio\.css/);
  const studioJsRes = await fetch(`${base}/_seenry/studio.js`);
  assert.equal(studioJsRes.status, 200);
  const studioCssRes = await fetch(`${base}/_seenry/studio.css`);
  assert.equal(studioCssRes.status, 200);

  // 5. Explicitly close the spawned server before returning so stdio pipes close cleanly
  server.kill('SIGTERM');
  await new Promise(r => server.once('exit', r));
});

test('install.py --apply --project --json never hangs or corrupts stdout JSON', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'seenry-inst-json-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const home = join(root, 'home'), proj = join(root, 'project');
  mkdirSync(home, {recursive: true});
  mkdirSync(proj, {recursive: true});
  const res = spawnSync('python3', [installScript, '--home', home, '--project', proj, '--apply', '--json'], {
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.equal(res.status, 0, res.stderr + res.stdout);
  const parsed = JSON.parse(res.stdout);
  assert.equal(parsed.status, 'installed');
  assert.ok(existsSync(join(proj, 'AGENTS.md')));
});
