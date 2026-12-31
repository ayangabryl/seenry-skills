// Use an existing Playwright Page or Frame and a local test harness. No navigation,
// synthetic clicks, downloads, screenshots, file reads or framework dependency.
export async function checkFit(page, {host, part, targets = [], widths = [280, 360, 560]}) {
  const names = [host, part, ...targets];
  if (!Array.isArray(targets) || !names.every(s => typeof s === 'string' && s.trim()) ||
      names.length !== new Set(names).size || targets.length > 12 ||
      !Array.isArray(widths) || !widths.length || widths.length > 16 ||
      !widths.every(w => Number.isInteger(w) && w >= 1 && w <= 8192))
    throw new TypeError('Use distinct CSS selectors for a test host, component and up to 12 targets, and 1–16 pixel widths.');

  return page.evaluate(async ({host, part, targets, widths}) => {
    function only(scope, selector) {
      const nodes = scope.querySelectorAll(selector);
      return nodes.length === 1 ? nodes[0] : null;
    }
    const box = only(document, host);
    const rows = [];
    if (!(box instanceof HTMLElement) || box === document.body || box === document.documentElement)
      return {status:'unchecked', reason:'Choose one dedicated container.', rows};
    const value = box.style.getPropertyValue('width');
    const priority = box.style.getPropertyPriority('width');
    const hadStyle = box.hasAttribute('style');
    const edges = el => {
      const rect = el.getBoundingClientRect();
      // Exclude borders and reserved scrollbar space, including a left gutter.
      const left = rect.left + el.clientLeft;
      return [left, left + el.clientWidth];
    };
    const visible = el => el && el.checkVisibility({opacityProperty:true, visibilityProperty:true}) &&
      el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
    const over = (el, [left, right]) => {
      const r = el.getBoundingClientRect();
      return Math.max(0, left - r.left, r.right - right);
    };
    // Wait for fonts and real frames. A hidden tab cannot supply an observation.
    async function settle() {
      let timeout, frame;
      try {
        return await Promise.race([
          document.fonts.ready.then(() => new Promise(done => {
            frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => done(true)); });
          })),
          new Promise(done => { timeout = setTimeout(() => done(false), 2000); })
        ]);
      } finally { clearTimeout(timeout); cancelAnimationFrame(frame); }
    }
    try {
      for (const width of widths) {
        box.style.setProperty('width', width + 'px', 'important');
        const ready = await settle();
        const item = only(box, part);
        const row = {width, status:'unchecked'};
        rows.push(row);
        if (!ready || !box.isConnected || only(document, host) !== box || !visible(box) || !visible(item)) {
          row.reason = 'Missing, hidden or ambiguous component or host, or no usable frames.';
          continue;
        }
        const style = getComputedStyle(box);
        const used = parseFloat(style.width);
        if (!Number.isFinite(used) || Math.abs(used - width) > 1) {
          row.reason = 'Host did not reach requested width.';
          continue;
        }
        const controls = targets.map(selector => only(item, selector));
        if (!controls.every(visible)) {
          row.reason = 'Missing, hidden or ambiguous target.';
          continue;
        }
        const bounds = edges(box);
        row.availablePx = box.clientWidth;
        row.overflowPx = Math.max(0, box.scrollWidth - box.clientWidth, over(item, bounds),
          ...controls.map(el => over(el, bounds)));
        // Scrolling code or a horizontal list is intentional. Test the outer
        // bounds and only the controls the caller promises should be readable.
        row.clipped = controls.map((el,i) => {
          const rect = el.getBoundingClientRect();
          // Flex children can shrink while visible text spills over a sibling.
          if ((el.clientWidth && el.scrollWidth > el.clientWidth + 1) ||
              (el.clientHeight && el.scrollHeight > el.clientHeight + 1)) return i;
          for (let p = el.parentElement; p; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (s.overflowX !== 'visible' && over(el, edges(p)) > 1) return i;
            const top = p.getBoundingClientRect().top + p.clientTop;
            if (s.overflowY !== 'visible' && (top - rect.top > 1 || rect.bottom - top - p.clientHeight > 1)) return i;
            if (p === box) break;
          }
          return -1;
        }).filter(i => i >= 0);
        row.collisions = [];
        for (let a = 0; a < controls.length; a++) for (let b = a + 1; b < controls.length; b++) {
          const x = controls[a].getBoundingClientRect(), y = controls[b].getBoundingClientRect();
          if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 &&
              Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) row.collisions.push([a,b]);
        }
        row.status = row.overflowPx > 1 || row.clipped.length || row.collisions.length ? 'fail' : 'pass';
      }
    } finally {
      if (value) box.style.setProperty('width', value, priority);
      else box.style.removeProperty('width');
      if (!hadStyle && !box.style.length && box.hasAttribute('style')) box.removeAttribute('style');
      await settle();
    }
    const status = rows.some(r => r.status === 'fail') ? 'fail' : rows.some(r => r.status === 'unchecked') ? 'unchecked' : 'pass';
    return {status, rows};
  }, {host, part, targets, widths});
}
