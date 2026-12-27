// One firing, told by one curve. Hours since Thursday 13:00 go in; degrees, the colour of the heat, the bend of each cone and the
// sentence come out. Everything on the stage is drawn from those.
const byId = id => document.getElementById(id), put = (el, attrs) => { for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
const make = (name, attrs, parent) => { const el = put(document.createElementNS('http://www.w3.org/2000/svg', name), attrs); parent?.append(el); return el; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = c => `rgb(${c.map(Math.round).join(' ')})`, clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

const TOP = 1222, OFF = 8.45, PLAN = [[0, 20], [1.4, 120], [1.9, 120], [6.5, 1120], [8.2, TOP], [OFF, TOP]];
const heat = h => {
  if (h >= OFF) return 20 + (TOP - 20) * Math.exp((OFF - h) / 4.86);
  const i = Math.max(1, PLAN.findIndex(([at]) => at >= h)), [a, from] = PLAN[i - 1], [b, to] = PLAN[i];
  return from + (to - from) * clamp((h - a) / (b - a));
};
// What a hot thing looks like, from the first dull red to the pale yellow of cone 6.
const GLOW = [[20, [34, 29, 27]], [480, [40, 27, 24]], [580, [66, 19, 13]], [700, [122, 24, 12]], [820, [176, 40, 14]], [940, [217, 74, 22]], [1060, [240, 122, 44]], [1160, [250, 170, 82]], [1222, [255, 205, 130]]];
const colour = t => { const i = Math.max(1, GLOW.findIndex(([at]) => at >= t)), [a, from] = GLOW[i - 1] || GLOW.at(-2), [b, to] = GLOW[i] || GLOW.at(-1); return mix(from, to, clamp((t - a) / (b - a))); };
const clock = h => { const at = new Date(2026, 5, 11, 13, Math.round(h * 60 / 5) * 5); return `${at.toLocaleDateString('en-GB', {weekday: 'short'})} ${at.toTimeString().slice(0, 5)}`; };
const story = h => {
  const t = heat(h);
  if (h < 1.9) return 'Drying the load. The lid is still propped open.';
  if (h < OFF) return t < 573 ? 'Climbing 220° an hour.' : t < 1120 ? 'Past 573°, where a rushed pot cracks.' : t < 1186 ? 'Slowing down for the last hundred degrees.' : t < 1220 ? 'Cone 5 is down. Cone 6 is starting to lean.' : 'Cone 6 is down. Holding 15 minutes.';
  return t > 900 ? 'Off. The lid stays shut.' : t > 573 ? 'Cooling. The glaze has set.' : t > 61 ? 'Still too hot to open.' : 'Cool enough. The lid can come off.';
};

// --- The view through the hole ---------------------------------------------------------------------------------------------------
const view = byId('view'), C = 220, R = 172, defs = make('defs', {}, view);
make('clipPath', {id: 'mouth'}, defs).append(make('circle', {cx: C, cy: C, r: R}));
const shade = (id, stops, more = {}) => { const g = make('radialGradient', {id, gradientUnits: 'userSpaceOnUse', cx: C, cy: C, r: R, ...more}, defs); return stops.map(offset => make('stop', {offset}, g)); };
const back = shade('back', [0, 0.72, 1], {cy: C - 24}), brick = shade('brick', [0.795, 0.86, 1], {r: 216}), front = shade('front', [0, 1], {cy: 300, r: 190});
make('circle', {cx: C, cy: C, r: 216, fill: 'url(#brick)'}, view);
const inside = make('g', {'clip-path': 'url(#mouth)'}, view);
make('circle', {cx: C, cy: C, r: R, fill: 'url(#back)'}, inside);
// The heating wires lie in grooves around a round wall, so each one is an arc that flattens towards eye level.
const coils = [[96, 20], [150, 12], [204, 4], [258, -5]].map(([y, lift]) => [5, 1.6].map(w => make('path', {d: `M20 ${y + lift} Q${C} ${y - lift} 420 ${y + lift}`, fill: 'none', 'stroke-width': w}, inside)));
make('path', {d: 'M20 306 H420 V420 H20 Z', fill: 'url(#front)'}, inside);
const lip = make('path', {d: 'M20 306 H420', 'stroke-width': 1.5, fill: 'none'}, inside), pad = make('path', {d: 'M92 306 l5 -15 h246 l5 15 z'}, inside);
const cones = [{x: 118, from: 1130, to: 1186}, {x: 208, from: 1180, to: 1222}, {x: 298, from: 1212, to: 1250}].map(c => ({...c, body: make('path', {}, inside), side: make('path', {}, inside), edge: make('path', {fill: 'none', 'stroke-width': 1.2, 'stroke-linecap': 'round'}, inside)}));
// A pyrometric cone softens and bows over. The thin tip leads, and a finished one touches the pad.
function bend(x, amount) {
  const left = [], mid = [], right = [], n = 28, tall = 122; let px = x, py = 292;
  for (let i = 0; i <= n; i++) {
    const s = i / n, lean = 0.13 + amount * 2.96 * s ** (1 + 0.8 * (1 - amount)), half = 14 * (1 - s) + 2.4, side = [Math.cos(lean), Math.sin(lean)];
    left.push([px - side[0] * half, py - side[1] * half]); mid.push([px + side[0] * half * 0.3, py + side[1] * half * 0.3]); right.unshift([px + side[0] * half, py + side[1] * half]);
    px += side[1] * tall / n; py -= side[0] * tall / n;
  }
  const line = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  return [line([...left, ...right]) + 'Z', line([...mid, ...right]) + 'Z', line(left)];
}
function look(h) {
  const now = heat(h), most = h < OFF ? now : TOP, here = colour(now), black = [14, 11, 10], white = [255, 244, 220], lit = clamp((now - 480) / 740), warm = clamp((now - 300) / 380), on = h > 1.9 && h < OFF;
  const paint = (stops, colours) => stops.forEach((stop, i) => stop.setAttribute('stop-color', css(colours[i])));
  paint(back, [mix(here, white, lit * 0.3), here, mix(here, black, 0.3 - lit * 0.1)]); paint(brick, [mix(here, black, 0.3), mix(here, black, 0.62), mix(here, black, 0.94)]); paint(front, [mix(here, black, 0.3 - lit * 0.08), mix(here, black, 0.62)]);
  for (const [wide, thin] of coils) { put(wide, {stroke: css(mix(here, black, 0.2 - lit * 0.1))}); put(thin, {stroke: css(on ? mix(here, white, 0.18 + lit * 0.5) : mix(here, black, 0.34))}); }
  lip.setAttribute('stroke', css(mix(here, white, 0.2 + lit * 0.3))); pad.setAttribute('fill', css(mix(here, black, 0.34 - lit * 0.14)));
  for (const c of cones) {
    const [body, side, edge] = bend(c.x, clamp((most - c.from) / (c.to - c.from))), clay = mix([126, 112, 102], here, warm);
    put(c.body, {d: body, fill: css(mix(clay, black, 0.12))}); put(c.side, {d: side, fill: css(mix(clay, black, 0.36 - lit * 0.1))}); put(c.edge, {d: edge, stroke: css(mix(clay, white, 0.24 + lit * 0.36))});
  }
  const stage = byId('stage'), spill = colour(Math.min(now, 1010)); stage.style.setProperty('--heat', css(spill)); stage.style.setProperty('--lit', lit.toFixed(3));
}

// --- The curve, coloured by its own heat, and the hand that moves along it ----------------------------------------------------------
const X = h => 10 + h / 25 * 340, Y = t => 112 - (t - 20) / (TOP - 20) * 100, points = Array.from({length: 126}, (_, i) => i / 5), route = 'M' + points.map(h => `${X(h).toFixed(1)} ${Y(heat(h)).toFixed(1)}`).join('L');
byId('ahead').setAttribute('d', route); byId('behind').setAttribute('d', route);
for (let i = 0; i <= 25; i++) make('stop', {offset: i / 25, 'stop-color': css(mix(colour(heat(i)), [150, 140, 134], clamp((640 - heat(i)) / 200)))}, byId('along'));
const when = byId('when'), says = byId('says'), tell = byId('tell'); let told = false, line = says.textContent;
function show(h, quiet) {
  const t = heat(h), at = clock(h), next = story(h);
  look(h); byId('clock').textContent = at; byId('degrees').textContent = (h < OFF && t > 1220 ? TOP : Math.round(t)).toLocaleString('en-GB');
  put(byId('hand'), {x1: X(h), x2: X(h)}); put(byId('grip'), {cx: X(h), cy: Y(t)}); byId('done').firstElementChild.setAttribute('width', X(h));
  when.setAttribute('aria-valuetext', `${at}, ${Math.round(t)} degrees. ${next}`);
  if (next !== line) { line = next; if (quiet) says.textContent = next; else kit.swap(says, next); }
  tell.disabled = h < OFF || t > 61 || told; if (tell.disabled) delete tell.dataset.kind; else tell.dataset.kind = 'primary';
}
when.addEventListener('input', () => { cancelAnimationFrame(opening); show(Number(when.value)); });
tell.addEventListener('click', () => {
  told = true; show(Number(when.value)); const before = byId('inside').textContent; kit.swap(byId('inside'), '11 people know');
  kit.toast('Pots are out, 11 messages sent', {action: 'Undo', run: () => { told = false; kit.swap(byId('inside'), before); show(Number(when.value)); }});
});
// It plays the last climb once when it opens, then waits for a hand.
let opening = 0;
if (kit.reduced) show(8.25, true); else {
  const began = performance.now(), play = now => { const p = clamp((now - began) / 2200), e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, h = 4.4 + (8.25 - 4.4) * e; when.value = h; show(h, true); if (p < 1) opening = requestAnimationFrame(play); };
  show(4.4, true); opening = requestAnimationFrame(play);
}

// --- Loading: pots at their real size on a 56 cm shelf --------------------------------------------------------------------------
const LOAD = [['Tomas Lind', '1 platter', [[-13, -1.5, 13]]], ['Mei Tan', '2 bowls', [[9, -15.5, 8], [18.6, 3, 8]]], ['Ada Osei', '4 mugs', [[5.3, 2, 4.5, 40], [-4.5, -20, 4.5, 200], [4, 13, 4.5, 130], [14.5, 17, 4.5, 20]]], ['Yusuf Demir', '3 cups', [[-6, 17, 3.8], [3, 22.5, 3.8], [-14.5, 17.5, 3.8]]]];
const plan = byId('shelf'), owners = byId('owners'); make('circle', {r: 28, class: 'slab'}, plan);
for (const [name, what, pots] of LOAD) {
  const group = make('g', {'data-owner': name}, plan);
  for (const [x, y, r, handle] of pots) { if (handle !== undefined) make('path', {d: `M${r - 0.6} -1.9 q3.4 0 3.4 1.9 t-3.4 1.9`, transform: `translate(${x} ${y}) rotate(${handle})`, class: 'handle'}, group); make('circle', {cx: x, cy: y, r}, group); make('circle', {cx: x, cy: y, r: r * (r > 10 ? 0.72 : 0.8), class: 'in'}, group); }
  const b = Object.assign(document.createElement('button'), {type: 'button', className: 'item'}); b.setAttribute('aria-pressed', name === 'Ada Osei'); b.innerHTML = `<span class="tile" data-person="${name}"></span><span><strong>${name}</strong><small>${what}</small></span>`;
  b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; for (const o of owners.children) o.setAttribute('aria-pressed', on && o === b); find(on ? name : ''); }); owners.append(b);
}
const find = name => { plan.toggleAttribute('data-one', !!name); for (const g of plan.querySelectorAll('g')) g.toggleAttribute('data-on', g.dataset.owner === name); };
find('Ada Osei');

