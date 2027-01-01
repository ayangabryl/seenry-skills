#!/usr/bin/env node
/** The first call of a design task: prints only what this task needs, short enough to read whole.
 *
 *  node start.mjs "<the brief, or a few keywords>"   taste, project and checks for this task
 *  node start.mjs .seenry/brief.md                    the same, matched against a brief file
 *  node start.mjs --style <slug>                      that style brief in full, then the bans and the steps
 *  node start.mjs                                     reads .seenry/brief.md when it exists
 *
 *  --options          sketch two or three directions instead of building one
 *  --scope <kind>     override the task size (edit, component, page or project)
 *  --source <kind>    supplied, project or trial (no paths or uploads)
 *  --focus <detail>   type, grouping, crop, control, data or hierarchy
 *  --no-steps         leaves out the steps
 *  --no-taste         leaves out the saved taste, so nothing is read from the account
 *  --json             the same plan as data
 *  --studio           adds optional study material (lineages, styles, concepts and examples)
 *
 * Works offline. The mode says where the pick is built: in the project's own code when this folder holds one (a package.json, a
 * framework, an app), on the canvas as a full page when the folder is empty.
 * Matching is keyword overlap against references/styles/index.json: no model is asked.
 * When this computer is linked to the person's Seenry account (seenry-canvas link), their taste file is printed
 * too: what they chose, what they never want, the sites and images they love. --no-taste leaves it out. */
