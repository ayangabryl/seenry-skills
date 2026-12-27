import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {boxFor, imageSize, pieces} from '../skills/seenry/scripts/crop.mjs';

// A small PNG whose red value is the row number, so a crop can be checked by where it came from.
const table = Array.from({length: 256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (name, data) => { const body = Buffer.concat([Buffer.from(name), data]), out = Buffer.alloc(8 + data.length + 4); out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), 8 + data.length); return out; };
export const png = (width, height) => {
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  const rows = Buffer.alloc((1 + width * 3) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const i = y * (1 + width * 3) + 1 + x * 3; rows[i] = y & 255; rows[i + 1] = x & 255; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
};

test('sizes come from the file header', () => {
  assert.deepEqual(imageSize(png(40, 230)), {type: 'png', width: 40, height: 230});
  const vp8x = Buffer.alloc(40); vp8x.write('RIFF', 0, 'latin1'); vp8x.write('WEBPVP8X', 8, 'latin1'); vp8x.writeUIntLE(2159, 24, 3); vp8x.writeUIntLE(11999, 27, 3);
  assert.deepEqual(imageSize(vp8x), {type: 'webp', width: 2160, height: 12000});
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 0x05, 0xdc, 0x08, 0x70, 3, 1, 0, 0]);
  assert.deepEqual(imageSize(jpg), {type: 'jpg', width: 2160, height: 1500});
  assert.equal(imageSize(Buffer.from('<!doctype html><title>Not a picture</title>')), null);
});

test('a box stays inside the picture and pieces cover it once', () => {
  const size = {width: 2160, height: 9284};
  assert.deepEqual(boxFor(size, {}), {x: 0, y: 0, width: 2160, height: 1500});
  assert.deepEqual(boxFor(size, {y: 9000}), {x: 0, y: 9000, width: 2160, height: 284});
  assert.deepEqual(boxFor(size, {y: -50, x: 99999, width: 400}), {x: 2159, y: 0, width: 1, height: 1500});
  for (const s of [size, {width: 780, height: 11752}, {width: 1440, height: 900}]) {
    const all = pieces(s);
    assert.equal(all.reduce((sum, p) => sum + p.height, 0), s.height);
    all.forEach((p, i) => assert.equal(p.y, i ? all[i - 1].y + all[i - 1].height : 0));
  }
});

test('the command writes the asked rows, all pieces, and says where to go next', t => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-crop-test-')), source = join(dir, 'tall.png');
  writeFileSync(source, png(40, 230));
  const run = (...args) => spawnSync(process.execPath, [resolve('skills/seenry/scripts/crop.mjs'), ...args], {encoding: 'utf8'});
  const one = run(source, join(dir, 'cut.png'), '--y', '100', '--height', '50');
  if (/No tool here can cut/.test(one.stderr)) return t.skip('No program here can cut a picture.');
  assert.equal(one.status, 0, one.stderr);
  const said = JSON.parse(one.stdout);
  assert.deepEqual(imageSize(readFileSync(join(dir, 'cut.png'))), {type: 'png', width: 40, height: 50});
  assert.equal(said.next, '--y 150');
  const all = run(source, join(dir, 'part.png'), '--all', '--height', '100');
  assert.equal(all.status, 0, all.stderr);
  assert.ok(existsSync(join(dir, 'part-1.png')) && existsSync(join(dir, 'part-2.png')));
  assert.equal(JSON.parse(all.stdout).next, undefined);
});

test('a page, a plain http link and a bad number are refused with a reason', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-crop-test-')), page = join(dir, 'page.html');
  writeFileSync(page, '<!doctype html><title>Page</title>');
  const run = (...args) => spawnSync(process.execPath, [resolve('skills/seenry/scripts/crop.mjs'), ...args], {encoding: 'utf8'});
  assert.match(run(page, join(dir, 'a.png')).stderr, /not a PNG, WebP, JPEG or GIF/);
  assert.match(run('http://example.com/a.png', join(dir, 'a.png')).stderr, /Only https/);
  assert.match(run(page, join(dir, 'a.png'), '--y', 'top').stderr, /--y needs a number/);
});
