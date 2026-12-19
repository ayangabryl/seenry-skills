#!/usr/bin/env node
/** Fast zero-LLM static CI anti-slop linter for HTML/CSS/JSX/TSX/Astro source trees.
 *  Runs in <2s with no browser required. Exits code 2 on High blockers (CI-safe), 0 when clean.
 *
 *  node detect.mjs [path ...] [--archetype <id>] [--richness <1-5>] [--json] [--warn-only]
 *
 *  Protects real studio idioms:
 *  - 11–12.5px tabular monospace catalog indices/colophons
 *  - >80px editorial mastheads (88–284px)
 *  - 1px zero-shadow architectural hairline grids
 *  - Deliberate Swiss 1.0× monoscale (data-seenry-monoscale) */
import {existsSync, readFileSync, readdirSync, statSync, realpathSync} from 'node:fs';
import {resolve, join, extname, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const EXTS = new Set(['.html', '.htm', '.css', '.scss', '.jsx', '.tsx', '.js', '.mjs', '.ts', '.astro', '.vue', '.svelte']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.astro', 'coverage', '.seenry', '__pycache__']);

export const DEFAULT_BLUE_HEX = ['#3b82f6', '#2563eb', '#2b62e3', '#6366f1', '#4f46e5', '#1d4ed8'];

export const AI_BUZZWORD_RE = /\b(elevate(?:s|d|ing)?|seamless(?:ly)?|supercharge(?:s|d|ing)?|unlock(?:s|ed|ing)?|next[- ]gen(?:eration)?|all[- ]in[- ]one|crafted for modern teams|built for modern teams|streamline your workflow|revolutioniz(?:e|es|ed|ing)|delve into)\b/i;

export const VSL_SCAM_RE = /\b(only \d+ spots? left|offer expires in \d+:\d+|countdown|don'?t miss out|act now before|wait!\s*don'?t leave|\$[0-9,]+\s*value\s*[—–-]\s*(?:yours\s*)?free|limited time only!|secret hack|instant millions|just bought \d+ (?:sec|min)|only \d+ left in stock|\d+ people (?:are )?viewing)\b/i;

export const PRICING_DARK_PATTERN_RE = /\b(98 of 100 spots left|only \d+ seats? left|price doubles in \d+)\b/i;

const GENERIC_HEADING_FONT_RE = /\b(font-family\s*:\s*['"]?(?:Inter|system-ui|-apple-system|Roboto|Segoe UI)['"]?(?:\s*,\s*(?:system-ui|-apple-system|BlinkMacSystemFont|Segoe UI|Roboto|Helvetica|Arial|sans-serif))*)\s*[;!}]/gi;

const PURPLE_GRADIENT_RE = /(?:linear|radial|conic)-gradient\([^;{}]*(?:#(?:6366f1|4f46e5|7c3aed|8b5cf6|a855f7|9333ea|6d28d9|5b21b6|4c1d95)|rebeccapurple|blueviolet|purple|indigo|violet)[^;{}]*\)/gi;

const TAILWIND_PURPLE_CLASS_RE = /\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-(?:400|500|600|700)\b/g;

const TAILWIND_DEFAULT_BLUE_CLASS_RE = /\b(?:bg|text|border|ring)-(?:blue-(?:500|600|700)|indigo-(?:500|600|700))\b/g;

const GLASS_CLASS_RE = /\bbackdrop-blur-(?:sm|md|lg|xl|2xl|3xl)\b/g;

const GLASS_CSS_RE = /(?<![-\w])backdrop-filter\s*:\s*blur\(\s*(?:[6-9]|\d{2,})(?:\.\d+)?px\s*\)/gi;

const TRANSITION_ALL_RE = /\btransition\s*:\s*all\b|\btransition-all\b/gi;

const HOVER_LIFT_CSS_RE = /:hover[^{]*\{[^}]*(?:transform\s*:\s*[^;]*translateY\(\s*-\s*(?!0(?:\.0+)?(?:px|rem|em|%)?\s*\))[\d.]+|translate\s*:\s*[^\s;]+\s+-\s*(?!0(?:\.0+)?(?:px|rem|em|%)?$)[\d.]+)/gi;

const HOVER_LIFT_TW_RE = /\bhover:-translate-y-(?:0\.5|1|1\.5|2|3|4|px)\b/g;

const PILL_EYEBROW_RE = /class(?:Name)?\s*=\s*["'][^"']*(?:eyebrow|badge-pill|hero-pill|section-pill)[^"']*["'][^>]*>[^<]{2,48}</gi;

const SHADOW_DECL_RE = /box-shadow\s*:\s*([^;{}]+)/gi;

const FAKE_TIMER_DOM_RE = /(?:id|class(?:Name)?)\s*=\s*["'][^"']*(?:countdown|urgency-timer|scarcity-bar|fake-toast|exit-intent|live-buyer)[^"']*["']/gi;

const WARM_CREAM_HEX_RE = /#(?:f[2-7][ef][0-9a-f][de][0-9a-f]|f3e9d8|f4f1ea|f6f5f1|faf5ed|f5f0e6)\b/i;
const TERRACOTTA_HEX_RE = /#(?:c74025|d97757|c2410c|b8391e|b45309|ea580c|cb5a36|a04a2c)\b/i;
const BEIGE_HEX_RE = /#(?:f2efe9|f4f1ea|ede8dd|e8e2d5|f5f2eb)\b/i;
const FOREST_HEX_RE = /#(?:14532d|1b4332|166534|2d4a3e|1f4e3d)\b/i;
const SIDE_STRIPE_CSS_RE = /border-(?:left|right)\s*:\s*[2-9](?:\.\d+)?px\s+solid\s+[^;{}]+/gi;
const SIDE_STRIPE_TW_RE = /\bborder-[lr]-(?:2|4|8)\b/g;
const UNDERLINE_CTA_RULE_RE = /(?:\bbutton\b|\.btn\b|\.cta\b|\bh[1-4]\b|\bnav\s+a\b|\.tab\b)[^{:]*\{[^}]*(?:text-decoration(?:-line)?\s*:\s*underline|border-bottom\s*:\s*[1-3](?:\.\d+)?px\s+solid)/gi;
const ITALIC_ACCENT_HEADING_RE = /<h[12]\b[^>]*>[^<]*(?:<(?:em|i)\b[^>]*>[^<]{1,40}<\/(?:em|i)>|<span[^>]*class(?:Name)?=["'][^"']*italic[^"']*["'][^>]*>[^<]{1,40}<\/span>)[^<]*<\/h[12]>/gi;
const INSTRUMENT_ITALIC_CSS_RE = /(?:h1|h2|\.hero|\.display)[^{]*\{[^}]*(?:Instrument\s*Serif[^}]*font-style\s*:\s*italic|font-style\s*:\s*italic[^}]*Instrument\s*Serif)/gi;

const STUDIO_ARCHETYPE_DEFAULTS = {
  vsl: {maxShadows: 2, maxBadges: 3},
  dashboard: {maxShadows: 2, maxBadges: 8},
  landing: {maxShadows: 2, maxBadges: 4},
  pricing: {maxShadows: 2, maxBadges: 4},
  ecommerce: {maxShadows: 4, maxBadges: 5},
  studio: {maxShadows: 0, maxBadges: 2},
  docs: {maxShadows: 2, maxBadges: 6},
  'mobile-app': {maxShadows: 3, maxBadges: 5},
};

const HEAVY_WEIGHT_CSS_RE = /([^{}]+)\{([^{}]*font-weight\s*:\s*(?:700|800|900|bold|bolder)\b[^{}]*)\}/gi;
const HEAVY_UI_SELECTOR_RE = /(?:^|[\s,>~+])(?:h[1-6]|\.display|\.hero-title|\.hero|\.title|\.card-title|\.kpi|\.stat|\.metric|\[data-kpi\]|button|\.btn|\.cta|th|thead|td|nav\s+a|label)\b/i;
const HEAVY_TW_UI_RE = /<(?:h[1-6]|button|th|td|label)\b[^>]*class(?:Name)?\s*=\s*["'][^"']*\bfont-(?:bold|extrabold|black)\b[^"']*["']/gi;
const HARSH_THICK_BORDER_RE = /([^{}]+)\{([^{}]*\bborder\s*:\s*(?:1\.[5-9]|[2-9](?:\.\d+)?)px\s+solid\b[^{}]*)\}/gi;
const HARSH_BORDER_TW_RE = /\bborder-(?:2|4|8)\b/g;
const HARSH_OPAQUE_BORDER_COLOR_RE = /\bborder(?:-(?:top|right|bottom|left|color))?\s*:\s*(?:[\d.]+px\s+solid\s+)?(#(?:ccc|cccccc|999|999999|000|000000|141517|cbcccc|c5c7c8|c2c4c6|b6b6b4|d1d5db|cbd5e1|9ca3af|6b7280|374151|222|333|444|555|666|777|888)\b)/gi;
const HARSH_TW_BORDER_COLOR_RE = /\bborder-(?:gray|slate|zinc|neutral)-(?:300|400|500|600|700|800|900)\b/g;
const FLOATING_OVERLAY_SEL_RE = /dialog|\[role\s*=\s*["']?(?:dialog|menu|listbox|tooltip)["']?\]|\[data-(?:floating|popover)\]|\.(?:modal|popover|dropdown|tooltip|drawer|toast|menu)\b/i;
const CSS_RULE_BLOCK_RE = /([^{}]+)\{([^{}]+)\}/g;

const isArchivalMonoContext = (snippet) => {
  const s = String(snippet || '');
  return /data-seenry-index|data-seenry-colophon|tabular-nums|font-variant-numeric\s*:\s*tabular|figcaption|<time\b/i.test(s);
};

const isArchitecturalHairlineShadow = (value) => {
  const v = String(value || '').trim();
  if (/^none$/i.test(v)) return true;
  if (/^inset\s+0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+1px\b/i.test(v)) return true;
  // Single 1px micro-ring, optionally paired with whisper 0 1px [12]px rgba(..., <=0.06) or subtle dark inset bevel
  if (/^0(?:px)?\s+0(?:px)?\s+0(?:px)?\s+1px\s+(?:rgba?\([^)]+\)|#[0-9a-f]{3,8}|var\([^)]+\))(?:\s*,\s*(?:0(?:px)?\s+1px\s+[012]px\s+rgba?\([^,]+,[^,]+,[^,]+,\s*0?\.0[1-6]\)|inset\s+0(?:px)?\s+1px\s+0(?:px)?\s+rgba?\([^,]+,[^,]+,[^,]+,\s*0?\.0[1-8]\)))?$/i.test(v)) return true;
  return false;
};

const maxOuterShadowBlurAndAlpha = (value) => {
  const layers = String(value || '').split(/,(?![^(]*\))/);
  let maxBlur = 0;
  let maxAlpha = 0;
  for (const raw of layers) {
    const l = raw.trim();
    if (!l || /\binset\b/i.test(l) || /^none$/i.test(l)) continue;
    const rgbaM = l.match(/rgba\(\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*([\d.]+)\s*\)/i);
    const alpha = rgbaM ? parseFloat(rgbaM[1]) : 1;
    const cleaned = l.replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi, ' ').trim();
    const nums = (cleaned.match(/(?:^|\s)(-?[\d.]+(?:px|rem|em)?)(?=\s|$)/g) || []).map((tok) => parseFloat(tok.trim()));
    const blur = nums.length >= 3 ? nums[2] : 0;
    if (blur > maxBlur) { maxBlur = blur; maxAlpha = alpha; }
  }
  return {maxBlur, maxAlpha};
};

const stripCommentsAndCode = (source, ext) => {
  let clean = source;
  if (ext === '.html' || ext === '.htm' || ext === '.astro' || ext === '.vue' || ext === '.svelte') {
    clean = clean.replace(/<!--[\s\S]*?-->/g, ' ');
  }
  return clean;
};

const extractVisibleCopy = (source, ext) => {
  if (ext === '.css' || ext === '.scss') return '';
  let text = source
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, ' ')
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^\s*\/\/.*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  // Avoid flagging technical "data transform" etc. (already excluded from AI_BUZZWORD_RE)
  return text;
};

const lineOf = (source, index) => source.slice(0, Math.max(0, index)).split('\n').length;

/** Scan one file's text deterministically and return structured findings. */
export function scanSource(content, filePath = 'inline.html', {archetype = '', richness = 0} = {}) {
  const ext = extname(filePath).toLowerCase() || '.html';
  const raw = stripCommentsAndCode(String(content || ''), ext);
  const archAttr = raw.match(/data-seenry-archetype\s*=\s*["']([a-z-]+)["']/i)?.[1]?.toLowerCase() || '';
  const richAttr = Number(raw.match(/data-seenry-richness\s*=\s*["']([1-5])["']/i)?.[1] || 0);
  const effArch = (archetype || archAttr || 'landing').toLowerCase();
  const effRich = richness || richAttr || (effArch === 'ecommerce' ? 4 : effArch === 'dashboard' || effArch === 'docs' ? 2 : 3);
  const policy = STUDIO_ARCHETYPE_DEFAULTS[effArch] || STUDIO_ARCHETYPE_DEFAULTS.landing;
  const maxShadows = effRich >= 4 ? Math.max(policy.maxShadows, 4) : effRich <= 2 ? 0 : policy.maxShadows;
  const hasMonoscale = /data-seenry-monoscale/i.test(raw);
  const isDashboard = effArch === 'dashboard' || /data-seenry-surface\s*=\s*["']app["']/i.test(raw);

  const findings = [];
  const push = (code, severity, message, idx = 0, fix = '') => {
    findings.push({code, severity, file: filePath, line: lineOf(raw, idx), message, ...(fix ? {fix} : {})});
  };

  // 1. Purple / indigo SaaS gradient meshes
  for (const m of raw.matchAll(PURPLE_GRADIENT_RE)) {
    push('AI_PURPLE_GRADIENT', 'high', 'Purple/indigo SaaS gradient mesh detected.', m.index, 'Use calm paper/obsidian surfaces and at most one razor brand accent.');
  }
  const twPurple = [...raw.matchAll(TAILWIND_PURPLE_CLASS_RE)];
  if (twPurple.length >= 2) {
    push('AI_PURPLE_GRADIENT', 'high', `Tailwind purple/indigo gradient utilities (${twPurple.slice(0, 3).map(x => x[0]).join(', ')}).`, twPurple[0].index, 'Replace with flat semantic surface tokens.');
  }

  // 2. Unrequested default Tailwind blue / indigo hexes or utility classes
  for (const hex of DEFAULT_BLUE_HEX) {
    const re = new RegExp(hex.replace('#', '#') + '\\b', 'gi');
    const hit = re.exec(raw);
    if (hit) {
      push('AI_DEFAULT_TAILWIND_BLUE', 'high', `Default framework blue/indigo ${hex} detected.`, hit.index, 'Derive an intentional brand hue in OKLCH or stay monochrome.');
    }
  }
  const twBlue = [...raw.matchAll(TAILWIND_DEFAULT_BLUE_CLASS_RE)];
  if (twBlue.length >= 2) {
    push('AI_DEFAULT_TAILWIND_BLUE', 'high', `Default Tailwind blue/indigo classes (${twBlue.slice(0, 3).map(x => x[0]).join(', ')}).`, twBlue[0].index, 'Bind semantic brand tokens instead of raw default blue utilities.');
  }

  // 3. AI buzzword copy
  const copy = extractVisibleCopy(raw, ext);
  const buzzHit = copy.match(AI_BUZZWORD_RE);
  if (buzzHit) {
    push('AI_BUZZWORD_COPY', 'high', `AI buzzword copy detected: "${buzzHit[0]}".`, raw.toLowerCase().indexOf(buzzHit[0].toLowerCase()), 'Replace vague hype with concrete audience, mechanism, and measurable proof.');
  }

  // 4. VSL scam / fake scarcity & countdown timers
  const scamHit = copy.match(VSL_SCAM_RE);
  if (scamHit && (effArch === 'vsl' || effArch === 'ecommerce' || effArch === 'pricing' || /countdown|expires in|spots? left|value\s*[—–-]\s*(?:yours\s*)?free/i.test(scamHit[0]))) {
    push('VSL_SCAM_SLOP', 'high', `Scammy scarcity / fake-urgency pattern detected: "${scamHit[0]}".`, raw.toLowerCase().indexOf(scamHit[0].toLowerCase()), 'Use honest deliverables, verifiable proof, and a plain-spoken risk-reversal guarantee.');
  }
  for (const m of raw.matchAll(FAKE_TIMER_DOM_RE)) {
    push('VSL_SCAM_SLOP', 'high', `Urgency/scarcity widget marker "${m[0].slice(0, 60)}" detected.`, m.index, 'Remove countdown timers, exit-intent hostage modals, and fake live-buyer toasts.');
  }
  if (effArch === 'pricing') {
    const darkHit = copy.match(PRICING_DARK_PATTERN_RE);
    if (darkHit) {
      push('PRICING_DARK_PATTERN', 'high', `Pricing dark pattern detected: "${darkHit[0]}".`, raw.toLowerCase().indexOf(darkHit[0].toLowerCase()), 'Show honest quotas, billing cadence, and cancellation terms.');
    }
  }

  // 5. Eyebrow / pill-badge spam (strictly ignores archival tabular mono indices)
  const eyebrows = [...raw.matchAll(PILL_EYEBROW_RE)].filter(m => {
    const around = raw.slice(Math.max(0, m.index - 80), m.index + m[0].length + 80);
    return !isArchivalMonoContext(around);
  });
  if (eyebrows.length >= 2) {
    push('AI_EYEBROW_SPAM', 'high', `${eyebrows.length} decorative eyebrow/pill badges detected.`, eyebrows[0].index, 'Let section headings carry hierarchy; keep quiet unboxed tabular mono solely for real indices/timestamps.');
  }

  // 6. Frosted glassmorphism spam
  const glassHits = [...raw.matchAll(GLASS_CSS_RE), ...raw.matchAll(GLASS_CLASS_RE)];
  if (glassHits.length >= 2 && effRich < 5) {
    push('AI_GLASSMORPHISM_SPAM', 'high', `${glassHits.length} frosted glassmorphism blur declarations detected.`, glassHits[0].index, 'Use crisp matte opaque surfaces and 1px hairlines instead of blurred glass cards.');
  }

  // 7. Nested card shadows / excessive drop-shadow count (hairline 1px inset rules allowed!)
  const realShadows = [...raw.matchAll(SHADOW_DECL_RE)].filter(m => !isArchitecturalHairlineShadow(m[1]));
  if (realShadows.length > maxShadows && (effArch === 'studio' ? realShadows.length >= 2 : realShadows.length >= maxShadows + 2)) {
    push('AI_CARD_SHADOW_SPAM', effArch === 'studio' || realShadows.length >= 4 ? 'high' : 'warn', `${realShadows.length} drop-shadow declarations exceed the ${maxShadows} ceiling for ${effArch} (R${effRich}).`, realShadows[0].index, 'Separate groups with negative space, paper tone steps, and 1px hairlines.');
  }
  const twShadows = [...raw.matchAll(/\bshadow-(?:lg|xl|2xl)\b/g)];
  if (twShadows.length >= 2 && effRich < 4) {
    push('AI_NESTED_CARDS', 'high', `${twShadows.length} heavy Tailwind shadows (${twShadows.slice(0, 3).map(x => x[0]).join(', ')}) detected.`, twShadows[0].index, 'Flatten surfaces with tonal contrast and hairline borders.');
  }

  // 8. Untuned Inter / system-ui sole display voice (skips dashboards/docs & paired systems)
  if (!isDashboard && effArch !== 'docs' && !hasMonoscale) {
    const interHeading = raw.match(/(?:h1|h2|\.display|\.hero-title)[^{]*\{([^}]*)\}/i);
    if (interHeading) {
      const block = interHeading[1];
      const hasGeneric = GENERIC_HEADING_FONT_RE.test(block);
      GENERIC_HEADING_FONT_RE.lastIndex = 0;
      const hasTightTracking = /letter-spacing\s*:\s*-\s*0?\.(?:0[2-9]|[1-9])/i.test(block);
      const hasDistinctFont = /(?:Hedvig|Instrument\s*Serif|Instrument\s*Sans|Geist\s*Mono|Funnel\s*Display|EB\s*Garamond|Newsreader|Fraunces|Switzer|General\s*Sans|Georgia|Playfair|Cormorant|Hanken)/i.test(raw);
      if (hasGeneric && !hasTightTracking && !hasDistinctFont) {
        push('AI_GENERIC_FONT_DEFAULT', 'high', 'Untuned Inter/system-ui display heading with no distinct font pairing or tight tracking.', interHeading.index, 'Load an OFL/foundry display pairing via seenry-identity and tighten display tracking (-0.025em to -0.045em).');
      }
    } else if (/class(?:Name)?\s*=\s*["'][^"']*\bfont-sans\b[^"']*["']/i.test(raw) && !/(?:font-serif|font-display|Instrument|Hedvig|Funnel|Newsreader|EB Garamond|Geist Mono|Fraunces)/i.test(raw)) {
      const bodyOnlyInter = /\b(?:Inter|Roboto)\b/.test(raw);
      if (bodyOnlyInter) {
        push('AI_GENERIC_FONT_DEFAULT', 'warn', 'Only Inter/Roboto sans detected with no distinct display or monospace pairing.', 0, 'Pair with an intentional display or tabular mono voice.');
      }
    }
  }

  // 9. Dashboard marketing hero slop (>48px H1 inside dashboard)
  if (isDashboard) {
    const h1Decl = raw.match(/\bh1\b[^{]*\{[^}]*font-size\s*:\s*([\d.]+)px/i);
    if (h1Decl && parseFloat(h1Decl[1]) > 48) {
      push('DASHBOARD_MARKETING_SLOP', 'high', `Dashboard H1 is ${h1Decl[1]}px (>48px marketing hero inside app shell).`, h1Decl.index, 'Use a compact 20–28px decision header so working KPIs and ledger fit above the fold.');
    }
  }

  // 10. Motion anti-patterns: transition: all, hover translateY lifts, missing reduced-motion when animating
  const allTrans = [...raw.matchAll(TRANSITION_ALL_RE)];
  if (allTrans.length) {
    push('MOTION_TRANSITION_ALL', 'warn', `${allTrans.length} transition: all declaration(s) detected.`, allTrans[0].index, 'Animate explicit composite properties only (transform, opacity, background-color).');
  }
  const lifts = [...raw.matchAll(HOVER_LIFT_CSS_RE), ...raw.matchAll(HOVER_LIFT_TW_RE)];
  if (lifts.length) {
    push('AI_HOVER_LIFT', 'high', `Hover-lift transform detected (${lifts[0][0].slice(0, 48).trim()}).`, lifts[0].index, 'Use crisp hover tone/hairline changes; keep press feedback at scale(0.97).');
  }
  if ((/transition\s*:|@keyframes\b/i.test(raw)) && !/prefers-reduced-motion/i.test(raw) && ext !== '.jsx' && ext !== '.tsx') {
    push('MISSING_REDUCED_MOTION', 'warn', 'CSS motion declared without prefers-reduced-motion handling.', 0, 'Add a @media (prefers-reduced-motion: reduce) branch.');
  }

  // 11. 3-column icon-in-circle card pattern heuristic
  const iconCircleHits = [...raw.matchAll(/rounded-full[^"']{0,40}(?:bg-(?:indigo|purple|blue|violet|sky)-\d+)|icon-circle/gi)];
  if (iconCircleHits.length >= 3) {
    push('AI_ICON_CARD_GRID', 'high', `${iconCircleHits.length} tinted icon-circle badges detected.`, iconCircleHits[0].index, 'Replace equal icon-in-circle feature cards with varied architectural sections or hairline index rows.');
  }

  // 12. Tier 2 "New AI Slop" color monoculture (warm cream + terracotta, beige + forest green)
  if (!/data-seenry-brand-palette\s*=\s*["'](?:terracotta|forest)["']/i.test(raw)) {
    const creamHit = WARM_CREAM_HEX_RE.exec(raw);
    const terraHit = TERRACOTTA_HEX_RE.exec(raw);
    if (creamHit && terraHit) {
      const sev = ['dashboard', 'docs', 'pricing'].includes(effArch) ? 'high' : 'warn';
      push('AI_WARM_CREAM_TERRACOTTA', sev, `Tier 2 "new AI slop" palette detected (${creamHit[0]} + ${terraHit[0]}).`, terraHit.index, 'Rotate to domain-authentic crisp white, cool stone, lab white, matte obsidian, or earned pigment.');
    }
    const beigeHit = BEIGE_HEX_RE.exec(raw);
    const forestHit = FOREST_HEX_RE.exec(raw);
    if (beigeHit && forestHit) {
      push('AI_BEIGE_FOREST', 'warn', `Tier 2 beige + forest green cliché detected (${beigeHit[0]} + ${forestHit[0]}).`, forestHit.index, 'Choose a domain-authentic palette instead of the oatmeal + forest-green default.');
    }
  }

  // 13. Single italic serif word inside a heading / Instrument Serif italic cliché (0/25 real studios)
  if (!/data-seenry-italic-accent/i.test(raw)) {
    const instItalic = INSTRUMENT_ITALIC_CSS_RE.exec(raw);
    INSTRUMENT_ITALIC_CSS_RE.lastIndex = 0;
    if (instItalic) {
      push('AI_INSTRUMENT_SERIF_ITALIC', 'high', 'Instrument Serif italic heading cliché detected.', instItalic.index, 'Commit the heading to one upright voice with optical scale and tight tracking.');
    } else {
      const emHeading = ITALIC_ACCENT_HEADING_RE.exec(raw);
      ITALIC_ACCENT_HEADING_RE.lastIndex = 0;
      if (emHeading) {
        push('AI_INSTRUMENT_SERIF_ITALIC', 'high', 'Single italic accent word inside a heading detected (0/25 real 5★ studios do this).', emHeading.index, 'Set the entire heading in one committed voice instead of italicizing one emphasis word.');
      }
    }
  }

  // 14. Unnecessary horizontal divider rules, standalone CTA/heading underlines & thick side stripes
  const isLedger = /data-seenry-ledger|data-seenry-grid/i.test(raw);
  const hrCount = (raw.match(/<hr\b/gi) || []).length;
  const nonTableCss = raw.replace(/(?:table|thead|tbody|tr|td|th)[^{]*\{[^}]*\}/gi, ' ');
  const ruleDecls = [...nonTableCss.matchAll(/border-(?:top|bottom)\s*:\s*[12](?:\.\d+)?px\s+solid\b/gi)];
  const totalRules = hrCount + ruleDecls.length;
  if (!isDashboard && effArch !== 'docs' && !isLedger) {
    if (totalRules >= 8) {
      push('AI_EXCESSIVE_HR_DIVIDERS', 'high', `${totalRules} horizontal divider rules detected (wireframe fatigue; 19/25 real studios use 0 section rules).`, ruleDecls[0]?.index || 0, 'Separate sections with 80–144px whitespace or borderless tonal surface shifts first.');
    } else if (totalRules >= 5) {
      push('AI_EXCESSIVE_HR_DIVIDERS', 'warn', `${totalRules} horizontal divider rules detected on an expressive surface.`, ruleDecls[0]?.index || 0, 'Ration 1px rules to 0–3 earned seams; use whitespace and tonal steps elsewhere.');
    }
  }

  const underlineHits = [...raw.matchAll(UNDERLINE_CTA_RULE_RE)].filter(m => !/:hover|:focus/i.test(m[0].split('{')[0]));
  if (underlineHits.length) {
    push('AI_DECORATIVE_UNDERLINE', 'high', `Permanent decorative underline/bottom-rule on CTA, button, heading, or nav selector (${underlineHits[0][0].split('{')[0].trim().slice(0, 40)}).`, underlineHits[0].index, 'Remove permanent underlines from buttons, hero secondary CTAs, headings, and nav links; reserve underlines strictly for inline <p> prose links.');
  }

  const sideStripes = [...raw.matchAll(SIDE_STRIPE_CSS_RE), ...raw.matchAll(SIDE_STRIPE_TW_RE)];
  if (sideStripes.length && effArch !== 'docs') {
    push('AI_SIDE_STRIPE_BORDER', 'high', `Thick single-sided accent border stripe detected (${sideStripes[0][0].trim()}).`, sideStripes[0].index, 'Separate callouts with subtle tonal surface shifts or generous indentation instead of thick side stripes.');
  }

  // 15. v4.2 Weight-500 Ceiling: HEAVY_BOLD_SLOP (font-weight 700/800/900 on headings/KPIs/buttons/table-heads)
  const isBrutalist = /data-seenry-(?:brutalist|poster)/i.test(raw);
  if (!isBrutalist) {
    const cssSource = raw.replace(/@font-face\s*\{[^}]*\}/gi, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ');
    for (const m of cssSource.matchAll(HEAVY_WEIGHT_CSS_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      if (HEAVY_UI_SELECTOR_RE.test(sel) && !/\.logo|\.wordmark|\[data-wordmark\]/i.test(sel)) {
        push('HEAVY_BOLD_SLOP', 'high', `Heavy font-weight (700+) on "${sel.slice(0, 48)}" violates the 400–500 Weight Ceiling Law.`, m.index, 'Use 400 for body/cells/labels/th and 450–500 for headings, KPIs, and buttons.');
      }
    }
    for (const m of raw.matchAll(HEAVY_TW_UI_RE)) {
      push('HEAVY_BOLD_SLOP', 'high', `Heavy Tailwind weight utility on UI/heading element (${m[0].slice(0, 48)}).`, m.index, 'Replace font-bold/extrabold/black with font-normal (400) or font-medium (500).');
    }
  }

  // 16. v4.2 Whisper Hairline Law: HARSH_BORDER_SLOP (border: 2px solid / opaque dark borders on UI boxes)
  if (!isBrutalist) {
    const cssSource = raw.replace(/\/\*[\s\S]*?\*\//g, ' ');
    for (const m of cssSource.matchAll(HARSH_THICK_BORDER_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      if (/:focus(?:-visible)?|::after|::before/i.test(sel)) continue;
      push('HARSH_BORDER_SLOP', 'high', `Thick border (>=1.5px solid) on "${sel.slice(0, 48)}" violates Whisper Hairline Law.`, m.index, 'Use 1px solid rgba(0,0,0,0.07) light or rgba(255,255,255,0.08) dark.');
    }
    for (const m of raw.matchAll(HARSH_BORDER_TW_RE)) {
      const around = raw.slice(Math.max(0, m.index - 60), m.index + m[0].length + 40);
      if (/focus:|focus-visible:/i.test(around)) continue;
      push('HARSH_BORDER_SLOP', 'high', `Thick Tailwind border utility "${m[0]}" detected.`, m.index, 'Replace border-2/4 with a 1px whisper hairline or tonal surface shift.');
    }
    for (const m of cssSource.matchAll(CSS_RULE_BLOCK_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      const body = m[2];
      if (/:focus(?:-visible)?|::after|::before|@keyframes|@font-face/i.test(sel)) continue;
      const colorHit = HARSH_OPAQUE_BORDER_COLOR_RE.exec(body);
      HARSH_OPAQUE_BORDER_COLOR_RE.lastIndex = 0;
      if (colorHit && !/border-(?:left|right)\s*:\s*[2-9]px/i.test(colorHit[0])) {
        push('HARSH_BORDER_SLOP', 'high', `Opaque harsh border color ${colorHit[1]} on "${sel.slice(0, 48)}" (perceived alpha >= 0.14).`, m.index, 'Replace opaque grey/black borders (#ccc, #999, #000, #cbd5e1, #d1d5db) with rgba(0,0,0,0.07) light or rgba(255,255,255,0.08) dark.');
      }
    }
    const twHarshColors = [...raw.matchAll(HARSH_TW_BORDER_COLOR_RE)].filter((m) => !/focus:|focus-visible:/i.test(raw.slice(Math.max(0, m.index - 24), m.index)));
    if (twHarshColors.length) {
      push('HARSH_BORDER_SLOP', 'high', `Harsh Tailwind opaque border utility (${twHarshColors[0][0]}) detected.`, twHarshColors[0].index, 'Use border-black/[0.07] light or border-white/[0.08] dark.');
    }
  }

  // 17. v4.2 Zero Muddy Shadow Law: DROP_SHADOW_SLOP (in-flow card blur >= 6px; spares 1px micro-rings & floating popovers)
  {
    const cssSource = raw.replace(/\/\*[\s\S]*?\*\//g, ' ');
    for (const m of cssSource.matchAll(CSS_RULE_BLOCK_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      const body = m[2];
      if (FLOATING_OVERLAY_SEL_RE.test(sel)) continue;
      const shHits = [...body.matchAll(SHADOW_DECL_RE)];
      for (const sh of shHits) {
        if (isArchitecturalHairlineShadow(sh[1])) continue;
        const {maxBlur, maxAlpha} = maxOuterShadowBlurAndAlpha(sh[1]);
        const subtleRichEcomSingle = effArch === 'ecommerce' && effRich >= 4 && maxAlpha <= 0.06;
        if (maxBlur >= 6 && maxAlpha >= 0.05 && !subtleRichEcomSingle) {
          push('DROP_SHADOW_SLOP', 'high', `In-flow drop shadow (blur ${Math.round(maxBlur)}px, α=${maxAlpha.toFixed(2)}) on "${sel.slice(0, 48)}" violates Zero Muddy Shadow Law.`, m.index, 'Use flat tonal surface stepping or a 1px micro-ring (0 0 0 1px rgba(0,0,0,0.06)); reserve blur shadows strictly for floating popovers/dialogs.');
        }
      }
    }
  }

  // 18. v4.3 First-Screen Agency Restraint: FAKE_TEXT_MEDIA (large SVG with <text> elements or text-stuffed .player/.video-stage/.poster-frame without <img>/<video>)
  {
    const isMediaHtml = ['.html', '.htm', '.jsx', '.tsx', '.astro', '.svelte', '.vue'].includes(ext) || /<svg\b|<div\b/i.test(raw);
    if (isMediaHtml && effArch !== 'dashboard' && effArch !== 'docs') {
      // 18a. Large SVG containing multiple <text> elements (fake text-in-SVG poster/diagram/player)
      for (const sm of raw.matchAll(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/gi)) {
        const attrs = sm[1] || '';
        const inner = sm[2] || '';
        const textTags = [...inner.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)];
        if (textTags.length < 3) continue;
        const vb = attrs.match(/viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/i);
        const wm = attrs.match(/\bwidth=["']?(\d+(?:\.\d+)?)/i);
        const hm = attrs.match(/\bheight=["']?(\d+(?:\.\d+)?)/i);
        const svgW = Math.max(vb ? Number(vb[1]) : 0, wm ? Number(wm[1]) : 0);
        const svgH = Math.max(vb ? Number(vb[2]) : 0, hm ? Number(hm[1]) : 0);
        if (svgW >= 240 && svgH >= 120) {
          const meaningfulTextTags = textTags.filter((tm) => {
            const plain = tm[1].replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').trim();
            return plain.length > 0 && !/^[$€£¥+\-–—]?\d[\d.,]*[%kKmMbBxX]?$/.test(plain) && !/^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Q[1-4]|W\d{1,2}|\d{4})$/i.test(plain);
          });
          const textWords = meaningfulTextTags.reduce((sum, tm) => {
            const plain = tm[1].replace(/<[^>]+>/g, ' ').replace(/&\w+;/g, ' ').trim();
            return sum + (plain ? plain.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length : 0);
          }, 0);
          if (meaningfulTextTags.length >= 3 && (textWords >= 10 || meaningfulTextTags.length >= 5)) {
            push('FAKE_TEXT_MEDIA', 'high', `Large SVG (${Math.round(svgW)}×${Math.round(svgH)}) contains ${meaningfulTextTags.length} <text> elements (${textWords} words) acting as a fake text poster/player.`, sm.index, 'Replace text-inside-SVG posters with a real photographic/cinematic <img> or <video> frame and 1 quiet play button.');
          }
        }
      }
      // 18b. HTML media/player containers stuffed with >20 words and no <img>/<video>/<canvas>
      const OPEN_MEDIA_RE = /<(div|section|figure|article)\b([^>]*(?:class=["'][^"']*\b(?:player|video-stage|video-frame|video-box|poster-frame|poster-stage|theater)\b[^"']*["']|\bdata-media\b)[^>]*)>/gi;
      for (const om of raw.matchAll(OPEN_MEDIA_RE)) {
        const tag = om[1].toLowerCase();
        const start = om.index;
        const bodyStart = start + om[0].length;
        // Scan balanced open/close tags of same tag name
        let depth = 1;
        let pos = bodyStart;
        const tagRe = new RegExp(`<(\\/?)${tag}\\b[^>]*>`, 'gi');
        tagRe.lastIndex = bodyStart;
        let end = Math.min(raw.length, bodyStart + 12000);
        let tm;
        while ((tm = tagRe.exec(raw)) && pos < bodyStart + 12000) {
          pos = tm.index;
          if (tm[0].endsWith('/>')) continue;
          if (tm[1] === '/') depth--;
          else depth++;
          if (depth === 0) { end = tm.index; break; }
        }
        const inner = raw.slice(bodyStart, end);
        if (/<img\b|<video\b|<canvas\b/i.test(inner)) continue;
        const plain = inner
          .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
          .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&[a-z#0-9]+;/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const words = plain ? plain.split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w)).length : 0;
        if (words > 20) {
          const cls = (om[2].match(/class=["']([^"']+)["']/i) || [])[1] || 'data-media';
          push('FAKE_TEXT_MEDIA', 'high', `Media/player container "${cls.slice(0, 40)}" holds ${words} words with no <img>, <video>, or <canvas> carrying the frame.`, start, 'Use a real 16:9 photographic/cinematic poster <img> or <video> with 1 quiet play button; move chapters, captions, and transcripts cleanly below the fold.');
        }
      }
    }
  }

  // Deduplicate identical (code, line) entries
  const seen = new Set();
  return findings.filter(f => {
    const k = `${f.code}:${f.file}:${f.line}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function collectFiles(targets) {
  const files = [];
  const walk = (p) => {
    if (!existsSync(p)) return;
    const st = statSync(p);
    if (st.isFile()) {
      if (EXTS.has(extname(p).toLowerCase())) files.push(p);
      return;
    }
    if (!st.isDirectory()) return;
    for (const entry of readdirSync(p, {withFileTypes: true})) {
      if (entry.name.startsWith('.') && entry.name !== '.seenry') continue;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(join(p, entry.name));
      } else if (entry.isFile() && EXTS.has(extname(entry.name).toLowerCase())) {
        files.push(join(p, entry.name));
      }
    }
  };
  for (const t of targets) walk(resolve(t));
  return [...new Set(files)];
}

export function detectPaths(targets, opts = {}) {
  const t0 = Date.now();
  const files = collectFiles(targets.length ? targets : ['.']);
  const findings = [];
  for (const file of files) {
    try {
      const content = readFileSync(file, 'utf8');
      if (content.length > 512 * 1024) continue;
      const rel = relative(process.cwd(), file) || file;
      findings.push(...scanSource(content, rel, opts));
    } catch {}
  }
  const blockers = findings.filter(f => f.severity === 'high');
  const warnings = findings.filter(f => f.severity !== 'high');
  const codes = [...new Set(findings.map(f => f.code))].sort();
  return {
    scanned: files.length,
    ms: Date.now() - t0,
    blockers: blockers.length,
    warnings: warnings.length,
    codes,
    findings,
  };
}

const real = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };
const isMain = process.argv[1] && real(fileURLToPath(import.meta.url)) === real(process.argv[1]);
if (isMain) {
  const args = process.argv.slice(2);
  const flag = (n, d = '') => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
  const valued = new Set(['--archetype', '--richness']);
  const targets = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  const result = detectPaths(targets, {
    archetype: flag('archetype', ''),
    richness: Number(flag('richness', '0')) || 0,
  });
  if (args.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`seenry detect: scanned ${result.scanned} file(s) in ${result.ms}ms — ${result.blockers} blocker(s), ${result.warnings} warning(s)`);
    for (const f of result.findings) {
      const tag = f.severity === 'high' ? 'BLOCK' : 'WARN ';
      console.log(`  ${tag} [${f.code}] ${f.file}:${f.line} — ${f.message}${f.fix ? ` → ${f.fix}` : ''}`);
    }
    if (!result.findings.length) console.log('  Clean: zero anti-slop tells found.');
  }
  if (!args.includes('--warn-only') && result.blockers > 0) process.exit(2);
}
