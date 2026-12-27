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
import {resolve, join, dirname, extname, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {withoutKit, withoutPayloads} from './kit_lines.mjs';

const EXTS = new Set(['.html', '.htm', '.css', '.scss', '.jsx', '.tsx', '.js', '.mjs', '.ts', '.astro', '.vue', '.svelte']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.astro', 'coverage', '.seenry', '__pycache__']);

export const DEFAULT_BLUE_HEX = ['#3b82f6', '#2563eb', '#2b62e3', '#6366f1', '#4f46e5', '#1d4ed8'];

export const ICONIC_SURFACE_ARCHETYPES = new Set(['landing', 'marketing', 'studio', 'ecommerce', 'vsl']);

export const AI_BUZZWORD_RE = /\b(elevate(?:s|d|ing)?|seamless(?:ly)?|supercharge(?:s|d|ing)?|unlock(?:s|ed|ing)?|next[- ]gen(?:eration)?|all[- ]in[- ]one|crafted for modern teams|built for modern teams|streamline your workflow|revolutioniz(?:e|es|ed|ing)|delve into)\b/i;

export const AI_SLOP_BRAND_NAME_RE = /\b(?:(?:Nova|Apex|Aura|Lumina|Nexus|Zenith|Veloce|Aero|Sky|Pulse|Spark|Sync|Cloud|Sphere|Quantum|Hyper|Omni|Synergy|Stratos|Lumen)(?:Air|Jet|Fly|Aero|Flight|Wings|Flow|Sync|Pulse|Spark|Cloud|Sphere|Craft|Pro|AI|IQ|Ops|Hub|Labs?|Care|Dental|Smile|Med|Health|Fit|Homes|Realty|Estate|Legal|Law|Lex|Pay|Fin|Tech|Scale|Stack|Mind|Core|Wave|Grid|Forge|Works)|(?:Vanguard|Apex|Nova|Zenith|Lumina|Aura)\s+(?:Law|Legal|Air|Aviation|Dental|Health|Fitness|Realty|Homes)|SmileCare|BrightDental|ClearSmile|PearlDental|LuxHomes|PrimeRealty|DreamHomes|EliteFitness|FitPro|PeakFit|ApexLaw|JusticePro|SkyJet|AeroFlow|NimbusAir|StratoJet|VeloceJet|NovaHealth|AuraWellness|LuminaSkin|GlowCraft|CraftFlow|TasteFlow|BrewSync|CoffeePulse|BeanFlow)\b/g;

export const VSL_SCAM_RE = /\b(only \d+ spots? left|offer expires in \d+:\d+|countdown\s+timer|(?:offer|deal|sale|bonus|promo|discount|flash|urgency|scarcity)\s+countdown|spots? left|ends in\s+\d|expires in\s+\d|don'?t miss out|act now before|wait!\s*don'?t leave|\$[0-9,]+\s*value\s*[—–-]\s*(?:yours\s*)?free|limited time only!|secret hack|instant millions|just bought \d+ (?:sec|min)|only \d+ left in stock|\d+ people (?:are )?viewing)\b/i;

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
const SIDE_STRIPE_CSS_RE = /border-(?:left|right)\s*:\s*([2-9](?:\.\d+)?)px\s+solid\s+([^;{}]+)/gi;
const SIDE_STRIPE_TW_RE = /\bborder-[lr]-(?:2|4|8)\b/g;
const QUOTE_OR_RULING_SEL_RE = /\b(?:blockquote|quote|pullquote|pull-quote|ruling|citation|excerpt)\b/i;
const ACTIVE_STRIPE_SEL_RE = /:(?:focus|hover|active|checked)|aria-(?:selected|current|pressed)|\.(?:active|selected|current|is-active|is-selected|is-current)\b/i;
const TRANSPARENT_COLOR_RE = /^(?:transparent|none|rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0(?:\.0+)?\s*\))(?:\s*!important)?$/i;
const SLIDER_THUMB_SEL_RE = /(?:scrubber|slider|range)[-_]?thumb|::-(?:webkit-slider|moz-range|ms)-thumb/i;
const UNDERLINE_CTA_RULE_RE = /(?:\bbutton\b|\.btn\b|\.cta\b|\bh[1-4]\b|\bnav\s+a\b|\.tab\b)[^{:]*\{[^}]*(?:text-decoration(?:-line)?\s*:\s*underline|border-bottom\s*:\s*[1-3](?:\.\d+)?px\s+solid)/gi;
const ITALIC_ACCENT_HEADING_RE = /<h[12]\b[^>]*>[^<]*(?:<(?:em|i)\b[^>]*>[^<]{1,40}<\/(?:em|i)>|<span[^>]*class(?:Name)?=["'][^"']*italic[^"']*["'][^>]*>[^<]{1,40}<\/span>)[^<]*<\/h[12]>/gi;
const INSTRUMENT_ITALIC_CSS_RE = /(?:h1|h2|\.hero|\.display)[^{]*\{[^}]*(?:Instrument\s*Serif[^}]*font-style\s*:\s*italic|font-style\s*:\s*italic[^}]*Instrument\s*Serif)/gi;

const STUDIO_ARCHETYPE_DEFAULTS = {
  vsl: {maxShadows: 2, maxBadges: 3},
  dashboard: {maxShadows: 2, maxBadges: 8},
  crm: {maxShadows: 2, maxBadges: 10},
  landing: {maxShadows: 2, maxBadges: 4},
  marketing: {maxShadows: 2, maxBadges: 4},
  pricing: {maxShadows: 2, maxBadges: 4},
  ecommerce: {maxShadows: 4, maxBadges: 5},
  studio: {maxShadows: 0, maxBadges: 2},
  docs: {maxShadows: 2, maxBadges: 6},
  'mobile-app': {maxShadows: 3, maxBadges: 5},
};

export const WARM_STONE_HEX_RE = /#(?:f5f4f0|f3f2ee|f4f3ed|f6f5f1|f5f3ee)\b/i;
export const VERMILION_HEX_RE = /#(?:e8491d|e5533d|ff2f00|e2452a|c74025|e04018)\b/i;
export const TIER4_TELEMETRY_PROSE_RE = /\b(LAT\s*\d{1,2}\.\d|LON\s*\d{1,3}\.\d|EPOCH\s*[\d./-]+|VERNIER|OSCILLOSCOPE|TELEMETRY\s+CORRIDOR|DATUM\s*\/\/|SPEC\s*\/\/\s*\d+|CALIBRATION\s+INDEX|SIGNAL\s+FLOOR|INSTRUMENT\s+NO\.\s*\d+|REV\.\s*\d+(?:\.\d+)?\s*\/\/|PLATE\s*0\d|TYPESET\s+IN\s+[A-Z]|SET\s+IN\s+(?:NEWSREADER|INSTRUMENT|GEIST|SWITZER|INTER|IBM\s+PLEX)|MONOGRAPH\s+REV\.)\b/gi;

// `(?<![^{}])` starts each try at the beginning of a selector. Without it a long run with no braces is tried from every character.
const HEAVY_WEIGHT_CSS_RE = /(?<![^{}])([^{}]+)\{([^{}]*font-weight\s*:\s*(?:800|900|black|extrabold)\b[^{}]*)\}/gi;
const HEAVY_UI_SELECTOR_RE = /(?:^|[\s,>~+])(?:body|p|td|th|tr|li|button|\.btn|\.cta|nav\s+a|label|input|select|textarea)\b/i;
const HEAVY_TW_UI_RE = /<(?:td|th|p|label|li)\b[^>]*class(?:Name)?\s*=\s*["'][^"']*\bfont-(?:extrabold|black)\b[^"']*["']/gi;
const HARSH_THICK_BORDER_RE = /(?<![^{}])([^{}]+)\{([^{}]*\bborder\s*:\s*(?:2(?:\.\d+)?|[3-9](?:\.\d+)?)px\s+solid\b[^{}]*)\}/gi;
const HARSH_BORDER_TW_RE = /\bborder-(?:4|8)\b/g;
const HARSH_OPAQUE_BORDER_COLOR_RE = /\bborder(?:-(?:top|right|bottom|left|color))?\s*:\s*(?:(?:[2-9](?:\.\d+)?|1\.[5-9])px\s+solid\s+)?(#(?:000|000000|141517|111|111111)\b)/gi;
const HARSH_TW_BORDER_COLOR_RE = /\bborder-(?:black|slate-900|zinc-900|gray-900|neutral-900)\b/g;
const ACTIVE_OR_CONTROL_SEL_RE = /:(?:focus|hover|active|checked)|aria-selected|aria-pressed|aria-current|\.(?:active|selected|current|swatch|tab|btn|button|input|focus)\b/i;
const FLOATING_OVERLAY_SEL_RE = /dialog|\[role\s*=\s*["']?(?:dialog|menu|listbox|tooltip)["']?\]|\[data-(?:floating|popover)\]|\.(?:modal|popover|dropdown|tooltip|drawer|toast|menu|stage|product-stage|app-window|buy-box|player|video-stage|frame|preview)\b/i;
const WARM_BEIGE_PAPER_RE = /#(?:f2f0eb|f3f0ea|f3f1ec|f4f1ea|f4f2ec|f5f2eb|f5f3ee|f6f4ef|f6f5f1|f7f5f0|f7f6f2|f8f6f1|f8f7f3|f8f8f6|f9f7f3|faf8f4|fbf9f5|ede8dd|ece8df|ebe6dc)\b/i;
const CHARCOAL_MONOCHROME_ACCENT_RE = /--(?:accent|primary|brand|cta)[^:]*:\s*#(?:09090b|0a0a0a|0d0d0d|0f1012|111|111111|111113|121212|141414|141413|161614|171717|18181b|1a1a1a|1c1c1c|1f1f1f|222|222222|262626|27272a|2c2c2c|333|333333)\b/i;
const SERIF_DISPLAY_RE = /(?:Newsreader|Instrument\s*Serif|Fraunces|EB\s*Garamond|Source\s*Serif\s*4|Libre\s*Baskerville|Playfair|Cormorant|Hedvig\s*Letters)/i;
const MONO_META_RE = /(?:Geist\s*Mono|IBM\s*Plex\s*Mono|JetBrains\s*Mono|Berkeley\s*Mono|Commit\s*Mono|SF\s*Mono|Fira\s*Code|ui-monospace)/i;
const CSS_RULE_BLOCK_RE = /(?<![^{}])([^{}]+)\{([^{}]+)\}/g;
const CLINICAL_ELEVATED_RE = /\belevated\s+(?:uric\s+acid|cortisol|glucose|insulin|inflammation|blood\s+pressure|cholesterol|triglycerides|homocysteine|ferritin|(?:hs-)?crp|apob|ldl|a1c|hba1c|lipids?|enzymes?|biomarkers?|markers?|tsh|creatinine|bilirubin|heart\s+rate|levels?|risk)\b/gi;
const SCROLL_UNDER_SEL_RE = /\b(?:header|nav|topbar|toolbar|site-head|bar|dock|tab-?bar|masthead)\b|backdrop|scrim|overlay/i;
const IOS_LIQUID_GLASS_SEL_RE = /(?:tab-?bar|tabbar|bottom-?nav|bottom-?tab|dock|capsule|sheet|drawer|modal|nav|header|toolbar|pill|strip|overlay|floating|glass-?bar|liquid)/i;

const hexToOklch = (hex) => {
  const h = String(hex || '').replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const R = lin(parseInt(full.slice(0, 2), 16));
  const G = lin(parseInt(full.slice(2, 4), 16));
  const B = lin(parseInt(full.slice(4, 6), 16));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const Bk = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return {L, C: Math.hypot(A, Bk), H: (Math.atan2(Bk, A) * 180 / Math.PI + 360) % 360};
};

// Deep dark pigments (e.g. Deep Juniper #18352D L=0.30 C=0.038, Lacquered Forest #1C3429 L=0.30 C=0.036)
// naturally sit at lower OKLCH chroma than mid-tone accents while pure charcoals sit at C < 0.010.
const isMonochromeOklch = (L, C) => (L < 0.36 ? C < 0.020 : C < 0.045);

const splitTopLevelComma = (str) => {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(str.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(str.slice(start).trim());
  return parts;
};

const extractBalancedFnArgs = (val, fnName) => {
  const re = new RegExp(`\\b${fnName}\\s*\\(`, 'i');
  const m = re.exec(val);
  if (!m) return null;
  let depth = 1;
  const bodyStart = m.index + m[0].length;
  for (let i = bodyStart; i < val.length; i++) {
    if (val[i] === '(') depth++;
    else if (val[i] === ')') {
      depth--;
      if (depth === 0) return val.slice(bodyStart, i);
    }
  }
  return null;
};

const parseDesktopFontSizePx = (rawVal) => {
  const val = String(rawVal || '').trim();
  if (!val) return NaN;
  const clampInner = extractBalancedFnArgs(val, 'clamp');
  if (clampInner !== null) {
    const args = splitTopLevelComma(clampInner);
    if (args.length >= 3) return parseDesktopFontSizePx(args[2]);
    return NaN;
  }
  const minInner = extractBalancedFnArgs(val, 'min');
  if (minInner !== null) {
    const nums = splitTopLevelComma(minInner).map(parseDesktopFontSizePx).filter(Number.isFinite);
    return nums.length ? Math.min(...nums) : NaN;
  }
  const maxInner = extractBalancedFnArgs(val, 'max');
  if (maxInner !== null) {
    const nums = splitTopLevelComma(maxInner).map(parseDesktopFontSizePx).filter(Number.isFinite);
    return nums.length ? Math.max(...nums) : NaN;
  }
  const plainM = val.match(/^([\d.]+)(px|rem|em)$/i);
  if (!plainM) return NaN;
  const unit = plainM[2].toLowerCase();
  return unit === 'px' ? parseFloat(plainM[1]) : parseFloat(plainM[1]) * 16;
};

const maskMobileMediaBlocks = (source) => {
  const masked = source.replace(/\/\*[\s\S]*?\*\//g, s => s.replace(/[^\n]/g, ' '));
  const chars = [...masked];
  const mediaRe = /@media\b([^{;]+)\{/gi;
  let m;
  while ((m = mediaRe.exec(masked))) {
    const cond = m[1] || '';
    const maxM = cond.match(/(?:max-width\s*:\s*|width\s*<=?\s*)([\d.]+)(px|rem|em)/i);
    if (!maxM) continue;
    const maxPx = maxM[2].toLowerCase() === 'px' ? parseFloat(maxM[1]) : parseFloat(maxM[1]) * 16;
    if (!(maxPx < 1024)) continue;
    const openIdx = m.index + m[0].length - 1;
    let depth = 1;
    let endIdx = openIdx + 1;
    while (endIdx < masked.length && depth > 0) {
      if (masked[endIdx] === '{') depth++;
      else if (masked[endIdx] === '}') depth--;
      endIdx++;
    }
    for (let i = m.index; i < endIdx; i++) {
      if (chars[i] !== '\n') chars[i] = ' ';
    }
  }
  return chars.join('');
};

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

const isSmallCircularRule = (body, fullSource = '') => {
  let isRound = /border-radius\s*:\s*(?:50%|9999?px)(?=[\s;!}]|$)/i.test(body);
  if (!isRound) {
    const varM = body.match(/border-radius\s*:\s*var\(\s*(--[a-z0-9_-]+)/i);
    if (varM) {
      const token = varM[1];
      if (/(?:dot|round|circle|full|pill)/i.test(token)) {
        isRound = true;
      } else if (fullSource) {
        const defRe = new RegExp(`${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*(50%|9999?px)\\b`, 'i');
        if (defRe.test(fullSource)) isRound = true;
      }
    }
  }
  if (!isRound) return false;
  // Logical names and one level of token count too: a ring around overlapping faces is often sized `var(--space-6)`.
  // A token defined in another file cannot be read here, so a round element sized by one is taken as small.
  const side = names => {
    const m = body.match(new RegExp(`(?:^|[;{\\s])(?:${names})\\s*:\\s*(?:([\\d.]+)px|var\\(\\s*(--[a-z0-9_-]+))`, 'i'));
    if (m?.[1]) return parseFloat(m[1]);
    const def = m?.[2] && fullSource.match(new RegExp(`${m[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*([\\d.]+)(px|rem)\\b`, 'i'));
    return def ? parseFloat(def[1]) * (def[2].toLowerCase() === 'rem' ? 16 : 1) : m ? 0 : NaN;
  };
  const w = side('width|inline-size'), h = side('height|block-size');
  if (Number.isFinite(w) && Number.isFinite(h)) return w <= 48 && h <= 48;
  if (Number.isFinite(w)) return w <= 48;
  if (Number.isFinite(h)) return h <= 48;
  return false;
};

const selectorAt = (src, idx) => {
  const brace = src.lastIndexOf('{', idx);
  if (brace < 0) return '';
  const prevClose = src.lastIndexOf('}', idx);
  if (prevClose > brace) return '';
  const prevDelim = Math.max(src.lastIndexOf('}', brace), src.lastIndexOf(';', brace), src.lastIndexOf('{', brace - 1));
  return src.slice(prevDelim + 1, brace).trim();
};

const isMuddyOrHeavyShadow = (value) => {
  const v = String(value || '').trim();
  if (/^none$/i.test(v) || isArchitecturalHairlineShadow(v)) return false;
  if (/^var\([^)]+\)$/i.test(v)) return false;
  const layers = v.split(/,(?![^(]*\))/);
  for (const raw of layers) {
    const l = raw.trim();
    if (!l || /\binset\b/i.test(l) || /^none$/i.test(l)) continue;
    const rgbaM = l.match(/rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/i);
    const alpha = rgbaM ? parseFloat(rgbaM[4]) : (/rgb\(|#[0-9a-f]{3,8}\b/i.test(l) ? 1 : 0);
    const cleaned = l.replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi, ' ').trim();
    const nums = (cleaned.match(/(?:^|\s)(-?[\d.]+(?:px|rem|em)?)(?=\s|$)/g) || []).map((tok) => parseFloat(tok.trim()));
    const blur = nums.length >= 3 ? nums[2] : 0;
    const spread = nums.length >= 4 ? nums[3] : 0;
    if (blur >= 24 && alpha >= 0.16) return true;
    if (spread >= 2 && rgbaM && alpha >= 0.16) {
      const r = Number(rgbaM[1]), g = Number(rgbaM[2]), b = Number(rgbaM[3]);
      if (Math.max(r, g, b) - Math.min(r, g, b) >= 60) return true;
    }
  }
  return false;
};

const maxOuterShadowBlurAndAlpha = (value) => {
  const layers = String(value || '').split(/,(?![^(]*\))/);
  let maxBlur = 0;
  let maxAlpha = 0;
  let neonGlow = false;
  for (const raw of layers) {
    const l = raw.trim();
    if (!l || /\binset\b/i.test(l) || /^none$/i.test(l)) continue;
    const rgbaM = l.match(/rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/i);
    const alpha = rgbaM ? parseFloat(rgbaM[4]) : 1;
    const cleaned = l.replace(/(?:rgba?|oklch|oklab|lab|lch|hsla?|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi, ' ').trim();
    const nums = (cleaned.match(/(?:^|\s)(-?[\d.]+(?:px|rem|em)?)(?=\s|$)/g) || []).map((tok) => parseFloat(tok.trim()));
    const blur = nums.length >= 3 ? nums[2] : 0;
    if (rgbaM && blur >= 12 && alpha >= 0.25) {
      const r = Number(rgbaM[1]), g = Number(rgbaM[2]), b = Number(rgbaM[3]);
      if (Math.max(r, g, b) - Math.min(r, g, b) >= 80) neonGlow = true;
    }
    if (blur > maxBlur) { maxBlur = blur; maxAlpha = alpha; }
  }
  return {maxBlur, maxAlpha, neonGlow};
};

// Blanked, not removed, so a finding still points at the right line.
const blank = s => s.replace(/[^\n]/g, ' ');
const stripCommentsAndCode = (source, ext) => {
  let clean = source;
  if (ext === '.html' || ext === '.htm' || ext === '.astro' || ext === '.vue' || ext === '.svelte') {
    clean = clean.replace(/<!--[\s\S]*?-->/g, blank);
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

const extractHtmlProseCopy = (source, ext) => {
  if (['.html', '.htm', '.astro', '.vue', '.svelte'].includes(ext)) {
    return extractVisibleCopy(source, ext);
  }
  if (ext === '.jsx' || ext === '.tsx') {
    const clean = source
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/^\s*\/\/.*$/gm, ' ')
      .replace(/<(?:code|pre|script|style)\b[^>]*>[\s\S]*?<\/(?:code|pre|script|style)>/gi, ' ');
    const chunks = [];
    for (const m of clean.matchAll(/>([^<>{}]+)</g)) {
      const t = m[1].replace(/\s+/g, ' ').trim();
      if (t) chunks.push(t);
    }
    return chunks.join(' ');
  }
  return '';
};

// A rule match starts right after the previous brace, which is often on the line above.
const ruleAt = m => m.index + m[1].trimEnd().lastIndexOf('\n') + 1;
const lineOf = (source, index) => source.slice(0, Math.max(0, index)).split('\n').length;

/** Scan one file's text deterministically and return structured findings. */
export function scanSource(content, filePath = 'inline.html', {archetype = '', richness = 0, lineage = '', projectHasReducedMotion = false} = {}) {
  const ext = extname(filePath).toLowerCase() || '.html';
  // The shipped parts have their own tests. Only lines written or edited for this page are checked.
  const raw = stripCommentsAndCode(withoutKit(withoutPayloads(String(content || ''))), ext);
  const archAttr = raw.match(/data-seenry-archetype\s*=\s*["']([a-z-]+)["']/i)?.[1]?.toLowerCase() || '';
  const richAttr = Number(raw.match(/data-seenry-richness\s*=\s*["']([1-5])["']/i)?.[1] || 0);
  const linAttr = raw.match(/data-seenry-lineage\s*=\s*["']([a-z-]+)["']/i)?.[1]?.toLowerCase() || '';
  const effArch = (archetype || archAttr || 'landing').toLowerCase();
  const effLineage = (lineage || linAttr || '').toLowerCase();
  const effRich = richness || richAttr || (effArch === 'ecommerce' || effArch === 'marketing' ? 4 : effArch === 'dashboard' || effArch === 'docs' ? 2 : 3);
  const policy = STUDIO_ARCHETYPE_DEFAULTS[effArch] || STUDIO_ARCHETYPE_DEFAULTS.landing;
  const maxShadows = effRich >= 4 ? Math.max(policy.maxShadows, 4) : effRich <= 2 ? 0 : policy.maxShadows;
  const hasMonoscale = /data-seenry-monoscale/i.test(raw);
  const isQuietMonographSource = /data-bezier-wordmark|data-timezone-dock|data-craft-toy\s*=\s*["'](?:bezier-wordmark-inspector|live-timezone-dock)["']|data-concept\s*=\s*["']quiet-monograph(?:-column)?["']/i.test(raw);
  const isHorizontalReelSource = /data-horizontal-reel|data-craft-toy\s*=\s*["']horizontal-exhibition-strip["']|data-concept\s*=\s*["']horizontal-(?:gallery-)?reel["']/i.test(raw);
  // A page with its own navigation rail beside the main area is a tool, whatever the caller forgot to say.
  const looksLikeApp = !archetype && !archAttr && /<main\b/i.test(raw) && /<(?:aside|nav|div)\b[^>]*class(?:Name)?\s*=\s*["'][^"']*\b(?:rail|side-?bar|app-nav|side-?nav)\b/i.test(raw);
  const isDashboard = effArch === 'dashboard' || effArch === 'crm' || looksLikeApp || /data-seenry-surface\s*=\s*["']app["']/i.test(raw);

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

  // 3. AI buzzword copy (strictly visible HTML/JSX prose — never JS object keys like `elevated:` in .js files or clinical biomarker phrases)
  const copy = extractVisibleCopy(raw, ext);
  const proseCopy = extractHtmlProseCopy(raw, ext);
  const proseWithoutClinical = proseCopy ? proseCopy.replace(CLINICAL_ELEVATED_RE, ' ') : '';
  const buzzHit = proseWithoutClinical ? proseWithoutClinical.match(AI_BUZZWORD_RE) : null;
  if (buzzHit) {
    push('AI_BUZZWORD_COPY', 'high', `AI buzzword copy detected: "${buzzHit[0]}".`, raw.toLowerCase().indexOf(buzzHit[0].toLowerCase()), 'Replace vague hype with concrete audience, mechanism, and measurable proof.');
  }

  // 4. VSL scam / fake scarcity & countdown timers (allow live transit/boarding ETAs on mobile-app)
  const scamHit = copy.match(VSL_SCAM_RE);
  if (scamHit && (effArch === 'vsl' || effArch === 'ecommerce' || effArch === 'pricing' || /countdown\s+timer|ends in|expires in|spots? left|value\s*[—–-]\s*(?:yours\s*)?free/i.test(scamHit[0]))) {
    push('VSL_SCAM_SLOP', 'high', `Scammy scarcity / fake-urgency pattern detected: "${scamHit[0]}".`, raw.toLowerCase().indexOf(scamHit[0].toLowerCase()), 'Use honest deliverables, verifiable proof, and a plain-spoken risk-reversal guarantee.');
  }
  for (const m of raw.matchAll(FAKE_TIMER_DOM_RE)) {
    const isCountdownOnly = /countdown/i.test(m[0]) && !/urgency-timer|scarcity-bar|fake-toast|exit-intent|live-buyer/i.test(m[0]);
    if (effArch === 'mobile-app' && isCountdownOnly) continue;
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

  // 6. Frosted glassmorphism spam (allows authentic iOS 26 Liquid Glass floating controls on mobile-app)
  const isMobileLiquidGlass = effArch === 'mobile-app' || effLineage === 'tactile-native-mobile';
  const glassCssHits = [...raw.matchAll(GLASS_CSS_RE)].filter((m) => {
    const sel = selectorAt(raw, m.index);
    // Blur under a bar that content scrolls beneath, or under a scrim, does a job. Blur on a card is decoration.
    if (sel && SCROLL_UNDER_SEL_RE.test(sel) && !/card|panel|tile/i.test(sel)) return false;
    return !(isMobileLiquidGlass && sel && IOS_LIQUID_GLASS_SEL_RE.test(sel));
  });
  const glassTwHits = [...raw.matchAll(GLASS_CLASS_RE)].filter((m) => {
    if (!isMobileLiquidGlass) return true;
    const around = raw.slice(Math.max(0, m.index - 120), m.index + m[0].length + 60);
    return !IOS_LIQUID_GLASS_SEL_RE.test(around);
  });
  const glassHits = [...glassCssHits, ...glassTwHits];
  if (glassHits.length >= 2 && effRich < 5) {
    push('AI_GLASSMORPHISM_SPAM', 'high', `${glassHits.length} frosted glassmorphism blur declarations detected.`, glassHits[0].index, 'Use crisp matte opaque surfaces and 1px hairlines instead of blurred glass cards.');
  }

  // 7. Nested card shadows / excessive drop-shadow count (v5.0: only muddy/heavy shadows, NOT refined micro-elevation)
  const realShadows = [...raw.matchAll(SHADOW_DECL_RE)].filter(m => isMuddyOrHeavyShadow(m[1]));
  if (realShadows.length > maxShadows && (effArch === 'studio' ? realShadows.length >= 2 : realShadows.length >= maxShadows + 2)) {
    push('AI_CARD_SHADOW_SPAM', effArch === 'studio' || realShadows.length >= 4 ? 'high' : 'warn', `${realShadows.length} muddy/heavy drop-shadow declarations exceed the ${maxShadows} ceiling for ${effArch} (R${effRich}).`, realShadows[0].index, 'Separate groups with negative space, paper tone steps, and 1px hairlines.');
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
      const hasDistinctFont = /(?:Schibsted\s*Grotesk|Geist(?:\s*Mono)?|Archivo|Bricolage\s*Grotesque|DM\s*Sans|Plus\s*Jakarta\s*Sans|Source\s*Serif\s*4|Libre\s*Baskerville|Hedvig|Instrument\s*Serif|Instrument\s*Sans|Funnel\s*Display|EB\s*Garamond|Newsreader|Fraunces|Switzer|General\s*Sans|Satoshi|Figtree|Open\s*Runde|Mona\s*Sans|Hubot\s*Sans|Onest|Manrope|S[oö]hne|Suisse|Georgia|Playfair|Cormorant|Hanken)/i.test(raw);
      if (hasGeneric && !hasTightTracking && !hasDistinctFont) {
        push('AI_GENERIC_FONT_DEFAULT', 'high', 'Inter or a system face at its default spacing on a large heading.', interHeading.index, 'Load the real font file and tighten large sizes (-0.025em to -0.045em). One well-set family is enough; seenry-identity can suggest another face.');
      }
    } else if (/class(?:Name)?\s*=\s*["'][^"']*\bfont-sans\b[^"']*["']/i.test(raw) && !/(?:font-serif|font-display|Schibsted|Geist|Archivo|Bricolage|DM\s*Sans|Plus\s*Jakarta|Source\s*Serif|Libre\s*Baskerville|Instrument|Hedvig|Funnel|Newsreader|EB\s*Garamond|Fraunces|Switzer|General\s*Sans|Hanken)/i.test(raw)) {
      const bodyOnlyInter = /\b(?:Inter|Roboto)\b/.test(raw);
      if (bodyOnlyInter) {
        push('AI_GENERIC_FONT_DEFAULT', 'warn', 'Inter or Roboto named with no sign that it was tuned.', 0, 'Load the font file, tighten large sizes and keep one short scale. A second family is not the fix.');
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
  const hasJsxOrCssMotion = /transition\s*:|@keyframes\b|\banimation\s*:\s*(?!none\b)|\btransition-(?:opacity|transform|colors|shadow|all)\b|\banimate-(?:spin|ping|pulse|bounce)\b|\btransitionDuration\b|\bframer-motion\b/i.test(raw);
  const fileHandlesReducedMotion = /prefers-reduced-motion|useReducedMotion|motion-reduce:/i.test(String(content || ''));
  if (hasJsxOrCssMotion && !fileHandlesReducedMotion && !projectHasReducedMotion) {
    push('UX_MOTION_CLS_SAFETY', 'warn', 'Motion declared without project-wide prefers-reduced-motion handling.', 0, 'Add a @media (prefers-reduced-motion: reduce) branch in your stylesheet or component.');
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
  const nonHairlineShadows = [...raw.matchAll(SHADOW_DECL_RE)].filter((m) => !isArchitecturalHairlineShadow(m[1]));
  const hasRoundedStructuralRadii = [...raw.matchAll(/(?:border-radius|--[a-z0-9-]*rad(?:ius)?[a-z0-9-]*)\s*:\s*([\d.]+)px\b/gi)]
    .some((m) => { const px = parseFloat(m[1]); return px >= 4 && px <= 48; })
    || /\brounded-(?:md|lg|xl|2xl|3xl)\b/.test(raw);
  const hasRoundedBentoCards = /\b(?:bento-card|bento-tile|plan-card|pricing-card|feature-card)\b/i.test(raw) && (hasRoundedStructuralRadii || nonHairlineShadows.length > 0);
  const isArchitecturalSwissGrid = realShadows.length === 0 && nonHairlineShadows.length === 0 && twShadows.length === 0 && !hasRoundedStructuralRadii && !hasRoundedBentoCards && hrCount <= 2;
  const ruleHighThresh = isArchitecturalSwissGrid ? 48 : 8;
  const ruleWarnThresh = isArchitecturalSwissGrid ? 36 : 5;
  if (!isDashboard && effArch !== 'docs' && !isLedger) {
    if (totalRules >= ruleHighThresh) {
      push('AI_EXCESSIVE_HR_DIVIDERS', 'high', `${totalRules} horizontal divider rules detected (wireframe fatigue; 19/25 real studios use 0 section rules).`, ruleDecls[0]?.index || 0, 'Separate sections with 80–144px whitespace or borderless tonal surface shifts first.');
    } else if (totalRules >= ruleWarnThresh) {
      push('AI_EXCESSIVE_HR_DIVIDERS', 'warn', `${totalRules} horizontal divider rules detected on an expressive surface.`, ruleDecls[0]?.index || 0, 'Ration 1px rules to 0–3 earned seams; use whitespace and tonal steps elsewhere.');
    }
  }

  const underlineHits = [...raw.matchAll(UNDERLINE_CTA_RULE_RE)].filter((m) =>
    !/:hover|:focus/i.test(m[0].split('{')[0])
    && !/text-decoration(?:-style)?\s*:[^;{}]*dotted|border-bottom\s*:[^;{}]*dotted/i.test(m[0])
  );
  if (underlineHits.length) {
    push('AI_DECORATIVE_UNDERLINE', 'high', `Permanent decorative underline/bottom-rule on CTA, button, heading, or nav selector (${underlineHits[0][0].split('{')[0].trim().slice(0, 40)}).`, underlineHits[0].index, 'Remove permanent underlines from buttons, hero secondary CTAs, headings, and nav links; reserve underlines strictly for inline <p> prose links.');
  }

  const cssSideStripes = [...raw.matchAll(SIDE_STRIPE_CSS_RE)].filter((m) => {
    const px = parseFloat(m[1]) || 0;
    const colorVal = (m[2] || '').trim();
    if (TRANSPARENT_COLOR_RE.test(colorVal)) return false;
    const sel = selectorAt(raw, m.index);
    if (sel) {
      if (QUOTE_OR_RULING_SEL_RE.test(sel)) return false;
      if (px <= 2.5 && ACTIVE_STRIPE_SEL_RE.test(sel)) return false;
    } else {
      const beforeTag = raw.slice(Math.max(0, m.index - 160), m.index);
      if (/<blockquote\b/i.test(beforeTag) || QUOTE_OR_RULING_SEL_RE.test(beforeTag)) return false;
    }
    return true;
  });
  const twSideStripes = [...raw.matchAll(SIDE_STRIPE_TW_RE)].filter((m) => {
    const around = raw.slice(Math.max(0, m.index - 80), m.index + m[0].length + 60);
    if (/\bborder-transparent\b/i.test(around)) return false;
    if (/<blockquote\b/i.test(around) || QUOTE_OR_RULING_SEL_RE.test(around)) return false;
    return true;
  });
  const sideStripes = [...cssSideStripes, ...twSideStripes];
  if (sideStripes.length && effArch !== 'docs') {
    push('AI_SIDE_STRIPE_BORDER', 'high', `Thick single-sided accent border stripe detected (${sideStripes[0][0].trim()}).`, sideStripes[0].index, 'Separate callouts with subtle tonal surface shifts or generous indentation instead of thick side stripes.');
  }

  // 15. v5.0 Weight Obesity Check: HEAVY_BOLD_SLOP (allows 400–700 & 600 UI labels/buttons/th; blocks 800–900 on ordinary chrome/body)
  const isBrutalist = /data-seenry-(?:brutalist|poster)/i.test(raw);
  if (!isBrutalist) {
    const cssSource = raw.replace(/@font-face\s*\{[^}]*\}/gi, blank).replace(/\/\*[\s\S]*?\*\//g, blank);
    for (const m of cssSource.matchAll(HEAVY_WEIGHT_CSS_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      if (HEAVY_UI_SELECTOR_RE.test(sel) && !/\.logo|\.wordmark|\[data-wordmark\]/i.test(sel)) {
        push('HEAVY_BOLD_SLOP', 'high', `Weight obesity (800–900) on ordinary UI/body selector "${sel.slice(0, 48)}".`, ruleAt(m), 'Use a calibrated 400–700 scale (400 body/cells, 500–600 UI labels/buttons/th, up to 700 headings/KPIs).');
      }
    }
    for (const m of raw.matchAll(HEAVY_TW_UI_RE)) {
      push('HEAVY_BOLD_SLOP', 'high', `Weight obesity Tailwind utility on body/table element (${m[0].slice(0, 48)}).`, m.index, 'Use font-normal (400) through font-semibold (600) on UI/body chrome.');
    }
  }

  // 16. v5.0 Border Calibration: HARSH_BORDER_SLOP (allows <=0.24α crisp control rims & 1.5–2px active indicators; blocks harsh raw #000 >=2px boxy outlines)
  if (!isBrutalist) {
    const cssSource = raw.replace(/\/\*[\s\S]*?\*\//g, blank);
    for (const m of cssSource.matchAll(HARSH_THICK_BORDER_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      if (ACTIVE_OR_CONTROL_SEL_RE.test(sel) || SLIDER_THUMB_SEL_RE.test(sel) || /::after|::before/i.test(sel)) continue;
      if (isSmallCircularRule(m[2], cssSource)) continue;
      if (/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0?\.(?:0|1|2[0-4]?)\s*\)/i.test(m[2])) continue;
      push('HARSH_BORDER_SLOP', 'high', `Harsh thick border (>=2px solid) on resting element "${sel.slice(0, 48)}".`, ruleAt(m), 'Use 1px crisp control boundaries (<=0.24α) or tonal separation; reserve 1.5–2px for active/selected states.');
    }
    for (const m of raw.matchAll(HARSH_BORDER_TW_RE)) {
      const around = raw.slice(Math.max(0, m.index - 60), m.index + m[0].length + 40);
      if (/focus:|focus-visible:|active:|aria-selected/i.test(around)) continue;
      push('HARSH_BORDER_SLOP', 'high', `Heavy Tailwind border utility "${m[0]}" detected.`, m.index, 'Use 1px control borders or subtle tonal surface steps.');
    }
    for (const m of cssSource.matchAll(CSS_RULE_BLOCK_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      const body = m[2];
      if (ACTIVE_OR_CONTROL_SEL_RE.test(sel) || SLIDER_THUMB_SEL_RE.test(sel) || /::after|::before|@keyframes|@font-face/i.test(sel)) continue;
      if (isSmallCircularRule(body, cssSource)) continue;
      const colorHit = HARSH_OPAQUE_BORDER_COLOR_RE.exec(body);
      HARSH_OPAQUE_BORDER_COLOR_RE.lastIndex = 0;
      if (colorHit && !/border-(?:left|right)\s*:\s*[2-9]px/i.test(colorHit[0])) {
        push('HARSH_BORDER_SLOP', 'high', `Harsh opaque dark border ${colorHit[1]} on resting element "${sel.slice(0, 48)}".`, ruleAt(m), 'Soften resting borders to <=0.24α (or WCAG 1.4.11 control rim) instead of raw opaque #000.');
      }
    }
    const twHarshColors = [...raw.matchAll(HARSH_TW_BORDER_COLOR_RE)].filter((m) => !/focus:|focus-visible:|active:/i.test(raw.slice(Math.max(0, m.index - 24), m.index)));
    if (twHarshColors.length) {
      push('HARSH_BORDER_SLOP', 'high', `Harsh Tailwind opaque border utility (${twHarshColors[0][0]}) detected.`, twHarshColors[0].index, 'Use subtle alpha or neutral-300/slate-300 control boundaries.');
    }
  }

  // 17. v5.0 Elevation Calibration: DROP_SHADOW_SLOP (permits tasteful 0 1px 2px + 0 8px 24–32px rgba(0,0,0,<=0.10); blocks muddy heavy spam or neon glow)
  {
    const cssSource = raw.replace(/\/\*[\s\S]*?\*\//g, blank);
    let muddyShadowCount = 0;
    let firstMuddy = null;
    for (const m of cssSource.matchAll(CSS_RULE_BLOCK_RE)) {
      const sel = m[1].trim().split('\n').pop().trim();
      const body = m[2];
      if (FLOATING_OVERLAY_SEL_RE.test(sel)) continue;
      const shHits = [...body.matchAll(SHADOW_DECL_RE)];
      for (const sh of shHits) {
        if (isArchitecturalHairlineShadow(sh[1])) continue;
        const {maxBlur, maxAlpha, neonGlow} = maxOuterShadowBlurAndAlpha(sh[1]);
        if (neonGlow) {
          push('DROP_SHADOW_SLOP', 'high', `Neon colored glow shadow (blur ${Math.round(maxBlur)}px, α=${maxAlpha.toFixed(2)}) on "${sel.slice(0, 48)}".`, ruleAt(m), 'Use clean neutral ambient elevation (rgba(0,0,0,0.04–0.10)) instead of colored neon glows.');
        } else if ((maxBlur >= 32 && maxAlpha >= 0.16) || (maxBlur >= 20 && maxAlpha >= 0.22)) {
          muddyShadowCount++;
          if (!firstMuddy) firstMuddy = {sel, maxBlur, maxAlpha, idx: ruleAt(m)};
        }
      }
    }
    if (firstMuddy) {
      push('DROP_SHADOW_SLOP', muddyShadowCount >= 2 ? 'high' : 'warn', `Muddy heavy drop shadow (blur ${Math.round(firstMuddy.maxBlur)}px, α=${firstMuddy.maxAlpha.toFixed(2)}) on "${firstMuddy.sel.slice(0, 48)}"${muddyShadowCount > 1 ? ` (${muddyShadowCount} rules)` : ''}.`, firstMuddy.idx, 'Use refined layered elevation (0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.08)) strictly on focal stages and overlays.');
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

  // 19. v5.0 Static AI_BEIGE_SLOP / PALETTE_MONOTONY (2026 warm paper + charcoal + serif + mono convergence;
  //     calibrated in OKLCH so deep dark pigments like #18352D / #1C3429 are recognized as rich color, not charcoal)
  if (!/data-seenry-brand-palette/i.test(raw)) {
    const warmPaperHit = WARM_BEIGE_PAPER_RE.exec(raw);
    const charcoalHit = CHARCOAL_MONOCHROME_ACCENT_RE.exec(raw);
    const serifHit = SERIF_DISPLAY_RE.exec(raw);
    const monoHit = MONO_META_RE.exec(raw);
    const accentHexes = [...raw.matchAll(/--(?:accent|brand|primary|cta)[^:]*:\s*(#[0-9a-f]{3,6})\b/gi)].map(m => m[1]);
    const hasRealBrandHex = accentHexes.some((h) => {
      const lch = hexToOklch(h);
      return lch ? !isMonochromeOklch(lch.L, lch.C) : false;
    });
    const hasOklchAccent = [...raw.matchAll(/--(?:accent|brand|primary|cta)[^:]*:\s*oklch\(\s*([\d.]+)(%?)\s+([\d.]+)/gi)].some((m) => {
      const L = m[2] === '%' ? parseFloat(m[1]) / 100 : parseFloat(m[1]);
      const C = parseFloat(m[3]);
      return Number.isFinite(L) && Number.isFinite(C) && !isMonochromeOklch(L, C);
    });
    const hasAccentHueToken = hasRealBrandHex || hasOklchAccent;
    if (warmPaperHit && (charcoalHit || !hasRealBrandHex) && serifHit && monoHit && !hasAccentHueToken) {
      const sev = effArch === 'studio' ? 'warn' : 'high';
      push('AI_BEIGE_SLOP', sev, `2026 AI Beige/Editorial clone detected (${warmPaperHit[0]} warm paper + monochrome charcoal + ${serifHit[0]} + ${monoHit[0]}).`, warmPaperHit.index, 'Commit to a domain-authentic palette with an intentional brand hue and semantic status tokens instead of warm-paper monochrome serif+mono.');
    }
  }

  // A source scan can miss inherited headers, CSS backgrounds and plain text identities.
  if (['.html', '.htm', '.astro'].includes(ext) && /<(?:header|nav|aside)\b/i.test(raw) && !['studio'].includes(effArch)) {
    const headerMatch = raw.match(/<header\b[^>]*>([\s\S]*?)<\/header>/i);
    const brandRegions = [...raw.matchAll(/<(header|nav|aside)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
    const hasLogoMark = brandRegions.some((bm) => {
      const svgs = [...bm[2].matchAll(/<svg\b[^>]*>([\s\S]*?)<\/svg>/gi)];
      return svgs.some((sm) => {
        const prims = (sm[1].match(/<(?:path|circle|rect|line|polyline|polygon|ellipse)\b/gi) || []).length;
        return prims >= 2;
      });
    });
    const hasColossalWordmarkSvg = [...raw.matchAll(/<svg\b[^>]*data-bezier-wordmark[^>]*>([\s\S]*?)<\/svg>/gi)]
      .some((sm) => (sm[1].match(/<(?:path|circle|rect|line|polyline|polygon|ellipse)\b/gi) || []).length >= 2);
    const markedIdentity = brandRegions.some(([, , region]) =>
      /\bdata-mark\s*=\s*["'][^"']+["']/i.test(region)
      || /<[\w-]+\b[^>]*(?:\bdata-wordmark\b|\bclass=["'][^"']*\b(?:logo|wordmark|brand)\b[^"']*["'])[^>]*>\s*[^<\s]/i.test(region)
      || /<img\b(?=[^>]*\balt=["'][^"']*\S["'])(?=[^>]*\b(?:logo|wordmark|brand)\b)/i.test(region));
    if (!hasLogoMark && !markedIdentity && !hasColossalWordmarkSvg && ['landing', 'marketing', 'vsl', 'dashboard', 'crm', 'ecommerce', 'pricing'].includes(effArch)) {
      push('BRAND_IDENTITY_THIN', 'warn', 'No explicit brand mark detected in the source.', headerMatch?.index || brandRegions[0]?.index || 0, 'Check whether the existing name or mark identifies the product clearly in the render.');
    }
  }

  // 21. v5.0 Static SECTION_RHYTHM_MONOTONY (>=3 repeated identical <section> grid skeletons; skips SPA tab panels and tools, where alike panels help people scan)
  if (!isDashboard && ['.html', '.htm', '.astro'].includes(ext)) {
    const sections = [...raw.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/gi)].filter((sm) => {
      const attrs = sm[1] || '';
      if (/\brole\s*=\s*["']?tabpanel["']?/i.test(attrs)) return false;
      if (/(?:^|\s)hidden(?:\s|=|$)/i.test(attrs)) return false;
      const cls = ((attrs.match(/class=["']([^"']+)["']/i) || [])[1] || '');
      if (/\bview-panel\b/i.test(cls)) return false;
      return true;
    });
    if (sections.length >= 4) {
      const sigCounts = new Map();
      const firstIdx = new Map();
      for (const sm of sections) {
        const cls = ((sm[1].match(/class=["']([^"']+)["']/i) || [])[1] || '').trim().split(/\s+/).filter(Boolean);
        const coreClass = cls.filter(c => !/^(?:is-|js-|bg-|theme-|dark|light|alt|odd|even|band-|sec-\d|section-\d)/i.test(c)).sort().join('.');
        const body = sm[2];
        const hasMedia = /<(?:img|video|canvas)\b/i.test(body) ? 'M' : '-';
        const hasTable = /<table\b/i.test(body) ? 'T' : '-';
        const hasForm = /<form\b/i.test(body) ? 'F' : '-';
        const sig = coreClass ? `${coreClass}|${hasMedia}${hasTable}${hasForm}` : '';
        if (!sig) continue;
        sigCounts.set(sig, (sigCounts.get(sig) || 0) + 1);
        if (!firstIdx.has(sig)) firstIdx.set(sig, sm.index);
      }
      for (const [sig, count] of sigCounts) {
        if (count >= 3) {
          push('SECTION_RHYTHM_MONOTONY', 'high', `${count} <section> blocks repeat the exact same skeleton ("${sig.split('|')[0]}").`, firstIdx.get(sig) || 0, 'Vary layout grammar, column ratio, polarity, and media treatment across sections.');
          break;
        }
      }
    }
  }

  // =========================================================================
  // v6.0 Tier-3 v0 / Tailwind / Tremor Anti-Template Static CI Detectors
  // =========================================================================

  // 22. TIER3_ANNOUNCEMENT_PILL: rounded pill / pulsing-dot badge directly above hero <h1> (even wrapped in <a>/<button>!)
  if (!isDashboard && ['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const h1Pos = raw.search(/<h1\b/i);
    if (h1Pos > 0) {
      const beforeH1 = raw.slice(Math.max(0, h1Pos - 1200), h1Pos);
      const pillAboveH1 = beforeH1.match(/<(a|button|div|span)\b[^>]*class(?:Name)?\s*=\s*["'][^"']*(?:status-pill|release-pill|announce-pill|hero-pill|hero-badge|new-badge|changelog-pill)[^"']*["'][^>]*>/i)
        || beforeH1.match(/class(?:Name)?\s*=\s*["'][^"']*(?:pulse-dot|animate-pulse)[^"']*["']/i);
      if (pillAboveH1 && !/<\/header>\s*$/i.test(beforeH1.slice(0, pillAboveH1.index))) {
        const headerClose = beforeH1.lastIndexOf('</header>');
        if (headerClose < 0 || pillAboveH1.index > headerClose) {
          push('TIER3_ANNOUNCEMENT_PILL', 'high', 'Tier-3 hero announcement pill / pulsing-dot badge detected directly above <h1>.', Math.max(0, h1Pos - 1200) + pillAboveH1.index, 'Delete the pill above H1 or use an inline borderless link on the subhead baseline.');
        }
      }
    }
  }

  // 23. TIER3_FAKE_WINDOW_CHROME: fake macOS traffic-light dots or browser titlebar wrapping a mockup
  {
    const chromeClassHit = raw.match(/class(?:Name)?\s*=\s*["'][^"']*\b(?:chrome-dots|window-dots|traffic-light|macos-dots|browser-dots|titlebar-dots)\b[^"']*["']/i);
    const threeEmptySpans = raw.match(/class(?:Name)?\s*=\s*["'][^"']*\b(?:stage-chrome|titlebar|browser-bar|mockup-bar|window-bar)\b[^"']*["'][\s\S]{0,240}<span[^>]*>\s*<\/span>\s*<span[^>]*>\s*<\/span>\s*<span[^>]*>\s*<\/span>/i);
    const hasMacHexes = /#ff5f56/i.test(raw) && /#ffbd2e/i.test(raw) && /#27c93f/i.test(raw);
    const hit = chromeClassHit || threeEmptySpans || (hasMacHexes ? raw.match(/#ff5f56/i) : null);
    if (hit) {
      push('TIER3_FAKE_WINDOW_CHROME', 'high', 'Tier-3 fake macOS window chrome (••• traffic-light dots / fake browser titlebar) detected.', hit.index || 0, 'Put the working product in a plain frame with its own navigation, or remove the dots.');
    }
  }

  // 24. TIER3_ICON_BOX_BENTO: bento or KPI tiles stamped with icons inside tinted rounded squares or circles
  {
    const iconBoxClassHits = [...raw.matchAll(/class(?:Name)?\s*=\s*["'][^"']*\b(?:bento-icon-wrap|bento-icon|icon-box|icon-wrap|tile-icon|feature-icon|card-icon|kpi-icon|account-icon|mini-row-icon)\b[^"']*["']/gi)];
    const twIconBoxHits = [...raw.matchAll(/class(?:Name)?\s*=\s*["'][^"']*\brounded-(?:md|lg|xl|full)\b[^"']*\bw-(?:7|8|9|10|11|12)\b[^"']*\bbg-[a-z]+-(?:50|100|500\/\d+|600\/\d+)\b[^"']*["']/gi)];
    const totalIconBoxes = iconBoxClassHits.length + twIconBoxHits.length;
    if (totalIconBoxes >= 2) {
      const first = iconBoxClassHits[0] || twIconBoxHits[0];
      // In a tool a tile often names the thing in the row, so it is a question there and a fault on a feature grid.
      push('TIER3_ICON_BOX_BENTO', isDashboard ? 'warn' : 'high', `Repeated icon tiles detected (${totalIconBoxes} occurrences).`, first.index || 0, 'Keep a tile that identifies a company, file type or category. Replace a decorative one with a small working piece of the product, or remove it.');
    }
  }

  // 25. TIER3_SAAS_PRICING_CLONE: "Most popular" ribbon/pill + pricing cards + checkmark bullet walls
  if (['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const hasPricingCard = /\b(?:plan-card|pricing-card|tier-card)\b/i.test(raw);
    const popularBadgeHit = raw.match(/class(?:Name)?\s*=\s*["'][^"']*(?:pill|badge|ribbon|tag)[^"']*["'][^>]*>\s*(?:Most\s+popular|Best\s+value|Recommended)\s*</i);
    const pricingSecMatch = raw.match(/<section\b[^>]*(?:id|class)\s*=\s*["'][^"']*pricing[^"']*["'][^>]*>([\s\S]*?)<\/section>/i);
    const pricingChecks = pricingSecMatch ? (pricingSecMatch[1].match(/data-lucide=["']check["']|lucide-check|[✓✔]/gi) || []).length : 0;
    if ((hasPricingCard && popularBadgeHit) || (hasPricingCard && pricingChecks >= 8)) {
      push('TIER3_SAAS_PRICING_CLONE', 'high', `Tier-3 SaaS pricing clone detected (Most popular badge=${!!popularBadgeHit}, checkmarks=${pricingChecks}).`, popularBadgeHit?.index || pricingSecMatch?.index || 0, 'Replace shadowed/ribbon pricing cards with a flat 1px architectural fee schedule and plain-value quota rows.');
    }
  }

  // 26. TIER3_BADGE_SOUP: >= 3 sibling badges inside one tile/card or >= 10 badge markup occurrences on landing/VSL
  if (['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const tileBadgesBlock = raw.match(/class(?:Name)?\s*=\s*["'][^"']*(?:tile-badges|tag-list|pill-row|badge-group)[^"']*["'][^>]*>([\s\S]{0,600}?)<\/div>/i);
    const siblingBadges = tileBadgesBlock ? (tileBadgesBlock[1].match(/<span\b/gi) || []).length : 0;
    const allBadges = [...raw.matchAll(/class(?:Name)?\s*=\s*["'][^"']*\b(?:badge|status-pill|delta-pill|plan-pill|count-pill|apy-badge)\b[^"']*["']/gi)];
    if (siblingBadges >= 3 || (!isDashboard && allBadges.length >= 10)) {
      push('TIER3_BADGE_SOUP', 'high', `Tier-3 badge/pill soup detected (${siblingBadges >= 3 ? `${siblingBadges} sibling pills in one tile` : `${allBadges.length} pill/badge occurrences`}).`, tileBadgesBlock?.index || allBadges[0]?.index || 0, 'Keep one status per record and write the rest as text.');
    }
  }

  // 27. CARD_SOUP_NESTING: bordered/shadowed card containers nested inside outer cards/stages
  if (['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const nestedOuterRe = /class(?:Name)?\s*=\s*["'][^"']*\b(?:product-stage|bento-card|bento-tile|card|panel)\b[^"']*["'][^>]*>[\s\S]{0,1800}?class(?:Name)?\s*=\s*["'][^"']*\b(?:inner-card|hts-card|mini-row|approval-item|sub-card|kpi-card)\b[^"']*["']/i;
    const nestedHit = raw.match(nestedOuterRe);
    if (nestedHit && !/data-seenry-grid|data-hairline-grid/i.test(raw)) {
      push('CARD_SOUP_NESTING', 'high', 'Tier-3 card-inside-card nesting detected (nestedCardDepth >= 2).', nestedHit.index || 0, 'Keep one inset panel for a part that works on its own. Group the rest with space.');
    }
  }

  // 28. TIMID_DISPLAY_TENSION: desktop marketing H1 max font-size < 56px (< 3.5rem)
  //     Parses the desktop max (3rd arg) of clamp(min, pref, max) and ignores mobile @media (max-width) overrides.
  if (!isDashboard && effArch !== 'docs' && effArch !== 'mobile-app' && !hasMonoscale) {
    const desktopCss = maskMobileMediaBlocks(raw);
    let maxDesktopPx = NaN;
    let maxRuleIdx = 0;
    for (const m of desktopCss.matchAll(/(?:^|[},;>\s])(?:h1|\.hero-title|\.display-title)\s*\{([^{}]+)\}/gi)) {
      const fzM = m[1].match(/font-size\s*:\s*([^;!}]+)/i);
      if (!fzM) continue;
      const px = parseDesktopFontSizePx(fzM[1]);
      if (Number.isFinite(px) && px > 16) {
        if (!Number.isFinite(maxDesktopPx) || px > maxDesktopPx) {
          maxDesktopPx = px;
          maxRuleIdx = m.index || 0;
        }
      }
    }
    // A price list or a product page leads with figures or a photograph, so its headline may stay smaller.
    const floor = ['pricing', 'ecommerce'].includes(effArch) ? 32 : 56;
    if (Number.isFinite(maxDesktopPx) && maxDesktopPx < floor && !isHorizontalReelSource && !(isQuietMonographSource && maxDesktopPx <= 24)) {
      push('TIMID_DISPLAY_TENSION', maxDesktopPx < Math.min(floor, 40) ? 'high' : 'warn', `The desktop headline reaches ${Math.round(maxDesktopPx)}px, close to the text around it.`, maxRuleIdx, `Most finished pages of this kind use ${floor}px or more, regular or medium, tracked tight. Keep it smaller only when the picture or the product carries the first screen.`);
    }
  }

  // 29. RADIUS_SPRAWL: > 4 distinct structural border-radius px values (1..48px, excluding 0, 50%, 999px)
  {
    const structuralRadii = new Set();
    let firstRadIdx = 0;
    for (const rm of raw.matchAll(/border-radius\s*:\s*([\d.]+)px\b/gi)) {
      const px = Math.round(parseFloat(rm[1]));
      if (px >= 1 && px <= 48) {
        if (!structuralRadii.size) firstRadIdx = rm.index || 0;
        structuralRadii.add(px);
      }
    }
    if (structuralRadii.size > 4) {
      push('RADIUS_SPRAWL', structuralRadii.size > 6 ? 'high' : 'warn', `${structuralRadii.size} typed corner sizes: ${[...structuralRadii].sort((a, b) => a - b).join('px, ')}px.`, firstRadIdx, 'Name three or four as tokens and use those. Nested corners share a centre: the outer radius is the inner one plus the gap.');
    }
  }

  // 30. CHUNKY_BI_CHART: boilerplate ECharts/Chart.js fat rounded bars (>=14px) or thick donut charts
  if (['.js', '.mjs', '.ts', '.jsx', '.tsx', '.html', '.htm'].includes(ext)) {
    const chunkyBarHit = raw.match(/\b(?:barWidth|barMaxWidth)\s*:\s*(?:1[4-9]|[2-9]\d|\d{3,})\b/);
    const donutHit = raw.match(/type\s*:\s*['"]pie['"][\s\S]{0,240}radius\s*:\s*\[\s*['"]\d+%['"]\s*,\s*['"]\d+%['"]\s*\]/i);
    if (chunkyBarHit || donutHit) {
      // Wide bars are fine when somebody designed them; the config alone cannot tell, so only the donut blocks.
      push('CHUNKY_BI_CHART', donutHit ? 'high' : 'warn', `Chart library defaults detected (${donutHit ? 'multi-hue pie/donut' : chunkyBarHit[0]}).`, (donutHit || chunkyBarHit).index || 0, 'Style the chart for its question: a scale and units, one series that matters, the rest quiet, and a value at every point.');
    }
  }

  // 31. LLM_PERSONA_CLICHE: recycled cross-project AI & Tier-4 DACH industrial persona/startup names
  if (copy) {
    const personaRe = /\b(Maya Chen|David Okafor|Elena Vance|Marcus Vance|Sarah Jenkins|Alex Rivera|Acme Corp(?:oration)?|Kitepay|Vektor|NordicLine|Atlas Hardware|Hendrik Vermeer|Lukas Brenner|Martin Lindqvist|Soren Lindholm|Koning\s*&\s*Van\s*Dijk|Heller Precision|Nordhavn Clearing)\b/i;
    const pHit = copy.match(personaRe);
    if (pHit) {
      push('LLM_PERSONA_CLICHE', 'high', `Recycled LLM/DACH persona or company cliché detected: "${pHit[0]}".`, raw.toLowerCase().indexOf(pHit[0].toLowerCase()), 'Use grounded, globally diverse human names and realistic entities unique to this brief.');
    }
  }

  // =========================================================================
  // v7.0 Tier-4 Tech-Brutalist Vermilion Spec-Sheet, CRM & Mobile CI Detectors
  // =========================================================================

  // 32. TIER4_SPEC_SHEET_SLOP & SYNTHETIC_CANVAS_CRUTCH (spares explicit hardware swiss-architectural-grid builds!)
  {
    const stoneHit = WARM_STONE_HEX_RE.exec(raw);
    const vermilionHit = VERMILION_HEX_RE.exec(raw);
    const warmStoneVermilionPair = !!(stoneHit && vermilionHit);
    const hasCanvasEl = /<canvas\b/i.test(raw);
    const hasRealMediaEl = /<(?:img|video|picture)\b/i.test(raw);
    const hasVerifiedHalftoneOrDitherToy = !warmStoneVermilionPair && hasCanvasEl && (
      /data-craft-toy\s*=\s*["'](?:procedural-halftone-canvas|dithered-portrait-grid)["']/i.test(raw)
      || /\b(?:bayer|BAYER4|floyd[- ]?steinberg|ordered[- ]?dither|halftone)\b/i.test(raw)
    );
    const syntheticCanvasWithoutMedia = hasCanvasEl && !hasRealMediaEl && !isDashboard && effArch !== 'docs';
    const coldText = proseCopy || copy;
    const coldTelemetryHits = coldText ? [...coldText.matchAll(TIER4_TELEMETRY_PROSE_RE)] : [];
    const spareHalftoneToy = hasVerifiedHalftoneOrDitherToy && coldTelemetryHits.length < 2;
    const isExplicitHardwareSwiss = (effLineage === 'swiss-architectural-grid' || /data-seenry-hardware\s*=\s*["']?true["']?/i.test(raw))
      && ['landing', 'docs', 'studio', 'pricing'].includes(effArch)
      && coldTelemetryHits.length < 2;

    if (!isExplicitHardwareSwiss) {
      const tier4Score = (warmStoneVermilionPair ? 2 : 0)
        + (syntheticCanvasWithoutMedia && !spareHalftoneToy ? 1 : 0)
        + (coldTelemetryHits.length >= 2 ? 1 : 0)
        + (coldTelemetryHits.length >= 4 ? 1 : 0);
      const artSurface = ['marketing', 'vsl', 'crm', 'ecommerce', 'mobile-app'].includes(effArch);
      if ((artSurface && tier4Score >= 2) || tier4Score >= 3 || (artSurface && coldTelemetryHits.length >= 2)) {
        const reasons = [];
        if (warmStoneVermilionPair) reasons.push(`${stoneHit[0]}+${vermilionHit[0]} bone/vermilion`);
        if (syntheticCanvasWithoutMedia && !spareHalftoneToy) reasons.push('<canvas> without <img>/<video>');
        if (coldTelemetryHits.length) reasons.push(`${coldTelemetryHits.length} cold telemetry/colophon hit(s): ${coldTelemetryHits.slice(0, 2).map(m => m[0]).join(', ')}`);
        push('TIER4_SPEC_SHEET_SLOP', 'high', `Tier-4 Tech-Brutalist Vermilion Spec-Sheet AI slop detected (${reasons.join('; ')}).`, (vermilionHit || stoneHit || coldTelemetryHits[0])?.index || 0, 'Commit to 1 of 12 domain-true Studio Lineages with a living chromatic world and commissioned art direction; vermilion is strictly hardware-only.');
      }
      if (syntheticCanvasWithoutMedia && !spareHalftoneToy && ['marketing', 'vsl', 'ecommerce'].includes(effArch)) {
        push('SYNTHETIC_CANVAS_CRUTCH', 'high', `Procedural <canvas> standing in for hero art direction on ${effArch} with 0 <img>/<video> media plates.`, raw.search(/<canvas\b/i), 'Replace procedural <canvas> waves/oscilloscopes with commissioned editorial photography, tactile 3D, film frame, or a verified Bayer/dither craft toy.');
      }
    }
  }

  // 33. CRM_TABLE_SLOP (archetype === 'crm'): bare static gray table without switcher/drawer, initials circles, or row chip soup
  if (effArch === 'crm' && ['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const hasTable = /<table\b/i.test(raw);
    const hasViewSwitcher = /\b(?:kanban|board|timeline|graph|view-switch|role\s*=\s*["']tablist["'])\b/i.test(raw);
    const hasDrawer = /\b(?:drawer|dossier|inspector|detail-pane|slide-over|data-drawer|role\s*=\s*["']dialog["']|<dialog)\b/i.test(raw);
    const initialsSpans = [...raw.matchAll(/<(?:span|div)\b[^>]*class(?:Name)?\s*=\s*["'][^"']*avatar[^"']*["'][^>]*>\s*[A-Z]{1,2}\s*<\/(?:span|div)>/g)];
    const hasAvatarImg = /<img\b[^>]*class(?:Name)?\s*=\s*["'][^"']*avatar|class(?:Name)?\s*=\s*["'][^"']*avatar[^"']*["'][^>]*>\s*<img\b/i.test(raw);
    const rowWithChipSoup = [...raw.matchAll(/<tr\b[^>]*>([\s\S]{0,1800}?)<\/tr>/gi)]
      .some((m) => (m[1].match(/class(?:Name)?\s*=\s*["'][^"']*\b(?:chip|badge|pill|tag)\b/gi) || []).length >= 4);
    const crmIssues = [];
    if (hasTable && !hasViewSwitcher && !hasDrawer) crmIssues.push('bare static <table> with zero view switcher and zero contact dossier drawer');
    if (initialsSpans.length >= 4 && !hasAvatarImg) crmIssues.push(`${initialsSpans.length} bare initials avatar circles with 0 photographic avatars`);
    if (rowWithChipSoup) crmIssues.push('>=4 chips/badges stuffed inside a single table row (cap <=2)');
    if (crmIssues.length) {
      push('CRM_TABLE_SLOP', 'high', `CRM table slop detected: ${crmIssues.join('; ')}.`, raw.search(/<table\b|avatar/i), 'Build a warm Attio×Folk spatial CRM with switchable Board/Table/Timeline views, slide-over contact drawer, inline property edits, real portraits, and <=2 chips/row.');
    }
  }

  // 34. MOBILE_WEB_SHRINK (archetype === 'mobile-app'): desktop web chrome/footer/hamburger/tiny tap targets shrunk onto mobile
  if (effArch === 'mobile-app') {
    const hasDesktopWebFooter = /<footer\b[^>]*>[\s\S]{0,1800}?(?:footer-col|footer-links|sitemap|grid-template-columns|©\s*20\d\d[\s\S]{0,400}<a\b)/i.test(raw);
    const headerBlock = raw.match(/<header\b[^>]*>([\s\S]{0,1800}?)<\/header>/i)?.[1] || '';
    const headerLinks = (headerBlock.match(/<a\b[^>]*href=/gi) || []).length;
    const hasBottomTabs = /\b(?:tab-bar|tabbar|bottom-nav|bottom-tabs|capsule-tabs|role\s*=\s*["']tablist["'])\b/i.test(raw);
    const hasHamburgerOnly = /class(?:Name)?\s*=\s*["'][^"']*\b(?:hamburger|menu-toggle|mobile-menu-btn)\b/i.test(raw) && !hasBottomTabs;
    const undersizedBtns = [...raw.matchAll(/(?:button|\.btn|\.cta|\.tab-item)[^{]*\{[^}]*\b(?:height|min-height)\s*:\s*([1-3]?\d(?:\.\d+)?)px/gi)]
      .filter((m) => parseFloat(m[1]) > 0 && parseFloat(m[1]) < 44);
    const mobileIssues = [];
    if (hasDesktopWebFooter) mobileIssues.push('multi-column desktop web <footer>');
    if (headerLinks >= 4) mobileIssues.push(`${headerLinks} horizontal desktop top-nav links`);
    if (hasHamburgerOnly) mobileIssues.push('hamburger drawer replacing native 3–5 bottom tab bar');
    if (undersizedBtns.length >= 3) mobileIssues.push(`${undersizedBtns.length} interactive controls under 44px height`);
    if (mobileIssues.length) {
      push('MOBILE_WEB_SHRINK', 'high', `Shrunk desktop web layout on mobile-app: ${mobileIssues.join('; ')}.`, raw.search(/<footer\b|<header\b|hamburger|button/i), 'Use iOS 26 safe areas (59pt/34pt), 49pt 3–5 bottom tab bar, thumb-zone primary CTA (y>=62%), >=44pt touch targets, and spring detented bottom sheets.');
    }
  }

  // 35. v7.5.0 Static UX_FORM_NO_LABEL: placeholder-only <input> without matching <label for>, wrapping <label>, or search aria-label
  if (['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const labelForIds = new Set([...raw.matchAll(/<label\b[^>]*\b(?:for|htmlFor)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]));
    const labelRanges = [...raw.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/gi)].map((m) => [m.index, m.index + m[0].length]);
    const inWrappingLabel = (idx) => labelRanges.some(([s, e]) => idx >= s && idx < e);
    const SKIP_TYPES = new Set(['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio', 'range', 'file', 'color']);
    for (const im of raw.matchAll(/<input\b([^>]*?)>/gi)) {
      const attrs = im[1] || '';
      if (!/\bplaceholder\s*=\s*["'][^"']+["']/i.test(attrs)) continue;
      const type = (attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1] || 'text').toLowerCase();
      if (SKIP_TYPES.has(type)) continue;
      const ariaLabel = (attrs.match(/\baria-label\s*=\s*["']([^"']+)["']/i)?.[1] || '').trim();
      const id = (attrs.match(/\bid\s*=\s*["']([^"']+)["']/i)?.[1] || '').trim();
      const isSearch = type === 'search' || /\brole\s*=\s*["']searchbox["']/i.test(attrs) || /\b(?:search|filter|cmd)\b/i.test(`${id} ${ariaLabel}`);
      if (isSearch && ariaLabel) continue;
      if (inWrappingLabel(im.index)) continue;
      if (id && labelForIds.has(id)) continue;
      if (/\baria-labelledby\s*=\s*["'][^"']+["']/i.test(attrs)) continue;
      push('UX_FORM_NO_LABEL', 'high', `Placeholder-only <input type="${type}"> lacks a visible <label for="..."> or wrapping <label>.`, im.index, 'Add a visible top-aligned <label for="..."> above every form input (never rely on placeholder alone).');
    }
  }

  // 36. v8.0.0 Warn-only AI_SLOP_BRAND_NAME: scoped strictly to <title>, <header> brand text, and <h1> (never blocks CI, skips data-seenry-brand-locked)
  if (['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext) && !/data-seenry-brand-locked/i.test(raw)) {
    const stripTags = (s) => String(s || '').replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const brandSlots = [];
    for (const m of raw.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)) brandSlots.push({text: stripTags(m[1]), idx: m.index});
    for (const m of raw.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)) brandSlots.push({text: stripTags(m[1]), idx: m.index});
    for (const hm of raw.matchAll(/<header\b[^>]*>([\s\S]*?)<\/header>/gi)) {
      const hBody = hm[1] || '';
      const firstLink = hBody.match(/<a\b[^>]*>([\s\S]*?)<\/a>/i);
      if (firstLink) brandSlots.push({text: stripTags(firstLink[1]), idx: hm.index + firstLink.index});
      for (const bm of hBody.matchAll(/<([a-z0-9]+)\b[^>]*(?:class(?:Name)?\s*=\s*["'][^"']*\b(?:brand|logo|wordmark)\b[^"']*["']|data-wordmark\b)[^>]*>([\s\S]*?)<\/\1>/gi)) {
        brandSlots.push({text: stripTags(bm[2]), idx: hm.index + bm.index});
      }
    }
    const brandHits = new Set();
    let firstBrandIdx = -1;
    for (const slot of brandSlots) {
      if (!slot.text) continue;
      AI_SLOP_BRAND_NAME_RE.lastIndex = 0;
      for (const hit of slot.text.matchAll(AI_SLOP_BRAND_NAME_RE)) {
        brandHits.add(hit[0]);
        if (firstBrandIdx < 0) firstBrandIdx = slot.idx;
      }
    }
    if (brandHits.size) {
      push('AI_SLOP_BRAND_NAME', 'warn', `Synthetic AI cliché brand name detected in title/header/H1: ${[...brandHits].join(', ')}.`, firstBrandIdx, 'Replace with a grounded 1–2 word place, physical craft, or founder surname mark (or add data-seenry-brand-locked if client-mandated).');
    }
  }

  // =========================================================================
  // v9.0/v10.0 Warn-only Iconic Brand-Landing Anti-Mediocrity Checks
  // Strictly scoped to ICONIC_SURFACE_ARCHETYPES (landing|marketing|studio|ecommerce|vsl)
  // NEVER fires on crm, dashboard, docs, mobile-app, or pricing!
  // =========================================================================

  // 37. ICONIC_ZERO_PHOTO_PLACEHOLDER (warn-only, exit 0): placeholder photo boxes or unverified stock hotlinks
  if (ICONIC_SURFACE_ARCHETYPES.has(effArch) && ['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const placeholderClsHit = raw.match(/(?:class(?:Name)?|id)\s*=\s*["'][^"']*\b(?:photo|image|hero|media)-?placeholder\b[^"']*["']/i);
    const stockHotlinkHit = !/data-seenry-verified-media/i.test(raw)
      ? raw.match(/\bsrc\s*=\s*["']https?:\/\/(?:via\.placeholder\.com|placehold\.co|picsum\.photos|source\.unsplash\.com|images\.unsplash\.com\/photo-)[^"']*["']/i)
      : null;
    const hit = placeholderClsHit || stockHotlinkHit;
    if (hit) {
      push(
        'ICONIC_ZERO_PHOTO_PLACEHOLDER',
        'warn',
        `Placeholder photo hook or unverified stock hotlink detected on ${effArch} surface (${hit[0].slice(0, 56)}).`,
        hit.index || 0,
        'Remove placeholder boxes/stock links; either generate real plates via seenry-assets or switch to the monumental-poster-zero-photo blueprint (references/iconic-direction.md).',
      );
    }
  }

  // 38. ICONIC_SCALE_TENSION (warn-only, exit 0): polite 8/10 boutique desktop H1 (56–67px) on brand/landing surfaces (spares quiet-monograph & horizontal-reel)
  if (ICONIC_SURFACE_ARCHETYPES.has(effArch) && !isDashboard && !hasMonoscale && !isQuietMonographSource && !isHorizontalReelSource) {
    const desktopCss = maskMobileMediaBlocks(raw);
    let maxDesktopPx = NaN;
    let maxRuleIdx = 0;
    for (const m of desktopCss.matchAll(/(?:^|[},;>\s])(?:h1|\.hero-title|\.display-title)\s*\{([^{}]+)\}/gi)) {
      const fzM = m[1].match(/font-size\s*:\s*([^;!}]+)/i);
      if (!fzM) continue;
      const px = parseDesktopFontSizePx(fzM[1]);
      if (Number.isFinite(px) && px > 16) {
        if (!Number.isFinite(maxDesktopPx) || px > maxDesktopPx) {
          maxDesktopPx = px;
          maxRuleIdx = m.index || 0;
        }
      }
    }
    if (Number.isFinite(maxDesktopPx) && maxDesktopPx >= 56 && maxDesktopPx < 68) {
      push(
        'ICONIC_SCALE_TENSION',
        'warn',
        `Polite boutique desktop H1 max size ${Math.round(maxDesktopPx)}px on ${effArch} (passes 56px floor but sits below Iconic >= 72px / 5.0× tension).`,
        maxRuleIdx,
        'Elevate desktop display H1 to clamp(3.25rem, 7.5vw, 8.25rem) (>= 72–136px, >= 4.5–5.0× body, tracking -0.045em, leading 0.90–0.96) or commit to 1.0× Swiss monoscale (references/iconic-direction.md).',
      );
    }
  }

  // 39. v10.0/v11.0 TEMPLATE_SPINE_BROCHURE (warn-only, exit 0): repetitive agency form + dark giant colophon spine with 0 craft toys
  // Strictly scoped to ICONIC_SURFACE_ARCHETYPES (landing|marketing|studio|ecommerce|vsl); NEVER fires on crm/dashboard/docs/mobile-app/pricing.
  if (ICONIC_SURFACE_ARCHETYPES.has(effArch) && ['.html', '.htm', '.jsx', '.tsx', '.astro', '.vue', '.svelte'].includes(ext)) {
    const hasAnyCraftToy = /data-craft-toy\s*=\s*["'](?:bezier-wordmark-inspector|procedural-halftone-canvas|coordinate-reticle-cursor|live-timezone-dock|dithered-portrait-grid|horizontal-exhibition-strip)["']|data-bezier-wordmark|data-timezone-dock|data-reticle-cursor|data-horizontal-reel/i.test(raw)
      || (/<canvas\b/i.test(raw) && /\b(?:bayer|BAYER4|floyd[- ]?steinberg|ordered[- ]?dither)\b/i.test(raw));
    if (!hasAnyCraftToy) {
      const formMatches = [...raw.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)];
      const hasContactForm = formMatches.some((fm) => {
        if (/role\s*=\s*["']search["']/i.test(fm[1] || '')) return false;
        const inputs = [...fm[2].matchAll(/<input\b([^>]*)>/gi)].filter((im) => {
          const t = (im[1].match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1] || 'text').toLowerCase();
          return !['hidden', 'submit', 'button', 'reset', 'image', 'checkbox', 'radio', 'range', 'file', 'color'].includes(t);
        });
        const textareas = (fm[2].match(/<textarea\b/gi) || []).length;
        return inputs.length + textareas >= 3;
      });
      const footerMatch = raw.match(/<footer\b([^>]*)>([\s\S]*?)<\/footer>/i);
      let hasDarkGiantColophon = false;
      if (footerMatch) {
        const fAttrs = footerMatch[1] || '';
        const fBody = footerMatch[2] || '';
        const hasGiantWordmarkCss = /(?:footer[^{]*|\.colophon[^{]*|\.footer-wordmark[^{]*|\.giant-wordmark[^{]*)\{[^}]*font-size\s*:\s*(?:(?:6[4-9]|[7-9]\d|\d{3,})px|(?:[4-9]|1\d)(?:\.\d+)?rem|clamp\([^)]*(?:[6-9]|1\d)(?:\.\d+)?rem\s*\))/i.test(raw);
        const hasGiantClass = /\b(?:colophon|footer-wordmark|giant-wordmark|monumental-wordmark)\b/i.test(`${fAttrs} ${fBody}`);
        const hasDarkFooterStyle = /footer[^{]*\{[^}]*background(?:-color)?\s*:\s*(?:#(?:0[0-9a-f]{2}|1[0-9a-f]{2}|2[0-4][0-9a-f]|0[0-9a-f]{5}|1[0-9a-f]{5}|2[0-5][0-9a-f]{4})\b|var\([^)]*(?:obsidian|dark|black|ink|void|night)[^)]*\)|rgb\(\s*(?:[0-4]?\d)\s*,)/i.test(raw)
          || /\b(?:bg-black|bg-neutral-950|bg-zinc-950|bg-stone-950|bg-slate-950|obsidian|dark-footer)\b/i.test(fAttrs);
        hasDarkGiantColophon = hasDarkFooterStyle && (hasGiantWordmarkCss || hasGiantClass);
      }
      if (hasContactForm && hasDarkGiantColophon) {
        push(
          'TEMPLATE_SPINE_BROCHURE',
          'warn',
          `Repetitive agency brochure spine detected on ${effArch} (multi-field contact <form> + dark giant colophon <footer> with 0 signature craft toys).`,
          footerMatch.index || formMatches[0]?.index || 0,
          'Break the single template spine: pick 1 of 6 Cultural Concepts, add >= 1 signatureCraftToy, and rotate across the 6 Closing Grammars (references/otherkind-craft.md).',
        );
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

/** One file on its own still answers to the stylesheets beside it. */
function handledNearby(targets) {
  for (const t of targets) {
    const path = resolve(t); if (!existsSync(path) || !statSync(path).isFile()) continue;
    const here = dirname(path), folders = [here, ...readdirSync(here, {withFileTypes: true}).filter(d => d.isDirectory() && !/^\.|^node_modules$/.test(d.name)).slice(0, 40).map(d => join(here, d.name))];
    for (const dir of folders) for (const name of readdirSync(dir)) {
      if (!name.endsWith('.css')) continue;
      try { if (/prefers-reduced-motion/.test(readFileSync(join(dir, name), 'utf8'))) return true; } catch {}
    }
  }
  return false;
}

export function detectPaths(targets, opts = {}) {
  const t0 = Date.now();
  const files = collectFiles(targets.length ? targets : ['.']);
  const loaded = [];
  let projectHasReducedMotion = Boolean(opts.projectHasReducedMotion) || handledNearby(targets);
  for (const file of files) {
    try {
      const content = readFileSync(file, 'utf8');
      if (content.length > 512 * 1024) continue;
      if (!projectHasReducedMotion && /prefers-reduced-motion|useReducedMotion|motion-reduce:/i.test(content)) {
        projectHasReducedMotion = true;
      }
      loaded.push({file, content});
    } catch {}
  }
  const findings = [];
  for (const {file, content} of loaded) {
    const rel = relative(process.cwd(), file) || file;
    findings.push(...scanSource(content, rel, {...opts, projectHasReducedMotion}));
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
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`Usage: node detect.mjs <file or folder ...> [--archetype <id>] [--richness <1-5>] [--json] [--warn-only]

Reads HTML, CSS, JSX, TSX, Astro, Vue and Svelte. No browser needed.
Exit 2 when something must be fixed, 0 otherwise. Warnings are worth a look, not orders.
Unchanged lines of the base kit are skipped.`);
    process.exit(0);
  }
  const flag = (n, d = '') => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
  const valued = new Set(['--archetype', '--richness', '--lineage']);
  const targets = args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  const result = detectPaths(targets, {
    archetype: flag('archetype', ''),
    richness: Number(flag('richness', '0')) || 0,
    lineage: flag('lineage', ''),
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