import {workScope, workSubject, scopes, scopedPlan, inputCheck, continuity, stable, routeCheck} from './work-scope.mjs';
import {visualStudy, repairStudy, studySources, studyFocuses} from './visual-study.mjs';
import {componentPlan} from './component-plan.mjs';
import {explicitEdit} from './design-guard.mjs';
import {artDirection, decisionPass, identityPass, firstPass,websiteIdea,interactionPlan,buildCheck,contentPlan,wantsStillness,finishPass,componentStudy,momentPlan,basePlan} from './first-pass.mjs';
import {accountReport, readingKind} from './screen-journeys.mjs';
import {intent,buildMode,requestedText,withoutHosting,preferenceScreen,pagePurpose,pricingQuery,namedScreen,siteKind} from './intent.mjs';
import {existsSync, readFileSync, readdirSync, realpathSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {homedir} from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stylesDir = join(root, 'references', 'styles');

export const loadIndex = () => JSON.parse(readFileSync(join(stylesDir, 'index.json'), 'utf8'));

const words = text => String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
const GENERIC = new Set(['app', 'landing', 'page', 'site', 'website', 'product', 'mobile', 'build', 'create', 'make', 'design', 'need', 'want', 'company', 'business', 'firm']);
const stem = w => w.length > 4 ? w.replace(/(ies|es|s|ing|ed)$/, '') : w;

export const ARCHETYPE_PLAYBOOKS = {
  vsl: 'references/mechanics/vsl-funnel.md',
  dashboard: 'references/mechanics/dashboard.md',
  crm: 'references/mechanics/crm.md',
  landing: 'references/mechanics/landing.md',
  marketing: 'references/mechanics/marketing.md',
  pricing: 'references/mechanics/pricing-checkout.md',
  ecommerce: 'references/mechanics/ecommerce.md',
  studio: 'references/mechanics/studio-editorial.md',
  docs: 'references/mechanics/docs-devtools.md',
  'mobile-app': 'references/mechanics/mobile-app.md',
};

const ARCHETYPE_DEFAULTS = {
  landing: {variance: 3, warmth: 3, artDirection: 3, richness: 3, density: 3, motion: 2, polarity: 'light', typeVoice: 'architectural-grotesk'},
  marketing: {variance: 4, warmth: 4, artDirection: 5, richness: 5, density: 2, motion: 3, polarity: 'light', typeVoice: 'editorial-serif'},
  dashboard: {variance: 2, warmth: 2, artDirection: 2, richness: 2, density: 4, motion: 1, polarity: 'dual-adaptive', typeVoice: 'architectural-grotesk'},
  crm: {variance: 2, warmth: 3, artDirection: 3, richness: 3, density: 4, motion: 1, polarity: 'light', typeVoice: 'humanist-warm'},
  vsl: {variance: 3, warmth: 4, artDirection: 4, richness: 4, density: 2, motion: 2, polarity: 'light', typeVoice: 'editorial-serif'},
  pricing: {variance: 1, warmth: 2, artDirection: 2, richness: 2, density: 3, motion: 1, polarity: 'dual-adaptive', typeVoice: 'architectural-grotesk'},
  ecommerce: {variance: 3, warmth: 4, artDirection: 5, richness: 5, density: 3, motion: 2, polarity: 'light', typeVoice: 'editorial-serif'},
  studio: {variance: 5, warmth: 3, artDirection: 5, richness: 5, density: 1, motion: 3, polarity: 'light', typeVoice: 'editorial-serif'},
  docs: {variance: 2, warmth: 2, artDirection: 2, richness: 2, density: 3, motion: 1, polarity: 'dual-adaptive', typeVoice: 'technical-mono'},
  'mobile-app': {variance: 3, warmth: 4, artDirection: 4, richness: 4, density: 3, motion: 3, polarity: 'dual-adaptive', typeVoice: 'humanist-warm'},
};

export const STUDIO_LINEAGES = [
  'swiss-architectural-grid',
  'sculptural-gallery',
  'editorial-monograph',
  'precision-obsidian-tool',
  'tactile-warm-humanist',
  'kinetic-typographic-poster',
  'spatial-craft-product',
  'editorial-commerce',
  'editorial-brand-craft',
  'spatial-crm-workspace',
  'tactile-native-mobile',
  'warm-cinema-campaign',
];

export const ICONIC_SURFACE_ARCHETYPES = new Set(['landing', 'marketing', 'studio', 'ecommerce', 'vsl']);

export const ICONIC_HERO_BLUEPRINTS = [
  'fullbleed-horizon-cinema',
  'asymmetric-edge-bleed',
  'monumental-poster-zero-photo',
  'darkroom-hardware-stage',
  'editorial-broadsheet-grid',
];

export const HEADER_SILHOUETTES = {
  'fullbleed-horizon-cinema': 'transparent-floating-rail',
  'asymmetric-edge-bleed': 'integrated-column-masthead',
  'monumental-poster-zero-photo': 'hairline-poster-masthead',
  'darkroom-hardware-stage': 'darkroom-telemetry-bar',
  'editorial-broadsheet-grid': 'broadsheet-edition-rule',
};

export const CULTURAL_CONCEPT_IDS = [
  'quiet-monograph-column',
  'radiant-pigment-showcase',
  'horizontal-gallery-reel',
  'tactile-editorial-object',
  'fullbleed-horizon-cinema',
  'monumental-poster-zero-photo',
];

export const CULTURAL_CONCEPTS = {
  'quiet-monograph-column': {
    id: 'quiet-monograph-column',
    conceptMode: 'quiet-monograph',
    reference: 'Otherkind homepage / archival studio',
    anatomy: 'Let the author’s words and one credited piece of work set the measure. Leave space where the reader needs a pause.',
    defaultToys: ['bezier-wordmark-inspector', 'live-timezone-dock'],
    defaultClosings: ['fixed-bottom-timezone-dock', 'direct-mailto-whisper'],
  },
  'radiant-pigment-showcase': {
    id: 'radiant-pigment-showcase',
    conceptMode: 'radiant-pigment',
    reference: 'Otherkind Cloudflare Workers / Stripe Press / Daybreak',
    anatomy: 'Study a strong field of colour against the technical subject. Use a graphic only if it clarifies what the service does.',
    defaultToys: ['procedural-halftone-canvas', 'coordinate-reticle-cursor'],
    defaultClosings: ['single-command-dispatch-strip', 'minimal-colophon-line'],
  },
  'horizontal-gallery-reel': {
    id: 'horizontal-gallery-reel',
    conceptMode: 'horizontal-reel',
    reference: 'Otherkind Case Studies / Cargo / Active Theory',
    anatomy: 'Compare works at their own proportions. Keep the current caption in reach and provide direct navigation with keys and touch.',
    defaultToys: ['horizontal-exhibition-strip', 'coordinate-reticle-cursor'],
    defaultClosings: ['horizontal-reel-loop', 'fixed-bottom-timezone-dock'],
  },
  'tactile-editorial-object': {
    id: 'tactile-editorial-object',
    conceptMode: 'tactile-object',
    reference: 'Otherkind Team / Teenage Engineering / Family',
    anatomy: 'Show what makes the object tangible. Keep a useful sense of size as the viewer moves from the whole to a detail.',
    defaultToys: ['dithered-portrait-grid', 'coordinate-reticle-cursor'],
    defaultClosings: ['direct-mailto-whisper', 'minimal-colophon-line', 'fixed-bottom-timezone-dock'],
  },
  'fullbleed-horizon-cinema': {
    id: 'fullbleed-horizon-cinema',
    conceptMode: 'iconic-cinema',
    reference: 'Apple / Polestar / Cosmos (upgraded v10/v11)',
    anatomy: 'Frame a place at human scale. Choose the narrow crop separately. Keep the way forward readable with and without the image.',
    defaultToys: ['live-timezone-dock', 'coordinate-reticle-cursor', 'procedural-halftone-canvas'],
    defaultClosings: ['single-command-dispatch-strip', 'fixed-bottom-timezone-dock', 'minimal-colophon-line', 'monumental-wordmark-colophon'],
  },
  'monumental-poster-zero-photo': {
    id: 'monumental-poster-zero-photo',
    conceptMode: 'zero-photo-poster',
    reference: 'Pentagram / Collins / Studio Dumbar (upgraded v10/v11)',
    anatomy: 'Let the actual words supply the image. Set the breaks with the loaded face and test the longest translation before choosing the scale.',
    defaultToys: ['bezier-wordmark-inspector', 'coordinate-reticle-cursor', 'procedural-halftone-canvas'],
    defaultClosings: ['direct-mailto-whisper', 'minimal-colophon-line', 'single-command-dispatch-strip', 'monumental-wordmark-colophon'],
  },
};

export const SIGNATURE_CRAFT_TOY_IDS = [
  'bezier-wordmark-inspector',
  'procedural-halftone-canvas',
  'coordinate-reticle-cursor',
  'live-timezone-dock',
  'dithered-portrait-grid',
  'horizontal-exhibition-strip',
];

export const SIGNATURE_CRAFT_TOYS = {
  'bezier-wordmark-inspector': {id: 'bezier-wordmark-inspector', hook: 'data-bezier-wordmark', summary: 'Colossal inline SVG wordmark exposing live Bezier anchor squares, tangent handles, and X/Y coordinates.'},
  'procedural-halftone-canvas': {id: 'procedural-halftone-canvas', hook: 'data-craft-toy="procedural-halftone-canvas"', summary: '60fps Canvas2D 4x4 Bayer ordered-dithered 3D globe or field with pointer tilt and clickable reticle nodes.'},
  'coordinate-reticle-cursor': {id: 'coordinate-reticle-cursor', hook: 'data-reticle-cursor', summary: 'GPU translate3d desktop crosshair cursor with tabular X/Y coordinates and sharp #111 data-label pill.'},
  'live-timezone-dock': {id: 'live-timezone-dock', hook: 'data-timezone-dock', summary: 'Fixed 48px bottom bar with 2 live Intl.DateTimeFormat city clocks and dotted-underline utility links.'},
  'dithered-portrait-grid': {id: 'dithered-portrait-grid', hook: 'data-craft-toy="dithered-portrait-grid"', summary: '20px shadowless Bayer/Floyd-Steinberg dithered portrait/object cards with interactive join silhouette.'},
  'horizontal-exhibition-strip': {id: 'horizontal-exhibition-strip', hook: 'data-horizontal-reel', summary: 'Full-bleed overflow-x:auto shadowless exhibition track (body overflow===0) with wheel/drag/arrow-key nav.'},
};

export const CLOSING_GRAMMAR_IDS = [
  'fixed-bottom-timezone-dock',
  'direct-mailto-whisper',
  'horizontal-reel-loop',
  'single-command-dispatch-strip',
  'minimal-colophon-line',
  'monumental-wordmark-colophon',
];

export const CLOSING_GRAMMARS = {
  'fixed-bottom-timezone-dock': {id: 'fixed-bottom-timezone-dock', summary: 'Zero <footer> slab; centered column ends in open paper above fixed 48px live dual-clock utility dock.'},
  'direct-mailto-whisper': {id: 'direct-mailto-whisper', summary: 'Quiet 1-2 line founder sign-off with dotted-underline mailto: and 1-click Copy address action.'},
  'horizontal-reel-loop': {id: 'horizontal-reel-loop', summary: 'Final exhibition plate inside track with Back to start loop, direct inquire link, and live index.'},
  'single-command-dispatch-strip': {id: 'single-command-dispatch-strip', summary: '1px hairline single-row strip for 1 live CLI command or direct dispatch action (0 multi-field form).'},
  'minimal-colophon-line': {id: 'minimal-colophon-line', summary: 'Single 56-72px top-ruled bottom line with year, city, and 2 quiet links (0 dark wall, 0 sitemap).'},
  'monumental-wordmark-colophon': {id: 'monumental-wordmark-colophon', summary: 'Giant full-width footer wordmark (clamp(4rem,13.5vw,14rem)), rationed to <=1/6 flagship builds.'},
};

export const COPY_VOICE_PROTOCOL = {
  voice: 'Use the author’s vocabulary and a concrete verb. Name what changes and show where. Preserve supplied language.',
  monographIntroWords: 'Read the first sentence alone. If the next sentence repeats it, cut the second one.',
  inlineLinks: 'Use the destination as the link text. Keep links visible in prose and on focus.',
  bans: 'Remove interchangeable promises, invented metrics and a repeated pitch before contact.',
};

const stableHash = (str) => {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** Deterministic v10/v11 Cultural Concept router (1:1 parity with MCP worker/industry-worlds.js; null on exempt Product UI). */
export function resolveCulturalConcept({
  archetype = 'landing',
  domainFamily = null,
  industryWorld = null,
  polarity = 'light',
  studioLineage = null,
  q = '',
  brief = '',
  dials = null,
  hasPhotography = true,
} = {}) {
  const arch = String(archetype || 'landing').toLowerCase();
  if (!ICONIC_SURFACE_ARCHETYPES.has(arch)) return null;
  const world = String(domainFamily || industryWorld || 'saas-ops').toLowerCase();
  const pol = String(polarity || 'light').toLowerCase();
  const lin = String(studioLineage || '').toLowerCase();
  const text = withoutHosting(q || brief);

  // A requested format wins. A named client project like "Otherkind's
  // Cloudflare case study" is a more specific reference than the studio.
  if (dials?.typeVoice === 'monoscale') return 'quiet-monograph-column';
  if (/\b(horizontal|reel|exhibition|lookbook|gallery strip|selected works|showreel)\b/i.test(text)) {
    return 'horizontal-gallery-reel';
  }
  if (/\bcloudflare\b/i.test(text)) return 'radiant-pigment-showcase';
  if (/\bcase stud(?:y|ies)\b/i.test(text)) return 'horizontal-gallery-reel';
  // "pigment-ground" is inferred from ordinary colors like green and yellow.
  if (
    pol === 'pigment'
    || /\b(edge network|global network|radiant|pigment|halftone|dither(?:ed)? globe|3d globe|daybreak|stripe press|interactive globe)\b/i.test(text)
  ) {
    return 'radiant-pigment-showcase';
  }
  if (/\b(team page|dither(?:ed)?|pixel[- ]art|hardware|synth|camera|ceramic|watch|speaker|tactile|teenage engineering|family|physical object|toy)\b/i.test(text)) {
    return 'tactile-editorial-object';
  }
  if (/\b(zero[- ]photo|poster|typeface|foundry|manifesto|broadsheet)\b/i.test(text) || lin === 'kinetic-typographic-poster') {
    return 'monumental-poster-zero-photo';
  }
  if (
    /\b(otherkind|monograph|quiet studio|archival studio|monoscale|founder note|design studio|branding studio|creative studio)\b/i.test(text)
    || (arch === 'studio' && (dials?.density ?? 2) <= 2)
  ) {
    return 'quiet-monograph-column';
  }

  // 2. Zero-photo fallback
  if (hasPhotography === false) {
    if (['developer', 'ai-voice', 'fintech', 'saas-ops'].includes(world)) return 'radiant-pigment-showcase';
    if (['education', 'consumer', 'studio'].includes(world)) return 'quiet-monograph-column';
    return 'monumental-poster-zero-photo';
  }

  // 3. Domain-world diversification
  if (world === 'media') return 'horizontal-gallery-reel';
  if (['developer', 'ai-voice', 'fintech'].includes(world)) return 'radiant-pigment-showcase';
  if (['industrial', 'luxury-fashion', 'food-bev'].includes(world)) return 'tactile-editorial-object';
  if (['education', 'legal'].includes(world)) return 'quiet-monograph-column';
  if (['aviation', 'hospitality', 'fitness', 'editorial-brand'].includes(world)) return 'fullbleed-horizon-cinema';
  // Reserve the network illustration for a real cue, never a random fallback.
  const pool = ['tactile-editorial-object', 'quiet-monograph-column', 'fullbleed-horizon-cinema'];
  return pool[stableHash(`${world}|${text.toLowerCase()}`) % pool.length];
}

/** Deterministic v10/v11 Signature Craft Toy resolver (null on exempt Product UI). */
export function resolveSignatureCraftToy({
  conceptId = null,
  archetype = 'landing',
  domainFamily = null,
  industryWorld = null,
  q = '',
  brief = '',
} = {}) {
  const arch = String(archetype || 'landing').toLowerCase();
  if (!ICONIC_SURFACE_ARCHETYPES.has(arch) || !conceptId) return null;
  const text = withoutHosting(q || brief);
  const world = String(domainFamily || industryWorld || 'saas-ops').toLowerCase();
  if (/\b(bezier|vector anchor|wordmark inspector)\b/i.test(text)) return 'bezier-wordmark-inspector';
  if (/\b(halftone|bayer|dither(?:ed)? globe|3d globe|procedural globe)\b/i.test(text)) return 'procedural-halftone-canvas';
  if (/\b(horizontal|reel|exhibition|lookbook|gallery strip)\b/i.test(text)) return 'horizontal-exhibition-strip';
  if (/\b(dither(?:ed)? portrait|pixel[- ]art|team page|design dog)\b/i.test(text)) return 'dithered-portrait-grid';
  if (/\b(timezone|world clock|seoul|nyc clock|bottom dock)\b/i.test(text)) return 'live-timezone-dock';
  if (/\b(reticle|crosshair|coordinate cursor)\b/i.test(text)) return 'coordinate-reticle-cursor';
  if (conceptId === 'quiet-monograph-column') return 'bezier-wordmark-inspector';
  if (conceptId === 'radiant-pigment-showcase') return 'procedural-halftone-canvas';
  if (conceptId === 'horizontal-gallery-reel') return 'horizontal-exhibition-strip';
  if (conceptId === 'tactile-editorial-object') return 'dithered-portrait-grid';
  if (conceptId === 'fullbleed-horizon-cinema') {
    if (world === 'aviation' || world === 'hospitality') return 'live-timezone-dock';
    if (world === 'fitness' || world === 'editorial-brand') return 'coordinate-reticle-cursor';
    const pool = ['coordinate-reticle-cursor', 'live-timezone-dock'];
    return pool[stableHash(`toy|${world}|${text}`) % pool.length];
  }
  const posterPool = ['bezier-wordmark-inspector', 'coordinate-reticle-cursor'];
  return posterPool[stableHash(`poster-toy|${world}|${text}`) % posterPool.length];
}

/** Deterministic v10/v11 Closing Grammar resolver (null on exempt Product UI). */
export function resolveClosingGrammar({
  conceptId = null,
  archetype = 'landing',
  domainFamily = null,
  industryWorld = null,
  q = '',
  brief = '',
} = {}) {
  const arch = String(archetype || 'landing').toLowerCase();
  if (!ICONIC_SURFACE_ARCHETYPES.has(arch) || !conceptId) return null;
  const text = withoutHosting(q || brief);
  const world = String(domainFamily || industryWorld || 'saas-ops').toLowerCase();
  if (conceptId === 'quiet-monograph-column') {
    return /\b(mailto|whisper|email sign-?off)\b/i.test(text) ? 'direct-mailto-whisper' : 'fixed-bottom-timezone-dock';
  }
  if (conceptId === 'radiant-pigment-showcase') return 'single-command-dispatch-strip';
  if (conceptId === 'horizontal-gallery-reel') return 'horizontal-reel-loop';
  if (conceptId === 'tactile-editorial-object') return 'direct-mailto-whisper';
  if (/\b(colophon|monumental footer|giant wordmark)\b/i.test(text)) return 'monumental-wordmark-colophon';
  if (conceptId === 'fullbleed-horizon-cinema') {
    if (world === 'aviation') return 'single-command-dispatch-strip';
    if (world === 'hospitality') return 'fixed-bottom-timezone-dock';
    const pool = ['minimal-colophon-line', 'single-command-dispatch-strip', 'fixed-bottom-timezone-dock', 'monumental-wordmark-colophon'];
    return pool[stableHash(`close|${world}|${text}`) % pool.length];
  }
  const posterClose = ['minimal-colophon-line', 'direct-mailto-whisper', 'single-command-dispatch-strip', 'monumental-wordmark-colophon'];
  return posterClose[stableHash(`poster-close|${world}|${text}`) % posterClose.length];
}

/** Resolve full v10/v11 Otherkind Direction metadata (null fields on exempt Product UI). */
export function resolveOtherkindDirection(archetype = 'landing', industryWorld = 'saas-ops', polarity = 'light', studioLineage = '', brief = '', dials = null, hasPhotography = true) {
  const culturalConcept = resolveCulturalConcept({archetype, domainFamily: industryWorld, polarity, studioLineage, q: brief, dials, hasPhotography});
  if (!culturalConcept) {
    return {
      culturalConcept: null,
      signatureCraftToy: null,
      closingGrammar: null,
      copyVoiceProtocol: null,
    };
  }
  const signatureCraftToy = resolveSignatureCraftToy({conceptId: culturalConcept, archetype, domainFamily: industryWorld, q: brief});
  const closingGrammar = resolveClosingGrammar({conceptId: culturalConcept, archetype, domainFamily: industryWorld, q: brief});
  return {
    culturalConcept,
    signatureCraftToy,
    closingGrammar,
    copyVoiceProtocol: COPY_VOICE_PROTOCOL,
  };
}

/** Resolve 1 of 5 CSS-explicit Iconic Hero Blueprints on brand/landing/editorial surfaces (null on exempt CRM/dashboard/docs/mobile-app/pricing). */
export function resolveIconicBlueprint(archetype = 'landing', industryWorld = 'saas-ops', polarity = 'light', studioLineage = '', brief = '', hasPhotography = true) {
  const arch = String(archetype || 'landing').toLowerCase();
  if (!ICONIC_SURFACE_ARCHETYPES.has(arch)) return null;
  const world = String(industryWorld || 'saas-ops').toLowerCase();
  const pol = String(polarity || 'light').toLowerCase();
  const lin = String(studioLineage || '').toLowerCase();
  const q = String(brief || '');
  if (hasPhotography === false) {
    return (pol === 'dark' || ['developer', 'ai-voice', 'industrial'].includes(world))
      ? 'darkroom-hardware-stage'
      : 'monumental-poster-zero-photo';
  }
  if (pol === 'dark' || lin === 'precision-obsidian-tool' || (['developer', 'ai-voice', 'industrial'].includes(world) && arch !== 'studio')) {
    return 'darkroom-hardware-stage';
  }
  if (lin === 'kinetic-typographic-poster' || /\b(poster|typeface|foundry|manifesto|zero[- ]photo|typographic)\b/i.test(q)) {
    return 'monumental-poster-zero-photo';
  }
  if (['aviation', 'hospitality', 'fitness', 'editorial-brand'].includes(world)) {
    return 'fullbleed-horizon-cinema';
  }
  if (['legal', 'media'].includes(world) || (lin === 'editorial-monograph' && world !== 'real-estate')) {
    return 'editorial-broadsheet-grid';
  }
  return 'asymmetric-edge-bleed';
}

/** Resolve full v9.0 Iconic Hero Direction metadata for brand/landing surfaces (null fields on exempt Product UI / mobile surfaces). */
export function resolveIconicDirection(archetype = 'landing', industryWorld = 'saas-ops', polarity = 'light', studioLineage = '', brief = '', hasPhotography = true) {
  const iconicHeroBlueprint = resolveIconicBlueprint(archetype, industryWorld, polarity, studioLineage, brief, hasPhotography);
  if (!iconicHeroBlueprint) {
    return {
      iconicHeroBlueprint: null,
      headerSilhouette: null,
      zeroPhotoFallback: null,
      tonalInversionPlan: null,
      scaleTensionTarget: null,
    };
  }
  const world = String(industryWorld || 'saas-ops').toLowerCase();
  const pol = String(polarity || 'light').toLowerCase();
  const zeroPhotoFallback = (pol === 'dark' || ['developer', 'ai-voice', 'industrial'].includes(world))
    ? 'darkroom-hardware-stage'
    : 'monumental-poster-zero-photo';
  const tonalInversionPlan = 'Change pace where the content changes. Try spacing or a new scale before changing the ground. A single tone can carry the whole page.';
  const scaleTensionTarget = 'Size the real title against the work. Try a fluid clamp() with a readable minimum, then check the line breaks and crop on a short screen and at double text size.';
  return {
    iconicHeroBlueprint,
    headerSilhouette: HEADER_SILHOUETTES[iconicHeroBlueprint],
    zeroPhotoFallback,
    tonalInversionPlan,
    scaleTensionTarget,
  };
}

export const INDUSTRY_WORLDS = {
  aviation: {id: 'aviation', label: 'Aviation & Private Mobility', light: '#f3f6f9 / #164b8a', dark: '#0a111a / #5ba4f5', lineage: 'sculptural-gallery', pairing: 'Albert Sans + Azeret Mono', interactive: 'Range & Route Flight-Time Planner (ICAO pairs, pax, nm, FL450)', shots: 'dawn hangar jet (16:9) + wool/walnut cabin (4:3)', proof: 'KTAS, nm, FL450, ICAO, Part 135'},
  'real-estate': {id: 'real-estate', label: 'Real Estate & Brokerage', light: '#f6f6f3 / #1d5650', dark: '#111615 / #4db6aa', lineage: 'editorial-monograph', pairing: 'Hedvig Serif + Hanken Grotesk', workspacePairing: 'Geist + Geist Mono', interactive: 'Architectural Residence & Valuation Explorer', crmInteractive: 'Dual Buyer/Seller Escrow Pipeline + 440px Property Dossier (MLS#, contingencies)', shots: 'tilt-shift travertine residence (16:9) + oak casement interior (4:3)', proof: 'sq ft, $/sq ft, DOM, MLS#, cap rate, escrow days'},
  hospitality: {id: 'hospitality', label: 'Hospitality & Boutique Travel', light: '#f7f9f8 / #165b63', dark: '#0c1416 / #52c4cf', lineage: 'editorial-brand-craft', pairing: 'Hedvig Serif + Hanken Grotesk', interactive: 'Seasonal Stay & Room-Light Concierge', shots: 'sunlit coastal limestone terrace (16:9) + Belgian linen suite (4:3)', proof: '28 keys, walk min, transparent tax ledger'},
  'food-bev': {id: 'food-bev', label: 'Food, Dining & Specialty Coffee', light: '#faf8f6 / #7a1c2e', dark: '#151011 / #eb7c90', lineage: 'editorial-brand-craft', pairing: 'Source Serif 4 + Instrument Sans', interactive: 'Seasonal Menu / Brew & Caffeine Half-Life Cutoff Companion', shots: 'window-light pastry/espresso on marble (16:9) + documentary roastery/kitchen (4:3)', proof: 'masl, 18g->38g/29s, 36h proof, mg cutoff'},
  healthcare: {id: 'healthcare', label: 'Dental, Medical Clinic & Care', light: '#f5faf9 / #0d7369', dark: '#091416 / #2dd4bf', lineage: 'tactile-warm-humanist', pairing: 'Source Serif 4 + Instrument Sans', interactive: 'Calm Treatment, Fee Band & Chair-Time Estimator', shots: 'sunlit warm-oak & porcelain reception (16:9) + candid consultation portrait (4:3)', proof: 'DDS/MD, ADA codes, low-dose CBCT, <5 min wait'},
  fitness: {id: 'fitness', label: 'Fitness, Coaching & Longevity', light: '#f7f8f4 / #23613c', dark: '#0d100d / #7cd96e', lineage: 'warm-cinema-campaign', pairing: 'Mona Sans + Geist Mono', interactive: 'Documentary Chapter Film + 4-Step Mesocycle Fit Finder', shots: 'dawn concrete/track athlete frame (16:9) + candid head-coach log review (4:3)', proof: 'VO2 max, Zone 2 min, HRV, CSCS/RD, 12-wk adherence'},
  legal: {id: 'legal', label: 'Legal, Law Firms & Advisory', light: '#f8f7f5 / #5e1f2d', dark: '#101114 / #e07a8f', lineage: 'editorial-monograph', pairing: 'Libre Baskerville + Instrument Sans', interactive: 'Practice & Matter Precedent Ledger + Conflict-Check Drawer', shots: 'overcast limestone library/colonnade (16:9) + walnut-table senior partners (4:3)', proof: 'bar admissions, circuit courts, 24h conflict check'},
  'luxury-fashion': {id: 'luxury-fashion', label: 'Fashion, Beauty & Luxury Goods', light: '#f6f3ee / #6e4d2e', dark: '#131110 / #d4b383', lineage: 'editorial-commerce', pairing: 'Hedvig Serif + Hanken Grotesk', interactive: 'Material & Finish Atelier Swatch Configurator + Bag Drawer', shots: '90mm macro on honed travertine (16:9) + atelier material plate (4:3)', proof: '340 gsm, 18k Au750, INCI %, mill origin'},
  education: {id: 'education', label: 'Education, Academies & Studios', light: '#f9f8f4 / #1c4d8c', dark: '#0e1118 / #69a6f5', lineage: 'tactile-warm-humanist', pairing: 'Source Serif 4 + Instrument Sans', interactive: 'Interactive Syllabus & Cohort Schedule Explorer', shots: 'daylight critique table (16:9) + physical student project artifact (4:3)', proof: '18 fellows, 4h/wk critique, 94% completion'},
  fintech: {id: 'fintech', label: 'Fintech, Treasury & Payments', light: '#f8fafc / #0a7c66', dark: '#0b1020 / #2dd4bf', lineage: 'spatial-craft-product', pairing: 'Geist + IBM Plex Mono', interactive: 'Multi-Currency Treasury & FX Spread Simulator', shots: 'flat treasury workbench or limestone bank hall (16:9) + CFO portrait (4:3)', proof: '12 bps, FDIC, SOC 2 Type II, T+0'},
  developer: {id: 'developer', label: 'Developer Tools & Infrastructure', light: '#ffffff / #0f766e', dark: '#090a0d / #14b8a6', lineage: 'precision-obsidian-tool', pairing: 'Funnel Display + Instrument Sans + Geist Mono', interactive: 'Runnable Multi-Language API / SQL / CLI Workbench', shots: 'dead-flat obsidian workbench (16:9) + anodized rack/topology (4:3)', proof: 'p99 ms, req/s, 99.99% SLA, kB gzip'},
  'ai-voice': {id: 'ai-voice', label: 'AI Systems, Voice & Audio', light: '#ffffff / #2d4bf0', dark: '#08090c / #6c8aff', lineage: 'sculptural-gallery', pairing: 'Schibsted Grotesk + Geist Mono', interactive: 'Interactive Voice/Model Comparison Studio + Hairline Spectrum', shots: 'brushed-aluminum acoustic studio (16:9) + sound engineer portrait (4:3)', proof: 'TTFB 140ms, WER %, 48 kHz/24-bit'},
  consumer: {id: 'consumer', label: 'Consumer Software & Daily Tools', light: '#f7f8f5 / #1f5c4e', dark: '#111614 / #5ec4ab', lineage: 'tactile-warm-humanist', pairing: 'Mona Sans + Geist Mono', interactive: 'Live Tactile Product Playground', shots: 'sunlit desk matte-screen tableau (16:9) + candid daily-use daylight frame (4:3)', proof: '<50ms sync, offline-first, Markdown/CSV export'},
  'editorial-brand': {id: 'editorial-brand', label: 'Brand Campaigns & Flagship Launches', light: '#faf6ee / #1b3226', dark: '#15221b / #e9c46a', lineage: 'editorial-brand-craft', pairing: 'Source Serif 4 + Instrument Sans', interactive: 'Interactive Daylight / Material / Edition Scrubber', shots: 'sunlit flagship artifact on plaster (16:9) + macro material plate (4:3)', proof: 'material provenance, serialized edition #, mm/g'},
  crm: {id: 'crm', label: 'B2B Sales & Relationship CRM', light: '#fcfcfa / #2653e5', dark: '#0e0f12 / #60a5fa', lineage: 'spatial-crm-workspace', pairing: 'Geist + Geist Mono', interactive: 'Multi-View Pipeline (Board/Table/Timeline) + 440px Slide-Over Dossier', shots: 'live sunlit alabaster CRM + neutral-light human portraits', proof: 'weighted $, conversion %, <=2 chips/row'},
  industrial: {id: 'industrial', label: 'Industrial Hardware, Freight & Energy', light: '#f2f3f0 / #b84214', dark: '#131416 / #f97316', lineage: 'swiss-architectural-grid', pairing: 'Albert Sans + Azeret Mono', interactive: 'Hardware Spec / Freight Lane & Customs Estimator', shots: 'high-key machined aluminum on archive stone (16:9) + macro test rig (4:3)', proof: '±0.02mm, IP67, TEU, HTS, MTBF'},
  media: {id: 'media', label: 'Media, Publishing & Culture', light: '#fcfcfd / #b42318', dark: '#0c0d10 / #f04438', lineage: 'editorial-monograph', pairing: 'Mona Sans + Geist Mono', interactive: 'Exposed Inline Taxonomy & Issue/Archive Index', shots: '35mm documentary lead (16:9) + asymmetric contact-sheet plate (4:3)', proof: 'issue #, read min, ISSN, datelines'},
  'saas-ops': {id: 'saas-ops', label: 'B2B Operations & Internal Tools', light: '#fbfcfd / #0e7490', dark: '#0a0c10 / #22d3ee', lineage: 'spatial-craft-product', pairing: 'Geist + Geist Mono', interactive: 'Live Operational Queue & Dry-Run Rule Builder', shots: 'dead-flat edge-true workspace (16:9) + daylight ops lead portrait (4:3)', proof: 'median resolution min, jobs/hr, RBAC/SSO'},
};

/** Detect 1 of Seenry v8.0's 18 real-world industry worlds deterministically from brief + archetype. */
export function detectIndustryWorld(brief = '', archetype = 'landing') {
  const s = withoutHosting(brief).toLowerCase();
  if (/\b(airplane|aircraft|airline|aviation|business jet|private jet|charter(?: flight)?|turboprop|helicopter|evtol|aerospace|airframe|hangar|cockpit|fbo|flight\s+ops|pilot)\b/.test(s)) return 'aviation';
  if (/\b(law firm|attorney|lawyer|legal|counsel|litigation|arbitration|barrister|solicitor|notary|patent law|ip law|corporate law|tax advisory|cpa firm|audit firm|family office)\b/.test(s)) return 'legal';
  if (/\b(real estate|real estate brokerage|realtor|property|properties|mls|escrow|listings?|residential|commercial real estate|architecture|architects?|interior design|penthouse|condo|homes)\b/.test(s)) return 'real-estate';
  if (/\b(hotel|boutique hotel|resort|hospitality|travel|cabin|retreat|lodge|villa|inn|ryokan|concierge|itinerary|vacation rental|yacht|cruise|stay)\b/.test(s)) return 'hospitality';
  if (/\b(restaurant|bistro|dining|bakery|patisserie|cafe|café|coffee|roaster|roastery|espresso|bar|wine|winery|brewery|distillery|menu|chef|catering|food|matcha|tea|chocolate)\b/.test(s)) return 'food-bev';
  if (/\b(dental|dentist|orthodont\w*|clinic|medical|patient|doctor|pediatric|dermatolog\w*|optometr\w*|physio\w*|health|healthcare|biotech|pharma|diagnostic)\b/.test(s)) return 'healthcare';
  if (/\b(fitness|coaching|coach|gym|workout|training program|pilates|yoga|strength|marathon|triathlon|running|athletic|sports|nutrition|metabolic|longevity|recovery|sauna|cold plunge|wellness|therapy)\b/.test(s)) return 'fitness';
  if (/\b(fashion|apparel|atelier|couture|skincare|beauty|cosmetics|fragrance|perfume|jewelry|jewellery|watch|horology|eyewear|handbag|leather|luxury|tailor|bespoke|ceramics|furniture)\b/.test(s)) return 'luxury-fashion';
  if (/\b(editorial|magazine|journal|news|newsroom|publishing|film|music|culture|gallery|museum|podcast|media|monograph|exhibition)\b/.test(s)) return 'media';
  if (/\b(education|school|academy|university|college|bootcamp|course|curriculum|cohort|tutoring|learning|workshop|fellowship|mentorship|creative studio|design studio|branding agency|production studio|agency|portfolio)\b/.test(s)) return 'education';
  if (/\b(fintech|treasury|bank|banking|payment|payments|billing|ledger|invoice|accounting|payroll|wealth|crypto|tax|credit|spend|ramp|mercury|stripe)\b/.test(s)) return 'fintech';
  if (/\b(cloudflare|cdn|edge (?:computing|network)|api|sdk|cli|developer|devtools|infra|cloud|deploy|database|postgres|observability|git|docker|kubernetes|docs|documentation|terminal|ci\/cd)\b/.test(s)) return 'developer';
  if (/\b(ai|voice|audio|llm|agent|model|speech|synthesis|copilot|neural|ml|research)\b/.test(s)) return 'ai-voice';
  if (/\b(freight|logistics|customs|cargo|shipping|supply|warehouse|manufacturing|hardware|robotics|energy|industrial|construction|automotive|metrology|synth|synthesizer)\b/.test(s)) return 'industrial';
  if (archetype === 'crm' || /\b(crm|sales pipeline|deal pipeline|attio|folk|clay|contacts?|revops|outreach)\b/.test(s)) return 'crm';
  if (archetype === 'marketing' || /\b(otherkind|collins|daylight|brand campaign|editorial brand|circadian|launch page)\b/.test(s)) return 'editorial-brand';
  if (/\b(shop|store|storefront|ecommerce|dtc|pdp|consumer|habit|sleep|companion)\b/.test(s)) return 'consumer';
  if (archetype === 'docs') return 'developer';
  if (archetype === 'ecommerce') return 'luxury-fashion';
  if (archetype === 'studio') return 'media';
  if (archetype === 'vsl') return 'editorial-brand';
  return 'saas-ops';
}

/** Expand under-specified prompts (< 25 words) into grounded v9.0 studio direction. */
export function expandBrief(brief = '', archetype = 'landing', dials = {}, industryWorld = detectIndustryWorld(brief,archetype)) {
  const raw = String(brief || '').trim();
  const toks = raw ? raw.split(/\s+/).filter(Boolean) : [];
  const briefWordCount = toks.length;

  const world = INDUSTRY_WORLDS[industryWorld] || INDUSTRY_WORLDS['saas-ops'];
  const underSpecified = briefWordCount > 0 && briefWordCount < 25;
  const isWorkspace = archetype === 'crm' || archetype === 'dashboard' || archetype === 'docs';
  const lineage = resolveStudioLineage(archetype, raw, dials);
  const iconic = resolveIconicDirection(archetype, world.id, dials.polarity || 'light', lineage, raw);
  const otherkind = resolveOtherkindDirection(archetype, world.id, dials.polarity || 'light', lineage, raw, dials);
  return {
    underSpecified,
    briefWordCount,
    industryWorld: world.id,
    industryLabel: world.label,
    palette: dials.polarity === 'dark' ? world.dark : world.light,
    lightPalette: world.light,
    darkPalette: world.dark,
    fontPairing: isWorkspace ? (world.workspacePairing || 'Geist + Geist Mono').split(' + ').slice(0, archetype === 'docs' ? 2 : 1).join(' + ') : world.pairing,
    signatureInteractive: archetype === 'crm' && world.crmInteractive ? world.crmInteractive : world.interactive,
    artDirectionShots: world.shots,
    authenticDomainProof: world.proof,
    ...iconic,
    ...otherkind,
    namingRule: 'Preserve supplied identity. For a new name, use a grounded place, craft or surname. Set it alone first. Cut interchangeable symbols. Avoid Nova/Apex/Aura/Lumina/SkyJet/AeroFlow/BrightDental/LuxHomes/FitPro/Vanguard Law.',
    mobileHeaderLaw: 'Keep the main destination reachable. Collapse secondary links only when the actual words and targets no longer fit.',
    reference: 'references/brief-expansion.md',
  };
}

/** Resolve one of Seenry v8.0's 12 Canonical Human Studio Lineages (1:1 parity with MCP worker/archetype-mechanics.js). */
export function resolveStudioLineage(archetype = 'landing', brief = '', dials = {}) {
  const arch = String(archetype || 'landing').toLowerCase();
  const t = String(brief || '').toLowerCase();
  const dark = dials.polarity === 'dark' || /\b(dark|obsidian|noir|terminal|sre|devtools|cli|security)\b/.test(t);
  const explicitHardware = /\b(hardware|synth|synthesizer|metrology|oscilloscope|audio instrument|camera body|industrial instrument|teenage engineering|braun)\b/.test(t);
  if (arch === 'marketing') {
    if (dials.polarity === 'pigment-ground' || /\b(memphis|bragg|wise|colorful|pigment|vibrant|pop)\b/.test(t)) return 'tactile-warm-humanist';
    if (/\b(film|cinema|keynote|documentary|video launch)\b/.test(t)) return 'warm-cinema-campaign';
    if (/\b(luxury|atelier|ceramic|watch|speaker|audio|sculpture|bespoke object)\b/.test(t)) return 'editorial-commerce';
    return 'editorial-brand-craft';
  }
  if (arch === 'crm') {
    if (dark) return 'precision-obsidian-tool';
    return 'spatial-crm-workspace';
  }
  if (arch === 'mobile-app') {
    return 'tactile-native-mobile';
  }
  if (arch === 'dashboard') {
    if (dark) return 'precision-obsidian-tool';
    if (explicitHardware || /\b(scientific|metrology|swiss)\b/.test(t)) return 'swiss-architectural-grid';
    return 'spatial-craft-product';
  }
  if (arch === 'docs') {
    if (dark) return 'precision-obsidian-tool';
    if (explicitHardware || /\b(swiss|spec|archival)\b/.test(t)) return 'swiss-architectural-grid';
    return 'spatial-craft-product';
  }
  if (arch === 'vsl') {
    if (dark || /\b(postgres|latency|sre|engineering|infra|technical|devops)\b/.test(t)) return 'precision-obsidian-tool';
    if (/\b(brand|otherkind|editorial|lifestyle)\b/.test(t)) return 'editorial-brand-craft';
    return 'warm-cinema-campaign';
  }
  if (arch === 'ecommerce') {
    if (dials.polarity === 'pigment-ground' || /\b(vibrant|bragg|beverage|colorful|cpg|pop)\b/.test(t)) return 'tactile-warm-humanist';
    if (/\b(monochrome|gallery|archive|fashion catalog)\b/.test(t)) return 'sculptural-gallery';
    if (explicitHardware) return 'swiss-architectural-grid';
    if (/\b(sunlit|brand|lifestyle|editorial)\b/.test(t)) return 'editorial-brand-craft';
    return 'editorial-commerce';
  }
  if (arch === 'studio') {
    if (/\b(foundry|type|motion|festival|poster|kinetic|avant[- ]garde)\b/.test(t)) return 'kinetic-typographic-poster';
    if (/\b(archive|index|monoscale|gallery)\b/.test(t)) return 'sculptural-gallery';
    if (/\b(otherkind|collins|brand studio|creative direction)\b/.test(t)) return 'editorial-brand-craft';
    return 'editorial-monograph';
  }
  if (arch === 'pricing') {
    if (dark) return 'precision-obsidian-tool';
    if (explicitHardware || /\b(metered|swiss|infra)\b/.test(t)) return 'swiss-architectural-grid';
    return 'spatial-craft-product';
  }
  // landing (vermilion swiss-architectural-grid scoped strictly to explicit hardware/metrology!)
  if (explicitHardware) return 'swiss-architectural-grid';
  if (dark || /\b(devtools|cli|api|sdk|security|database|cloud|developer)\b/.test(t)) return 'precision-obsidian-tool';
  if (/\b(foundry|poster|kinetic)\b/.test(t)) return 'kinetic-typographic-poster';
  const industry = detectIndustryWorld(brief, arch);
  if (industry === 'aviation' || industry === 'ai-voice') return 'sculptural-gallery';
  if (industry === 'legal' || industry === 'real-estate' || industry === 'media') return 'editorial-monograph';
  if (industry === 'healthcare' || industry === 'education' || industry === 'consumer') return 'tactile-warm-humanist';
  if (industry === 'hospitality' || industry === 'food-bev' || industry === 'editorial-brand') return 'editorial-brand-craft';
  if (industry === 'luxury-fashion') return 'editorial-commerce';
  if (industry === 'fitness') return 'warm-cinema-campaign';
  if (/\b(otherkind|collins|daylight|warm|editorial|lifestyle|brand|calm)\b/.test(t)) return 'editorial-brand-craft';
  return 'spatial-craft-product';
}

/** Detect one of Seenry v7.0's 10 first-class archetypes deterministically from brief text. */
export function detectArchetype(brief) {
  const t = requestedText(brief);
  const purpose = pagePurpose(t);
  if (purpose) return purpose;
  if (!t.trim()) return 'landing';
  // The noun a person asks for decides. The words after it only describe who it is for.
  const named = /\b(vsl|video sales|sales (?:letter|page)|(?:offer|webinar|launch|opt[- ]in|apply now) funnel|direct response)\b/.test(t) ? null : namedScreen(t);
  if ((!named || named === 'product') && /\b(?:contact|member|membership|customer)s? director(?:y|ies)\b/.test(workSubject(t).head)) return 'crm';
  if (named) return {product:'dashboard', crm:'crm', phone:'mobile-app', docs:'docs', shop:'ecommerce', pricing:'pricing', site:siteKind(t)}[named];
  if (/\b(vsl|video sales|sales letter|offer funnel|webinar funnel|course sales|launch funnel|book[- ]a[- ]call|masterclass|direct response|sales page|opt[- ]in funnel|apply now funnel)\b/.test(t)) return 'vsl';
  if ((pricingQuery.test(t.trim()) || /\b(checkout|payment form|order summary)\b/.test(t)) && !/\b(ios|android|swiftui|expo|react native|mobile paywall)\b/.test(t)) return 'pricing';
  if (/\b(docs?|documentation|api reference|quickstart|quick start|sdk guide|cli reference|developer portal|changelog|knowledge base|handbook|wiki)\b/.test(t)) return 'docs';
  if (/\b(ecommerce|e-commerce|pdp|product (?:detail|page)|storefront|online store|dtc|shop|catalog|add to (?:cart|bag)|merch|apparel|sneaker|eyewear|skincare|furniture store|hardware store|studio monitors)\b/.test(t)) return 'ecommerce';
  if (/\b(crm|pipeline|deals|contacts|accounts|relationship(?:s)?(?:\s+intelligence)?|sales workspace|revops|lead tracker|attio|folk|clay|hubspot|salesforce|kanban crm|prospects|outreach)\b/.test(t)) return 'crm';
  if (/\b(dashboard|admin|console|workspace|analytics|telemetry|ledger|invoice table|inbox|queue|operations|monitoring|observability|backoffice|treasury|settings)\b/.test(t)) return 'dashboard';
  if (/\b(ios|android|mobile app|swiftui|expo|react native|onboarding flow|mobile paywall|tab bar|bottom sheet|phone app|sleep app)\b/.test(t)) return 'mobile-app';
  // Accept the same short "store" surface as design_direction. Ignore storage instructions.
  if (/^store(?:$|:|\s+(?:for|selling|custom|products?|catalog|with)\b)/.test(t.trim())) return 'ecommerce';
  if (readingKind(t)) return 'studio';
  if (/\b(marketing|campaign|product launch|brand site|brand campaign|brand launch|launch page|editorial brand|otherkind|collins|daylight|storytelling|rebrand|flagship launch)\b/.test(t)) return 'marketing';
  if (/\b(studio|agency|portfolio|selected works?|case stud(?:y|ies)|architect(?:ure)?|atelier|editorial|magazine|journal|manifesto|exhibition|archive|photographer|creative director|showreel)\b/.test(t)) return 'studio';
  return 'landing';
}

/** Resolve brief-calibrated 5 Taste Dials (variance, warmth, artDirection, density, motion + polarity & legacy richness). */
export function defaultDialsFor(archetype, brief = '') {
  const id = Object.hasOwn(ARCHETYPE_DEFAULTS, archetype) ? archetype : 'landing';
  const d = {...ARCHETYPE_DEFAULTS[id]};
  const t = String(brief || '').toLowerCase();
  if (/\b(minimal|simple|quiet|clean|austere|swiss|calm|brutalist|plain|monochrome|archival|restrained)\b/.test(t)) {
    d.artDirection = Math.max(1, d.artDirection - 1);
    d.warmth = Math.max(1, d.warmth - 1);
  }
  if (/\b(rich|bold|expressive|editorial luxury|cinematic|tactile|playful|vibrant|maximal|colorful|lush|kinetic|immersive|flagship|otherkind)\b/.test(t)) {
    d.artDirection = Math.min(5, d.artDirection + 1);
    d.warmth = Math.min(5, d.warmth + 1);
  }
  if (/\b(warm|sunlit|human|ceramic|plaster|linen|cozy|inviting|organic)\b/.test(t)) d.warmth = Math.min(5, Math.max(4, d.warmth));
  if (/\b(clinical|cold|obsidian|sterile|terminal)\b/.test(t)) d.warmth = Math.min(2, d.warmth);
  if (/\b(dense|power[- ]user|terminal|bloomberg|compact|telemetry|trading|ops|observability|crm|table)\b/.test(t)) d.density = Math.min(5, Math.max(4, d.density));
  if (/\b(airy|spacious|gallery|magazine|luxury|zen)\b/.test(t)) d.density = Math.min(2, d.density);
  if (/\b(asymmetric|editorial|avant[- ]garde|unconventional|poster)\b/.test(t)) d.variance = Math.min(5, d.variance + 1);
  if (/\b(dark|obsidian|noir|night|cinema|black)\b/.test(t)) d.polarity = 'dark';
  else if (/\b(colorful|vibrant|pastel|terracotta|green|yellow|cobalt|pigment|celadon|ochre|butter|oxblood)\b/.test(t)) d.polarity = 'pigment-ground';
  else if (/\b(light|paper|white|bright|daylight|sunlit|alabaster)\b/.test(t)) d.polarity = 'light';
  d.richness = d.artDirection;
  return d;
}

/** Score each style by how many of its keywords the brief uses; a word of its name counts half. Ties keep shelf order.
 *  The best two that match at all are kept, and a third only when it scores at least a third of the best. */
export function matchStyles(brief, index = loadIndex(), limit = 3) {
  const said = new Set(), all = words(brief);
  for (const w of all) { said.add(w); said.add(stem(w)); for (const part of w.split('-')) { said.add(part); said.add(stem(part)); } }
  const hit = k => said.has(k) || said.has(stem(k)) || k.split('-').every(p => said.has(p) || said.has(stem(p)));
  return index
    .map((s, order) => {
      // Words every brief uses ("landing page for my app") never match a style by its name alone.
      const keys = s.keywords.filter(hit), soft = [...new Set(words(s.name).filter(w => w.length > 2 && !GENERIC.has(w) && !keys.includes(w) && hit(w)))];
      return {...s, score: keys.length + soft.length / 2, matched: [...keys, ...soft], order};
    })
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .filter((s, i, list) => i < 2 || s.score >= list[0].score / 3)
    .slice(0, limit)
    .map(({order, ...s}) => s);
}

/** The bans as one line each: the clause before the first full stop. */
export function bans() {
  const text = readFileSync(join(root, 'references', 'bans.md'), 'utf8');
  return text.split('\n').filter(l => /^- /.test(l)).map(l => l.slice(2).split(/(?<=\.)\s/)[0].replace(/\.$/, ''));
}

/** The fast path from SKILL.md's step table: number, name and the command to run. */
export function steps() {
  const text = readFileSync(join(root, 'SKILL.md'), 'utf8');
  return [...text.matchAll(/^\| (\d+) \| \*\*([^*]+?)\.?\*\*[^|]*\| ([^|]*) \|/gm)].map(([, n, name, run]) => `${n}. ${name}${/^\s*\(/.test(run) ? '' : `: ${run.trim()}`}`);
}

// The first matching dependency names the framework, so a meta-framework wins over the library under it.
const FRAMEWORKS = [['next', 'Next.js'], ['astro', 'Astro'], ['@remix-run/react', 'Remix'], ['@react-router/dev', 'React Router'], ['nuxt', 'Nuxt'],
  ['@sveltejs/kit', 'SvelteKit'], ['gatsby', 'Gatsby'], ['@builder.io/qwik', 'Qwik'], ['@11ty/eleventy', 'Eleventy'], ['expo', 'Expo'],
  ['react-native', 'React Native'], ['@angular/core', 'Angular'], ['solid-js', 'Solid'], ['svelte', 'Svelte'], ['vue', 'Vue'], ['react', 'React'], ['vite', 'Vite']];
const MARKERS = [['Gemfile', /\brails\b/, 'Rails', 'Ruby'], ['composer.json', /laravel/, 'Laravel', 'PHP'], ['manage.py', null, 'Django'], ['pubspec.yaml', null, 'Flutter'],
  ['Package.swift', null, 'Swift'], ['go.mod', null, 'Go'], ['pyproject.toml', /django/i, 'Django', 'Python'], ['Cargo.toml', null, 'Rust']];

/** Where the picked direction is built. A folder with a package.json, a framework's marker file or HTML pages is a
 *  project: the pick goes straight into its code. Anything else is an empty folder: the full page goes on the canvas. */
export function projectMode(cwd = process.cwd()) {
  const read = name => { try { return readFileSync(join(cwd, name), 'utf8'); } catch { return null; } };
  const pkg = read('package.json');
  if (pkg !== null) {
    let deps = {}, scripts = {};
    try { const data = JSON.parse(pkg); deps = {...data.dependencies, ...data.devDependencies}; scripts = data.scripts || {}; } catch {}
    const found = FRAMEWORKS.find(([name]) => name in deps);
    if (found) return {project: true, framework: found[1], evidence: 'package.json'};
    // Setup installs Playwright into an empty folder; that package.json alone is not an app.
    const app = Object.keys(deps).some(d => !/^(@playwright\/test|playwright(-core)?)$/.test(d)) || Object.keys(scripts).length || ['src', 'app', 'pages'].some(d => existsSync(join(cwd, d)));
    if (app) return {project: true, framework: 'its Node setup', evidence: 'package.json'};
  }
  for (const [file, pattern, named, plain = named] of MARKERS) {
    const text = read(file);
    if (text !== null) return {project: true, framework: !pattern || pattern.test(text) ? named : plain, evidence: file};
  }
  let html = '';
  try { html = readdirSync(cwd).find(f => /\.html?$/i.test(f)) || ''; } catch {}
  return html ? {project: true, framework: 'its plain HTML', evidence: html} : {project: false, framework: '', evidence: ''};
}

export const SKIP_PHRASES = ['just build it', 'no options', 'skip the canvas', 'straight in code'];

/** The mode as two lines: where the pick is built, and when the canvas is skipped altogether. */
export function modeLines(mode = projectMode()) {
  return [
    mode.project
      ? `Mode: project found (${mode.evidence}): build the pick in ${mode.framework}. Step 7 writes the full page straight in its code, not on the canvas; step 8 shows it beside the picked sketch.`
      : 'Mode: empty folder: full page on canvas. Step 7 extends the pick there; step 8 picks the stack and moves the page into it.',
    `Skip the canvas when the person says ${SKIP_PHRASES.map(p => `"${p}"`).join(', ')}, or their project instructions say so: one direction, straight in code (steps 1 to 4, then 7 to 9; write Canvas: skipped "<their words>" in .seenry/brief.md). The brief, references, taste, bans, MOTION.md and check.mjs still run.`,
  ];
}

/** The person's taste file from their Seenry account, read with the link this computer already has. Empty when the
 *  computer is not linked, taste is switched off, or Seenry does not answer in time: a task never waits on it. */
export async function taste({timeout = 2500} = {}) {
  try {
    const folder = process.env.SEENRY_CONFIG_DIR || join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'seenry');
    const config = JSON.parse(readFileSync(join(folder, 'canvas-sync.json'), 'utf8'));
    if (!config?.token || !/^https?:\/\//.test(config.server || '')) return '';
    const response = await fetch(config.server.replace(/\/+$/, '') + '/api/account/taste.md', {headers: {authorization: `Bearer ${config.token}`}, signal: AbortSignal.timeout(timeout)});
    return response.status === 200 ? (await response.text()).trim() : '';
  } catch { return ''; }
}

// Keep explicit constraints. Only project-specific lesson history is retrieved by relevance.
export function relevantTaste(text, brief) {
  const parts = text.split(/^ *(?:#+ *)?Lessons they confirmed.*$/mi);
  if (parts.length === 1) return text;
  const query = new Set(words(brief).filter(w => w.length > 3 && !GENERIC.has(w) && !['with', 'from', 'make', 'build', 'design', 'that', 'this', 'have', 'want'].includes(w)).map(stem));
  const lessons = parts.slice(1).join('\n').split(/\n(?=\s*[-*] )/).map(line => line.trim()).filter(Boolean);
  const matches = lessons.map(line => ({line, hits: new Set(words(line).map(stem).filter(w => query.has(w))).size}))
    .filter(x => x.hits).sort((a, b) => b.hits - a.hits).slice(0, 2);
  return [parts[0].trim(), ...matches.map(x => x.line), 'Use --full-taste for the entire lesson history.'].join('\n');
}

export function decisionTest(brief) {
  const tokens = new Set(words(brief).flatMap(w => [w, stem(w)]));
  const cases = JSON.parse(readFileSync(join(root, 'references', 'decision-tests.json'), 'utf8'));
  const best = cases.map(c => ({...c, score: words(c.terms).filter(t => tokens.has(t) || tokens.has(stem(t))).length}))
    .filter(c => c.score).sort((a, b) => b.score - a.score)[0];
  return best ? 'Test inspired by ' + best.project + ' (' + best.source + '). ' + best.test : '';
}

const FLAGS = new Set(['--source','--focus','--scope', '--style', '--suggested', '--no-steps', '--no-taste', '--json', '--studio', '--options', '--direct']);

// Industry labels are broad. Matched words such as "film" and "workshop"
// cannot settle the form of a timetable. Keep explicit studies, but don't let
// an unmatched site inherit the fallback operations dashboard.
function studioExamples(brief, archetype, world, kind) {
  const t = requestedText(brief);
  if (!t.trim()) return false;
  if (!ICONIC_SURFACE_ARCHETYPES.has(archetype)) return true;
  if (/\b(?:otherkind|cloudflare|monograph|horizontal (?:case study|exhibition)|dithered|typographic poster|zero.photo|radiant pigment)\b/.test(t)) return true;
  if (['journey','fieldwork','network','routes','proofing','timetable','screenings','specimen','calculator','monitor'].includes(kind)) return false;
  if (world === 'saas-ops') return /\b(?:saas|operations|internal tools?)\b/.test(t);
  return true;
}

async function main(args) {
  // Asking how to use it is not a brief. Answer before any file or account is read.
  const help = args.some(a => a === '--help' || a === '-h'), unknown = args.find(a => /^--?[a-z]/.test(a) && !FLAGS.has(a) && a !== '--help' && a !== '-h');
  if (help || unknown) {
    if (unknown && !help) console.error(`Unknown option ${unknown}.`);
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*([\s\S]*?)\*\//)[1].replace(/^ \* ?/gm, '').trim());
    return unknown && !help ? 2 : 0;
  }
  const flag = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
  if (args.includes('--scope') && !scopes.includes(flag('scope'))) { console.error('Use --scope edit, component, page or project.'); return 2; }
  for (const [key, values] of [['source',studySources], ['focus',studyFocuses]]) {
    if (args.includes('--'+key) && !values.includes(flag(key))) { console.error('Use --'+key+' '+values.join('|')); return 2; }
  }
  const valued = new Set(['--source','--focus','--style','--suggested','--scope']);
  const free = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1])).join(' ').trim();
  const index = loadIndex(), slug = flag('style');
  let brief = free;
  if (free && !/\s/.test(free) && /\.(md|txt)$/i.test(free)) {
    if (!existsSync(resolve(free))) { console.error(`No brief at ${free}.`); return 2; }
    brief = readFileSync(resolve(free), 'utf8');
  } else if (!free && existsSync(resolve('.seenry/brief.md'))) brief = readFileSync(resolve('.seenry/brief.md'), 'utf8');

  if (slug && !index.some(s => s.slug === slug)) { console.error(`No style "${slug}". The shelf: ${index.map(s => s.slug).join(', ')}`); return 2; }
  const matches = slug ? index.filter(s => s.slug === slug) : matchStyles(brief, index);
  const mine = args.includes('--no-taste') ? '' : await taste();
  const edit=explicitEdit(brief);
  const visitor=intent(brief,flag('suggested'));
  const archetype=detectArchetype(brief);
  const action=buildMode(args,brief,mine);
  const scope=workScope(brief,{edit,override:flag('scope')});
  const local=scopedPlan(scope, brief, action);
  const mode = projectMode();
  const visual = visualStudy({brief, scope, archetype, project:mode.project, source:flag('source'), focus:flag('focus')});
  visual.repair = repairStudy(visual.focus);
  const anchored = visual.source==='supplied' || flag('source')==='project';
  const pageOptions=action==='options' && !local;
  // The default is intentionally useful with no library, saved taste or rated examples.
  // A visitor task is a reason to test something, never a reason to pick a visual style.
  const subject = requestedText(brief);
  const accountStep = /\b(sign[ -]?in|log[ -]?in|sso|oauth|reset password|password reset|verify email|email verification|create an account)\b/.test(subject)
    && !(archetype === 'dashboard' && accountReport(subject))
    && !/\b(landing page|homepage|marketing site|product page|website)\b/.test(subject);
  // Account access can be a step on the way to the main product.
  const account = accountStep && !(scope === 'project' && /\b(?:dashboard|workspace|inbox|queue|storefront|catalog|orders?)\b/.test(subject));
  const settings = ['dashboard','crm','mobile-app'].includes(archetype) && preferenceScreen(subject);
  const settingsCheck = 'Change a preference, reopen the screen and check the saved value. Cancel a second change and verify the original value and focus.';
  const accountCheck = 'Test the account step with a local fixture. Check errors, recovery, focus and the return destination.';
  const classified = local || account || settings || edit || action === 'options' ? null : firstPass(brief, archetype, visitor.journey);
  const decision = classified?.informationOnly ? null : classified;
  const still = wantsStillness(brief);
  const content = !local && !account && !settings && !edit && action === 'build'
    ? contentPlan(brief, archetype, decision?.kind) : null;
  const directSteps=local ? [local.job, local.build, local.delivery] : content ? [
    'Work from the supplied material. Call design_direction with public terms. Study a reference for one comparable detail. ' + content.finish,
    'Use existing type and controls. Make two small composition trials locally, one starting from the subject and one from the answer. Keep the clearer one. Build only the requested page or views.',
    'Test at 320px, 390px and 1440px, including enlarged text, in Chromium and WebKit. Inspect the actual output. Run scripts/audit_page.mjs and send measured observations to design_review.'
  ] : [
    'Build in code by default. Use design_direction with public terms. Preserve project constraints and the requested visitor task. ' +
      (edit ? 'Keep the approved structure. Verify the edit in adjacent states.' : finishPass(archetype, decision?.kind)),
    identityPass + ' Use one SVG icon set with names on icon buttons, never emoji or typed symbols. Group with space before lines. Write direct subtitles without em dashes or decorative lines.',
    (!edit && archetype !== 'mobile-app' ? decisionPass + ' ' : '') + 'Render 320px, 390px and 1440px in each theme. Run node scripts/audit_page.mjs on the page, fix faults, then merge stray values serving the same role. Open the delivered file in Chromium and WebKit. For reversible changes in a fixture, try a non-default value, verify its destination, undo it and reload. Run design_review with observations only. Recheck the decision from the visual study.'
  ];
  if (anchored && !local && !edit) {
    directSteps[0] = 'Work in code. Compare the supplied material or approved sibling with the actual content at reading size. Preserve the project constraints.';
    directSteps[1] = 'Use the visible relationship you identified. Make one local change to the weakest area. Compare with the original at the same size and keep the clearer version.';
  }
  if (still) directSteps[0] = 'No animation. Show state changes immediately, including on first load. ' + directSteps[0];
  if (scope==='project') directSteps[1]=continuity + ' ' + directSteps[1];
  const plan=args.includes('--no-steps')?[]:pageOptions?steps():directSteps;
  const interaction = !content && !local && !account && !edit && action === 'build' && brief ? interactionPlan({
    archetype, journey:visitor.journey, kind:decision?.kind,
    settings
  }) : null;
  if (interaction && still) interaction.motion = 'Keep controls in place and show the result immediately.';
  const detail = !content && !edit && (scope === 'component' || (!account && !settings)) && componentPlan(brief, scope, action);
  const study = detail || anchored ? null : componentStudy(interaction, decision?.kind);
  if (interaction && plan.length) plan[0] += ' ' + buildCheck(brief);
  const idea = !anchored && !content && !local && !account && !edit && action === 'build' && (!visitor.journey || ['marketing','portfolio','product'].includes(visitor.journey))
    ? websiteIdea(archetype, decision?.kind) : null;
  let test = local ? local.check : account ? accountCheck : settings ? settingsCheck : content?.check || decision?.check || {
    pricing:'Change the billing interval. Check the total and the selected plan at the next step.',
    dashboard:'Find an exception, filter the actual records and return without losing the selection.',
    crm:'Move one deal to another stage. Check both totals, persistence and recovery from a failed save.',
    ecommerce:'Select another variant. Verify its price and availability in the bag.',
    docs:'Run a verified example in a fixture and compare the result to the instructions.',
    'mobile-app':'Try large text, interruption and return with the keyboard open.',
    studio:/\b(?:virtual|online|digital) (?:exhibition|gallery|collection)\b/.test(subject)
      ? 'Open one work and inspect a detail. Keep its credit available and return to the same work and position.'
      : 'Open a real project. Verify that its images, captions and contact path work.',
    vsl:'Verify the written offer first. With video, test controls, captions and the same destination.'
  }[archetype] || 'Test the main action and explain what the person can do next.';
  const scopeCheck=[inputCheck(brief),scope==='project' && routeCheck(decision?.kind),scope==='project' && stable].filter(Boolean).join(' ');
  if (!local && scopeCheck) test += ' ' + scopeCheck;
  if (accountStep && (!account || scope === 'component') && action==='build') test += ' ' + accountCheck;
  if (detail && scope === 'component') {
    if (settings) test += ' ' + settingsCheck;
    if (/\b(?:password reset|reset password)\b/.test(subject)) test += ' Try an expired link and its replacement in a test inbox.';
    if (/\b(?:hotel|lodging|overnight stay)\b/.test(subject) && /\b(?:dates?|calendar|check[- ]?in)\b/.test(subject))
      test += ' Try an unavailable night. Change the arrival date, then verify the departure, number of nights and total. Stop before booking.';
    if (/\b(?:inventory|warehouse stock)\b/.test(subject) && /\b(?:filters?|search|table)\b/.test(subject))
      test += ' Find a low-stock SKU and verify the location and available units. Return to the same item with its filter intact.';
  }
  const building = !local && !account && !edit && action === 'build' && brief;
  const moment = !anchored && building && !content && (!detail || decision?.kind) ? momentPlan({archetype, kind:decision?.kind, settings, brief}) : null;
  const parts = building && !content && !anchored ? basePlan(archetype) : null, playbook = building && !content ? ARCHETYPE_PLAYBOOKS[archetype] : null;
  const composition = building ? content?.composition || artDirection(archetype, decision?.kind, brief) : null;
  const component = detail;
  const report = {taste:mine,edit,scope,visualStudy:visual,...(content ? {job:content.job} : {}),...(component ? {component} : {}),action,visitor,archetype,...(decision ? {decision} : {}),...(idea ? {idea} : {}),...(composition ? {composition} : {}),...(moment ? {moment} : {}),...(playbook ? {playbook} : {}),...(parts ? {base:parts} : {}),...(interaction ? {interaction} : {}),...(study ? {study} : {}),check:test,steps:plan,mode};
  // Studio adds optional references to the same task. A narrow change, component
  // or access screen never needs a page concept or a new visual identity.
  if (!slug && (!args.includes('--studio') || local || edit || account || settings)) {
    if (args.includes('--json')) { console.log(JSON.stringify(report,null,2)); return 0; }
    const out = [];
    if (mine) out.push('Their taste, from their Seenry account. The request and project come first.', mine);
    if (!brief) out.push('No brief yet. Use the project or pass a few public terms.');
    if (edit) out.push('Requested change '+JSON.stringify(edit)+'. Preserve unrelated choices.');
    // Short labelled blocks, in the order the work happens. Everything else stays in --json.
    const block = (title, ...lines) => { const said = lines.filter(Boolean); if (said.length) out.push('', title, ...said.map(line => '  ' + line)); };
    if (content) block('The job', content.job);
    if (decision || interaction || idea) block('The job', decision?.lead || interaction?.choice, decision && 'On a phone: ' + decision.phone, idea);
    if (brief) block('Visual study', visual.compare, visual.verify, 'If it fails, try this. ' + visual.repair);
    if (composition) block('Composition', composition);
    if (component) block('Component in context', 'Use seenry-components in the existing view. Reuse project parts first.', component.reference, component.build, component.check);
    if (playbook) block('Read first', playbook + ' for the requested work. Skip any example mechanics the brief does not support.');
    if (moment) block('The moment: ' + moment.pattern.toLowerCase(), moment.change, moment.next, moment.use || 'With the base: ' + moment.moves + ' (references/moments.md). Keep the idea, change the scene if the product has a better one.');
    if (parts) block('Start from finished parts', (mode.project ? 'The project\'s own components and tokens win. ' : '') + 'With none, answer each blank from the product (references/base.md):', parts, 'Check the real content and the hardest state in context before reusing the part.');
    if (study) block('Build', study.content, study.craft, interaction.motion);
    if (brief) block('Check for this task', test, interaction?.verify);
    if (plan.length && !pageOptions) block('Steps', ...plan.map((line, i) => (i + 1) + '. ' + line));
    else if (plan.length) out.push(...plan);
    if (plan.length && pageOptions) out.push(...modeLines());
    console.log(out.join('\n').trimStart());
    return 0;
  }
  const dials=defaultDialsFor(archetype,brief);
  const studioLineage=resolveStudioLineage(archetype,brief,dials);
  const world=detectIndustryWorld(subject,archetype);
  const examples=!content && !still && studioExamples(brief, archetype, world, decision?.kind);
  const briefExpansion=examples ? expandBrief(brief,archetype,dials,world) : null;
  const studyNote='Optional study only. Keep the task, assets and project constraints. Discard any example whose form or action the content cannot support.';
  if (briefExpansion && building) {
    // A sector example is not an instruction to build an unrelated feature.
    briefExpansion.signatureInteractive = moment?.change || decision?.lead || test;
    briefExpansion.artDirectionShots = composition || decision?.phone || finishPass(archetype);
    briefExpansion.authenticDomainProof = decision?.check || test;
  }
  const extra = briefExpansion ? {
    industryWorld:world,studioLineage,dials,
    ...resolveIconicDirection(archetype,world,dials.polarity,studioLineage,brief),
    ...resolveOtherkindDirection(archetype,world,dials.polarity,studioLineage,brief,dials),
    briefExpansion
  } : {};
  if (args.includes('--json')) { console.log(JSON.stringify({...report,studyNote,...extra,matches,bans:bans()}, null, 2)); return 0; }

  const out = [];
  if (slug) {
    out.push(readFileSync(join(stylesDir, `${slug}.md`), 'utf8').trim(), '', `Its Imagery block is the two image jobs: fill every <…> with this product's own, save as .seenry/canvas/img/jobs.json, run image.mjs --batch on it.`);
  } else if (!brief.trim()) {
    out.push('No brief yet: write .seenry/brief.md (or pass a few words), then run this again to get the styles that fit.');
  } else if (!matches.length) {
    out.push('No close style match. Work from the content and the project.');
  } else {
    out.push('Styles that fit (read one whole with --style <slug>; each is an identity, never a page order):');
    for (const s of matches) out.push(`  ${s.slug.padEnd(20)} ${s.for}  [${s.matched.slice(0, 4).join(', ')}]`);
    out.push('One direction may take a style; the others answer the brief differently.');
  }
  if (brief) out.push('', 'Visual study', visual.compare, visual.verify, 'If it fails, try this. ' + visual.repair);
  if (content) out.push('', 'The job', content.job);
  if (decision) out.push('', 'The job', decision.lead, decision.phone);
  if (idea) out.push(idea);
  if (composition) out.push(composition);
  if (component) out.push([component.skill,component.reference,component.build,component.check].filter(Boolean).join(' '));
  if (moment) out.push('The moment: ' + moment.change + ' ' + moment.next);
  if (brief) out.push('Check for this task: ' + test);
  if (mine) out.push('', 'Their taste, from their Seenry account. The project and the brief come first.', mine);
  if (brief.trim()) {
    out.push('', studyNote);
    const heroNote = extra.iconicHeroBlueprint ? ` · Hero: ${extra.iconicHeroBlueprint} (${extra.headerSilhouette})` : '';
    const source = examples ? ` · World: ${world} · Lineage: ${studioLineage}${heroNote}` : '';
    if (playbook) out.push(`Archetype: ${archetype} (${playbook})${source}`);
    if (extra.culturalConcept) out.push(`Concept: ${extra.culturalConcept} · Toy: ${extra.signatureCraftToy} · Close: ${extra.closingGrammar} (references/otherkind-craft.md)`);
    if (briefExpansion?.underSpecified) out.push('For missing details see references/brief-expansion.md. Use available material and disclose assumptions. Never invent proof.');
  }
  out.push('', 'Never (references/bans.md):', ...bans().map(b => `  - ${b}`));
  if(visitor.journey)out.push('Visitor goal hint: '+visitor.journey+'. Explicit instructions win.');
  if (plan.length && !pageOptions) out.push('', ...plan);
  if (plan.length && pageOptions) out.push('', 'Steps (SKILL.md):', ...plan.map(s => '  '+s), '', ...modeLines());
  // Keep CLI summary strictly within budget (<=47 lines options, <=60 lines build => <=61 stdout lines) by trimming tail bans while keeping taste/expansion/steps intact.
  const lineCap = slug ? 0 : (action === 'options' ? 47 : 60);
  if (lineCap > 0 && out.length > lineCap) {
    const neverIdx = out.indexOf('Never (references/bans.md):');
    if (neverIdx >= 0) {
      let banEnd = neverIdx + 1;
      while (banEnd < out.length && out[banEnd].startsWith('  - ')) banEnd++;
      const banLines = banEnd - (neverIdx + 1);
      const excess = out.length - lineCap;
      const drop = Math.min(Math.max(0, banLines - 6), excess);
      if (drop > 0) out.splice(banEnd - drop, drop);
    }
  }
  console.log(out.join('\n'));
  return 0;
}

const real = path => { try { return realpathSync(path); } catch { return resolve(path); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) process.exitCode = await main(process.argv.slice(2));
