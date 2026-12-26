// Local seenry-canvas server & CLI regression suite (v9.0):
// Covers studio-pull/studio-push arg forwarding, gzip/ETag/304 asset caching,
// schemaVersion: 2 doc normalization, lazy writeComponents on GET /state,
// SSE self-echo suppression, EADDRINUSE handle cleanup, guest /share minting,
// stale PID recovery, and fast Playwright shot + single-browser verify.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, statSync, utimesSync} from 'node:fs';
import {join, resolve, dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn, spawnSync} from 'node:child_process';
import {createServer, request} from 'node:http';
import {createServer as createTcpServer} from 'node:net';
import {gunzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const canvasScript = join(repoRoot, 'skills/seenry-canvas/scripts/canvas.mjs');
const studioJsPath = join(repoRoot, 'skills/seenry-canvas/assets/studio.js');
const studioCssPath = join(repoRoot, 'skills/seenry-canvas/assets/studio.css');

let playwrightPath = process.env.SEENRY_PLAYWRIGHT || '';
if (!playwrightPath) {
  try { playwrightPath = createRequire(join(process.cwd(), 'x.js')).resolve('playwright'); } catch {}
}
const skipBrowser = playwrightPath ? false : 'Playwright is not installed';

function makeProject(t, prefix = 'seenry-v90-') {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const dir = join(root, '.seenry', 'canvas');
  t.after(() => rmSync(root, {recursive: true, force: true}));
  mkdirSync(join(dir, '01-home.options'), {recursive: true});
  writeFileSync(join(dir, 'canvas.json'), JSON.stringify({title: 'V90 Local Canvas', stage: 'mockup'}));
  writeFileSync(join(dir, 'tokens.css'), ':root{--color-bg:#ffffff;--color-text:#141416}:root[data-theme="dark"]{--color-bg:#141416;--color-text:#f5f5f7}');
  writeFileSync(
    join(dir, '01-home.options', 'a-calm.html'),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Calm Option</title><link rel="stylesheet" href="../tokens.css"><style>body{margin:0;background:var(--color-bg);color:var(--color-text);font:16px/1.5 system-ui}main{padding:48px}</style></head><body><main><h1>Calm Option</h1><p>High-contrast body copy.</p></main></body></html>'
  );
  writeFileSync(
    join(dir, '01-home.options', 'b-bold.html'),
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bold Option</title><link rel="stylesheet" href="../tokens.css"><style>body{margin:0;background:var(--color-bg);color:var(--color-text);font:16px/1.5 system-ui}main{padding:48px}</style></head><body><main><h1>Bold Option</h1><p>High-contrast body copy.</p></main></body></html>'
  );
  return {root, dir};
}

function waitStarted(child) {
  return new Promise((done, fail) => {
    let out = '', err = '';
    const timer = setTimeout(() => fail(new Error(`server did not start in time: ${out} ${err}`)), 8000);
    child.stdout.on('data', c => {
      out += c;
      const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { clearTimeout(timer); done({port: Number(m[1]), out}); }
    });
    child.stderr.on('data', c => { err += c; });
    child.on('exit', code => { clearTimeout(timer); fail(new Error(`server exited (${code}) before listening: ${err}`)); });
  });
}

function rawHttp(port, path, {method = 'GET', headers = {}, body} = {}) {
  return new Promise((done, fail) => {
    const req = request({host: '127.0.0.1', port, path, method, headers}, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => done({status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks)}));
    });
    req.on('error', fail);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

function runAsync(args, {cwd, env = {}} = {}) {
  return new Promise(done => {
    const child = spawn(process.execPath, [canvasScript, ...args], {cwd, env: {...process.env, ...env}});
    let stdout = '', stderr = '';
    child.stdout.on('data', c => { stdout += c; });
    child.stderr.on('data', c => { stderr += c; });
    child.on('close', status => done({status, stdout, stderr}));
  });
}

async function startServe(t, dir, {port = 5100 + Math.floor(Math.random() * 500), env = {}} = {}) {
  const child = spawn(process.execPath, [canvasScript, 'serve', dir, '--port', String(port)], {
    stdio: 'pipe',
    env: {...process.env, ...env},
  });
  t.after(async () => {
    if (child.exitCode === null) {
      try { child.kill('SIGTERM'); } catch {}
      await new Promise(r => {
        const tm = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} r(); }, 2000);
        child.once('exit', () => { clearTimeout(tm); r(); });
      });
    }
  });
  const info = await waitStarted(child);
  return {child, port: info.port, base: `http://127.0.0.1:${info.port}`};
}

