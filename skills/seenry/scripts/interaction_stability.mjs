// Only check positions explicitly promised by this case. A disclosure can move
// its content, and a link to a section is supposed to move the viewport.
export function validateStability(spec) {
  const valid = list => Array.isArray(list) && list.length <= 8 && new Set(list).size === list.length
    && list.every(s => typeof s === 'string' && s.trim());
  const lists = ['anchors', 'scroll', 'fitWidth', 'fitHeight'];
  if (!spec || Object.keys(spec).some(k => ![...lists, 'scrollMode', 'viewport'].includes(k)) ||
      lists.some(k => k in spec && !valid(spec[k])) ||
      ('scrollMode' in spec && (!spec.scroll?.length || !['peak', 'return'].includes(spec.scrollMode))) ||
      ('viewport' in spec && typeof spec.viewport !== 'boolean') ||
      !(lists.some(k => spec[k]?.length) || spec.viewport === true)) {
    throw new TypeError('Give stability anchors, scroll, fitWidth or fitHeight as lists of up to eight distinct CSS selectors, or viewport:true. scrollMode is peak or return');
  }
}

// Position the fixture before the baseline. A clamped request on a short page
// must not count as evidence of restoring a long page.
export async function setupScroll(page, {selector, top, left}) {
  const reached = await page.evaluate(async ({selector, top, left}) => {
    const matches = document.querySelectorAll(selector);
    if (matches.length !== 1) return false;
    const el = matches[0] === document.documentElement ? document.scrollingElement : matches[0];
    if (!el) return false;
    el.scrollTo({top, left, behavior:'instant'});
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    return el.isConnected && (top === undefined || Math.abs(top - el.scrollTop) <= 1)
      && (left === undefined || Math.abs(left - el.scrollLeft) <= 1);
  }, {selector, top, left});
  if (!reached) throw Error('Scroll setup did not reach the requested position');
}

// Runs in the page. Keep node identity through the whole interaction. A
// replacement with the same selector is not evidence about the original.
function watch({anchors = [], scroll = [], fitWidth = [], fitHeight = [], viewport = false}) {
  const root = document.scrollingElement;
  const resolve = selector => {
    const matches = document.querySelectorAll(selector);
    return matches.length === 1 ? matches[0] : null;
  };
  const scroller = selector => {
    const el = resolve(selector);
    return el === document.documentElement ? root : el;
  };
  const edges = el => {
    const r = el.getBoundingClientRect();
    return [r.left, r.right, r.top, r.bottom];
  };
  const position = el => [el.scrollLeft, el.scrollTop];
  const bars = el => {
    if (el === root) return [Math.max(0, innerWidth - root.clientWidth), Math.max(0, innerHeight - root.clientHeight)];
    const s = getComputedStyle(el);
    return [el.offsetWidth - el.clientWidth - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth),
      el.offsetHeight - el.clientHeight - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth)];
  };
  const track = (el, read, baseline) => {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (el !== root && (!rect.width || !rect.height)) return null;
    if (read === edges && (rect.right <= 0 || rect.bottom <= 0 || rect.left >= innerWidth || rect.top >= innerHeight)) return null;
    const start = baseline ?? read(el);
    let peak = 0, end = 0;
    return {
      el,
      sample() {
        if (!el.isConnected || (el !== root && !el.checkVisibility({visibilityProperty:true, opacityProperty:true}))) return false;
        const values = read(el);
        if (!values.every(Number.isFinite)) return false;
        end = Math.max(...values.map((v, i) => Math.abs(v - start[i])));
        peak = Math.max(peak, end);
        return true;
      },
      result: () => ({peak, end}),
      hasBar: () => start.some(x => x > 0) || peak > 0
    };
  };
  const boxes = anchors.map(s => track(resolve(s), edges));
  const offsets = scroll.map(s => track(scroller(s), position));
  // Compare with zero, not the opening frame. A fixed app shell may have
  // its own unintended scrollbar even before the first action. Check only
  // the axis the caller promised to fit. Inner lists still scroll freely.
  const fit = (selectors, axis) => selectors.map(s => track(scroller(s), el => {
    const available = el['client' + axis];
    return [available > 0 ? Math.max(0, el['scroll' + axis] - available) : NaN];
  }, [0]));
  const widths = fit(fitWidth, 'Width'), heights = fit(fitHeight, 'Height');
  const gutters = [...new Set([root, ...offsets.map(o => o?.el)])].map(el => track(el, bars));
  const visual = viewport && window.visualViewport
    ? track(root, () => {
      const v = window.visualViewport;
      // Visual offsets are relative to the layout viewport, so ordinary
      // document navigation does not become a zoom or keyboard resize.
      return [v.offsetLeft, v.offsetTop, v.width, v.height];
    }) : null;
  const scale = visual ? track(root, () => [window.visualViewport.scale]) : null;
  const all = [...boxes, ...offsets, ...widths, ...heights, ...gutters, ...(viewport ? [visual, scale] : [])];
  const sample = () => all.every(t => t?.sample());
  if (!sample()) return null;
  let frame, frames = 0, valid = true;
  function tick() {
    frames++;
    valid = sample();
    if (valid) frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
  return {
    async finish() {
      const previous = frames;
      // Keep sampling through the usual close transition and deferred focus.
      await new Promise(done => setTimeout(done, 400));
      // A throttled iframe may produce fewer than two frames in 400 ms.
      // Allow a bounded grace period. Only real animation frames count.
      for (let retry = 0; valid && frames < previous + 2 && retry < 8; retry++) {
        await new Promise(done => setTimeout(done, 100));
      }
      if (!valid || frames < previous + 2 || !sample() ||
          boxes.some((t, i) => resolve(anchors[i]) !== t.el) ||
          offsets.some((t, i) => scroller(scroll[i]) !== t.el) ||
          widths.some((t, i) => scroller(fitWidth[i]) !== t.el) ||
          heights.some((t, i) => scroller(fitHeight[i]) !== t.el)) return null;
      return {
        anchors: boxes.map(t => t.result()), scroll: offsets.map(t => t.result()), frames,
        ...(widths.length ? {fitWidth:widths.map(t => t.result())} : {}),
        ...(heights.length ? {fitHeight:heights.map(t => t.result())} : {}),
        ...(visual ? {viewport: visual.result(), viewportScale: scale.result()} : {}),
        // Overlay scrollbars don't exercise a physical gutter.
        gutters: gutters.filter(t => t.hasBar()).map(t => t.result())
      };
    },
    stop() { cancelAnimationFrame(frame); }
  };
}

