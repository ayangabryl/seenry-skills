/** Count the design system a rendered page actually uses and flag drift. Browser-side; no mutations.
 *  Run with Playwright: `await page.evaluate(collectSystemAudit, {base: 4})`, or paste into DevTools.
 *  `scaleChecks` names the values that drifted off one scale (text sizes, corner radii, control heights, greys) and the
 *  value each should join. Also lists controls whose label wraps onto several lines (a common phone header failure), and
 *  for every component root measures alignment at ink level: text cap tops and baselines, drawn SVG glyph bounds and media
 *  boxes, reporting near-miss edges (1–6px apart), how text beside or below media sits against its edges, and the optical inset on each side.
 *  Options: base (grid unit, default 4), root (CSS selector, default 'body'),
 *  components (selector for component roots, default '[data-component]'; when nothing matches, painted rounded
 *  containers holding text plus media or controls are detected automatically), maxPerComponent (default 3), limit (default 40). */
export function collectSystemAudit(options = {}) {
  const {base = 4, root = 'body', components = '[data-component]', maxPerComponent = 3, limit = 40} = options;
  const scope = document.querySelector(root);
  if (!scope) throw new Error(`No element matches ${root}`);
  const px = value => parseFloat(value) || 0;
  const visible = el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) !== 0;
  };
  const label = el => el.id ? `#${el.id}` : el.tagName.toLowerCase() + ([...el.classList].slice(0, 2).map(c => `.${c}`).join(''));
  const visibleStyle = el => !el.checkVisibility || el.checkVisibility({opacityProperty:true,visibilityProperty:true});
  const hasText = el => {
    if (el.matches('details:not([open])') || el.closest('details:not([open]) > :not(summary:first-of-type)')) return false;
    const r = el.getBoundingClientRect();
    if (r.right <= 1 || r.left >= innerWidth - 1 || r.bottom <= 1 || (r.width <= 2 && r.height <= 2)) return false;
    if (!visibleStyle(el)) return false;
    if (el.matches('select')) return !!el.selectedOptions.length;
    if (el.matches('input:not([type=hidden],[type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=image]),textarea')) return !!(el.value || el.placeholder);
    return [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && /[\p{L}\p{N}]/u.test(n.textContent));
  };
  const textWeight = s => s.fontVariationSettings?.match(/["']wght["']\s+(\d+(?:\.\d+)?)/)?.[1] ?? s.fontWeight;
  const skip = el => el.closest('svg,option,script,style,noscript,template,[data-audit-ignore]');
  const count = () => new Map();
  const add = (map, key, where) => { const e = map.get(key) || {count: 0, examples: []}; e.count++; if (e.examples.length < 3) e.examples.push(where); map.set(key, e); };
  const sorted = map => [...map.entries()].sort((a, b) => b[1].count - a[1].count).map(([value, e]) => ({value, ...e}));

  // Radii that describe the shape of a surface: no circles, no pills, no small square icons, whose corners follow their size.
  const surfaces = count(), greys = count(), controls = [], inner = {sizes: count(), surfaces: count(), controls: []};
  const sizes = count(), weights = count(), families = count(), radii = count(), shadows = count(), colors = count(), spacing = count();
  const byFamily = new Map();
  // Compare type within one role and declared family. A small difference between
  // a byline and a navigation label can be intentional, even at the same weight.
  const typeRoles = new Map([[sizes, new Map()], [inner.sizes, new Map()]]);
  const statusText = '[role=status],.status,.badge';
  function role(el) {
    const section = el.closest(`h1,h2,h3,h4,h5,h6,[role=heading],figcaption,caption,nav,[role=navigation],th,td,dt,dd,code,pre,time,small,blockquote,label,button,input,select,textarea,[role=button],[role=tab],${statusText}`);
    if (!section) return 'body';
    if (section.matches('button,input,select,textarea,[role=button],[role=tab]')) return 'control';
    if (section.matches('[role=heading]')) return 'H' + (section.getAttribute('aria-level') || 2);
    if (section.matches(statusText)) return 'status';
    return section.matches('[role=navigation]') ? 'NAV' : section.tagName;
  }
  const offGrid = [];
  // Hairline gaps inside a small part (a chip, a meter, a segmented control) are optical, not layout.
  const onGrid = v => v <= (base <= 2 ? 5 : 2) || Math.abs(v / base - Math.round(v / base)) < 0.01;
  const els = [scope, ...scope.querySelectorAll('*')].filter(el => !skip(el) && visible(el));
  // A product shown inside a page has its own scale. Judge each against itself, unless the product is the whole page.
  const shown = [...scope.querySelectorAll('.frame, .piece, .phone, [data-scale]')], within = el => shown.some(z => z.contains(el)), mixed = shown.length > 0 && els.some(el => hasText(el) && !within(el));

  for (const el of els) {
    const s = getComputedStyle(el), where = label(el), into = mixed && within(el) ? inner : {sizes, surfaces, controls};
    if (hasText(el)) {
      const size = `${Math.round(px(s.fontSize) * 10) / 10}px`;
      add(into.sizes, size, where);
      const family = s.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const group = typeRoles.get(into.sizes), key = family + '/' + role(el);
      if (!group.has(key)) group.set(key, count());
      add(group.get(key), size, where);
      const weight = textWeight(s);
      add(weights, weight, where);
      add(families, family, where);
      if (!byFamily.has(family)) byFamily.set(family, count());
      add(byFamily.get(family), weight, where);
      add(colors, `text ${s.color}`, where);
      const c = s.color.match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
      if (c && Math.max(...c) - Math.min(...c) <= 14) add(greys, c.join(','), where);
    }
    const bg = s.backgroundColor;
    if (bg && bg !== 'transparent' && !/rgba\(0, 0, 0, 0\)/.test(bg)) add(colors, `bg ${bg}`, where);
    const corners = [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(px);
    const r = Math.max(...corners);
    if (r > 0) add(radii, r >= 999 ? 'pill' : `${Math.round(r * 10) / 10}px`, where);
    // offsetWidth is rounded, so a ratio near 1 is a fractional width, not a scaled frame.
    const box = el.getBoundingClientRect(), ratio = el.offsetWidth ? box.width / el.offsetWidth : 1, zoomed = Math.abs(ratio - 1) < 0.04 ? 1 : ratio, short = Math.min(box.width, box.height) / zoomed;
    const painted = !/^rgba\(0, 0, 0, 0\)$|^transparent$/.test(s.backgroundColor) || px(s.borderTopWidth) > 0 || s.boxShadow !== 'none' || s.backgroundImage !== 'none' || /^(IMG|VIDEO|CANVAS)$/.test(el.tagName);
    if (r > 0 && painted && r < short / 2 - 0.5 && !(Math.abs(box.width - box.height) <= 1 && short <= 64)) {
      // An outer corner that equals the inner corner plus the gap between them is one decision, not a new radius.
      const curvesAround = [...el.children].some(c => { const cr = px(getComputedStyle(c).borderTopLeftRadius); return cr > 0 && Math.abs(r - cr - (c.getBoundingClientRect().left - box.left) / zoomed) <= 0.6; });
      if (!curvesAround) add(into.surfaces, Math.round(r * 10) / 10, where);
    }
    if (painted && el.matches('button,select,input:not([type=checkbox],[type=radio],[type=range],[type=hidden],[type=color],[type=file]),a[class],[role="button"],summary') && box.height / zoomed >= 20 && box.height / zoomed <= 64 && box.bottom + scrollY > 0 && box.right > 0 && !el.querySelector('p,h1,h2,h3,h4,img,small,li')) into.controls.push({where, name: (el.getAttribute('aria-label') || el.placeholder || el.textContent || '').trim().slice(0, 24), h: Math.round(box.height / zoomed * 2) / 2, box});
    if (s.boxShadow && s.boxShadow !== 'none') add(shadows, s.boxShadow, where);
    // A single-line flex row cannot use its row gap, nor a column its column gap.
    const flex = s.display.includes('flex'), grid = s.display.includes('grid');
    const both = grid || (flex && s.flexWrap !== 'nowrap');
    const spaces = {
      'padding-top': s.paddingTop, 'padding-right': s.paddingRight, 'padding-bottom': s.paddingBottom, 'padding-left': s.paddingLeft,
      'row-gap': both || (flex && s.flexDirection.startsWith('column')) ? s.rowGap : 'normal',
      'column-gap': both || (flex && s.flexDirection.startsWith('row')) ? s.columnGap : 'normal',
      'margin-top': s.marginTop, 'margin-bottom': s.marginBottom,
    };
    for (const [prop, raw] of Object.entries(spaces)) {
      if (raw === 'normal' || raw === 'auto') continue;
      const v = Math.abs(px(raw));
      // An auto margin reports the space it happened to fill.
      if (prop.startsWith('margin') && v > 24 && (v % 1 || v > 200)) continue;
      if (v > 0) add(spacing, `${Math.round(v * 10) / 10}px`, where);
      if (v > 0 && !onGrid(v) && offGrid.length < limit) offGrid.push({element: where, property: prop, value: `${Math.round(v * 100) / 100}px`});
    }
  }

  const nested = [];
  for (const parent of els) {
    const ps = getComputedStyle(parent), round = s => ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => px(s[`border${k}Radius`])), outer = round(ps);
    if (!outer.some(R => R > 0 && R < 999) || ps.overflow === 'visible' && ps.backgroundColor === 'rgba(0, 0, 0, 0)' && ps.boxShadow === 'none' && px(ps.borderTopWidth) === 0) continue;
    const pr = parent.getBoundingClientRect();
    for (const child of parent.children) {
      if (skip(child) || !visible(child)) continue;
      const cr = child.getBoundingClientRect(), left = cr.left - pr.left, right = pr.right - cr.right, top = cr.top - pr.top, bottom = pr.bottom - cr.bottom;
      // Each corner answers to the corner around it. One that sits further down an edge has no partner.
      for (const [i, r] of round(getComputedStyle(child)).entries()) {
        const R = outer[i], [x, y] = [[left, top], [right, top], [right, bottom], [left, bottom]][i];
        if (r <= 0 || r >= 999 || R <= 0 || R >= 999 || Math.min(x, y) < 0 || Math.max(x, y) >= R) continue;
        const inset = Math.min(x, y), expected = Math.max(R - inset, 0);
        if (Math.abs(r - expected) <= 2) continue;
        if (nested.length < limit) nested.push({parent: label(parent), child: label(child), parentRadius: R, inset: Math.round(inset * 10) / 10, childRadius: r, expected: Math.round(expected)});
        break;
      }
    }
  }

  /** Painted edges inside one component: text measured to ink (cap top, baseline), SVG glyphs to their drawn shapes,
   *  media and filled shapes to their boxes. Reports near-miss edges (off by more than `tolerance`, at most `nearMiss` px)
   *  and the optical inset from the component edge to its nearest ink on each side. */
  function collectAlignment(host, options = {}) {
    const {tolerance = 1, nearMiss = 6, limit = 30} = options;
    const hostBox = host.getBoundingClientRect();
    const round = v => Math.round(v * 10) / 10;
    const visible = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && r.height > 1 && !/inset\(50%\)|rect\(0/.test(s.clipPath + ' ' + s.clip) && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) !== 0; };
    const name = el => el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 24) || ((el.getAttribute('class') || '').split(' ')[0]) || el.tagName.toLowerCase();
    const ctx = document.createElement('canvas').getContext('2d');
    const items = [];
    // The painted surface something sits on. Edges on different surfaces answer to different insets.
    const ground = el => { for (let p = el.parentElement; p && p !== host; p = p.parentElement) { const s = getComputedStyle(p); if (!/^rgba\(0, 0, 0, 0\)$|^transparent$/.test(s.backgroundColor) || s.backgroundImage !== 'none' || px(s.borderTopWidth) > 0 || s.boxShadow !== 'none') return p; } return host; };
    const decorative = el => !!el.closest('[aria-hidden="true"]') && el.closest('[aria-hidden="true"]') !== host;
    const texts = [...host.querySelectorAll('*')].filter(el => !el.closest('svg') && !decorative(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && visible(el));
    for (const el of texts) {
      const s = getComputedStyle(el);
      ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const text = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
      const m = ctx.measureText(text), cap = ctx.measureText('H').actualBoundingBoxAscent;
      const range = document.createRange(); range.selectNodeContents(el);
      const lines = [...range.getClientRects()].filter(r => r.width > 0);
      if (!lines.length) continue;
      const first = lines[0], last = lines[lines.length - 1];
      const lh = parseFloat(s.lineHeight) || first.height;
      const half = (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2;
      const lineTop = r => r.top - (lh - r.height) / 2;
      const base1 = lineTop(first) + half + m.fontBoundingBoxAscent, baseN = lineTop(last) + half + m.fontBoundingBoxAscent;
      // Text aligns by its layout edge here; display-size side bearings are corrected by optical_audit.mjs.
      const left = Math.min(...lines.map(r => r.left));
      let block = el.parentElement;
      while (block && block !== host && getComputedStyle(block).display === 'inline') block = block.parentElement;
      const blockBox = block ? block.getBoundingClientRect() : hostBox, bs = block ? getComputedStyle(block) : null;
      const midLine = s.display === 'inline' && bs && lines[0].left - (blockBox.left + px(bs.paddingLeft) + px(bs.borderLeftWidth)) > 1;
      const right = Math.max(...lines.map(r => r.right));
      const align = /right|end/.test(s.textAlign) ? 'right' : s.textAlign === 'center' ? 'center' : 'left';
      // Text inside a painted control is aligned by the control's own box, which is measured as a shape.
      const control = el.closest('button,a,[role="button"],[role="tab"],label');
      const cs = control && host.contains(control) ? getComputedStyle(control) : null;
      const inControl = !!cs && (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none');
      items.push({kind: 'text', group: ground(el), align, inControl, midLine, label: name(el), left, right, top: base1 - cap, bottom: baseN, edges: {top: 'cap top', bottom: 'baseline'}});
    }
    for (const svg of host.querySelectorAll('svg')) {
      if (!visible(svg) || (svg.closest('[aria-hidden="true"]') && svg.closest('[aria-hidden="true"]') !== svg && !svg.closest('button,a,[role]'))) continue;
      // Measure each <use> at its rendered position. Its source geometry may be in a sprite.
      const shapes = [...svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon,use')]
        .filter(e => !e.closest('defs,symbol,clipPath,mask,pattern,marker') && visibleStyle(e))
        .map(e => e.getBoundingClientRect()).filter(r => r.width || r.height);
      if (!shapes.length) continue;
      items.push({kind: 'glyph', group: ground(svg), label: name(svg.closest('button,a,[role]') || svg), left: Math.min(...shapes.map(r => r.left)), right: Math.max(...shapes.map(r => r.right)), top: Math.min(...shapes.map(r => r.top)), bottom: Math.max(...shapes.map(r => r.bottom))});
    }
    for (const el of host.querySelectorAll('*')) {
      if (el.closest('svg') || !visible(el) || decorative(el)) continue;
      const s = getComputedStyle(el);
      // Decorative painted layers (glows, sheens) are usually pointer-events: none; they are not alignment targets.
      if (s.pointerEvents === 'none' && !['IMG', 'VIDEO', 'CANVAS', 'PICTURE'].includes(el.tagName)) continue;
      const media = ['IMG', 'VIDEO', 'CANVAS', 'PICTURE'].includes(el.tagName) || s.backgroundImage !== 'none';
      const filled = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent';
      if (!media && !filled && parseFloat(s.borderTopWidth) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= hostBox.width - 1 && r.height >= hostBox.height - 1) continue;
      // Parts of a painted control (a switch thumb, a progress fill, a selected segment) align to their control, not the layout.
      let part = false;
      for (let p = el.parentElement; p && p !== host; p = p.parentElement) {
        const ps = getComputedStyle(p);
        if (ps.backgroundColor !== 'rgba(0, 0, 0, 0)' || ps.backgroundImage !== 'none' || parseFloat(ps.borderTopWidth) > 0 || (ps.boxShadow !== 'none' && ps.boxShadow)) { part = true; break; }
      }
      if (part) continue;
      // Avatars and thumbnails under 32px sit in text rows like icons and are judged by center, not edges.
      const small = r.width <= 32 && r.height <= 32;
      items.push({kind: media ? (small ? 'glyph' : 'media') : 'shape', group: ground(el), label: name(el), left: r.left, right: r.right, top: r.top, bottom: r.bottom});
    }
    // A control centered on the text block beside it (a switch next to a label and help text) is aligned by center.
    for (const it of items) {
      if (it.kind === 'text') continue;
      const band = items.filter(t => t.kind === 'text' && (t.right <= it.left || t.left >= it.right) && t.bottom > it.top - 24 && t.top < it.bottom + 24);
      if (!band.length) continue;
      const top = Math.min(...band.map(t => t.top)), bottom = Math.max(...band.map(t => t.bottom));
      it.centeredOnText = Math.abs((top + bottom) / 2 - (it.top + it.bottom) / 2) <= 1;
    }
    const misses = [];
    const compare = (side, edgeName) => {
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j], d = Math.abs(a[side] - b[side]);
        if (a.group !== b.group) continue;
      // Horizontal edges only relate items stacked in a column; vertical edges only relate items side by side.
      const shareRow = a.top < b.bottom && b.top < a.bottom, shareColumn = a.left < b.right && b.left < a.right;
      if ((side === 'left' || side === 'right') ? shareRow : shareColumn) continue;
      if ((side === 'left' || side === 'right') && [a, b].some(x => (x.align && x.align !== side) || x.inControl || x.midLine)) continue;
      // Icons and small avatars sit in rows by their centers (checked in optical_audit.mjs), not by their top or bottom edges.
      if ((side === 'top' || side === 'bottom') && [a, b].some(x => x.centeredOnText) && [a, b].some(x => x.kind === 'text')) continue;
      if ((side === 'top' || side === 'bottom') && (a.kind === 'glyph' || b.kind === 'glyph')) continue;
      // Two things centred on each other share a middle, so their tops and baselines are meant to differ.
      if ((side === 'top' || side === 'bottom') && Math.abs((a.top + a.bottom) - (b.top + b.bottom)) <= 2.5) continue;
        if (d > tolerance && d <= nearMiss && misses.length < limit) misses.push({side, a: `${a.kind} "${a.label}" ${edgeName(a)}`, b: `${b.kind} "${b.label}" ${edgeName(b)}`, off: round(d)});
      }
    };
    compare('left', () => 'left'); compare('right', () => 'right');
    compare('top', x => x.edges ? x.edges.top : 'top'); compare('bottom', x => x.edges ? x.edges.bottom : 'bottom');
    const inset = side => round(side === 'left' ? Math.min(...items.map(i => i.left)) - hostBox.left : side === 'right' ? (items.some(i => i.align !== 'left') ? hostBox.right - Math.max(...items.filter(i => i.align !== 'left').map(i => i.right)) : NaN) : side === 'top' ? Math.min(...items.map(i => i.top)) - hostBox.top : hostBox.bottom - Math.max(...items.map(i => i.bottom)));
    const anchors = [];
    for (const m of items.filter(i => i.kind === 'media')) {
      const beside = items.filter(i => i !== m && i.left >= m.right - 1 && i.top < m.bottom && i.bottom > m.top);
      const below = items.filter(i => i !== m && i.top >= m.bottom - 1 && i.left < m.right && i.right > m.left);
      if (beside.length) {
        const first = beside.reduce((a, b) => (a.top <= b.top ? a : b)), last = beside.reduce((a, b) => (a.bottom >= b.bottom ? a : b));
        anchors.push({media: m.label, relation: 'beside', topItem: `${first.kind} "${first.label}" ${first.edges ? first.edges.top : 'top'}`, topOffset: round(first.top - m.top),
          bottomItem: `${last.kind} "${last.label}" ${last.edges ? last.edges.bottom : 'bottom'}`, bottomOffset: round(m.bottom - last.bottom),
          centerOffset: round((first.top + last.bottom) / 2 - (m.top + m.bottom) / 2)});
      }
      if (below.length) {
        const lead = below.reduce((a, b) => (a.left <= b.left ? a : b));
        anchors.push({media: m.label, relation: 'below', leftItem: `${lead.kind} "${lead.label}"`, leftOffset: round(lead.left - m.left)});
      }
    }
    const right = inset('right');
    return {anchors, insets: items.length ? {top: inset('top'), ...(Number.isNaN(right) ? {} : {right}), bottom: inset('bottom'), left: inset('left')} : null, nearMisses: misses,
      items: items.map(i => ({kind: i.kind, label: i.label, left: round(i.left - hostBox.left), right: round(hostBox.right - i.right), top: round(i.top - hostBox.top), bottom: round(hostBox.bottom - i.bottom)}))};
  }

  const perComponent = [];
  let hosts = [...scope.querySelectorAll(components)];
  if (!hosts.length) {
    // No marked components: treat painted, rounded containers that hold text plus media or controls as components.
    const vw = innerWidth, vh = innerHeight;
    hosts = els.filter(el => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      const painted = (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || px(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none';
      if (!painted || px(cs.borderTopLeftRadius) < 4 || r.width < 120 || r.height < 48 || r.width > vw * 0.9 || r.height > vh * 1.5) return false;
      if (r.width * r.height > vw * vh * 0.4 || el.querySelectorAll('*').length > 150 || el.closest('[aria-hidden="true"]')) return false;
      const withText = [...el.querySelectorAll('*')].some(hasText);
      const hasOther = el.querySelector('img,svg,video,canvas,button,a[href],input,[role="button"]') || [...el.querySelectorAll('*')].some(c => getComputedStyle(c).backgroundImage !== 'none');
      return withText && hasOther;
    });
    hosts = hosts.slice(0, 24);
  }
  for (const host of hosts) {
    if (!visible(host)) continue;
    const s = new Set(), w = new Set(), f = new Set();
    for (const el of [host, ...host.querySelectorAll('*')]) {
      if (skip(el) || !visible(el) || !hasText(el)) continue;
      const cs = getComputedStyle(el);
      s.add(Math.round(px(cs.fontSize) * 10) / 10); w.add(textWeight(cs)); f.add(cs.fontFamily.split(',')[0].replace(/["']/g, '').trim());
    }
    const name = host.getAttribute('data-component') || label(host);
    const alignment = collectAlignment(host, options.alignment || {});
    perComponent.push({component: name, alignment, sizes: [...s].sort((a, b) => a - b), weights: [...w].sort(), families: [...f], overLimit: s.size > maxPerComponent || w.size > maxPerComponent || f.size > 2});
  }

  const wrappedControls = [];
  for (const el of scope.querySelectorAll('button,a[href],[role="button"],[role="tab"],label')) {
    if (skip(el) || !visible(el)) continue;
    // Compact controls only: a card-sized link wrapping a heading and a paragraph is not a wrapped label.
    if (el.getBoundingClientRect().height > 72 || el.querySelector('h1,h2,h3,h4,h5,h6,p,li,img,picture,video')) continue;
    // Count lines within one block of text. A name above a role, or a count beside a label, is not a wrapped label.
    const blocks = new Map();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent.trim()) continue;
      let block = walker.currentNode.parentElement;
      while (block !== el && getComputedStyle(block).display === 'inline') block = block.parentElement;
      const range = document.createRange(), rows = blocks.get(block) || []; range.selectNodeContents(walker.currentNode);
      for (const r of range.getClientRects()) if (r.width > 1 && !rows.some(y => Math.abs(y - (r.top + r.bottom) / 2) < r.height * 0.5)) rows.push((r.top + r.bottom) / 2);
      blocks.set(block, rows);
    }
    const lines = {size: Math.max(0, ...[...blocks.values()].map(rows => rows.length))};
    const isInline = el.tagName === 'A' && !el.matches('[class*="btn"],[class*="button"],[role="button"]') && getComputedStyle(el).display === 'inline';
    if (lines.size > 1 && !isInline && wrappedControls.length < limit) wrappedControls.push({element: label(el), text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), lines: lines.size, content: blocks.size > 1});
  }

  // A small step is a reason to compare roles, never grounds to drop a
  // designed weight. Separating declared families spares mixed type systems.
  const weightChecks = [];
  for (const [family, map] of byFamily) {
    const steps = sorted(map).sort((a, b) => Number(a.value) - Number(b.value));
    if (steps.length > 3 || (steps.length === 3 && steps.some((s, i) => i && s.value - steps[i-1].value <= 50)))
      weightChecks.push({family, steps});
  }
  // One scale. Name each value that sits too close to a more used one, and the value it should join.
  const drift = (map, tooClose) => {
    const list = [...map.entries()].map(([value, e]) => ({value: parseFloat(value), count: e.count, example: e.examples[0]})).sort((a, b) => a.value - b.value), merges = [];
    for (const item of [...list].sort((a, b) => a.count - b.count)) {
      const into = list.filter(o => o !== item && !merges.some(m => m.from === o.value) && (o.count > item.count || (o.count === item.count && o.value > item.value)) && tooClose(item.value, o.value)).sort((a, b) => Math.abs(a.value - item.value) - Math.abs(b.value - item.value))[0];
      if (into) merges.push({from: item.value, into: into.value, count: item.count, example: item.example});
    }
    return {values: list.map(i => i.value), merges};
  };
  const scaleChecks = [];
  for (const [set, where] of [[{sizes, surfaces, controls}, ''], ...(mixed ? [[inner, ' in the product']] : [])]) {
    const closeSize = (a, b) => {
      const lo = Math.min(a, b), d = Math.abs(a - b);
      return lo < 16 ? d < 0.95 : lo < 24 ? d < 1.95 : Math.max(a, b) / lo < 1.12;
    };
    const merges = [...typeRoles.get(set.sizes).values()].flatMap(group => drift(group, closeSize).merges);
    const values = [...set.sizes.keys()].map(parseFloat).sort((a, b) => a - b);
    if (merges.length || values.length > 8) scaleChecks.push({kind: 'text sizes' + where, limit: 8, values, merges});
    const corners = drift(set.surfaces, (a, b) => Math.abs(a - b) < 1.95);
    if (corners.merges.length || corners.values.length > 5) scaleChecks.push({kind: 'corner radii' + where, limit: 5, ...corners});
    const heights = count(); for (const c of set.controls) add(heights, c.h, c.where);
    const tall = drift(heights, (a, b) => Math.abs(a - b) < 3.5);
    if (tall.merges.length || tall.values.length > 5) scaleChecks.push({kind: 'control heights' + where, limit: 5, ...tall});
  }
  const shades = [...greys.entries()].map(([value, e]) => ({rgb: value.split(',').map(Number), count: e.count, example: e.examples[0]})).sort((a, b) => b.count - a.count), shadeMerges = [];
  shades.forEach((g, i) => { const into = shades.slice(0, i).find(o => { const d = Math.max(...o.rgb.map((v, k) => Math.abs(v - g.rgb[k]))); return d >= 3 && d <= 9; }); if (into) shadeMerges.push({from: `rgb(${g.rgb.join(' ')})`, into: `rgb(${into.rgb.join(' ')})`, count: g.count, example: g.example}); });
  if (shadeMerges.length) scaleChecks.push({kind: 'greys', values: shades.map(g => `rgb(${g.rgb.join(' ')})`), merges: shadeMerges});
  // Two controls side by side with almost the same height read as a mistake.
  const uneven = [];
  const all = [...controls, ...inner.controls];
  all.forEach((a, i) => all.slice(i + 1).forEach(b => {
    const d = Math.abs(a.h - b.h), gap = Math.max(a.box.left, b.box.left) - Math.min(a.box.right, b.box.right);
    if (d >= 1 && d <= 7 && gap >= 0 && gap <= 24 && Math.abs((a.box.top + a.box.bottom) - (b.box.top + b.box.bottom)) <= 8 && uneven.length < limit) uneven.push({a: a.name || a.where, aHeight: a.h, b: b.name || b.where, bHeight: b.h});
  }));
  const docWidth = document.documentElement.scrollWidth;
  return {
    viewport: {width: innerWidth, height: innerHeight},
    horizontalOverflow: docWidth > innerWidth,
    totals: {fontSizes: sizes.size, fontWeights: weights.size, families: families.size, radii: radii.size, shadows: shadows.size, colors: colors.size, spacingValues: spacing.size},
    fontSizes: sorted(sizes), fontWeights: sorted(weights), families: sorted(families), radii: sorted(radii), shadows: sorted(shadows).slice(0, 12),
    offGrid, nestedRadius: nested, wrappedControls, perComponent, weightChecks, scaleChecks, unevenControls: uneven,
    guide: {base, targets: 'page ≤8 text sizes, ≤3 weights, ≤2 families, ≤5 corner radii besides circles and pills, ≤5 control heights, ≤4 shadows; component ≤3 sizes and ≤3 weights'},
  };
}

if (typeof window === 'undefined' && process.argv[1] && (await import('node:fs')).realpathSync((await import('node:url')).fileURLToPath(import.meta.url)) === (await import('node:fs')).realpathSync(process.argv[1])) {
  console.log('Import collectSystemAudit and run it in a page: await page.evaluate(collectSystemAudit, {base: 4}).');
}