test('Canvas starts on an HTTP port the browser and health check can use', async t => {
  const {dir} = makeProject(t);
  const {base, port} = await startServe(t, dir, {port: 5060});
  assert.ok(port >= 5062 && port < 5100);
  assert.equal((await (await fetch(base + '/health')).json()).port, port);
  assert.equal(JSON.parse(readFileSync(join(dir, '.canvas.json'), 'utf8')).port, port);
});

function openSse(port, path = '/events') {
  const events = [];
  let req = null;
  const ready = new Promise((done, fail) => {
    req = request({host: '127.0.0.1', port, path}, res => {
      let buf = '';
      res.on('data', chunk => {
        buf += chunk.toString('utf8');
        let idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          const frame = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          if (frame.startsWith('retry:')) done();
          const dataLine = frame.split('\n').find(l => l.startsWith('data: '));
          if (dataLine) {
            try { events.push(JSON.parse(dataLine.slice(6))); } catch {}
          }
        }
      });
    });
    req.on('error', err => { if (err.code !== 'ECONNRESET') fail(err); });
    req.end();
  });
  return {
    ready,
    events,
    close: () => { try { req?.destroy(); } catch {} },
  };
}

test('P0-1: canvas.mjs sync studio-pull and studio-push forward <canvas_id> and file path intact', async t => {
  const {root, dir} = makeProject(t, 'seenry-studio-sync-');
  const configDir = mkdtempSync(join(tmpdir(), 'seenry-cfg-'));
  t.after(() => rmSync(configDir, {recursive: true, force: true}));

  const calls = [];
  let serverVersion = 4;
  let serverDoc = {
    schemaVersion: 2,
    title: 'Remote Studio Board',
    activePageId: 'page-1',
    pages: [{id: 'page-1', name: 'Hero', choose: false, nodes: [{id: 'n1', type: 'frame', name: 'Desktop', x: 0, y: 0, w: 1440, h: 900, children: []}]}],
    variables: [],
    fonts: ['Inter'],
    comments: [],
    snapshots: [],
  };

  const apiServer = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    const url = new URL(req.url, 'http://x');
    calls.push({method: req.method, path: url.pathname, body: raw ? JSON.parse(raw) : null});
    const jsonOut = (code, data) => { res.writeHead(code, {'content-type': 'application/json'}); res.end(JSON.stringify(data)); };
    if (req.headers.authorization !== 'Bearer tok_test') return jsonOut(401, {detail: 'Unauthorized'});

    const m = url.pathname.match(/^\/api\/canvas\/sync\/studio\/([^/]+)$/);
    if (m && req.method === 'GET') {
      return jsonOut(200, {id: m[1], title: serverDoc.title, version: serverVersion, doc: serverDoc, url: `https://seenry.design/app/canvases/${m[1]}`});
    }
    if (m && req.method === 'PUT') {
      const payload = JSON.parse(raw);
      serverDoc = payload.doc;
      serverVersion += 1;
      return jsonOut(200, {id: m[1], version: serverVersion, doc: serverDoc, merged: false, url: `https://seenry.design/app/canvases/${m[1]}`});
    }
    if (url.pathname === '/api/canvas/sync/status') {
      return jsonOut(200, {machine: {id: 'm1', name: 'Dev'}, account: {email: 'dev@example.com'}, canvases: []});
    }
    return jsonOut(404, {detail: 'Not found'});
  });
  await new Promise(r => apiServer.listen(0, '127.0.0.1', r));
  t.after(() => new Promise(r => apiServer.close(r)));

  writeFileSync(
    join(configDir, 'canvas-sync.json'),
    JSON.stringify({server: `http://127.0.0.1:${apiServer.address().port}`, token: 'tok_test'}),
    {mode: 0o600}
  );
  const env = {SEENRY_CONFIG_DIR: configDir};
  const canvasId = '11111111-2222-4333-8444-555555555555';
  const outFile = join(root, 'design.seenry.json');

  // 1. studio-pull with explicit file path + --json
  const pullRes = await runAsync(['sync', 'studio-pull', canvasId, outFile, '--json'], {cwd: root, env});
  assert.equal(pullRes.status, 0, pullRes.stderr + pullRes.stdout);
  const pulledMeta = JSON.parse(pullRes.stdout);
  assert.equal(pulledMeta.id, canvasId);
  assert.equal(pulledMeta.version, 4);
  assert.equal(pulledMeta.file, outFile);
  assert.equal(calls.at(-1).path, `/api/canvas/sync/studio/${canvasId}`);

  const diskDoc = JSON.parse(readFileSync(outFile, 'utf8'));
  assert.equal(diskDoc.schemaVersion, 2);
  assert.equal(diskDoc._seenrySync.canvasId, canvasId);
  assert.equal(diskDoc._seenrySync.version, 4);

  // 2. studio-push with modified doc -> sends baseVersion & updated doc to the exact canvasId
  diskDoc.title = 'Remote Studio Board (Edited)';
  writeFileSync(outFile, JSON.stringify(diskDoc, null, 2) + '\n');
  const pushRes = await runAsync(['sync', 'studio-push', canvasId, outFile, '--json'], {cwd: root, env});
  assert.equal(pushRes.status, 0, pushRes.stderr + pushRes.stdout);
  const pushedMeta = JSON.parse(pushRes.stdout);
  assert.equal(pushedMeta.id, canvasId);
  assert.equal(pushedMeta.version, 5);
  assert.equal(calls.at(-1).method, 'PUT');
  assert.equal(calls.at(-1).path, `/api/canvas/sync/studio/${canvasId}`);
  assert.equal(calls.at(-1).body.baseVersion, 4);
  assert.equal(calls.at(-1).body.doc.title, 'Remote Studio Board (Edited)');

  // 3. studio-pull with switch BEFORE <canvas_id> and default filename (<id>.seenry.json)
  const pullDefault = await runAsync(['sync', 'studio-pull', '--json', canvasId], {cwd: root, env});
  assert.equal(pullDefault.status, 0, pullDefault.stderr + pullDefault.stdout);
  assert.equal(existsSync(join(root, `${canvasId}.seenry.json`)), true);

  // 4. Normal `canvas.mjs sync status <dir> --json` still forwards --dir properly
  const statusRes = await runAsync(['sync', 'status', dir, '--json'], {cwd: root, env});
  assert.equal(statusRes.status, 0, statusRes.stderr + statusRes.stdout);
  assert.equal(JSON.parse(statusRes.stdout).account.email, 'dev@example.com');
});