// --- Firing: the plan, and what the kiln did ------------------------------------------------------------------------------------
const hours = Array.from({length: 15}, (_, i) => `${13 + (i >> 1)}:${i % 2 ? '30' : '00'}`), planned = {name: 'Plan', values: [20, 60, 100, 120, 200, 310, 420, 530, 640, 750, 860, 970, 1080, 1160, 1222], past: true}, degrees = n => Math.round(n) + '°';
const measured = (...last) => ({kind: 'line', labels: hours, max: 1200, format: degrees, series: [{name: 'Kiln 1', color: 'rgb(240 122 44)', values: [20, 58, 98, 119, 196, 305, 413, 519, 628, 741, 743, ...last]}, planned]});
kit.chart(byId('stall'), measured(null, null, null, null));
byId('choices').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const [title, note, last] = {priya: ['Priya is on her way', 'She has a spare element. Kiln 1 waits at 743° until she is there.', [743, 743, 743, 743]], hold: ['Holding at 743°', 'The pots are safe for four hours. Spyhole asks again at 21:00.', [743, 743, 743, 743]], off: ['Kiln 1 is off', 'It can be fired again tomorrow. Nine people have been told.', [648, 566, 495, 434]]}[b.dataset.value];
  for (const o of byId('choices').children) { if (o === b) o.dataset.kind = 'primary'; else delete o.dataset.kind; }
  kit.swap(byId('stall-title'), title); byId('stall-note').textContent = note; kit.chart(byId('stall'), measured(...last));
});

