/** Demo avatars for companies and people, drawn from a name. The same name always gives the same art.
 *
 *  <span class="tile" data-mark="Northgate Dairy"></span>          filled in on load
 *  <span class="tile" data-person="Ada Osei"></span>               data-look="2" picks another face for the same name
 *                                                                  data-hair="bun" fixes the hair: crop part curls afro long bob
 *                                                                  bun tail wave buzz scarf cap
 *  marks.mark('Northgate Dairy')   marks.person('Ada Osei', {look: 2})   both return an SVG string
 *
 *  For fictional demo records only. Never use as the product identity. A real customer keeps their own logo and a real person their own photo.
 *  Files instead of script: node scripts/base.mjs --marks "Northgate Dairy" --out public/marks */
(() => {
  const hash = text => { let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  const dice = seed => { let n = seed; return list => { n = Math.imul(n ^ (n >>> 15), 1597334677) + 1013904223 >>> 0; return list[(n >>> 8) % list.length]; }; };
  const turn = (d, times, step = 360 / times) => Array.from({length: times}, (_, i) => `<path d="${d}" transform="rotate(${i * step} 16 16)"/>`).join('');

  // Each glyph sits on a 32 grid inside a 7px margin and reads at 16px.
  const GLYPHS = [
    '<path fill-rule="evenodd" d="M12.6 10.4a5.6 5.6 0 1 0 0 11.2 5.6 5.6 0 0 0 0-11.2Zm6.8 0a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2Z"/>',
    turn('M15.4 15.4c-4.7 0-7.6-2.9-7.6-7.6 4.7 0 7.6 2.9 7.6 7.6Z', 4),
    '<path d="m16 7.4 8.8 4.3L16 16l-8.8-4.3L16 7.4Z"/><path d="m9.6 14.9 6.4 3.2 6.4-3.2 2.4 1.2-8.8 4.3-8.8-4.3 2.4-1.2Z" opacity=".72"/><path d="m9.6 19.3 6.4 3.2 6.4-3.2 2.4 1.2-8.8 4.3-8.8-4.3 2.4-1.2Z" opacity=".44"/>',
    '<path d="M7.8 24v-7.8a8.2 8.2 0 0 1 16.4 0V24h-5v-7.8a3.2 3.2 0 0 0-6.4 0V24h-5Z"/>',
    '<path d="M7.8 17.2a8.2 8.2 0 0 1 16.4 0H7.8Z"/><rect x="7.8" y="19" width="16.4" height="2" rx="1" opacity=".7"/><rect x="10.6" y="22.6" width="10.8" height="2" rx="1" opacity=".44"/>',
    '<rect x="8" y="16.6" width="4.2" height="7.4" rx="1.6"/><rect x="13.9" y="12.2" width="4.2" height="11.8" rx="1.6"/><rect x="19.8" y="8" width="4.2" height="16" rx="1.6"/>',
    '<path d="M8 8h16L8 24V8Z"/><path d="M24 14.4V24h-9.6L24 14.4Z" opacity=".56"/>',
    turn('M14.2 8.6a1.8 1.8 0 0 1 3.6 0v14.8a1.8 1.8 0 0 1-3.6 0V8.6Z', 3, 60),
    '<path d="M8 8h7.4v7.4A7.4 7.4 0 0 1 8 8Zm16 16h-7.4v-7.4A7.4 7.4 0 0 1 24 24Z"/><path d="M24 8v7.4h-7.4A7.4 7.4 0 0 1 24 8ZM8 24v-7.4h7.4A7.4 7.4 0 0 1 8 24Z" opacity=".56"/>',
    '<path fill-rule="evenodd" d="M16 7.6a8.4 8.4 0 1 0 8.4 8.4h-3.6A4.8 4.8 0 1 1 16 11.2V7.6Z"/><circle cx="21.6" cy="10.4" r="2.8"/>',
    '<path d="m16 7.6 8.4 8.2h-4.9L16 12.4l-3.5 3.4H7.6L16 7.6Z"/><path d="m16 15.8 8.4 8.2h-4.9L16 20.6 12.5 24H7.6l8.4-8.2Z" opacity=".56"/>',
    '<path fill-rule="evenodd" d="m16 7 7.8 4.5v9L16 25l-7.8-4.5v-9L16 7Zm0 5.2-3.3 1.9v3.8l3.3 1.9 3.3-1.9v-3.8L16 12.2Z"/>',
    '<path fill-rule="evenodd" d="M16 6.8c3.9 4.3 6.4 7.4 6.4 11a6.4 6.4 0 1 1-12.8 0c0-3.6 2.5-6.7 6.4-11Zm-2.9 11.4a3 3 0 0 0 3 3v-2a1 1 0 0 1-1-1h-2Z"/>',
    '<circle cx="9.8" cy="9.8" r="2.2"/><circle cx="16" cy="9.8" r="2.2" opacity=".6"/><circle cx="22.2" cy="9.8" r="2.2" opacity=".34"/><circle cx="9.8" cy="16" r="2.2" opacity=".6"/><circle cx="16" cy="16" r="2.2"/><circle cx="22.2" cy="16" r="2.2" opacity=".6"/><circle cx="9.8" cy="22.2" r="2.2" opacity=".34"/><circle cx="16" cy="22.2" r="2.2" opacity=".6"/><circle cx="22.2" cy="22.2" r="2.2"/>',
    '<circle cx="12.4" cy="12.4" r="4.4"/><circle cx="19.6" cy="12.4" r="4.4"/><circle cx="12.4" cy="19.6" r="4.4"/><circle cx="19.6" cy="19.6" r="4.4"/>',
    '<path fill-rule="evenodd" d="M11.6 11.4c2 0 3.3 1.2 4.4 2.5 1.1-1.3 2.4-2.5 4.4-2.5a4.6 4.6 0 0 1 0 9.2c-2 0-3.3-1.2-4.4-2.5-1.1 1.3-2.4 2.5-4.4 2.5a4.6 4.6 0 0 1 0-9.2Zm0 3a1.6 1.6 0 0 0 0 3.2c.9 0 1.6-.7 2.5-1.6-.9-.9-1.6-1.6-2.5-1.6Zm8.8 0c-.9 0-1.6.7-2.5 1.6.9.9 1.6 1.6 2.5 1.6a1.6 1.6 0 0 0 0-3.2Z"/>',
    '<path d="M21.9 19.7A8.6 8.6 0 1 1 13.7 7.7a7 7 0 0 0 8.2 12Z"/><circle cx="20.8" cy="11.4" r="2.3" opacity=".6"/>',
    '<path d="M8 24v-4.6h5.3v-5.3h5.4V8.8H24V24H8Z"/>',
    '<path d="M8 24a16 16 0 0 1 16-16v4.4A11.6 11.6 0 0 0 12.4 24H8Z"/><path d="M15.4 24a8.6 8.6 0 0 1 8.6-8.6v4.3a4.3 4.3 0 0 0-4.3 4.3h-4.3Z" opacity=".6"/>',
    '<path d="M13 8h6v5h5v6h-5v5h-6v-5H8v-6h5V8Z"/>',
    '<path d="M24 8c.6 9.6-3.8 15.4-11.6 14.8L10 25l-1.8-1.8 2.2-2.4C8.8 12.9 14.4 7.6 24 8Z"/>',
    '<path fill-rule="evenodd" d="M16 9.8c4.4 0 7.5 3 9 6.2-1.5 3.2-4.6 6.2-9 6.2s-7.5-3-9-6.2c1.5-3.2 4.6-6.2 9-6.2Zm0 2.9a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z"/>',
    '<path d="M8 8.6h9.6v9.6H8V8.6Z" opacity=".6"/><path d="M14.4 13.8H24v9.6h-9.6v-9.6Z"/>',
    '<path d="M7.6 12.6c2.8-3.6 5.6-3.6 8.4 0s5.6 3.6 8.4 0v4.2c-2.8 3.6-5.6 3.6-8.4 0s-5.6-3.6-8.4 0v-4.2Z"/><path d="M7.6 19.4c2.8-3.6 5.6-3.6 8.4 0s5.6 3.6 8.4 0v3c-2.8 3.6-5.6 3.6-8.4 0s-5.6-3.6-8.4 0v-3Z" opacity=".5"/>',
    '<path d="M16 7.4 18.3 13l5.9-1.5-3.5 5 4.3 4.3-6-.5L18.7 26 16 20.9 13.3 26l-.3-5.7-6 .5 4.3-4.3-3.5-5 5.9 1.5L16 7.4Z"/>',
    '<path d="M8 8h16l-8 8-8-8Z"/><path d="m16 16 8 8H8l8-8Z" opacity=".56"/>',
  ];
  const FILLS = [['#2f5bea', '#fff'], ['#1c1d20', '#fff'], ['#e5533d', '#fff'], ['#1f8a5b', '#fff'], ['#f2b63c', '#2a1e05'], ['#7a5af0', '#fff'], ['#0f8f8c', '#fff'], ['#d64a8b', '#fff'], ['#c4dd5a', '#1f2606'], ['#3a9fe0', '#fff'], ['#f07d2e', '#fff'], ['#f1efe9', '#1c1d20'], ['#5c4632', '#f6e9d6'], ['#b9c7f7', '#16235a']];

  function mark(name, {look = 0, title = false} = {}) {
    const pick = dice(hash(String(name).trim().toLowerCase()) + look * 7919), glyph = pick(GLYPHS), [back, ink] = pick(FILLS);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" data-seenry-avatar="company" ${title ? `role="img" aria-label="${escape(name)}"` : 'aria-hidden="true"'}><rect width="32" height="32" fill="${back}"/><g fill="${ink}">${glyph}</g></svg>`;
  }

  // Portraits: flat shapes, one light direction, few features, so they hold up from 20 to 96px.
  const SKIN = [['#f6d3b8', '#e6b292'], ['#eebc93', '#d99b6f'], ['#d79b6c', '#bd7f52'], ['#b0744a', '#935b36'], ['#8a5433', '#6f4026'], ['#5f3a26', '#48291a']];
  const HAIR = ['#17120f', '#2b1b14', '#4a2c1c', '#7a4524', '#a8642c', '#d9a552', '#c9c6c1', '#8f3b22'];
  const CLOTH = ['#f4f1ea', '#22262e', '#e2583e', '#2f6fde', '#2c8f63', '#f0b43a', '#7f63e8', '#e88fae', '#167a80'];
  const BACK = ['#ffd7a8', '#bfe3c8', '#bcd6ff', '#ffc4c0', '#e0d0ff', '#ffe58f', '#a9e2e0', '#f4c4e2', '#d5dbe3', '#ff9f7a', '#8ec5ff', '#a7d676'];

  // Each style returns [behind the head, in front of the head].
  const STYLES = {
    crop: c => ['', `<path fill="${c}" d="M18.6 29c-1.9-11 4.2-17.6 13.4-17.6S47.3 18 45.4 29c-.8-3.4-2-5.9-3.5-7.7-6.3 1.5-13.7 1.3-19.4-.3-1.8 2-3.1 4.5-3.9 8Z"/>`],
    part: c => ['', `<path fill="${c}" d="M18.4 30c-2.4-12 3.8-19 14-19 8.8 0 15 6.8 13 18.6-1-3.7-2.4-6.2-4.7-8.2-5.6.6-10.3-1-13.5-4.3-1.2 4.4-5.9 6.6-8.8 12.9Z"/>`],
    curls: c => ['', `<g fill="${c}"><circle cx="21" cy="20" r="5.6"/><circle cx="25.5" cy="14.5" r="5.8"/><circle cx="32.5" cy="12.5" r="6"/><circle cx="39.5" cy="15" r="5.8"/><circle cx="43.5" cy="20.5" r="5.2"/><circle cx="19.3" cy="25.5" r="3.4"/><circle cx="44.8" cy="25.8" r="3.2"/></g>`],
    afro: c => [`<circle cx="32" cy="24" r="17.5" fill="${c}"/>`, `<path fill="${c}" d="M19.4 27c-1-10 4.4-15.4 12.6-15.4S45.6 17 44.6 27c-3.4-5.4-7.6-7.6-12.6-7.6S22.8 21.6 19.4 27Z"/>`],
    long: c => [`<path fill="${c}" d="M15.8 47c-1.8-7.6-.9-13-.4-18.8C16.3 16.8 22.8 10 32 10s15.7 6.8 16.6 18.2c.5 5.8 1.4 11.2-.4 18.8-4.4 2-28 2-32.4 0Z"/>`, `<path fill="${c}" d="M19 30.5C17.8 18.5 24 12 32 12s14.2 6.5 13 18.5c-1.6-5.6-4.4-9.3-9-12.3-3.6 5.6-11.4 7-17 12.3Z"/>`],
    bob: c => [`<path fill="${c}" d="M16 38.5c-1.2-4-1-7.4-.7-10.8C16.3 16.5 23 10.2 32 10.2s15.7 6.3 16.7 17.5c.3 3.4.5 6.8-.7 10.8-1.8 2-30.2 2-32 0Z"/>`, `<path fill="${c}" d="M18.8 28c.3-10.5 6-15.6 13.2-15.6S44.9 17.5 45.2 28c-4-2.2-7.6-3-13.2-3s-9.2.8-13.2 3Z"/>`],
    bun: c => [`<circle cx="32" cy="8.6" r="6" fill="${c}"/>`, `<path fill="${c}" d="M18.7 29c-1-11 4.7-17 13.3-17s14.3 6 13.3 17c-1.7-6-5.9-9.6-13.3-9.6S20.4 23 18.7 29Z"/>`],
    tail: c => [`<path fill="${c}" d="M41 15c8.5-1 12.5 5 11 13.5-.8 4.6-3 8.3-5.6 10.5 1.2-6 .6-15-5.4-24Z"/>`, `<path fill="${c}" d="M18.6 29.5c-1.2-11.5 4.6-17.5 13.4-17.5s14.6 6 13.4 17.5c-1.5-5-4-8.5-7.9-10.5-5 3.5-13.5 4-18.9 10.5Z"/>`],
    wave: c => ['', `<path fill="${c}" d="M18.5 29c-3.2-6.5-1.8-12 3.3-13.5C23.5 10.8 30 9 34.5 11c6.5-1.3 12.3 3.6 11.7 10.4-.2 2.7-.4 4.9-.9 7.6-.9-3-2-5-3.8-6.5-3.3 1.4-7 .4-9.3-2-3 3.3-10.3 1.5-13.7 8.5Z"/>`],
    buzz: (c, s) => ['', `<path fill="${c}" opacity=".86" d="M19.3 26.5c-.3-9 5-13.7 12.7-13.7s13 4.7 12.7 13.7c-1.2-3.6-2.9-5.6-4.7-6.7-5-1.3-11-1.3-16 0-1.8 1.1-3.5 3.1-4.7 6.7Z"/>`],
    scarf: (c, s, cloth) => [`<path fill="${cloth}" d="M13.5 56C11 44 14.5 40 15 29.5 15.6 16.6 22.6 9.5 32 9.5s16.4 7.1 17 20C49.5 40 53 44 50.5 56h-37Z"/>`, `<path fill="${cloth}" fill-rule="evenodd" d="M32 9.5c9.4 0 16 7 16 19.5 0 11-6 19-16 19s-16-8-16-19C16 16.5 22.6 9.5 32 9.5Zm0 8.3c-6.6 0-10.6 4.4-10.6 11.7 0 7 4.2 12.3 10.6 12.3s10.6-5.3 10.6-12.3c0-7.3-4-11.7-10.6-11.7Z"/>`],
    cap: (c, s, cloth) => [`<path fill="${c}" d="M18.6 34c-1.6-4-1.6-8-1-11h28.8c.6 3 .6 7-1 11Z"/>`, `<path fill="${cloth}" d="M18 24.2C18 14.8 23.6 10 32 10s14 4.8 14 14.2c-4.5-1.5-9-2.2-14-2.2s-9.5.7-14 2.2Z"/><path fill="${cloth}" d="M17 23.6c9.3-3.8 20.7-3.8 30 0 1.3.5 1.5 2.6.2 2.9-10-1.9-20.4-1.9-30.4 0-1.3-.3-1.1-2.4.2-2.9Z" style="filter:brightness(.86)"/>`],
  };
  const NAMES = Object.keys(STYLES);

  function person(name, {look = 0, hair: style, title = false} = {}) {
    const pick = dice(hash(String(name).trim().toLowerCase() + '·face') + look * 104729);
    const [skin, shade] = pick(SKIN), drawn = pick(NAMES), kind = STYLES[style] ? style : drawn, back = pick(BACK);
    let hair = pick(HAIR); if (skin === SKIN[4][0] || skin === SKIN[5][0]) hair = pick(HAIR.slice(0, 3));
    let cloth = pick(CLOTH), wrap = pick(CLOTH.slice(1)); if (wrap === cloth) wrap = CLOTH[(CLOTH.indexOf(cloth) + 3) % CLOTH.length];
    const [behind, front] = STYLES[kind](hair, skin, wrap), extra = pick(['', '', 'glasses', 'round', '']), beard = ['crop', 'part', 'buzz', 'cap', 'curls', 'wave'].includes(kind) && pick([0, 0, 1, 2]);
    const mouth = pick(['M28 36.4c2.2 2.3 5.8 2.3 8 0', 'M28.5 36.8c2 1.5 5 1.5 7 0', 'M27.8 35.8h8.4c-.4 2.6-2 3.9-4.2 3.9s-3.8-1.3-4.2-3.9Z']);
    const neck = pick(['crew', 'vee', 'collar']), open = mouth.endsWith('Z');
    const face = beard === 1 ? `<path fill="${hair}" d="M20.3 29.5c-.4 9.8 4.5 15 11.7 15s12.1-5.2 11.7-15c-1.2 3.8-3 5-5.2 4.5-3.8-.9-9.2-.9-13 0-2.2.5-4-.7-5.2-4.5Z"/>` : beard === 2 ? `<path fill="${hair}" d="M26.6 34.7c1.7-2 3.7-2.4 5.4-1.2 1.7-1.2 3.7-.8 5.4 1.2-1.8.9-3.6.9-5.4.2-1.8.7-3.6.7-5.4-.2Z"/>` : '';
    const specs = extra === 'glasses' ? '<g fill="none" stroke="#1b1d22" stroke-width="1.5"><rect x="22.8" y="26" width="8" height="6.4" rx="2"/><rect x="33.2" y="26" width="8" height="6.4" rx="2"/><path d="M30.8 28.4h2.4M22.8 28l-2.6-.6M41.2 28l2.6-.6"/></g>' : extra === 'round' ? '<g fill="none" stroke="#1b1d22" stroke-width="1.4"><circle cx="27" cy="29" r="4.2"/><circle cx="37" cy="29" r="4.2"/><path d="M31.2 28.6c.5-.5 1.1-.5 1.6 0M22.8 28.4l-2.6-.8M41.2 28.4l2.6-.8"/></g>' : '';
    const dress = kind === 'scarf' ? '' : neck === 'crew' ? `<path fill="${shade}" d="M25.5 47.4c1.6 3 3.8 4.4 6.5 4.4s4.9-1.4 6.5-4.4l-1-1.8h-11l-1 1.8Z"/>` : neck === 'vee' ? `<path fill="${skin}" d="M25 47.2 32 56l7-8.8-1.5-1.6h-11L25 47.2Z"/>` : `<path fill="#fff" d="m24.6 46.6 7.4 7.8 7.4-7.8 3 2.4-6.2 8.6-4.2-3.2-4.2 3.2-6.2-8.6 3-2.4Z"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" ${title ? `role="img" aria-label="${escape(name)}"` : 'aria-hidden="true"'}><rect width="64" height="64" fill="${back}"/>${behind}<path fill="${kind === 'scarf' ? wrap : cloth}" d="M8.5 66c.3-11 7-17.4 17-19.2h13c10 1.8 16.7 8.2 17 19.2h-47Z"/>${kind === 'scarf' ? '' : `<path fill="${shade}" d="M26.3 38h11.4v8.2c0 3.2-2.5 5.4-5.7 5.4s-5.7-2.2-5.7-5.4V38Z"/>`}${dress}${kind === 'scarf' ? '' : `<circle cx="20.2" cy="30" r="2.9" fill="${shade}"/><circle cx="43.8" cy="30" r="2.9" fill="${shade}"/>`}<path fill="${skin}" d="M20.2 26.5c0-8 4.7-12.7 11.8-12.7s11.8 4.7 11.8 12.7v3.8c0 7.8-5 13.2-11.8 13.2s-11.8-5.4-11.8-13.2v-3.8Z"/>${face}<g fill="#1a1513"><ellipse cx="27.2" cy="29.2" rx="1.3" ry="1.6"/><ellipse cx="36.8" cy="29.2" rx="1.3" ry="1.6"/></g><path fill="none" stroke="${beard === 1 ? skin : '#1a1513'}" stroke-opacity="${beard === 1 ? 1 : 0.82}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ${open ? `style="fill:#fff"` : ''} d="${mouth}"/><path fill="none" stroke="${shade}" stroke-width="1.3" stroke-linecap="round" d="M31.2 32.6c.5.5 1.2.5 1.7 0"/>${specs}${front}</svg>`;
  }
  const escape = text => String(text).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

  /** Draw every empty tile inside `scope`. Call it again after adding rows. */
  function fill(scope = document) {
    for (const el of scope.querySelectorAll('[data-mark]:empty, [data-person]:empty')) {
      const look = Number(el.dataset.look) || 0;
      el.innerHTML = el.dataset.person !== undefined ? person(el.dataset.person, {look, hair: el.dataset.hair}) : mark(el.dataset.mark, {look});
    }
  }
  globalThis.marks = {mark, person, fill};
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => fill()); else fill(); }
})();
