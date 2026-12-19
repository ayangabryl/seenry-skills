#!/usr/bin/env node
/** Living Measured DESIGN.md Emitter & Drift Checker.
 *  Generates or drift-checks a clean, measured DESIGN.md (Google Stitch / awesome-design-md compatible)
 *  directly from measure.mjs JSON or a live localhost URL.
 *
 *  node design_md.mjs <measure.json | http://127.0.0.1:...> [--out DESIGN.md] [--archetype <id>]
 *                     [--richness <1-5>] [--density <1-5>] [--variance <1-5>] [--motion <0-4>]
 *                     [--polarity light|dark|dual-adaptive|pigment-ground] [--check] [--json] */
import {existsSync, readFileSync, writeFileSync, realpathSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {measureUrl} from './measure.mjs';

const DEFAULT_DIALS = {
  vsl: {richness: 3, density: 2, variance: 3, motion: 2, polarity: 'dark'},
  dashboard: {richness: 2, density: 4, variance: 2, motion: 1, polarity: 'dual-adaptive'},
  landing: {richness: 3, density: 2, variance: 3, motion: 2, polarity: 'light'},
  pricing: {richness: 2, density: 3, variance: 2, motion: 1, polarity: 'dual-adaptive'},
  ecommerce: {richness: 4, density: 3, variance: 3, motion: 2, polarity: 'light'},
  studio: {richness: 3, density: 1, variance: 5, motion: 3, polarity: 'light'},
  docs: {richness: 2, density: 3, variance: 2, motion: 1, polarity: 'dual-adaptive'},
  'mobile-app': {richness: 3, density: 3, variance: 3, motion: 3, polarity: 'dual-adaptive'},
};

const pickDesktop = (renders = []) =>
  renders.find(r => r.width >= 1200 && r.theme !== 'dark')
  || renders.find(r => r.width >= 1200)
  || renders[0]
  || {};

const pickDark = (renders = []) =>
  renders.find(r => r.theme === 'dark' || r.color?.backgroundPolarity === 'dark') || null;

/** Build deterministic measured DESIGN.md markdown from measure.mjs renders JSON. */
export function buildDesignMd(data, opts = {}) {
  const renders = Array.isArray(data) ? data : (data.renders || []);
  const desktop = pickDesktop(renders);
  const dark = pickDark(renders);
  const t = desktop.typography || {};
  const c = desktop.color || {};
  const s = desktop.surfaces || {};
  const l = desktop.layout || {};
  const m = desktop.motion || {};

  const archetype = String(opts.archetype || data.archetype || 'landing').toLowerCase();
  const baseDials = DEFAULT_DIALS[archetype] || DEFAULT_DIALS.landing;
  const polarity = opts.polarity || (dark && desktop.color?.backgroundPolarity === 'light' ? 'dual-adaptive' : c.backgroundPolarity || baseDials.polarity);
  const dials = {
    richness: Number(opts.richness || baseDials.richness),
    density: Number(opts.density || baseDials.density),
    variance: Number(opts.variance || baseDials.variance),
    motion: Number.isFinite(Number(opts.motion)) ? Number(opts.motion) : baseDials.motion,
    polarity,
  };

  const title = opts.title || data.title || 'Measured Design System';
  const source = data.url || opts.source || 'local-measure';
  const radiiList = Array.isArray(s.distinctRadii) ? s.distinctRadii : [];
  const radiiLabel = radiiList.length ? radiiList.map(r => `${r}px`).join(', ') : '0px (sharp)';
  const loadedFonts = Array.isArray(t.loadedFonts) && t.loadedFonts.length ? t.loadedFonts.join(', ') : (t.headingFont || 'system-ui');
  const scaleMode = t.isMonoscale ? 'Swiss 1.0x monoscale' : `${t.displayToBodyRatio ?? 0}x (${t.h1Size ?? 0}px / ${t.bodySize ?? 0}px)`;
  const paletteObj = {
    light: c.backgroundPolarity === 'light' ? 'verified' : (renders.some(r => r.color?.backgroundPolarity === 'light') ? 'verified' : 'not-measured'),
    dark: dark ? 'verified' : 'not-measured',
    distinctSaturatedHues: c.distinctSaturatedHues ?? 0,
    usesDefaultBlue: Boolean(c.usesDefaultBlue),
    gradientCount: c.gradientCount ?? 0,
    ...(opts.palette || {}),
  };

  const measuredBlock = {
    schema: 'seenry-design-md/v1',
    archetype,
    dials,
    source,
    typography: {
      headingFont: t.headingFont || 'unknown',
      bodyFont: t.bodyFont || 'unknown',
      loadedFonts: t.loadedFonts || [],
      h1Size: t.h1Size ?? 0,
      bodySize: t.bodySize ?? 0,
      displayToBodyRatio: t.displayToBodyRatio ?? 0,
      h1TrackingEm: t.h1TrackingEm ?? 0,
      h1LineHeight: t.h1LineHeight ?? 0,
      bodyMeasureCh: t.bodyMeasureCh ?? 0,
      isMonoscale: Boolean(t.isMonoscale),
    },
    color: paletteObj,
    surfaces: {
      shadowCount: s.shadowCount ?? 0,
      nestedCardDepth: s.nestedCardDepth ?? 0,
      distinctRadii: radiiList,
      glassmorphismCount: s.glassmorphismCount ?? 0,
    },
    layout: {
      whitespaceEstimate: l.whitespaceEstimate ?? 0,
      equalColumnCardGrids: l.equalColumnCardGrids ?? 0,
      eyebrowCount: l.eyebrowCount ?? 0,
      iconCircleCount: l.iconCircleCount ?? 0,
    },
    motion: {
      respectsReducedMotion: Boolean(m.respectsReducedMotion),
    },
    quality: {
      contrastFailures: desktop.contrastFailures ?? 0,
      overflow: desktop.overflow ?? 0,
      keyboard: desktop.keyboard || 'unknown',
      buzzwordHits: desktop.copy?.buzzwordHits || [],
    },
  };

  return `# ${title} — DESIGN.md

> Living design specification generated from measured browser telemetry via Seenry v4.1 (\`design_md.mjs\`). Re-run with \`--check\` to detect silent CSS drift.

- **Archetype:** \`${archetype}\`
- **Source:** \`${source}\`
- **Creative Dials:** \`RICHNESS ${dials.richness}/5\` · \`DENSITY ${dials.density}/5\` · \`VARIANCE ${dials.variance}/5\` · \`MOTION ${dials.motion}/4\` · \`POLARITY ${dials.polarity}\`

## Typography & Optical Scale
- **Display Font:** \`${t.headingFont || 'unknown'}\`
- **Body Font:** \`${t.bodyFont || 'unknown'}\`
- **Loaded Webfonts:** ${loadedFonts}
- **Optical Scale:** ${scaleMode}
- **Display Tracking / Leading:** \`${t.h1TrackingEm ?? 0}em\` / \`${t.h1LineHeight ?? 0}\`
- **Body Measure:** \`${t.bodyMeasureCh ?? 0}ch\`

## Color & Polarity (OKLCH Discipline)
- **Active Polarity:** \`${dials.polarity}\` (light: \`${paletteObj.light}\`, dark: \`${paletteObj.dark}\`)
- **Distinct Saturated Hues:** \`${paletteObj.distinctSaturatedHues}\`
- **Default Tailwind Blue/Indigo:** \`${paletteObj.usesDefaultBlue ? 'FAIL (detected)' : 'none'}\`
- **CSS Gradients:** \`${paletteObj.gradientCount}\`

## Surfaces, Radius & Layout Rhythm
- **Drop Shadows:** \`${s.shadowCount ?? 0}\`
- **Nested Card Depth:** \`${s.nestedCardDepth ?? 0}\`
- **Glassmorphism Count:** \`${s.glassmorphismCount ?? 0}\`
- **Distinct Radii:** ${radiiLabel}
- **Whitespace Estimate:** \`${Math.round((l.whitespaceEstimate ?? 0) * 100)}%\`
- **Equal-Col Card Grids / Eyebrows / Icon Circles:** \`${l.equalColumnCardGrids ?? 0}\` / \`${l.eyebrowCount ?? 0}\` / \`${l.iconCircleCount ?? 0}\`

## Motion & Verification Snapshot
- **Reduced Motion Safe:** \`${m.respectsReducedMotion ? 'yes' : 'no'}\`
- **Contrast Failures (WCAG AA):** \`${desktop.contrastFailures ?? 0}\`
- **Horizontal Overflow:** \`${desktop.overflow ?? 0}px\`
- **Keyboard Probe:** \`${desktop.keyboard || 'unknown'}\`
- **AI Buzzwords:** ${desktop.copy?.buzzwordHits?.length ? desktop.copy.buzzwordHits.join(', ') : 'none'}

<!-- seenry-measured:start -->
\`\`\`json
${JSON.stringify(measuredBlock, null, 2)}
\`\`\`
<!-- seenry-measured:end -->
`;
}

export function extractMeasuredBlock(markdown) {
  const m = String(markdown || '').match(/<!-- seenry-measured:start -->[\s\S]*?```json\s*([\s\S]*?)\s*```[\s\S]*?<!-- seenry-measured:end -->/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

/** Compare an existing DESIGN.md baseline against freshly measured telemetry. */
export function checkDesignDrift(existingMd, currentData, opts = {}) {
  const baseline = extractMeasuredBlock(existingMd);
  if (!baseline) {
    return {ok: false, drifts: [{field: 'baseline', expected: 'seenry-measured JSON block', actual: 'missing'}]};
  }
  const freshMd = buildDesignMd(currentData, {
    archetype: opts.archetype || baseline.archetype,
    richness: opts.richness || baseline.dials?.richness,
    density: opts.density || baseline.dials?.density,
    variance: opts.variance || baseline.dials?.variance,
    motion: opts.motion ?? baseline.dials?.motion,
    polarity: opts.polarity || baseline.dials?.polarity,
  });
  const current = extractMeasuredBlock(freshMd);
  const drifts = [];
  const cmp = (field, exp, act) => {
    if (JSON.stringify(exp) !== JSON.stringify(act)) drifts.push({field, expected: exp, actual: act});
  };
  const cmpNum = (field, exp, act, tol = 0.25) => {
    if (Math.abs((Number(exp) || 0) - (Number(act) || 0)) > tol) drifts.push({field, expected: exp, actual: act});
  };

  cmp('typography.headingFont', baseline.typography.headingFont, current.typography.headingFont);
  cmp('typography.bodyFont', baseline.typography.bodyFont, current.typography.bodyFont);
  cmpNum('typography.h1Size', baseline.typography.h1Size, current.typography.h1Size, 2);
  cmpNum('typography.bodySize', baseline.typography.bodySize, current.typography.bodySize, 1);
  cmpNum('typography.displayToBodyRatio', baseline.typography.displayToBodyRatio, current.typography.displayToBodyRatio, 0.3);
  cmp('color.usesDefaultBlue', baseline.color.usesDefaultBlue, current.color.usesDefaultBlue);
  cmpNum('color.distinctSaturatedHues', baseline.color.distinctSaturatedHues, current.color.distinctSaturatedHues, 1);
  cmp('surfaces.distinctRadii', baseline.surfaces.distinctRadii, current.surfaces.distinctRadii);
  if (current.surfaces.shadowCount > baseline.surfaces.shadowCount + 1) {
    drifts.push({field: 'surfaces.shadowCount', expected: baseline.surfaces.shadowCount, actual: current.surfaces.shadowCount});
  }
  if (current.surfaces.nestedCardDepth > baseline.surfaces.nestedCardDepth) {
    drifts.push({field: 'surfaces.nestedCardDepth', expected: baseline.surfaces.nestedCardDepth, actual: current.surfaces.nestedCardDepth});
  }
  if (Math.abs((current.layout.whitespaceEstimate || 0) - (baseline.layout.whitespaceEstimate || 0)) > 0.1) {
    drifts.push({field: 'layout.whitespaceEstimate', expected: baseline.layout.whitespaceEstimate, actual: current.layout.whitespaceEstimate});
  }
  if ((current.quality.contrastFailures || 0) > (baseline.quality.contrastFailures || 0)) {
    drifts.push({field: 'quality.contrastFailures', expected: baseline.quality.contrastFailures, actual: current.quality.contrastFailures});
  }
  if ((current.quality.buzzwordHits || []).length > (baseline.quality.buzzwordHits || []).length) {
    drifts.push({field: 'quality.buzzwordHits', expected: baseline.quality.buzzwordHits, actual: current.quality.buzzwordHits});
  }

  return {ok: drifts.length === 0, archetype: baseline.archetype, drifts};
}

const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
const isMain = process.argv[1] && real(fileURLToPath(import.meta.url)) === real(process.argv[1]);
if (isMain) {
  const args = process.argv.slice(2);
  const flag = (n, d = '') => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
  const valued = new Set(['--out', '--archetype', '--richness', '--density', '--variance', '--motion', '--polarity', '--playwright', '--title']);
  const source = args.find((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!source) {
    console.error('Usage: node design_md.mjs <measure.json | http://127.0.0.1:...> [--out DESIGN.md] [--check] [--json]');
    process.exit(2);
  }
  let data;
  if (/^https?:\/\//i.test(source)) {
    const renders = await measureUrl({
      url: source,
      widths: [390, 1440],
      themes: ['light', 'dark'],
      screenshots: false,
      playwright: flag('playwright', '') || null,
      app: flag('archetype', '') === 'dashboard',
    });
    data = {url: source, renders};
  } else {
    data = JSON.parse(readFileSync(resolve(source), 'utf8'));
  }
  const outPath = resolve(flag('out', 'DESIGN.md'));
  const opts = {
    title: flag('title', ''),
    archetype: flag('archetype', ''),
    richness: flag('richness', '') || undefined,
    density: flag('density', '') || undefined,
    variance: flag('variance', '') || undefined,
    motion: flag('motion', '') !== '' ? Number(flag('motion', '')) : undefined,
    polarity: flag('polarity', '') || undefined,
  };
  if (args.includes('--check')) {
    if (!existsSync(outPath)) { console.error(`No DESIGN.md at ${outPath}. Run without --check first.`); process.exit(2); }
    const report = checkDesignDrift(readFileSync(outPath, 'utf8'), data, opts);
    if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
    else if (report.ok) console.log(`DESIGN.md drift check PASS (${outPath})`);
    else {
      console.log(`DESIGN.md drift check FAIL (${report.drifts.length} drift(s)):`);
      for (const d of report.drifts) console.log(`  DRIFT ${d.field}: expected ${JSON.stringify(d.expected)}, got ${JSON.stringify(d.actual)}`);
    }
    process.exit(report.ok ? 0 : 1);
  }
  const md = buildDesignMd(data, opts);
  mkdirSync(dirname(outPath), {recursive: true});
  writeFileSync(outPath, md, 'utf8');
  if (args.includes('--json')) console.log(JSON.stringify({out: outPath, archetype: opts.archetype || 'landing'}, null, 2));
  else console.log(`Wrote ${outPath}`);
}
