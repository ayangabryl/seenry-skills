#!/usr/bin/env node
// Mechanical slop & iOS 26 / native mobile craft pre-flight for app UI source (web prototypes, React Native, Expo, CSS, SwiftUI, Compose, Flutter).
// node app_preflight.mjs <file or dir>... [--json]   exits 1 when any check fails
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, extname} from 'node:path';

const args = process.argv.slice(2), json = args.includes('--json'), roots = args.filter(a => a !== '--json');
if (!roots.length) { console.error('usage: app_preflight.mjs <file or dir>... [--json]'); process.exit(2); }
const EXT = new Set(['.html', '.htm', '.css', '.scss', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.vue', '.svelte', '.swift', '.kt', '.dart']);
const SKIP = /node_modules|\.git|dist|build|\.next|\.expo|research|\.seenry/;
const files = [];
const walk = p => { const s = statSync(p); if (s.isDirectory()) { if (!SKIP.test(p)) for (const f of readdirSync(p)) walk(join(p, f)); } else if (EXT.has(extname(p))) files.push(p); };
roots.forEach(walk);
const src = files.map(f => [f, readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')]);
const all = src.map(([, s]) => s).join('\n');

const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, s, l]; };
const colors = [];
for (const m of all.matchAll(/#([0-9a-f]{3}|[0-9a-f]{6})\b/gi)) { let h = m[1]; if (h.length === 3) h = [...h].map(c => c + c).join(''); colors.push(hsl(...[0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)))); }
for (const m of all.matchAll(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/gi)) colors.push(hsl(+m[1], +m[2], +m[3]));
for (const m of all.matchAll(/(?:0x|Color\(0xFF|Color\(0xff)([0-9a-fA-F]{6})\b/g)) colors.push(hsl(...[0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16))));
for (const m of all.matchAll(/red:\s*([\d.]+)\s*,\s*green:\s*([\d.]+)\s*,\s*blue:\s*([\d.]+)/g)) { const v = [m[1], m[2], m[3]].map(Number); const k = v.some(x => x > 1) ? 1 : 255; colors.push(hsl(...v.map(x => x * k))); }
// The palettes the skills list as generated: cream + terracotta, OR Tier-4 warm-stone #F5F4F0 + vermilion #E8491D.
const creamGround = colors.some(([h, s, l]) => l > 0.88 && h >= 20 && h < 60 && s > 0.12);
const terracotta = colors.some(([h, s, l]) => h >= 8 && h < 32 && s > 0.35 && l > 0.3 && l < 0.7);
const boneStoneHex = /#(?:f5f4f0|f3f2ee|f4f3ed|f6f5f1|f5f3ee)\b/i.test(all);
const vermilionHex = /#(?:e8491d|e5533d|ff2f00|e2452a|c74025|e04018)\b/i.test(all);
const tier4SpecSheet = boneStoneHex && vermilionHex;

const status = h => h < 15 || h >= 345 || (h >= 90 && h < 165) || (h >= 30 && h < 55);
const fam = h => Math.round(h / 30) % 12;
const chroma = colors.filter(([, s, l]) => s > .35 && l > .18 && l < .85);
const byFam = {}; for (const [h] of chroma.filter(([h]) => !status(h))) byFam[fam(h)] = (byFam[fam(h)] || 0) + 1;
const names = ['red', 'orange', 'amber', 'yellow-green', 'green', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'pink'];
const accentFams = Object.entries(byFam).filter(([, n]) => n >= 2).map(([f, n]) => `${names[f]} ×${n}`);
const greys = colors.filter(([, s, l]) => s > .04 && s <= .2 && l > .04 && l < .96);
const warm = greys.filter(([h]) => h >= 15 && h < 75).length, cool = greys.filter(([h]) => h >= 180 && h < 270).length;

const radii = new Set();
for (const m of all.matchAll(/border(?:-[a-z-]+)?-radius\s*:\s*([^;}"']+)/gi)) for (const v of m[1].match(/[\d.]+px/g) || []) radii.add(parseFloat(v));
for (const m of all.matchAll(/borderRadius\s*:\s*([\d.]+)/g)) radii.add(+m[1]);
for (const m of all.matchAll(/cornerRadius\s*:\s*([\d.]+)/g)) radii.add(+m[1]);
const scale = [...radii].filter(r => r > 4 && r < 40).sort((a, b) => a - b);

const visible = src.filter(([f]) => /\.(html?|jsx|tsx|vue|svelte)$/.test(f)).map(([, s]) => s.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, m => m.replace(/\/\/[^\n]*/g, ''))).join('\n');
const emoji = [...visible.matchAll(/\p{Extended_Pictographic}/gu)].map(m => m[0]).filter(e => !/[©®™↩↪⏱⌚]/.test(e));
const gradients = (all.match(/(linear|radial|conic)-gradient\(/g) || []).length + (all.match(/<LinearGradient\b/g) || []).length;
const mojibake = (all.match(/Ã.|â€|Â[·°©®\s]/g) || []).length;
const fonts = new Set([...all.matchAll(/(?:font-family|--[\w-]*(?:font|-f-)[\w-]*)\s*:\s*['"]?([A-Za-z][^,;'"}]*)/gi), ...all.matchAll(/fontFamily\s*:\s*['"]([^'"]+)/g)].map(m => m[1].trim().toLowerCase()).filter(f => f && !/^(inherit|initial|var\(|system-ui|-apple-system|blinkmacsystemfont|monospace|sans-serif|serif|ui-[a-z-]+|\d)/.test(f)));
const starts = new Set([...visible.matchAll(/>\s*(get started|start now|let'?s go|begin|start)\s*</gi)].map(m => m[1].toLowerCase()));
const html = src.filter(([f]) => /\.html?$/.test(f));
const head = html.flatMap(([f, s]) => [!/<!doctype html>/i.test(s) && `${f}: no <!doctype html>`, !/<meta[^>]+charset/i.test(s) && `${f}: no <meta charset="utf-8">`, !/<meta[^>]+name=["']?viewport/i.test(s) && `${f}: no viewport meta`].filter(Boolean));

// iOS 26 / React Native / SwiftUI safe-area, touch-target, haptics, and MOBILE_WEB_SHRINK checks
const hasNativeSource = src.some(([f]) => /\.(swift|kt|dart|jsx|tsx)$/.test(f));
const hasSafeAreaHandling = /\b(?:SafeAreaView|SafeAreaProvider|useSafeAreaInsets|safeAreaInset|safeAreaPadding|EdgesIgnoringSafeArea|ignoresSafeArea|WindowInsets|SafeArea\(|env\(safe-area-inset-|safe-area-top|safe-area-bottom|padding-top\s*:\s*(?:4[7-9]|5\d|6\d)px|padding-bottom\s*:\s*(?:3[0-9]|4\d|8\d)px)/i.test(all);
const hasHaptics = /\b(?:expo-haptics|Haptics\.|impactAsync|selectionAsync|notificationAsync|sensoryFeedback|UIImpactFeedbackGenerator|UISelectionFeedbackGenerator|UINotificationFeedbackGenerator|HapticFeedback|performHapticFeedback)\b/.test(all);
const undersizedTouchHits = [
  ...all.matchAll(/(?:button|\.btn|\.tab-item|Pressable|TouchableOpacity|a\[role=["']?button)[^{]*\{[^}]*\b(?:height|min-height)\s*:\s*([1-3]?\d(?:\.\d+)?)px/gi),
  ...all.matchAll(/\.frame\([^)]*(?:minWidth|width|minHeight|height)\s*:\s*([1-3]?\d(?:\.\d+)?)\b/gi),
].filter(m => parseFloat(m[1]) > 0 && parseFloat(m[1]) < 44);
const hasDesktopWebFooter = /<footer\b[^>]*>[\s\S]{0,1200}?(?:grid-template-columns|footer-col|footer-links|sitemap|©\s*20\d\d[\s\S]{0,400}<a\b)/i.test(all);
const headerNavLinks = (all.match(/<header\b[^>]*>[\s\S]{0,1200}?<\/header>/i)?.[0] || '').match(/<a\b[^>]*href=/gi) || [];
const hasMobileWebShrink = hasDesktopWebFooter || headerNavLinks.length >= 4;

// Generated tells that screenshot critics miss: tracked uppercase labels, numbered labels, italic accent words,
// monospace used as texture and dots in front of text.
const native = src.filter(([f]) => /\.(swift|kt|dart|jsx|tsx)$/.test(f)).map(([, s]) => s).join('\n');
const capsTracked = (native.match(/(\.textCase\(\.uppercase\)|\.uppercased\(\)|textTransform:\s*['"]uppercase)[\s\S]{0,160}?(\.tracking\(|\.kerning\(|letterSpacing)/g) || []).length
  + (native.match(/(\.tracking\(|\.kerning\(|letterSpacing)[^)\n]*\)[\s\S]{0,160}?(\.textCase\(\.uppercase\)|\.uppercased\(\))/g) || []).length
  + (native.match(/Text\(\s*"[A-Z][A-Z0-9 ·.,&'-]{2,}"\s*\)[\s\S]{0,200}?\.(tracking|kerning)\(/g) || []).length
  + (all.match(/text-transform\s*:\s*uppercase[^}]*letter-spacing|letter-spacing[^}]*text-transform\s*:\s*uppercase/gi) || []).length;
const numbered = (all.match(/["'>·]\s*[^"'<\n]{0,40}?\b(No\.\s?\d|№\s?\d|Step 0\d)|["'>]\s*(0\d\s*[\/.–—]|\(0\d{1,2}\))/gi) || []).length;
const italicAccent = (native.match(/Text\([^)]*\)[^\n]{0,80}\.italic\(\)[^\n]{0,40}\+|\+\s*Text\([^)]*\)[^\n]{0,80}\.italic\(\)/g) || []).length
  + (native.match(/\*[A-Za-z]+\*/g) && /Text\(\s*"[^"]*\*[A-Za-z]+\*[^"]*"/.test(native) ? 1 : 0)
  + (all.match(/<(em|i)>[^<]{1,24}<\/\1>[^<]{0,40}<\/h[1-3]/gi) || []).length;
const mono = (native.match(/design:\s*\.monospaced|\.monospaced\(\)|FontFamily\.Monospace|['"](Menlo|Courier|SF Mono|JetBrains Mono|IBM Plex Mono|Space Mono)/g) || []).length
  + (all.match(/font-family\s*:[^;]*mono/gi) || []).length;
const dots = (native.match(/Circle\(\)[^\n]{0,80}\.frame\(width:\s*[2-9](\.\d+)?\s*,\s*height:\s*[2-9]/g) || []).length;
// Trendy default faces the web skill bans as generated flavor, in any stack (font-family, Font.custom, bundled files).
const banned = /instrument\s*serif|fraunces|playfair|space\s*grotesk|clash\s*display/i;
const bannedFonts = new Set([...all.matchAll(/(?:font-family\s*:[^;]*|Font\.custom\(\s*"[^"]*"|fontFamily\s*:\s*['"][^'"]*|UIFont\(name:\s*"[^"]*")/g)].map(m => (m[0].match(banned) || [])[0]).filter(Boolean));
const walkFonts = p => { try { const st = statSync(p); if (st.isDirectory()) { if (!/node_modules|\.git|build|DerivedData/.test(p)) for (const f of readdirSync(p)) walkFonts(join(p, f)); } else if (/\.(ttf|otf|woff2?)$/i.test(p) && banned.test(p.replace(/[-_]/g, ' '))) bannedFonts.add(p.split('/').pop()); } catch {} };
roots.forEach(walkFonts);
let justified = false;
for (const r of roots) for (const lp of [join(r, '.seenry', 'look.md'), join(r, '..', '.seenry', 'look.md'), join(r, '..', '..', '.seenry', 'look.md')]) { try { const txt = readFileSync(lp, 'utf8'); if ([...bannedFonts].every(f => new RegExp(f.replace(/[-_].*$/, '').replace(/([A-Z])/g, ' $1').trim().split(/\s+/)[0], 'i').test(txt))) justified = true; } catch {} }
const checks = [
  ['one accent', accentFams.length <= 1, accentFams.length ? `non-status hue families: ${accentFams.join(', ')}` : 'neutrals and status colors only'],
  ['one grey family', !(warm >= 3 && cool >= 3), `warm greys ${warm}, cool greys ${cool}`],
  ['concentric radii', scale.length <= 4 ? true : scale.length <= 6 ? 'warn' : false, `${scale.length} structural radii between 5 and 39: ${scale.join(', ') || 'none'} (target <= 3–4 concentric squircles)`],
  ['safe areas (iOS 26)', hasSafeAreaHandling ? true : (hasNativeSource ? false : 'warn'), hasSafeAreaHandling ? 'safe-area insets / 59pt+34pt clearance present' : 'missing SafeAreaView / useSafeAreaInsets / .safeAreaInset / env(safe-area-inset-*)'],
  ['haptics wired', hasHaptics ? true : (hasNativeSource ? 'warn' : true), hasHaptics ? 'native haptics detected' : (hasNativeSource ? 'no expo-haptics / .sensoryFeedback / HapticFeedback found' : 'n/a (web prototype)')],
  ['touch targets >=44pt', undersizedTouchHits.length === 0, undersizedTouchHits.length ? `${undersizedTouchHits.length} interactive control(s) declared under 44pt/px` : 'all declared controls >= 44pt'],
  ['no MOBILE_WEB_SHRINK', !hasMobileWebShrink, hasMobileWebShrink ? `desktop web leakage detected (footer=${hasDesktopWebFooter}, headerNavLinks=${headerNavLinks.length}); use native 3–5 bottom tab bar & spring sheets` : 'native mobile chrome'],
  ['no TIER4_SPEC_SHEET', !tier4SpecSheet, tier4SpecSheet ? 'warm-stone #F5F4F0 + vermilion #E8491D Tier-4 spec-sheet palette detected on mobile' : 'clear'],
  ['no emoji in UI', emoji.length === 0, emoji.length ? `${emoji.length}: ${[...new Set(emoji)].join(' ')}` : 'none'],
  ['gradients', gradients <= 2 || 'warn', `${gradients} (each needs a reason from the reference look)`],
  ['type families', fonts.size <= 2, [...fonts].join(', ') || 'system'],
  ['one label per intent', starts.size <= 1, [...starts].join(' / ') || 'n/a'],
  ['no tracked caps labels', capsTracked === 0, capsTracked ? `${capsTracked} uppercase labels with tracking (sentence case, no tracking)` : 'none'],
  ['no numbered labels', numbered === 0, numbered ? `${numbered} ("No. 001", "01 /", "Step 01")` : 'none'],
  ['no italic accent word', italicAccent === 0, italicAccent ? `${italicAccent} italic word set inside a headline` : 'none'],
  ['mono only for figures', mono <= 1, `${mono} monospaced uses (texture of timestamps and mono notes reads as generated)`],
  ['no dots before text', dots <= 1 || 'warn', `${dots} small circles (a dot is only for live, presence or unread)`],
  ['no cream + terracotta', !(creamGround && terracotta), creamGround && terracotta ? 'warm cream ground with a terracotta/clay accent: the default generated palette (choose the accent from the product\'s own idea)' : 'clear'],
  ['face chosen on purpose', !bannedFonts.size || justified || 'warn', bannedFonts.size ? (justified ? `${[...bannedFonts].join(', ')}: reason given in look.md` : `${[...bannedFonts].join(', ')} is a common default; fine when it suits the identity, so name it in .seenry/look.md with the reason it fits`) : 'clear'],
  ['encoding', mojibake === 0, mojibake ? `${mojibake} mojibake sequences (missing charset?)` : 'clean'],
  ['document head', head.length === 0, head.join('; ') || (html.length ? 'doctype, charset, viewport' : 'n/a')],
];
const failed = checks.filter(c => c[1] === false);
if (json) console.log(JSON.stringify({files: files.length, pass: !failed.length, checks: checks.map(([name, ok, detail]) => ({name, ok: ok === true, warn: ok === 'warn', detail}))}, null, 1));
else { for (const [n, ok, d] of checks) console.log(`${ok === 'warn' ? 'WARN' : ok ? 'PASS' : 'FAIL'}  ${n.padEnd(22)} ${d}`); console.log(`${failed.length ? 'FAIL' : 'PASS'}: ${files.length} files, ${failed.length} failed`); }
process.exit(failed.length ? 1 : 0);