test('P0-2a: local server pre-loads studio.js/studio.css/fonts with gzip, strong ETag, Cache-Control, and 304 Not Modified', async t => {
  const {dir} = makeProject(t, 'seenry-cache-');
  const {port} = await startServe(t, dir);

  const rawJsDisk = readFileSync(studioJsPath);
  const rawCssDisk = readFileSync(studioCssPath);

  // Gzipped studio.js
  const gzJs = await rawHttp(port, '/_seenry/studio.js', {headers: {'accept-encoding': 'gzip, deflate'}});
  assert.equal(gzJs.status, 200);
  assert.equal(gzJs.headers['content-encoding'], 'gzip');
  assert.equal(gzJs.headers['vary'], 'Accept-Encoding');
  assert.match(String(gzJs.headers['cache-control']), /public,\s*max-age=3600/);
  assert.match(String(gzJs.headers['etag']), /^"[a-f0-9]+-gz"$/);
  assert.ok(gzJs.body.length < rawJsDisk.length * 0.4, `expected gzipped studio.js < 40% of raw (${gzJs.body.length} vs ${rawJsDisk.length})`);
  assert.equal(Buffer.compare(gunzipSync(gzJs.body), rawJsDisk), 0, 'gunzipped studio.js matches disk byte-for-byte');

  // 304 Not Modified on matching ETag
  const notModJs = await rawHttp(port, '/_seenry/studio.js', {headers: {'accept-encoding': 'gzip', 'if-none-match': gzJs.headers['etag']}});
  assert.equal(notModJs.status, 304);
  assert.equal(notModJs.body.length, 0);

  // Identity (uncompressed) studio.js + ETag + 304
  const rawJs = await rawHttp(port, '/_seenry/studio.js', {headers: {'accept-encoding': 'identity'}});
  assert.equal(rawJs.status, 200);
  assert.equal(rawJs.headers['content-encoding'], undefined);
  assert.match(String(rawJs.headers['etag']), /^"[a-f0-9]+"$/);
  assert.notEqual(rawJs.headers['etag'], gzJs.headers['etag']);
  assert.equal(rawJs.body.length, rawJsDisk.length);
  const notModRaw = await rawHttp(port, '/_seenry/studio.js', {headers: {'accept-encoding': 'identity', 'if-none-match': rawJs.headers['etag']}});
  assert.equal(notModRaw.status, 304);
  assert.equal(notModRaw.body.length, 0);

  // HEAD request returns 200 with content-length and 0 body bytes
  const headJs = await rawHttp(port, '/_seenry/studio.js', {method: 'HEAD', headers: {'accept-encoding': 'gzip'}});
  assert.equal(headJs.status, 200);
  assert.equal(Number(headJs.headers['content-length']), gzJs.body.length);
  assert.equal(headJs.body.length, 0);

  // Gzipped studio.css + 304
  const gzCss = await rawHttp(port, '/_seenry/studio.css', {headers: {'accept-encoding': 'gzip'}});
  assert.equal(gzCss.status, 200);
  assert.equal(gzCss.headers['content-encoding'], 'gzip');
  assert.equal(Buffer.compare(gunzipSync(gzCss.body), rawCssDisk), 0);
  const notModCss = await rawHttp(port, '/_seenry/studio.css', {headers: {'accept-encoding': 'gzip', 'if-none-match': gzCss.headers['etag']}});
  assert.equal(notModCss.status, 304);

  // Bundled font: cached in memory, strong ETag, 304, no redundant gzip on woff2
  const fontRes = await rawHttp(port, '/_seenry/fonts/Inter-latin-opsz.woff2', {headers: {'accept-encoding': 'gzip'}});
  assert.equal(fontRes.status, 200);
  assert.equal(fontRes.headers['content-encoding'], undefined);
  assert.match(String(fontRes.headers['etag']), /^"[a-f0-9]+"$/);
  const font304 = await rawHttp(port, '/_seenry/fonts/Inter-latin-opsz.woff2', {headers: {'if-none-match': fontRes.headers['etag']}});
  assert.equal(font304.status, 304);
});