// Wrap only the actions already requested by the project. A fixed-body lock
// may reset scrollTop temporarily without moving anything on screen. Opt into
// return-only scroll for that case; ordinary scrollers must hold every frame.
export async function observeStability(page, spec, perform) {
  validateStability(spec);
  const handle = await page.evaluateHandle(watch, spec).catch(() => null);
  try {
    await perform();
    const result = await handle?.evaluate(w => w?.finish()).catch(() => null);
    if (!result) return {status:'unchecked'};
    const {anchors, scroll} = result;
    const failed = anchors.some(t => t.peak > 1) || scroll.some(t => (spec.scrollMode === 'return' ? t.end : t.peak) > 1)
      || result.fitWidth?.some(t => t.peak > 1) || result.fitHeight?.some(t => t.peak > 1)
      || (result.viewport?.peak ?? 0) > 1 || (result.viewportScale?.peak ?? 0) > .001;
    return {status:failed ? 'fail' : 'pass', ...result, ...(spec.scrollMode === 'return' ? {scrollMode:'return'} : {})};
  } finally {
    await handle?.evaluate(w => w?.stop()).catch(() => {});
    await handle?.dispose().catch(() => {});
  }
}

export function recordStability(stats, result) {
  stats.stabilityUnchecked = (stats.stabilityUnchecked ?? 0) + Number(result.status === 'unchecked');
  if (result.status === 'unchecked') return;
  const peak = (key, values) => {
    if (values.length) stats[key] = Math.max(stats[key] ?? 0, ...values);
  };
  peak('anchorShiftPx', result.anchors.map(t => t.peak));
  if (result.fitWidth) peak('fitWidthOverflowPx', result.fitWidth.map(t => t.peak));
  if (result.fitHeight) peak('fitHeightOverflowPx', result.fitHeight.map(t => t.peak));
  peak('scrollDriftPx', result.scroll.map(t => t.end));
  peak('scrollPeakPx', result.scroll.map(t => t.peak));
  // Preserve the diagnostic peak for all cases. Only report a blocking
  // peak for owners whose offsets were promised to hold throughout.
  if (result.scrollMode !== 'return') peak('heldScrollPeakPx', result.scroll.map(t => t.peak));
  if (result.viewport) {
    peak('visualViewportShiftPx', [result.viewport.peak]);
    peak('visualViewportScaleShift', [result.viewportScale.peak]);
  }
  peak('gutterChangePx', result.gutters.map(t => t.peak));
}
