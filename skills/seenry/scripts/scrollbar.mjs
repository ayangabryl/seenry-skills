// Runs in the page after the screenshot. Measure a desktop scroll-lock change
// without following links, recording text or leaving styles on the document.
export function measureScrollbar() {
  const root = document.documentElement;
  if (document.scrollingElement !== root || !document.body) return null;
  const flow = getComputedStyle(root).overflowY;
  const overflow = flow === 'visible' ? getComputedStyle(document.body).overflowY : flow;
  if (!['visible', 'auto'].includes(overflow)) return null;

  const targets = [...document.querySelectorAll(
    'header a,header button,nav a,nav button,[role="navigation"] a,main h1'
  )].filter(el => !el.closest('[inert],[hidden]') && el.getClientRects().length &&
    getComputedStyle(el).visibility === 'visible').slice(0, 32);
  if (!targets.length) return null;

  const original = root.getAttribute('style');
  const positions = mode => {
    root.style.setProperty('overflow-y', mode, 'important');
    return targets.map(el => {
      const box = el.getBoundingClientRect();
      return box.width && box.height ? box.left + box.width / 2 : null;
    });
  };
  try {
    const locked = positions('hidden');
    const open = positions('scroll');
    // Overlay bars did not exercise this case. Do not claim a passing result.
    if (innerWidth === root.clientWidth) return null;
    const shifts = open.flatMap((x, i) => x === null || locked[i] === null ? [] : [Math.abs(x - locked[i])]);
    return shifts.length ? {scrollbarShiftPx: Math.round(Math.max(...shifts))} : null;
  } finally {
    root.setAttribute('style', original ?? '');
    if (original === null) root.removeAttribute('style');
  }
}