test('P0-2b: defaultLocalStudioDoc emits schemaVersion: 2 + activePageId + snapshots + variables, and normalizes legacy docs', async t => {
  const {dir} = makeProject(t, 'seenry-schema-');
  const {base} = await startServe(t, dir);

  const initial = await (await fetch(`${base}/studio-doc`)).json();
  assert.equal(initial.version, 1);
  assert.equal(initial.doc.schemaVersion, 2);
  assert.equal(initial.doc.schema, 2);
  assert.equal(initial.doc.activePageId, '01-home');
  assert.ok(Array.isArray(initial.doc.variables) && initial.doc.variables.length >= 4);
  assert.ok(Array.isArray(initial.doc.snapshots));
  assert.ok(Array.isArray(initial.doc.comments));
  assert.equal(initial.doc.pages[0].nodes.length, 2);
  assert.equal(initial.doc.pages[0].nodes[0].type, 'screen');
  assert.equal(initial.doc.pages[0].nodes[0].visible, true);

  // Simulate a legacy studio-doc.json written with only `schema: 2` and missing v2 fields
  writeFileSync(join(dir, 'studio-doc.json'), JSON.stringify({
    version: 7,
    doc: {schema: 2, title: 'Legacy Doc', pages: [{id: 'p-legacy', name: 'Legacy Page', nodes: []}]},
  }));
  const normalized = await (await fetch(`${base}/studio-doc`)).json();
  assert.equal(normalized.version, 7);
  assert.equal(normalized.doc.schemaVersion, 2);
  assert.equal(normalized.doc.activePageId, 'p-legacy');
  assert.ok(Array.isArray(normalized.doc.snapshots));
  assert.ok(Array.isArray(normalized.doc.variables));

  // PUT bare doc (exact shape LocalEntry.tsx sends) persists schemaVersion: 2 and bumps version
  const putRes = await fetch(`${base}/studio-doc`, {
    method: 'PUT',
    headers: {'content-type': 'application/json', origin: base},
    body: JSON.stringify({...normalized.doc, title: 'Saved Bare Doc'}),
  });
  assert.equal(putRes.status, 200);
  const saved = await putRes.json();
  assert.equal(saved.version, 8);
  assert.equal(saved.doc.schemaVersion, 2);
  assert.equal(saved.doc.title, 'Saved Bare Doc');
});

