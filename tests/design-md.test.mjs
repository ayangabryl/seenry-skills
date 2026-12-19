import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, writeFileSync, readFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {buildDesignMd, extractMeasuredBlock, checkDesignDrift} from '../skills/seenry/scripts/design_md.mjs';

const script = resolve('skills/seenry/scripts/design_md.mjs');

const SAMPLE_MEASURE = {
  url: 'http://127.0.0.1:4321/',
  renders: [
    {
      width: 1440,
      theme: 'light',
      overflow: 0,
      contrastFailures: 0,
      keyboard: 'pass',
      typography: {
        headingFont: 'Schibsted Grotesk',
        bodyFont: 'Albert Sans',
        loadedFonts: ['Schibsted Grotesk', 'Albert Sans', 'Geist Mono'],
        h1Size: 64,
        bodySize: 16,
        displayToBodyRatio: 4,
        h1TrackingEm: -0.035,
        h1LineHeight: 1.02,
        bodyMeasureCh: 60,
        isMonoscale: false,
      },
      color: {
        distinctSaturatedHues: 1,
        usesDefaultBlue: false,
        backgroundPolarity: 'light',
        gradientCount: 0,
      },
      surfaces: {
        shadowCount: 0,
        nestedCardDepth: 0,
        distinctRadii: [4, 999],
        glassmorphismCount: 0,
      },
      layout: {
        whitespaceEstimate: 0.64,
        equalColumnCardGrids: 0,
        eyebrowCount: 0,
        iconCircleCount: 0,
      },
      copy: {buzzwordHits: []},
      motion: {respectsReducedMotion: true},
    },
    {
      width: 1440,
      theme: 'dark',
      overflow: 0,
      contrastFailures: 0,
      keyboard: 'pass',
      color: {backgroundPolarity: 'dark', distinctSaturatedHues: 1, usesDefaultBlue: false, gradientCount: 0},
    },
  ],
};

test('design_md.mjs emits a measured DESIGN.md and detects zero drift when unchanged', () => {
  const md = buildDesignMd(SAMPLE_MEASURE, {title: 'Kestrel Customs', archetype: 'landing', richness: 3, density: 2, variance: 3, motion: 2});
  assert.match(md, /# Kestrel Customs — DESIGN\.md/);
  assert.match(md, /Schibsted Grotesk/);
  assert.match(md, /RICHNESS 3\/5/);
  assert.match(md, /POLARITY dual-adaptive/);
  const block = extractMeasuredBlock(md);
  assert.equal(block.schema, 'seenry-design-md/v1');
  assert.equal(block.archetype, 'landing');
  assert.equal(block.typography.displayToBodyRatio, 4);

  const clean = checkDesignDrift(md, SAMPLE_MEASURE);
  assert.equal(clean.ok, true);
  assert.deepEqual(clean.drifts, []);
});

test('design_md.mjs CLI writes DESIGN.md and fails --check when CSS/fonts/slop drift', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'seenry-design-md-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const mPath = join(dir, 'measure.json');
  const outPath = join(dir, 'DESIGN.md');
  writeFileSync(mPath, JSON.stringify(SAMPLE_MEASURE, null, 2));

  const gen = spawnSync(process.execPath, [script, mPath, '--out', outPath, '--archetype', 'landing', '--title', 'Kestrel'], {encoding: 'utf8'});
  assert.equal(gen.status, 0, gen.stderr);
  assert.match(readFileSync(outPath, 'utf8'), /seenry-design-md\/v1/);

  const ok = spawnSync(process.execPath, [script, mPath, '--out', outPath, '--check', '--json'], {encoding: 'utf8'});
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(JSON.parse(ok.stdout).ok, true);

  // Introduce silent CSS drift: font falls back to Inter, default blue slips in, nested cards appear
  const drifted = structuredClone(SAMPLE_MEASURE);
  drifted.renders[0].typography.headingFont = 'Inter';
  drifted.renders[0].color.usesDefaultBlue = true;
  drifted.renders[0].surfaces.nestedCardDepth = 2;
  drifted.renders[0].copy.buzzwordHits = ['Elevate'];
  const dPath = join(dir, 'measure-drifted.json');
  writeFileSync(dPath, JSON.stringify(drifted, null, 2));

  const bad = spawnSync(process.execPath, [script, dPath, '--out', outPath, '--check', '--json'], {encoding: 'utf8'});
  assert.equal(bad.status, 1, 'drifted build must exit 1 under --check');
  const report = JSON.parse(bad.stdout);
  assert.equal(report.ok, false);
  const fields = report.drifts.map(d => d.field);
  for (const expected of ['typography.headingFont', 'color.usesDefaultBlue', 'surfaces.nestedCardDepth', 'quality.buzzwordHits']) {
    assert.ok(fields.includes(expected), `missing drift field ${expected} in ${JSON.stringify(fields)}`);
  }
});
