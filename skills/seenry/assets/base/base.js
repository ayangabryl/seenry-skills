/** Behaviour for the parts, and moves that show where a change went. Classic script, no dependencies: load it with `defer`.
 *
 *  kit.travel(from, to, {spin: 1})      a thing the person acted on flies to where it now lives, and lands (ring: true marks it)
 *  kit.hold(el)                         keep a picture of an element before the state change removes it, then travel(held, to)
 *  kit.swap(el, 'Saved')                old words lift out, new words settle in, letter by letter
 *  kit.reflow(list, change)             run `change`, then every row glides from where it was
 *  kit.count(el, 1280, format)          a number runs to its new value
 *  kit.radiate(origin, targets, run)    the nearest things change first, spreading out from the touch
 *  kit.morph(from, change, to)          one element becomes another across a view change
 *  kit.unfold(box)                      a button opens into its next step; data-unfold does it on click
 *  kit.drag(box, {item, target, drop})  pick up, carry and drop, by pointer, touch or keyboard
 *  kit.chart(el, {kind, labels, series}) a finished chart; call it again with new data and it moves there
 *  kit.toast('Archived', {action: 'Undo', run})  it sits above a tab bar or tray by itself
 *  kit.select(control, 'week')          set a segmented control, tabs or picker from code
 *
 *  Change the real state first, then call a move to explain it. Every move can be interrupted, ends in plain DOM and
 *  becomes a short fade when the person prefers reduced motion. */
(() => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement, one = (s, el = document) => el.querySelector(s), all = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let typed = false, pressed = null;
  addEventListener('keydown', () => { typed = true; root.dataset.input = 'keyboard'; }, true);
  addEventListener('pointerdown', e => { typed = false; pressed = e.target; root.dataset.input = 'pointer'; }, true);
  // Menus, tabs and pickers answer a key press at once. Consequence moves still play, unless less motion is asked for.
  const instant = () => typed || reduce.matches;

  const springs = {};
  /** A spring as a CSS easing. bounce 0 settles without overshoot, 0.2 is lively. */
  function spring(duration = 420, bounce = 0) {
    const key = duration + '/' + bounce;
    if (springs[key]) return springs[key];
    const z = 1 - Math.min(0.6, Math.max(0, bounce)), w = z < 1 ? 6.9 / z : 9.2, d = w * Math.sqrt(Math.max(0, 1 - z * z));
    const at = t => (z < 1 ? 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)) : 1 - Math.exp(-w * t) * (1 + w * t));
    return springs[key] = {duration, easing: `linear(${Array.from({length: 40}, (_, i) => +at(i / 40).toFixed(4)).join(', ')}, 1)`};
  }
  const done = a => a.finished.catch(() => {});
  // A product shown in a .frame is scaled. Rectangles come back in screen pixels, styles are written in the frame's own.
  const zoom = el => { if (el.currentCSSZoom) return el.currentCSSZoom; const w = el.offsetWidth, z = w ? el.getBoundingClientRect().width / w : 1; return Math.abs(z - 1) < 0.04 ? 1 : z; };
  const clean = el => { el.removeAttribute('id'); for (const n of all('[id]', el)) n.removeAttribute('id'); return el; };

  const known = new WeakSet(), resize = new ResizeObserver(list => requestAnimationFrame(() => { for (const {target: el} of list) if (el.chart?.shown) el.chart.draw(el.chart.shown, el.chart.scale); }));

  // One layer above dialogs and menus for things in flight.
  function sky() {
    let el = one('body > .flight');
    if (!el) { el = document.createElement('div'); el.className = 'flight'; el.popover = 'manual'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
    if (el.matches(':popover-open')) el.hidePopover();
    el.showPopover();
    return el;
  }
  function land(copy) { const el = copy.parentElement; copy.remove(); if (el && !el.childElementCount && el.matches(':popover-open')) el.hidePopover(); }
  function lift(from) {
    const held = from.node ? from : hold(from), {node, rect, scale: z} = held;
    node.style.cssText += `;position:fixed;inset:auto;left:${rect.x / z}px;top:${rect.y / z}px;inline-size:${rect.width / z}px;block-size:${rect.height / z}px;margin:0;pointer-events:none;zoom:${z}`;
    sky().append(node);
    return held;
  }
  function hold(el) {
    const rect = el.getBoundingClientRect(), css = getComputedStyle(el), node = clean(el.cloneNode(true));
    node.style.cssText += `;font:${css.font};letter-spacing:${css.letterSpacing};color:${css.color}`;
    // Colours and sizes come from the tokens around it, so they travel with the copy.
    const near = el.closest('[data-theme]'); if (near) node.dataset.theme ??= near.dataset.theme;
    return {node, rect, scale: zoom(el)};
  }
  const pulse = el => el.animate([{opacity: 0.35}, {opacity: 1}], {duration: 160, easing: 'ease-out'});

  async function travel(from, to, {arc = 0.2, spin = 0, grow = 1.08, duration, bump = true, ring = false} = {}) {
    if (!from || !to) return;
    const a = from.rect || from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (reduce.matches || !a.width || !b.width) { pulse(to); return; }
    const x = b.x + b.width / 2 - a.x - a.width / 2, y = b.y + b.height / 2 - a.y - a.height / 2, far = Math.hypot(x, y);
    const size = Math.min(b.width / a.width, b.height / a.height), rise = Math.min(160, far * arc + 20), time = duration ?? (spin ? Math.min(950, 520 + far * 0.45) : Math.min(760, 340 + far * 0.45));
    const {node, scale: z} = lift(from);
    const veil = to.animate([{opacity: 0}, {opacity: 0}], {duration: time, fill: 'both'});
    const path = Array.from({length: 21}, (_, i) => { const u = i / 20, mid = 4 * u * (1 - u); return {transform: `translate(${x * u / z}px, ${(y * u - rise * mid) / z}px) rotateY(${spin * 360 * u}deg) scale(${(1 + (size - 1) * u) * (1 + (grow - 1) * mid)})`}; });
    await done(node.animate(path, {duration: time, easing: 'cubic-bezier(0.45, 0, 0.15, 1)', fill: 'both'}));
    veil.cancel(); land(node);
    if (ring && to.isConnected) { const o = document.createElement('span'), r = to.getBoundingClientRect(); o.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;inline-size:${r.width}px;block-size:${r.height}px;border-radius:50%;box-shadow:0 0 0 1.5px var(--color-accent-text)`; sky().append(o); done(o.animate([{scale: 0.9, opacity: 0.9}, {scale: 1.9, opacity: 0}], {duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)'})).then(() => land(o)); }
    if (bump && to.isConnected) to.animate([{scale: '1'}, {scale: '1.14 0.9', offset: 0.28}, {scale: '0.97 1.04', offset: 0.6}, {scale: '1'}], {duration: 400, easing: 'ease-out'});
  }

  const letters = typeof Intl !== 'undefined' && Intl.Segmenter ? (seg => t => [...seg.segment(t)].map(s => s.segment))(new Intl.Segmenter(undefined, {granularity: 'grapheme'})) : t => [...t];
  function swap(el, text, {delay = 0} = {}) {
    text = String(text);
    const was = el.dataset.text ?? el.textContent.trim();
    el.swapping?.();
    if (was === text) { el.textContent = text; return Promise.resolve(); }
    if (reduce.matches || Math.max(was.length, text.length) > 48 || !el.offsetWidth) { el.textContent = text; if (el.offsetWidth) pulse(el); return Promise.resolve(); }
    const wide = el.offsetWidth, layerOf = (value, out) => {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      span.style.cssText = `position:absolute;inset:0 auto auto 0;white-space:pre;${out ? '' : 'position:relative;inset:auto;'}display:inline-block`;
      const marks = letters(value), step = Math.min(18, 160 / marks.length);
      span.moves = marks.map((c, i) => {
        const s = document.createElement('span'); s.textContent = c; s.style.cssText = 'display:inline-block;white-space:pre'; span.append(s);
        const off = {opacity: 0, translate: out ? '0 -0.35em' : '0 0.4em', filter: 'blur(3px)'}, on = {opacity: 1, translate: '0 0', filter: 'blur(0)'};
        return s.animate(out ? [on, off] : [off, on], {duration: out ? 180 : 280, delay: delay + i * step + (out ? 0 : 40), easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both'});
      });
      return span;
    };
    // The real words stay in the page for assistive tech while two hidden layers trade places.
    const real = document.createElement('span'); real.className = 'sr'; real.textContent = text;
    const css = el.getAttribute('style'); el.dataset.text = text;
    el.style.position = getComputedStyle(el).position === 'static' ? 'relative' : ''; if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block'; el.style.whiteSpace = 'nowrap';
    const old = layerOf(was, true), next = layerOf(text, false);
    el.replaceChildren(real, old, next);
    const now = el.offsetWidth, size = wide !== now ? el.animate([{inlineSize: wide + 'px'}, {inlineSize: now + 'px'}], {...spring(320), delay, fill: 'backwards'}) : null;
    let live = true;
    const finish = () => { if (!live) return; live = false; size?.cancel(); for (const m of [...old.moves, ...next.moves]) m.cancel(); if (css === null) el.removeAttribute('style'); else el.setAttribute('style', css); delete el.dataset.text; delete el.swapping; el.textContent = text; };
    el.swapping = finish;
    return Promise.all([...old.moves, ...next.moves].map(done)).then(finish);
  }

  function reflow(box, change, {items = ':scope > *', duration = 380, bounce = 0} = {}) {
    if (reduce.matches) return change();
    const key = el => el.dataset.key || el, before = new Map(all(items, box).filter(el => !el.classList.contains('thumb')).slice(0, 80).map(el => [key(el), {rect: el.getBoundingClientRect(), el}]));
    for (const {el} of before.values()) for (const a of el.getAnimations()) if (a.id === 'reflow') a.cancel();
    const value = change(), after = new Set(), z = zoom(box);
    for (const el of all(items, box)) {
      const k = key(el), was = before.get(k); after.add(k);
      const now = el.getBoundingClientRect();
      if (!was) { const a = el.animate([{opacity: 0, scale: '0.97'}, {opacity: 1, scale: '1'}], {duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)'}); a.id = 'reflow'; continue; }
      const x = (was.rect.x - now.x) / z, y = (was.rect.y - now.y) / z;
      if (Math.abs(x) + Math.abs(y) < 1 || !now.width) continue;
      const a = el.animate([{translate: `${x}px ${y}px`}, {translate: '0 0'}], spring(duration, bounce)); a.id = 'reflow';
    }
    return value;
  }

  function count(el, to, format = n => Math.round(n).toLocaleString(), {duration = 560} = {}) {
    cancelAnimationFrame(el.counting);
    const from = el.countAt ?? (Number(el.dataset.value ?? el.textContent.replace(/[^\d.-]/g, '')) || 0);
    // A second input can arrive before the first frame has stored a value.
    // Keep the rendered starting value while publishing the new destination.
    el.countAt = from;
    el.dataset.value = to;
    if (reduce.matches || from === to || duration <= 0) { el.countAt = to; el.textContent = format(to); return; }
    const start = performance.now(), step = now => {
      const t = Math.max(0, Math.min(1, (now - start) / duration)), v = from + (to - from) * (1 - (1 - t) ** 4);
      el.countAt = v; el.textContent = format(t === 1 ? to : v);
      if (t < 1) el.counting = requestAnimationFrame(step); else el.countAt = to;
    };
    el.counting = requestAnimationFrame(step);
  }

  function radiate(origin, targets, run, {speed = 1.4, most = 320} = {}) {
    const o = origin.getBoundingClientRect(), x = o.x + o.width / 2, y = o.y + o.height / 2;
    return [...targets].map(el => { const r = el.getBoundingClientRect(), far = Math.hypot(r.x + r.width / 2 - x, r.y + r.height / 2 - y), delay = reduce.matches ? 0 : Math.min(most, far / speed); run(el, delay); return delay; });
  }

  async function morph(from, change, to) {
    if (instant() || !document.startViewTransition || !from) { await change(); return; }
    from.style.viewTransitionName = 'morph';
    let target;
    const view = document.startViewTransition(async () => { from.style.viewTransitionName = ''; await change(); target = typeof to === 'function' ? to() : typeof to === 'string' ? one(to) : to; if (target) target.style.viewTransitionName = 'morph'; });
    await view.finished.catch(() => {});
    if (target) target.style.viewTransitionName = '';
  }

  // --- A button that opens into its next step --------------------------------------------------------------------
  /** <div data-unfold><button class="btn">Show a friend</button><div class="unfolds" hidden>…buttons…</div></div>
   *  The choices come out from under the finger. Escape or a press elsewhere folds them back. */
  function unfold(box, open = true, x) {
    const button = one(':scope > button', box), set = one(':scope > .unfolds', box); if (!button || !set || set.hidden === !open) return;
    // The browser reverses an unfinished fade. Only a fresh opening needs the entrance choreography.
    const fresh = open && !set.getClientRects().length, held = set.contains(document.activeElement);
    button.setAttribute('aria-expanded', String(open));
    button.inert = open; set.inert = !open;
    if (open) {
      const items = [...set.children], from = button.getBoundingClientRect(), z = zoom(box);
      set.style.minInlineSize = from.width / z + 'px'; set.hidden = false; box.dataset.open = '';
      if (fresh && !instant()) {
        const at = x ?? from.x + from.width / 2, now = set.getBoundingClientRect();
        if (now.width - from.width > 1) set.animate([{clipPath: `inset(0 ${(now.width - from.width) / z}px 0 0 round 10px)`}, {clipPath: 'inset(0 round 10px)'}], {duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)'});
        for (const el of items) { const r = el.getBoundingClientRect(), off = at - r.x - r.width / 2; el.animate([{translate: `${off / z}px 0`, scale: '0.5', opacity: 0}, {opacity: 1, offset: 0.4}, {translate: '0 0', scale: '1', opacity: 1}], {...spring(330, 0.14), delay: Math.min(60, Math.abs(off) * 0.2), fill: 'backwards'}); }
      }
      if (typed) items.find(n => n.matches('button, a'))?.focus({preventScroll: true});
      return;
    }
    set.hidden = true; delete box.dataset.open;
    if (held) button.focus({preventScroll: true});
  }
  document.addEventListener('click', e => {
    const box = e.target.closest?.('[data-unfold]');
    for (const other of all('[data-unfold][data-open]')) if (other !== box) unfold(other, false);
    if (!box) return;
    const item = e.target.closest('.unfolds > button, .unfolds > a');
    if (item) { box.dispatchEvent(new CustomEvent('change', {bubbles: true, detail: {value: item.dataset.value ?? item.textContent.trim(), item}})); unfold(box, false); } else if (e.target.closest('button') === one(':scope > button', box)) unfold(box, true, e.detail ? e.clientX : undefined);
  });
  document.addEventListener('keydown', e => {
    const box = one('[data-unfold][data-open]'); if (!box) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); unfold(box, false); one(':scope > button', box).focus({preventScroll: true}); return; }
    const set = all('.unfolds > button, .unfolds > a', box), i = set.indexOf(document.activeElement), step = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (step && i >= 0) { e.preventDefault(); set[(i + step + set.length) % set.length].focus(); }
  });

  // --- Pick up, carry, drop ----------------------------------------------------------------------------------------
  /** Items carry data-drag, places carry data-drop. `drop(item, place, held)` changes your state; travel lands the item.
   *  Keyboard: Space picks up, arrows move between places, Space drops, Escape puts it back. */
  function drag(box, {item = '[data-drag]', target = '[data-drop]', can = () => true, drop, say = (el, place) => place ? `Over ${name(place)}` : `Picked up ${name(el)}. Arrow keys choose a place, Space drops, Escape cancels.`} = {}) {
    let live = null, activePointer = null;
    const returns = new Map();
    const settleReturn = el => {
      const returning = returns.get(el);
      if (!returning) return;
      returns.delete(el);
      returning.animation.cancel();
      land(returning.node);
      el.removeAttribute('data-lifted');
    };
    const places = el => all(target, box).filter(p => !p.contains(el) && can(el, p));
    const mark = (el, on) => { for (const p of all(target, box)) { p.toggleAttribute('data-can', on && !p.contains(el) && !!can(el, p)); if (!on) p.removeAttribute('data-over'); } };
    const over = place => { if (live.place === place) return; live.place?.removeAttribute('data-over'); live.place = place; place?.setAttribute('data-over', ''); };
    const finish = (el, place, held) => { mark(el, false); el.removeAttribute('data-lifted'); live = null; if (place) drop?.(el, place, held); };
    box.addEventListener('pointerdown', e => {
      const el = e.target.closest(item); if (!el || !box.contains(el) || e.button || live || activePointer !== null) return;
      if (e.target.closest('button, a, input, select, textarea') !== el && e.target.closest('button, a, input, select, textarea')) return;
      // Reserve the gesture before its long-press timer or first mouse move.
      activePointer = e.pointerId;
      const x0 = e.clientX, y0 = e.clientY; let x = x0, y = y0, last = x0, lean = 0, frame = 0, timer = 0, ready = e.pointerType !== 'touch';
      const paint = () => { frame = 0; if (!live) return; const z = live.held.scale; lean += (Math.max(-8, Math.min(8, (x - last) * 0.9)) - lean) * 0.25; last = x; live.held.node.style.transform = `translate(${(x - x0) / z}px, ${(y - y0) / z}px) rotate(${lean.toFixed(2)}deg) scale(1.03)`; if (Math.abs(lean) > 0.1) frame = requestAnimationFrame(paint); };
      const begin = () => { settleReturn(el); live = {el, held: hold(el), place: null}; live.held.node.dataset.carried = ''; lift(live.held); el.dataset.lifted = ''; mark(el, true); if (typeof navigator !== 'undefined') navigator.vibrate?.(8); };
      // Touch waits for a short press, so the same finger can still scroll the page.
      if (!ready) timer = setTimeout(() => { ready = true; begin(); paint(); }, 220);
      const move = m => {
        if (m.pointerId !== activePointer) return;
        x = m.clientX; y = m.clientY;
        if (!live) { if (Math.hypot(x - x0, y - y0) < 5) return; if (!ready) { stop(); return; } begin(); }
        over(document.elementsFromPoint(x, y).map(n => n.closest(target)).find(p => p && !p.contains(el) && can(el, p) && box.contains(p)) || null);
        frame ||= requestAnimationFrame(paint);
        const edge = y < 60 ? -10 : y > innerHeight - 60 ? 10 : 0; if (edge) scrollBy(0, edge);
      };
      const stop = () => { activePointer = null; clearTimeout(timer); cancelAnimationFrame(frame); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('keydown', esc, true); };
      const back = () => {
        const {held, el: from} = live, {node} = held;
        mark(from, false); live = null;
        if (reduce.matches) { land(node); from.removeAttribute('data-lifted'); return; }
        const now = from.getBoundingClientRect();
        const animation = node.animate([{transform: node.style.transform}, {transform: `translate(${(now.x - held.rect.x) / held.scale}px, ${(now.y - held.rect.y) / held.scale}px)`}], {...spring(360, 0.12), fill: 'forwards'});
        const returning = {node, animation};
        returns.set(from, returning);
        // A rapid re-grab settles this exact copy before starting the next one.
        done(animation).then(() => { if (returns.get(from) === returning) settleReturn(from); });
      };
      const up = p => {
        if (p.pointerId !== activePointer) return;
        stop(); if (!live) return;
        // The click that ends a drag is not a click on what was dropped.
        const mute = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', mute, {capture: true, once: true}); setTimeout(() => removeEventListener('click', mute, true), 60);
        const {held, place} = live; if (!place) { back(); return; }
        const rect = held.node.getBoundingClientRect(), node = held.node; land(node); node.removeAttribute('data-carried'); node.style.transform = '';
        finish(el, place, {node, rect, scale: held.scale});
      };
      const cancel = p => { if (p && p.pointerId !== activePointer) return; stop(); if (live) back(); }, esc = k => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); cancel(); } };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('keydown', esc, true);
    });
    box.addEventListener('touchmove', e => { if (live && !live.keys) e.preventDefault(); }, {passive: false});
    box.addEventListener('contextmenu', e => { if (live) e.preventDefault(); });
    box.addEventListener('keydown', e => {
      if (activePointer !== null) return;
      const el = live?.keys ? live.el : e.target.closest?.(item); if (!el || (!live && e.target !== el)) return;
      const eat = () => { e.preventDefault(); e.stopPropagation(); };
      if (!live) { if (e.key !== ' ') return; const list = places(el); if (!list.length) return; eat(); settleReturn(el); live = {el, keys: true, list, at: -1, place: null}; el.dataset.lifted = ''; mark(el, true); voice(say(el)); return; }
      if (!live.keys) return;
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
      if (step) { eat(); live.at = (live.at + step + live.list.length) % live.list.length; const p = live.list[live.at]; over(p); p.scrollIntoView({block: 'nearest', inline: 'nearest'}); voice(say(el, p)); return; }
      if (e.key === ' ' || e.key === 'Enter') { eat(); const {place} = live; finish(el, place, place && hold(el)); if (el.isConnected) el.focus({preventScroll: true}); return; }
      if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') eat(); finish(el, null); voice('Put back'); }
    });
  }
  const name = el => el.getAttribute('aria-label') || el.dataset.name || el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60);
  let spoken;
  function voice(text) { if (!spoken) { spoken = document.createElement('div'); spoken.className = 'sr'; spoken.setAttribute('role', 'status'); document.body.append(spoken); } spoken.textContent = text; }

  // --- Charts: line, area, bars ------------------------------------------------------------------------------------
  const svg = (tag, set = {}, into) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(set)) if (v !== undefined && v !== null) n.setAttribute(k, v); into?.append(n); return n; };
  const nice = span => { const p = 10 ** Math.floor(Math.log10(span || 1)), n = span / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  /** A smooth line that never bulges past its own points. */
  function smooth(pts) {
    if (pts.length < 3) return 'M' + pts.map(p => p.join(' ')).join('L');
    const n = pts.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    let out = `M${pts[0].map(v => v.toFixed(2)).join(' ')}`;
    for (let i = 0; i < n - 1; i++) { const h = (pts[i + 1][0] - pts[i][0]) / 3; out += `C${[pts[i][0] + h, pts[i][1] + m[i] * h, pts[i + 1][0] - h, pts[i + 1][1] - m[i + 1] * h, ...pts[i + 1]].map(v => v.toFixed(2)).join(' ')}`; }
    return out;
  }
  let made = 0;
  /** kit.chart(el, {kind: 'area' | 'line' | 'bars', labels: ['Mon'], series: [{name, values, color, past}], format, axis, min, max, on})
   *  Bars stack when there is more than one series. `past: true` draws a quiet dashed comparison. */
  function chart(el, next) {
    const was = el.chart, now = el.chart = {kind: 'area', axis: true, format: n => n.toLocaleString(undefined, {maximumFractionDigits: 2}), ...was?.spec, ...next};
    el.chart = {spec: now, id: was?.id ?? ++made, shown: was?.shown, scale: was?.scale, at: null, frame: was?.frame};
    const c = el.chart, bars = now.kind === 'bars', points = now.labels.length, total = i => now.series.filter(s => !s.past).reduce((n, s) => n + (s.values[i] ?? 0), 0);
    const every = bars ? now.labels.map((_, i) => total(i)) : now.series.flatMap(s => s.values.filter(v => v != null));
    const lowest = Math.min(0, ...every), step = nice(((now.max ?? Math.max(0, ...every)) - (now.min ?? lowest) || 1) / 3), least = now.min ?? Math.floor(lowest / step + 1e-9) * step, high = now.max ?? (Math.ceil(Math.max(0, ...every) / step - 1e-9) * step || step), goal = {low: least, high};
    el.classList.add('chart'); el.tabIndex = 0; el.setAttribute('role', 'group');
    const from = c.shown?.length === now.series.length && c.shown[0].length === points ? c.shown : now.series.map(s => s.values.map(() => least)), lead = c.scale || goal;
    if (!was) known.add(el), resize.observe(el);
    el.replaceChildren(); const art = svg('svg', {'aria-hidden': 'true', focusable: 'false'}, el), box = document.createElement('div'); box.className = 'readout'; el.append(box);
    const table = document.createElement('table'); table.className = 'sr'; table.innerHTML = '<thead><tr><td></td></tr></thead><tbody></tbody>';
    for (const s of now.series) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = s.name; table.tHead.rows[0].append(th); }
    now.labels.forEach((l, i) => { const r = table.tBodies[0].insertRow(), th = document.createElement('th'); th.scope = 'row'; th.textContent = l; r.append(th); for (const s of now.series) r.insertCell().textContent = s.values[i] == null ? 'No data' : now.format(s.values[i]); });
    el.append(table);
    const color = (s, i) => s.color || (s.past ? 'var(--color-text-tertiary)' : `var(--color-data-${i + 1})`);
    c.draw = (values, scale) => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      const fs = parseFloat(getComputedStyle(el).fontSize), ticks = []; for (let v = goal.low; v <= goal.high + step / 1e6; v += step) ticks.push(+v.toFixed(10));
      const words = ticks.map(t => now.format(t)), left = now.axis ? Math.ceil(Math.max(...words.map(t => t.length)) * fs * 0.58) + 10 : 1, foot = now.axis ? fs + 12 : 2, top = now.axis ? fs * 0.6 : 3, right = now.axis ? 4 : 3;
      const X = bars ? i => left + (w - left - right) * (i + 0.5) / points : i => left + (w - left - right) * (points > 1 ? i / (points - 1) : 0.5), Y = v => top + (h - top - foot) * (1 - (v - scale.low) / (scale.high - scale.low || 1));
      c.at2 = {X, Y, w, h, left, right, values}; art.replaceChildren(); art.setAttribute('viewBox', `0 0 ${w} ${h}`);
      if (now.axis) {
        ticks.forEach((t, i) => { const y = Math.round(Y(t)) + 0.5; svg('line', {class: 'rule', x1: left, x2: w - right, y1: y, y2: y}, art); svg('text', {x: left - 10, y: y + fs * 0.34, 'text-anchor': 'end'}, art).textContent = words[i]; });
        const widest = Math.max(...now.labels.map(l => String(l).length)) * fs * 0.58 + 14, skip = Math.max(1, Math.ceil(widest / ((w - left - right) / Math.max(1, points - (bars ? 0 : 1)))));
        now.labels.forEach((l, i) => { if ((points - 1 - i) % skip) return; const t = svg('text', {x: X(i), y: h - 2, 'text-anchor': bars ? 'middle' : i === points - 1 ? 'end' : i === 0 ? 'start' : 'middle', 'data-i': i}, art); t.textContent = l; });
      }
      const cross = bars ? null : svg('line', {class: 'cross', y1: top, y2: h - foot}, art);
      if (bars) {
        const wide = Math.min(40, Math.max(3, (w - left - right) / points * (points > 20 ? 0.7 : 0.62))), r = Math.min(4, wide / 3);
        for (let i = 0; i < points; i++) { let base = Math.max(0, scale.low); const g = svg('g', {class: 'col', 'data-i': i}, art), stack = now.series.map((s, k) => [s, k]).filter(([s]) => !s.past && s.values[i] != null);
          stack.forEach(([s, k], n) => { const v = values[k][i], y = Y(base), up = v < 0 ? -1 : 1, tall = Math.max(v ? 1.5 : 0, Math.abs(y - Y(base + v)) - (n < stack.length - 1 ? 2 : 0)), x = X(i) - wide / 2, q = Math.min(r, tall) * up, end = y - tall * up; if (tall > 0) svg('path', {d: `M${x} ${y}V${end + q}Q${x} ${end} ${x + Math.abs(q)} ${end}H${x + wide - Math.abs(q)}Q${x + wide} ${end} ${x + wide} ${end + q}V${y}Z`, style: `--c:${color(s, k)};fill:var(--c)`}, g); base += v; }); }
      } else now.series.forEach((s, k) => {
        const runs = [[]]; s.values.forEach((v, i) => { if (v == null) runs.push([]); else runs.at(-1).push([X(i), Y(values[k][i])]); });
        for (const run of runs.filter(r => r.length)) {
          const d = smooth(run);
          if (now.kind === 'area' && !s.past) { const id = `fade-${c.id}-${k}`, g = svg('linearGradient', {id, x1: 0, x2: 0, y1: 0, y2: 1}, art); svg('stop', {offset: 0, style: `stop-color:${color(s, k)};stop-opacity:0.2`}, g); svg('stop', {offset: 1, style: `stop-color:${color(s, k)};stop-opacity:0`}, g); svg('path', {d: `${d}L${run.at(-1)[0]} ${h - foot}L${run[0][0]} ${h - foot}Z`, fill: `url(#${id})`}, art); }
          svg('path', {class: 'line', d, 'data-past': s.past ? '' : null, style: `--c:${color(s, k)}`}, art);
        }
      });
      if (!bars) now.series.forEach((s, k) => svg('circle', {class: 'pin', r: 4.5, 'data-k': k, style: `--c:${color(s, k)}`}, art));
      if (c.at !== null) point(el, c.at, cross);
    };
    c.pick = (x, touch) => { const g = c.at2; if (!g) return; let i = Math.round(bars ? (x - g.left) / (g.w - g.left - g.right) * points - 0.5 : (x - g.left) / (g.w - g.left - g.right) * (points - 1)); show(el, Math.max(0, Math.min(points - 1, i))); };
    cancelAnimationFrame(c.frame);
    const values = now.series.map(s => s.values.map(v => v ?? least)), begin = performance.now(), time = was ? 520 : 640;
    const run = t => { const u = Math.min(1, Math.max(0, (t - begin) / time)), e = 1 - (1 - u) ** 4, mix = (a, b) => a + (b - a) * e; c.shown = values.map((row, k) => row.map((v, i) => mix(from[k][i], v))); c.scale = {low: mix(lead.low, goal.low), high: mix(lead.high, goal.high)}; c.draw(c.shown, c.scale); if (u < 1) c.frame = requestAnimationFrame(run); };
    if (reduce.matches || !el.offsetWidth) { c.shown = values; c.scale = goal; c.draw(values, goal); } else run(begin);
    return el;
  }
  function point(el, i) {
    const c = el.chart, {X, Y, w, values} = c.at2, art = el.firstElementChild, x = X(i), cross = one('.cross', art), box = one(':scope > .readout', el);
    if (cross) { cross.setAttribute('x1', x); cross.setAttribute('x2', x); }
    for (const p of all('.pin', art)) { const v = c.spec.series[p.dataset.k].values[i]; p.style.display = v == null ? 'none' : ''; p.setAttribute('cx', x); p.setAttribute('cy', Y(values[p.dataset.k][i])); }
    for (const n of all('.col, text[data-i]', art)) n.toggleAttribute(n.tagName === 'text' ? 'data-at' : 'data-on', +n.dataset.i === i);
    const wide = box.offsetWidth, right = x + 14 + wide <= w; box.style.translate = `${Math.max(0, right ? x + 14 : x - 14 - wide)}px 0`;
  }
  function show(el, i) {
    const c = el.chart, box = one(':scope > .readout', el), {spec} = c; if (c.at === i) return;
    const first = c.at === null; c.at = i; box.replaceChildren(); const head = document.createElement('small'); head.textContent = spec.labels[i]; box.append(head);
    spec.series.forEach((s, k) => { const row = document.createElement('span'), b = document.createElement('b'); row.style.setProperty('--c', s.color || (s.past ? 'var(--color-text-tertiary)' : `var(--color-data-${k + 1})`)); row.append(s.name); b.textContent = s.values[i] == null ? 'No data' : spec.format(s.values[i]); row.append(b); box.append(row); });
    if (first) box.style.transition = 'opacity 120ms'; point(el, i); el.dataset.at = i; if (first) { box.offsetWidth; box.style.transition = ''; }
    if (typed) voice(`${spec.labels[i]}: ${spec.series.map(s => `${s.name} ${s.values[i] == null ? 'no data' : spec.format(s.values[i])}`).join(', ')}`);
    spec.on?.(i);
  }
  const rest = el => { if (!el.chart || el.chart.at === null) return; el.chart.at = null; delete el.dataset.at; for (const n of all('[data-at], [data-on]', el)) { n.removeAttribute('data-at'); n.removeAttribute('data-on'); } el.chart.spec.on?.(null); };
  for (const type of ['pointermove', 'pointerdown']) document.addEventListener(type, e => { const el = e.target.closest?.('.chart'); if (el?.chart) el.chart.pick((e.clientX - el.getBoundingClientRect().x) / zoom(el)); });
  document.addEventListener('pointerout', e => { const el = e.target.closest?.('.chart'); if (el && !el.contains(e.relatedTarget) && e.pointerType !== 'touch') rest(el); });
  document.addEventListener('focusout', e => { if (e.target.chart) rest(e.target); });
  document.addEventListener('keydown', e => { const el = e.target, c = el.chart; if (!c) return; const n = c.spec.labels.length, go = {ArrowRight: c.at === null ? 0 : Math.min(n - 1, c.at + 1), ArrowLeft: c.at === null ? n - 1 : Math.max(0, c.at - 1), Home: 0, End: n - 1}[e.key]; if (go !== undefined) { e.preventDefault(); show(el, go); } else if (e.key === 'Escape') rest(el); });

  let quiet;
  /** How much of the bottom of the screen is taken by a tab bar, a total or a tray, in pixels. */
  function clearance() {
    const stage = one('.phone')?.getBoundingClientRect(), floor = Math.min(innerHeight, stage?.bottom ?? innerHeight), middle = stage ? stage.x + stage.width / 2 : innerWidth / 2; let top = floor;
    for (const hit of document.elementsFromPoint(middle, floor - 4)) for (let n = hit; n && n !== document.body; n = n.parentElement) { if (!/fixed|sticky/.test(getComputedStyle(n).position) || n.matches('dialog, [popover]')) continue; const r = n.getBoundingClientRect(); if (r.height < innerHeight * 0.6) top = Math.min(top, r.top); }
    return Math.max(0, innerHeight - top);
  }
  function toast(message, {action, run, duration = 5000} = {}) {
    let el = one('body > .toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.popover = 'manual'; el.setAttribute('role', 'status'); el.innerHTML = '<span></span>'; el.addEventListener('pointerenter', () => clearTimeout(quiet)); el.addEventListener('pointerleave', () => hush(2500)); document.body.append(el); }
    if (el.matches(':popover-open')) el.hidePopover();
    el.style.setProperty('--lift', clearance() + 'px');
    el.showPopover(); el.firstChild.textContent = message; one('button', el)?.remove();
    if (action) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.dataset.size = 'sm'; b.textContent = action; b.onclick = () => { hush(0); run?.(); }; el.append(b); }
    el.offsetWidth; el.dataset.on = ''; hush(duration);
  }
  function hush(ms) { clearTimeout(quiet); quiet = setTimeout(() => { const el = one('body > .toast'); if (!el) return; delete el.dataset.on; setTimeout(() => { if (el.dataset.on === undefined && el.matches(':popover-open')) el.hidePopover(); }, 200); }, ms); }

  // --- Layers: place a menu beside its button, flip when there is no room --------------------------------------
  function place(panel, trigger) {
    const z = zoom(panel), t = trigger.getBoundingClientRect(), w = panel.offsetWidth * z, h = panel.offsetHeight * z, vw = root.clientWidth, vh = innerHeight, end = panel.dataset.align === 'end' || t.x + w > vw - 8;
    const x = Math.max(8, Math.min(end ? t.right - w : t.x, vw - w - 8)), below = t.bottom + 6 + h <= vh - 8 || t.y < h + 14, y = Math.max(8, Math.min(below ? t.bottom + 6 : t.y - h - 6, vh - h - 8));
    panel.style.left = x / z + 'px'; panel.style.top = y / z + 'px'; panel.style.transformOrigin = `${end ? 'right' : 'left'} ${below ? 'top' : 'bottom'}`;
  }
  const rows = list => all('.menu-item:not([aria-disabled="true"], :disabled)', list);
  const triggerOf = panel => (pressed?.closest?.(`[popovertarget="${panel.id}"]`)) || (document.activeElement?.getAttribute?.('popovertarget') === panel.id ? document.activeElement : one(`[popovertarget="${panel.id}"]`));
  document.addEventListener('toggle', e => {
    const panel = e.target;
    if (!panel.matches?.('.menu[popover], .popover[popover]') || panel.closest('[data-pick]')) return;
    const trigger = triggerOf(panel), open = e.newState === 'open';
    if (trigger) trigger.setAttribute('aria-expanded', String(open));
    if (open && trigger) { place(panel, trigger); if (typed && panel.classList.contains('menu')) rows(panel)[0]?.focus({preventScroll: true}); }
  }, true);
  document.addEventListener('beforetoggle', e => { const p = e.target; if (e.newState === 'open' && p.matches?.('.menu[popover], .popover[popover]') && !p.closest('[data-pick]')) requestAnimationFrame(() => { const t = triggerOf(p); if (t && p.matches(':popover-open')) place(p, t); }); }, true);

  // --- Picker: the list opens over the button, and the row you choose becomes the button ------------------------
  const picker = box => ({button: one('button', box), list: one('.menu', box), label: one('[data-label]', box)});
  const choice = list => one('[role="option"][aria-selected="true"]', list) || one('[role="option"]', list);
  /** A picker is named after its field and says its value: aria-label="Room" becomes "Room: Main room". */
  function speak(box, text) { const {button, label} = picker(box); if (!button) return; const field = button.dataset.field ??= button.getAttribute('aria-label') || ''; if (field) button.setAttribute('aria-label', `${field}: ${text ?? (label || button).textContent.trim()}`); }
  function boxFor(row, list, button, label) {
    const z = zoom(list), rect = el => { const q = el.getBoundingClientRect(); return {x: q.x / z, y: q.y / z, width: q.width / z, height: q.height / z}; };
    const L = rect(list), r = rect(row), b = rect(button), pad = rect(label || button).x - b.x;
    const left = Math.max(0, rect(one('[data-text]', row) || row).x + (one('[data-text]', row) ? 0 : parseFloat(getComputedStyle(row).paddingLeft)) - pad - L.x), mid = r.y + r.height / 2 - L.y;
    return {clip: `inset(${Math.max(0, mid - b.height / 2)}px ${Math.max(0, L.width - left - b.width)}px ${Math.max(0, L.height - mid - b.height / 2)}px ${left}px round ${getComputedStyle(button).borderRadius})`, x: b.x - L.x - left, y: b.y + b.height / 2 - L.y - mid};
  }
  // Sample the live fold before measuring the resting list. Leave unrelated animations alone.
  function interruptPicker(list) {
    const moves = list.getAnimations({subtree: true}).filter(a => a.id === 'picker');
    if (!moves.length) return;
    const {clipPath, translate, opacity} = getComputedStyle(list);
    for (const move of moves) move.cancel();
    if (list.getClientRects().length) return {clipPath, translate, opacity};
  }
  function openPicker(box) {
    const {button, list, label} = picker(box);
    if (list.matches(':popover-open')) return;
    const painted = list.getBoundingClientRect(), start = interruptPicker(list);
    list.style.transition = 'none'; list.showPopover(); button.setAttribute('aria-expanded', 'true');
    const z = zoom(list), b = button.getBoundingClientRect(), row = choice(list), w = list.offsetWidth * z, h = list.offsetHeight * z, end = b.x + w > root.clientWidth - 8 || box.dataset.align === 'end';
    list.style.left = Math.max(8, end ? b.right - w : b.x) / z + 'px';
    list.style.top = Math.max(8, Math.min(b.y + b.height / 2 - (row.offsetTop + row.offsetHeight / 2) * z, innerHeight - h - 8)) / z + 'px';
    for (const o of all('[role="option"]', list)) o.tabIndex = -1;
    row.focus({preventScroll: true});
    if (!instant()) {
      // A different row now lines up with the button. Rebase the live translation on the new origin.
      const from = boxFor(row, list, button, label), now = list.getBoundingClientRect();
      if (start) start.translate = `${(painted.x - now.x) / z}px ${(painted.y - now.y) / z}px`;
      list.animate([start || {clipPath: from.clip, translate: `${from.x}px ${from.y}px`, opacity: 1}, {clipPath: 'inset(-60px round 12px)', translate: '0 0', opacity: 1}], {id: 'picker', duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)'});
      if (!start) for (const o of all('[role="option"]', list)) if (o !== row) o.animate([{opacity: 0}, {opacity: 1}], {id: 'picker', duration: 180, easing: 'ease-out'});
    }
  }
  function choose(box, row) {
    const {button, list, label} = picker(box), changed = row.getAttribute('aria-selected') !== 'true', text = (one('[data-text]', row) || row).textContent.trim();
    if (!list.matches(':popover-open')) return;
    const start = interruptPicker(list);
    for (const o of all('[role="option"]', list)) o.setAttribute('aria-selected', String(o === row));
    if (label) label.textContent = text;
    speak(box); button.setAttribute('aria-expanded', 'false');
    // Native close and focus happen now. Only the paint stays in the top layer for the exit.
    if (!instant() && CSS.supports('transition-behavior', 'allow-discrete')) {
      const end = boxFor(row, list, button, label);
      list.style.transition = 'display 190ms allow-discrete, overlay 190ms allow-discrete';
      list.animate([start || {clipPath: 'inset(0 round 12px)', translate: '0 0', opacity: 1}, {opacity: 1, offset: 0.7}, {clipPath: end.clip, translate: `${end.x}px ${end.y}px`, opacity: 0}], {id: 'picker', duration: 190, easing: 'cubic-bezier(0.3, 0, 0.1, 1)'});
      for (const n of all('[role="option"], .glide', list)) if (n !== row) n.animate([{opacity: 1}, {opacity: 0}, {opacity: 0}], {id: 'picker', duration: 190});
    }
    list.hidePopover();
    button.focus({preventScroll: true});
    if (changed) box.dispatchEvent(new CustomEvent('change', {bubbles: true, detail: {value: row.dataset.value ?? text, label: text}}));
  }

  document.addEventListener('click', e => {
    const t = e.target, box = t.closest?.('[data-pick]');
    if (box) { const row = t.closest('[role="option"]'); if (row) { choose(box, row); return; } if (t.closest('button') === picker(box).button) { const {list} = picker(box); if (box.shut) { box.shut = false; return; } if (list.matches(':popover-open')) list.hidePopover(); else openPicker(box); return; } }
    const open = t.closest?.('[data-open]'); if (open) { const d = document.getElementById(open.dataset.open); if (d?.showModal && !d.open) { if (document.activeElement !== open) open.focus({preventScroll: true}); d.showModal(); if (!one('[autofocus]', d)) { d.tabIndex = -1; d.focus({preventScroll: true}); } } return; }
    const shut = t.closest?.('[data-close]'); if (shut) { shut.closest('dialog')?.close(shut.value); return; }
    if (t.matches?.('dialog.sheet, dialog[data-light]') && t.open) { const r = t.getBoundingClientRect(); if (e.clientX < r.x || e.clientX > r.right || e.clientY < r.y || e.clientY > r.bottom) t.close(); return; }
    const item = t.closest?.('.menu-item'), menu = item?.closest('.menu[popover]'); if (menu && !item.matches('[role="menuitemcheckbox"], [data-stay]')) menu.hidePopover();
    const tab = t.closest?.('.segmented > button, .tabs > [role="tab"]'); if (tab) select(tab);
    const link = t.closest?.('.rail[popover] a'); if (link) { const rail = link.closest('.rail'); if (rail.matches(':popover-open')) rail.hidePopover(); }
  });
  // A press outside closes the picker natively. Remember it, so the same press on the button does not open it again.
  document.addEventListener('beforetoggle', e => { const box = e.target.closest?.('[data-pick]'); if (!box || e.newState !== 'closed') return; const {button} = picker(box); button.setAttribute('aria-expanded', 'false'); if (!typed && pressed && button.contains(pressed)) { box.shut = true; setTimeout(() => { box.shut = false; }, 250); } }, true);

  document.addEventListener('keydown', e => {
    const at = document.activeElement, list = at?.closest?.('.menu'), box = at?.closest?.('[data-pick]');
    if (box && at === picker(box).button && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openPicker(box); return; }
    if (list && at.classList.contains('menu-item')) {
      const set = rows(list), i = set.indexOf(at), go = n => { e.preventDefault(); set[(n + set.length) % set.length]?.focus(); };
      if (e.key === 'ArrowDown') return go(i + 1); if (e.key === 'ArrowUp') return go(i - 1); if (e.key === 'Home') return go(0); if (e.key === 'End') return go(set.length - 1);
      if (e.key === 'Tab') { list.hidePopover?.(); return; }
      if (box && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choose(box, at); return; }
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && e.key !== ' ') { const next = [...set.slice(i + 1), ...set.slice(0, i + 1)].find(o => o.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); if (next) { e.preventDefault(); next.focus(); } }
      return;
    }
    const group = at?.closest?.('.segmented, .tabs[role="tablist"]');
    if (group && at.matches('button, [role="tab"]') && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      const set = [...group.children].filter(n => n.matches('button, [role="tab"]')), i = set.indexOf(at), next = e.key === 'Home' ? set[0] : e.key === 'End' ? set.at(-1) : set[(i + (e.key === 'ArrowRight' ? 1 : -1) + set.length) % set.length];
      e.preventDefault(); next.focus(); select(next); return;
    }
    if (e.key === 'Enter' && at?.matches?.('tr[tabindex], [data-open][tabindex]:not(button, a)')) { e.preventDefault(); at.click(); return; }
    // Shortcuts: data-key="/" or data-key="mod+k" on the control they reach.
    const typing = at?.matches?.('input, textarea, select, [contenteditable="true"]'), name = (e.metaKey || e.ctrlKey ? 'mod+' : '') + e.key.toLowerCase();
    if ((typing && !name.startsWith('mod+')) || one('dialog[open]')) return;
    const target = one(`[data-key="${CSS.escape(name)}"]`); if (target) { e.preventDefault(); if (target.matches('input, textarea')) { target.focus(); target.select?.(); } else target.click(); }
  });

  // --- One highlight that slides, instead of many that blink ----------------------------------------------------
  function glide(e) {
    const item = e.target.closest?.('.menu > .menu-item'), menu = item?.parentElement;
    if (!menu) return;
    let el = one(':scope > .glide', menu);
    if (!el) { el = document.createElement('span'); el.className = 'glide'; el.setAttribute('role', 'presentation'); menu.prepend(el); }
    const first = el.dataset.on === undefined; if (first) el.style.transition = 'none';
    el.style.inlineSize = item.offsetWidth + 'px'; el.style.blockSize = item.offsetHeight + 'px'; el.style.translate = `${item.offsetLeft}px ${item.offsetTop}px`; el.dataset.on = '';
    if (first) { el.offsetWidth; el.style.transition = ''; }
  }
  document.addEventListener('pointerover', glide); document.addEventListener('focusin', glide);
  document.addEventListener('pointerout', e => { const menu = e.target.closest?.('.menu'); if (menu && !menu.contains(e.relatedTarget)) { const g = one(':scope > .glide', menu); if (g) delete g.dataset.on; } });

  // --- Segmented controls and tabs share one moving thumb -------------------------------------------------------
  const chosen = group => [...group.children].find(n => n.matches('[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [aria-current], :has(> input:checked)'));
  function thumb(group, animate = true) {
    const on = chosen(group); let el = one(':scope > .thumb', group);
    if (!on || !on.offsetWidth) { el?.remove(); delete group.dataset.ready; return; }
    if (!el) { el = document.createElement('span'); el.className = 'thumb'; el.setAttribute('role', 'presentation'); group.prepend(el); animate = false; }
    if (!animate) el.style.transition = 'none';
    el.style.inlineSize = on.offsetWidth + 'px';
    if (group.classList.contains('segmented')) { el.style.blockSize = on.offsetHeight + 'px'; el.style.translate = `${on.offsetLeft}px ${on.offsetTop}px`; } else el.style.translate = on.offsetLeft + 'px 0';
    group.dataset.ready = '';
    if (!animate) { el.offsetWidth; el.style.transition = ''; }
  }
  /** kit.select(button), or kit.select(control, 'week') for a segmented control, tabs or picker. It sends `change` when the
   *  choice changed. Pass {quiet: true} when your own state already knows, as in Undo. */
  function select(item, value, {quiet = false} = {}) {
    if (value !== undefined) {
      const of = n => n.dataset.value ?? (n.value || (one('[data-text]', n) || n).textContent.trim()), rows = all(item.matches('[data-pick]') ? '[role="option"]' : ':scope > button, :scope > [role="tab"]', item), next = rows.find(n => of(n) === String(value));
      if (!next) throw new Error(`No choice "${value}". Choices: ${rows.map(of).join(', ')}`);
      if (!item.matches('[data-pick]')) return select(next, undefined, {quiet});
      const {label} = picker(item), text = (one('[data-text]', next) || next).textContent.trim(), moved = next.getAttribute('aria-selected') !== 'true';
      for (const o of rows) o.setAttribute('aria-selected', String(o === next));
      if (label && label.textContent.trim() !== text) swap(label, text); speak(item, text);
      if (moved && !quiet) item.dispatchEvent(new CustomEvent('change', {bubbles: true, detail: {value: of(next), label: text}}));
      return;
    }
    const group = item.parentElement, attr = item.getAttribute('role') === 'tab' ? 'aria-selected' : item.getAttribute('role') === 'radio' ? 'aria-checked' : 'aria-pressed', was = chosen(group);
    if (was === item && attr !== 'aria-pressed') return;
    for (const n of group.children) if (n.matches('button, [role="tab"]')) { n.setAttribute(attr, String(n === item)); if (attr === 'aria-selected') { n.tabIndex = n === item ? 0 : -1; const panel = document.getElementById(n.getAttribute('aria-controls')); if (panel) panel.hidden = n !== item; } }
    thumb(group);
    if (was !== item && !quiet) group.dispatchEvent(new CustomEvent('change', {bubbles: true, detail: {value: item.dataset.value ?? (item.value || item.textContent.trim())}}));
  }
  document.addEventListener('change', e => { const g = e.target.closest?.('.segmented'); if (g && e.target.matches('input')) thumb(g); });

  // --- Sheets follow the finger ----------------------------------------------------------------------------------
  document.addEventListener('pointerdown', e => {
    const grip = e.target.closest?.('.grab'), sheet = grip?.closest('dialog.sheet[open]');
    if (!sheet || e.button || !e.isPrimary) return;
    // Catch a moving sheet at its painted position, including a second grab during the return.
    const drag = new AbortController(), options = {signal: drag.signal}, z = zoom(sheet);
    const offset = sheet.getBoundingClientRect().top / z - sheet.offsetTop;
    const {transition, translate} = sheet.style;
    let y = offset, last = e.clientY, then = e.timeStamp, speed = 0;
    grip.setPointerCapture(e.pointerId);
    sheet.style.transition = 'none'; sheet.style.translate = `0 ${offset}px`;
    const move = m => {
      if (m.pointerId !== e.pointerId) return;
      y = offset + (m.clientY - e.clientY) / z;
      if (y < 0) y = -Math.sqrt(-y) * 2;
      speed = 0.6 * speed + 0.4 * (m.clientY - last) / Math.max(1, m.timeStamp - then);
      last = m.clientY; then = m.timeStamp; sheet.style.translate = `0 ${y}px`;
    };
    const release = p => {
      if (p.type !== 'beforetoggle' && p.pointerId !== e.pointerId) return;
      drag.abort();
      const height = sheet.offsetHeight; // flush the last drag position before restoring transitions
      sheet.style.transition = transition; sheet.style.translate = translate;
      if (p.type === 'pointerup' && (y > height * 0.35 || (speed > 0.5 && p.timeStamp - then < 100))) sheet.close();
    };
    grip.addEventListener('pointermove', move, options);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) grip.addEventListener(type, release, options);
    sheet.addEventListener('beforetoggle', release, options);
  });

  // --- Tooltips: a short wait on hover, none on focus -------------------------------------------------------------
  let tip, wait;
  function hint(el) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.popover = 'manual'; tip.setAttribute('role', 'presentation'); document.body.append(tip); }
    tip.textContent = el.dataset.tip; if (tip.matches(':popover-open')) tip.hidePopover(); tip.showPopover();
    const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, above = r.y > h + 14;
    tip.style.left = Math.max(8, Math.min(r.x + r.width / 2 - w / 2, root.clientWidth - w - 8)) + 'px'; tip.style.top = (above ? r.y - h - 7 : r.bottom + 7) + 'px'; tip.dataset.on = '';
  }
  const hide = () => { clearTimeout(wait); if (tip?.matches(':popover-open')) { delete tip.dataset.on; tip.hidePopover(); } };
  document.addEventListener('pointerover', e => { const el = e.target.closest?.('[data-tip]'); if (!el || e.pointerType === 'touch') return; clearTimeout(wait); wait = setTimeout(() => hint(el), tip?.matches(':popover-open') ? 0 : 420); });
  document.addEventListener('pointerout', e => { const el = e.target.closest?.('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-tip]'); if (el && typed) hint(el); }); document.addEventListener('focusout', hide); document.addEventListener('pointerdown', hide, true); addEventListener('scroll', hide, true);

  // --- Views for a page with no router: <a href="#/orders"> shows <section data-view="orders"> ---------------------
  function route(first) {
    const views = all('[data-view]'); if (!views.length) return;
    const want = decodeURIComponent(location.hash.replace(/^#\/?/, '').split('/')[0]), view = views.find(v => v.dataset.view === want) || views[0];
    for (const v of views) v.hidden = v !== view;
    for (const a of all('a[href^="#/"]')) if (a.closest('.nav, .dock, .tabs')) { if (a.getAttribute('href') === '#/' + view.dataset.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    for (const g of all('.tabs')) thumb(g);
    const h = one('h1, [data-title]', view); if (h) document.title = h.textContent.trim() + (root.dataset.site ? ' · ' + root.dataset.site : '');
    if (first === true) return;
    scrollTo(0, 0); if (h) { h.tabIndex = -1; h.focus({preventScroll: true}); h.style.outline = 'none'; }
    document.dispatchEvent(new CustomEvent('view', {detail: {view: view.dataset.view}}));
  }
  addEventListener('hashchange', route);

  // --- Chapters: the list beside the reading marks the part that has reached the middle of the screen ---------------
  const spy = new IntersectionObserver(list => { for (const {target, isIntersecting} of list) if (isIntersecting) here(target.chapter); }, {rootMargin: '-38% 0px -61%'});
  function here(link) { for (const a of link.parentElement.children) if (a === link) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }

  // --- Sliders: the fill follows the thumb -------------------------------------------------------------------------
  const slide = el => { const lo = Number(el.min) || 0, hi = el.max === '' ? 100 : Number(el.max); el.style.setProperty('--v', hi > lo ? ((el.value - lo) / (hi - lo) * 100).toFixed(2) : 0); };
  document.addEventListener('input', e => { if (e.target.matches?.('.range')) slide(e.target); });

  // --- Set up what is on the page, and what arrives later ----------------------------------------------------------
  const fit = el => { const next = (el.clientWidth / (Number(getComputedStyle(el).getPropertyValue('--design')) || 1240)).toFixed(4); if (el.style.getPropertyValue('--fit') !== next) el.style.setProperty('--fit', next); };
  // Measured in the next frame, so a new size never resizes itself inside the same one.
  const sizes = new ResizeObserver(list => requestAnimationFrame(() => { for (const {target: el} of list) if (el.classList.contains('frame')) fit(el); else thumb(el, false); }));
  function wire(scope = document) {
    globalThis.marks?.fill(scope);
    for (const el of all('.segmented, .tabs, .frame', scope)) if (!known.has(el)) { known.add(el); if (el.classList.contains('frame')) fit(el); sizes.observe(el); }
    for (const el of all('[data-chart]', scope)) if (!el.chart) try { chart(el, JSON.parse(el.dataset.chart)); } catch (e) { console.error('data-chart needs JSON', e); }
    for (const el of all('[data-tip]:not([aria-label], [aria-labelledby])', scope)) if (!el.textContent.trim()) el.setAttribute('aria-label', el.dataset.tip);
    for (const el of all('[data-pick]', scope)) speak(el);
    for (const el of all('.range', scope)) slide(el);
    for (const a of all('.chapters > nav > a[href^="#"]', scope)) {
      const part = document.getElementById(a.hash.slice(1)); if (!part || known.has(part)) continue;
      known.add(part); part.chapter = a; spy.observe(part); if (a === a.parentElement.firstElementChild) here(a);
    }
    // A label that hides on phones still names its button.
    for (const el of all('.wide', scope)) { const b = el.closest('button, a'); if (b && !b.hasAttribute('aria-label')) b.setAttribute('aria-label', b.textContent.trim()); }
    for (const t of all('.table[data-stack]', scope)) if (!t.hasAttribute('role')) { t.setAttribute('role', 'table'); for (const [s, r] of [['thead, tbody', 'rowgroup'], ['tr', 'row'], ['td', 'cell'], ['thead th', 'columnheader'], ['tbody th', 'rowheader']]) for (const n of all(s, t)) if (!n.hasAttribute('role')) n.setAttribute('role', r); }
  }
  let queued = false;
  function start() {
    wire(); route(true); document.fonts?.ready.then(() => { for (const g of all('.segmented, .tabs')) thumb(g, false); });
    new MutationObserver(list => { if (queued || !list.some(m => m.addedNodes.length && !m.target.closest?.('.chart, .flight'))) return; queued = true; requestAnimationFrame(() => { queued = false; wire(); }); }).observe(document.body, {childList: true, subtree: true});
  }
  globalThis.kit = {travel, hold, swap, reflow, count, radiate, morph, unfold, drag, chart, toast, spring, wire, select, get reduced() { return reduce.matches; }};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