test('P0-2c: GET /state does not run synchronous writeComponents() on polls, and regenerates only after components.css mutates', async t => {
  const {dir} = makeProject(t, 'seenry-comp-');
  writeFileSync(join(dir, 'components.css'), '/* @component Button | <button class="btn">Save</button> */\n.btn{padding:8px}\n');
  const {base} = await startServe(t, dir);

  const sheetPath = join(dir, '_components.html');
  assert.equal(existsSync(sheetPath), true, '_components.html generated once on startup');
  assert.match(readFileSync(sheetPath, 'utf8'), /Button/);

  // Stamp a sentinel mtime + marker on _components.html to prove GET /state never touches disk when unchanged.
  const sentinelTime = new Date(Date.now() - 60_000);
  const originalContent = readFileSync(sheetPath, 'utf8');
  writeFileSync(sheetPath, originalContent + '<!-- untouched-sentinel -->');
  utimesSync(sheetPath, sentinelTime, sentinelTime);
  const beforeMtime = statSync(sheetPath).mtimeMs;

  for (let i = 0; i < 8; i++) {
    const res = await fetch(`${base}/state`);
    assert.equal(res.status, 200);
    await res.json();
  }
  assert.equal(statSync(sheetPath).mtimeMs, beforeMtime, 'GET /state must not rewrite _components.html on read polls');
  assert.match(readFileSync(sheetPath, 'utf8'), /<!-- untouched-sentinel -->/);

  // Now mutate components.css and let fs.watch mark componentsDirty -> next GET /state updates _components.html
  writeFileSync(join(dir, 'components.css'), '/* @component Button | <button class="btn">Save</button> */\n/* @component Card | <div class="card">Item</div> */\n.btn{padding:8px}\n.card{padding:16px}\n');
  await new Promise(r => setTimeout(r, 200));
  const afterState = await (await fetch(`${base}/state`)).json();
  assert.ok(afterState.sections.some(s => s.id === 'components'));
  const updatedSheet = readFileSync(sheetPath, 'utf8');
  assert.match(updatedSheet, /Card/, '_components.html regenerated after components.css mutated');
  assert.doesNotMatch(updatedSheet, /<!-- untouched-sentinel -->/);
});

test('P0-3a: PUT /studio-doc suppresses self-echo SSE loop, forwards once to other tabs, and external disk writes emit one clean event', async t => {
  const {dir} = makeProject(t, 'seenry-sse-');
  const {port, base} = await startServe(t, dir);

  // 1. Single untagged client (matches LocalEntry.tsx): PUT /studio-doc must NOT self-echo over SSE
  const single = openSse(port, '/events');
  t.after(() => single.close());
  await single.ready;

  const initial = await (await fetch(`${base}/studio-doc`)).json();
  const put1 = await fetch(`${base}/studio-doc`, {
    method: 'PUT',
    headers: {'content-type': 'application/json', origin: base},
    body: JSON.stringify({...initial.doc, title: 'Edit 1'}),
  });
  assert.equal(put1.status, 200);
  await new Promise(r => setTimeout(r, 350));
  assert.equal(single.events.length, 0, `expected 0 self-echo SSE events on PUT /studio-doc, got: ${JSON.stringify(single.events)}`);
  single.close();

  // 2. Two tagged tabs: tab-a saves -> tab-a gets 0 echoes, tab-b gets exactly 1 event (never 2, never .tmp)
  const tabA = openSse(port, '/events?tab=tab-a');
  const tabB = openSse(port, '/events?tab=tab-b');
  t.after(() => { tabA.close(); tabB.close(); });
  await Promise.all([tabA.ready, tabB.ready]);

  const put2 = await fetch(`${base}/studio-doc`, {
    method: 'PUT',
    headers: {'content-type': 'application/json', origin: base, 'x-seenry-tab': 'tab-a'},
    body: JSON.stringify({...initial.doc, title: 'Edit 2 from tab-a'}),
  });
  assert.equal(put2.status, 200);
  await new Promise(r => setTimeout(r, 350));
  assert.equal(tabA.events.length, 0, `sender tab-a must not receive self-echo, got: ${JSON.stringify(tabA.events)}`);
  assert.equal(tabB.events.length, 1, `peer tab-b must receive exactly 1 SSE event, got: ${JSON.stringify(tabB.events)}`);
  assert.deepEqual(tabB.events[0].files, ['studio-doc.json']);
  assert.equal(tabB.events[0].source, 'tab-a');

  // 3. External disk write to studio-doc.json (e.g., agent or sync.mjs) -> emits exactly 1 debounced SSE event, no .tmp files
  tabA.events.length = 0;
  tabB.events.length = 0;
  writeFileSync(join(dir, 'studio-doc.json'), JSON.stringify({
    version: 99,
    doc: {...initial.doc, title: 'External Disk Edit'},
  }, null, 2) + '\n');
  await new Promise(r => setTimeout(r, 350));
  assert.equal(tabA.events.length, 1, `expected 1 SSE event for external studio-doc.json write, got: ${JSON.stringify(tabA.events)}`);
  assert.deepEqual(tabA.events[0].files, ['studio-doc.json']);
  assert.ok(!tabA.events.some(e => e.files.some(f => f.endsWith('.tmp'))), 'temp atomic files must never leak into SSE');
});