// --- Unpacking: a row leaves the top when it is collected ------------------------------------------------------------------------
const table = byId('table'), WAITING = [['Ada Osei', '4 mugs', false], ['Tomas Lind', '1 platter', false], ['Yusuf Demir', '3 cups', false], ['Hana Sato', '2 vases', false], ['Mei Tan', '2 bowls', true], ['Callum Reid', '6 tiles', true]];
for (const [name, what, gone] of WAITING) { const row = document.createElement('label'); row.dataset.key = name; row.innerHTML = `<span class="tile" data-person="${name}"></span><span class="lines"><strong>${name}</strong><small>${what}</small></span><span class="check push"><input type="checkbox"${gone ? ' checked' : ''} aria-label="${name}, ${what}, collected"></span>`; table.append(row); }
table.addEventListener('change', e => {
  const row = e.target.closest('label'), rows = [...table.children], gone = r => r.querySelector('input').checked;
  setTimeout(() => kit.reflow(table, () => {
    const focused = row.contains(document.activeElement);
    if (gone(row)) table.append(row); else table.prepend(row);
    if (focused) row.querySelector('input').focus({preventScroll: true});
  }), 260);
  kit.swap(byId('left'), `${rows.filter(gone).length} of ${rows.length} collected`);
});

byId('order').addEventListener('submit', e => {
  e.preventDefault(); const box = byId('studio'), good = /^\S+@\S+\.\S+$/.test(box.value); box.setAttribute('aria-invalid', !good);
  byId('order-says').textContent = good ? `A delivery confirmation would go to ${box.value}. This demo sends nothing.` : 'Add an address like you@studio.com.'; if (!good) box.focus();
});