test('P0-3b: EADDRINUSE port retries do not leak duplicate fs.watch listeners, SIGTERM cleans up, and stale PID recovers', async t => {
  const {dir} = makeProject(t, 'seenry-eaddr-');

  // Block 3 consecutive ports so serve() must step over all 3 via EADDRINUSE before binding port+3
  const basePort = 7100 + Math.floor(Math.random() * 500);
  const blockers = [];
  for (let i = 0; i < 3; i++) {
    const s = createTcpServer();
    await new Promise(r => s.listen(basePort + i, '127.0.0.1', r));
    blockers.push(s);
  }
  t.after(async () => {
    await Promise.all(blockers.map(s => new Promise(r => s.close(r))));
  });

  const {child, port} = await startServe(t, dir, {port: basePort});
  assert.equal(port, basePort + 3, 'server stepped cleanly past 3 busy ports');

  const health = await rawHttp(port, '/health');
  assert.equal(health.status, 200);
  const healthJson = JSON.parse(health.body.toString('utf8'));
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.port, port);

  // Verify single watcher (not 4 stacked watchers from 3 retries!) by editing a screen and counting SSE events
  const sse = openSse(port, '/events');
  t.after(() => sse.close());
  await sse.ready;
  writeFileSync(join(dir, '01-home.options', 'a-calm.html'), '<!doctype html><title>Updated</title><p>Updated</p>');
  await new Promise(r => setTimeout(r, 350));
  assert.equal(sse.events.length, 1, `expected exactly 1 SSE event after EADDRINUSE retries, got ${sse.events.length}: ${JSON.stringify(sse.events)}`);
  sse.close();

  // Clean SIGTERM exit removes .canvas.json
  const exited = new Promise(r => child.once('exit', code => r(code)));
  child.kill('SIGTERM');
  const code = await exited;
  assert.equal(code, 0);
  assert.equal(existsSync(join(dir, '.canvas.json')), false, '.canvas.json cleaned up on SIGTERM');

  // Stale/recycled PID recovery: write our own live PID with an unbound port -> `canvas.mjs open` detects unhealthy server and spawns a fresh one
  await checkFreshPreview(dir, {pid: process.pid, port});
});

async function checkFreshPreview(dir, stale) {
  const pidPath = join(dir, '.canvas.json');
  const env = {SEENRY_NO_BROWSER: '1', SEENRY_CONFIG_DIR: join(dirname(dir), 'no-link'), CONDUCTOR_IS_LOCAL: '1', CLAUDE_CODE_REMOTE: ''};
  writeFileSync(pidPath, JSON.stringify(stale));
  try {
    const result = await runAsync(['open', dir, '--no-browser'], {env});
    assert.equal(result.status, 0, result.stderr + result.stdout);
    const info = JSON.parse(readFileSync(pidPath, 'utf8'));
    assert.notEqual(info.pid, stale.pid, 'stale PID was replaced with newly spawned server PID');
    const health = await rawHttp(info.port, '/health');
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.body).pid, info.pid);
  } finally {
    // Stop before makeProject removes the PID file. Never signal the stale PID.
    if (existsSync(pidPath) && JSON.parse(readFileSync(pidPath, 'utf8')).pid !== stale.pid) {
      await runAsync(['stop', dir], {env});
      assert.equal(existsSync(pidPath), false);
    }
  }
}

test('open rejects a different canvas on a recycled port and a copied preview record', async t => {
  const other = makeProject(t);
  const {port, child} = await startServe(t, other.dir);
  const {dir} = makeProject(t);
  await checkFreshPreview(dir, {pid: process.pid, port});
  const copied = JSON.parse(readFileSync(join(other.dir, '.canvas.json'), 'utf8'));
  await checkFreshPreview(dir, copied);
  writeFileSync(join(dir, '.canvas.json'), JSON.stringify(copied));
  assert.equal((await runAsync(['stop', dir])).status, 0);
  assert.equal(JSON.parse((await rawHttp(port, '/health')).body).pid, child.pid);
});

test('P1-4c: local POST /share mints guest /shared/<token> link via /api/canvas/sync/share with fallback for legacy servers', async t => {
  const {dir} = makeProject(t, 'seenry-share-');
  const configDir = mkdtempSync(join(tmpdir(), 'seenry-share-cfg-'));
  t.after(() => rmSync(configDir, {recursive: true, force: true}));

  let shareEnabled = true;
  const shareRequests = [];
  const blobs = new Map();
  let pushedKey = '';

  const apiServer = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const url = new URL(req.url, 'http://x');
    const jsonOut = (code, data) => { res.writeHead(code, {'content-type': 'application/json'}); res.end(JSON.stringify(data)); };
    if (req.headers.authorization !== 'Bearer share_tok') return jsonOut(401, {detail: 'Unauthorized'});

    if (url.pathname === '/api/canvas/sync/status') {
      return jsonOut(200, {
        machine: {id: 'm1', name: 'Dev'},
        account: {email: 'dev@example.com'},
        canvases: pushedKey ? [{id: 'c-share', localKey: pushedKey, title: 'V90', screens: 2, pushedAt: Date.now(), url: 'https://seenry.design/app/canvases/c-share'}] : [],
      });
    }
    if (url.pathname === '/api/canvas/sync/push') {
      const data = JSON.parse(body.toString('utf8'));
      pushedKey = data.localKey;
      const missing = data.files.map(f => f.hash).filter(h => !blobs.has(h));
      return missing.length ? jsonOut(200, {status: 'upload', missing}) : jsonOut(200, {status: 'synced', canvasId: 'c-share', url: 'https://seenry.design/app/canvases/c-share', screens: data.screens.length});
    }
    if (url.pathname.startsWith('/api/canvas/sync/blobs/')) {
      const h = url.pathname.split('/').pop();
      blobs.set(h, body);
      return jsonOut(200, {hash: h, stored: true});
    }
    if (url.pathname === '/api/canvas/sync/share' && req.method === 'POST') {
      if (!shareEnabled) return jsonOut(404, {detail: 'not implemented'});
      const parsed = JSON.parse(body.toString('utf8'));
      shareRequests.push(parsed);
      return jsonOut(200, {
        canvasId: 'c-share',
        url: 'https://seenry.design/app/canvases/c-share',
        share: {id: '0123456789abcdef0123456789abcdef', access: parsed.access || 'anyone', url: 'https://seenry.design/shared/0123456789abcdef0123456789abcdef.sig123', created: true},
      });
    }
    return jsonOut(404, {detail: 'nope'});
  });
  await new Promise(r => apiServer.listen(0, '127.0.0.1', r));
  t.after(() => new Promise(r => apiServer.close(r)));

  writeFileSync(
    join(configDir, 'canvas-sync.json'),
    JSON.stringify({server: `http://127.0.0.1:${apiServer.address().port}`, token: 'share_tok'}),
    {mode: 0o600}
  );

  const {base} = await startServe(t, dir, {env: {SEENRY_CONFIG_DIR: configDir}});

  // 1. First POST /share pushes automatically and mints a real guest /shared/<token> URL
  const res1 = await fetch(`${base}/share`, {method: 'POST', headers: {origin: base}});
  assert.equal(res1.status, 200);
  const data1 = await res1.json();
  assert.equal(data1.linked, true);
  assert.equal(data1.url, 'https://seenry.design/shared/0123456789abcdef0123456789abcdef.sig123');
  assert.equal(data1.ownerUrl, 'https://seenry.design/app/canvases/c-share');
  assert.equal(data1.share.access, 'anyone');
  assert.equal(shareRequests.at(-1).access, 'anyone');

  // 2. Explicit access: 'account' is forwarded
  const res2 = await fetch(`${base}/share`, {
    method: 'POST',
    headers: {origin: base, 'content-type': 'application/json'},
    body: JSON.stringify({access: 'account'}),
  });
  assert.equal(res2.status, 200);
  assert.equal(shareRequests.at(-1).access, 'account');

  // 3. Legacy server without /api/canvas/sync/share (404) falls back cleanly to owner URL
  shareEnabled = false;
  const res3 = await fetch(`${base}/share`, {method: 'POST', headers: {origin: base}});
  assert.equal(res3.status, 200);
  const data3 = await res3.json();
  assert.deepEqual(data3, {linked: true, url: 'https://seenry.design/app/canvases/c-share'});
});

test('P0-4: fast shot, single-browser verify, and local /studio v2 boot cleanly in Playwright', {skip: skipBrowser}, async t => {
  const {dir} = makeProject(t, 'seenry-pw-');
  const pwArgs = playwrightPath ? ['--playwright', playwrightPath] : [];
  const env = {...process.env, SEENRY_PAIR_JUDGE: 'off', ...(playwrightPath ? {SEENRY_PLAYWRIGHT: playwrightPath} : {})};

  // 1. shot writes a valid PNG without the old 3.1s hardcoded sleep
  const shotStart = performance.now();
  const shotRes = spawnSync(process.execPath, [canvasScript, 'shot', dir, ...pwArgs], {cwd: tmpdir(), env, encoding: 'utf8', timeout: 60000});
  const shotMs = performance.now() - shotStart;
  assert.equal(shotRes.status, 0, shotRes.stderr + shotRes.stdout);
  const pngPath = join(dir, 'canvas.png');
  assert.equal(existsSync(pngPath), true);
  assert.equal(readFileSync(pngPath).subarray(1, 4).toString('ascii'), 'PNG');
  assert.ok(shotMs < 10000, `shot should complete briskly (took ${Math.round(shotMs)}ms)`);

  // 2. verify completes in a single browser launch and passes our clean high-contrast mockup options
  const verRes = spawnSync(process.execPath, [canvasScript, 'verify', '--json', '--dir', dir, ...pwArgs], {cwd: tmpdir(), env, encoding: 'utf8', timeout: 60000});
  assert.equal(verRes.status, 0, verRes.stderr + verRes.stdout);
  const verJson = JSON.parse(verRes.stdout);
  assert.equal(verJson.errors, 0, JSON.stringify(verJson.issues));

  // 3. Local /studio mounts LocalEntry + studio.js with schemaVersion: 2 and zero uncaught page errors
  const {base} = await startServe(t, dir);
  const pwMod = await import(pathToFileURL(resolve(playwrightPath)).href);
  const chromium = pwMod.chromium || pwMod.default?.chromium;
  let browser;
  if (process.env.SEENRY_CHROME_PATH) {
    browser = await chromium.launch({headless: true, executablePath: process.env.SEENRY_CHROME_PATH});
  } else {
    try { browser = await chromium.launch({headless: true}); }
    catch { browser = await chromium.launch({headless: true, channel: 'chrome'}); }
  }
  t.after(async () => { try { await browser.close(); } catch {} });

  const page = await browser.newPage({viewport: {width: 1280, height: 800}});
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e)));
  await page.goto(`${base}/studio`, {waitUntil: 'load'});
  await page.waitForFunction(() => document.body.innerText.trim().length > 0 && !document.body.innerText.includes('Loading Seenry Canvas'), null, {timeout: 8000});
  assert.deepEqual(pageErrors, [], `unexpected /studio runtime errors: ${pageErrors.join('; ')}`);
});
