// Runs inside the local browser. The result contains counts only. This tests
// root-relative type growth, which is different from browser page zoom.
export async function measureLargeText() {
  const root = document.documentElement;
  const scale = parseFloat(getComputedStyle(root).fontSize);
  if (!Number.isFinite(scale) || scale <= 0) return null;

  const prop = 'font-size';
  const original = root.style.getPropertyValue(prop);
  const priority = root.style.getPropertyPriority(prop);
  const overflow = () => Math.max(0, root.scrollWidth - root.clientWidth);
  // A modal can spill horizontally while the locked document still fits.
  // Measure only the outer panel. A table or image strip may scroll inside it.
  // Leave the metric absent when no dialog was visible at this size.
  const panelOverflow = () => {
    let widest;
    for (const panel of document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"]')) {
      if (!panel.clientWidth || !panel.clientHeight ||
          panel.closest('[hidden], [aria-hidden="true"], [inert], [data-audit-ignore]') ||
          panel.checkVisibility?.({opacityProperty:true, visibilityProperty:true}) === false) continue;
      const rect = panel.getBoundingClientRect();
      if (rect.right <= 0 || rect.left >= innerWidth || rect.bottom <= 0 || rect.top >= innerHeight) continue;
      widest = Math.max(widest ?? 0, panel.scrollWidth - panel.clientWidth, Math.ceil(rect.width - innerWidth));
    }
    return widest;
  };
  const clipped = () => {
    const actions = document.querySelectorAll('button, a[href], label, [role="button"], [role="tab"], [role="option"]');
    return new Set([...actions].filter(node => {
      if (!node.textContent.trim() || !node.clientWidth || !node.clientHeight) return false;
      if (node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1) return false;
      const style = getComputedStyle(node);
      if (style.visibility !== 'visible' || style.opacity === '0') return false;
      return (node.scrollWidth > node.clientWidth + 1 && ['clip','hidden'].includes(style.overflowX))
        || (node.scrollHeight > node.clientHeight + 1 && ['clip','hidden'].includes(style.overflowY));
    }));
  };
  const before = overflow();
  const panelOverflowPx = panelOverflow();
  const cropped = clipped();
  // A poster or button can pass the overflow check by breaking a word
  // halfway through. Sample words and numbers in visible text, ignoring ordinary
  // wrapping and automatic hyphenation. Keep all ranges inside the page.
  const splitWords = (numbers) => {
    const affected = new Set();
    const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const spansLines = (node, start, length, minHeight = 0) => {
      range.setStart(node, start);
      range.setEnd(node, start + length);
      const rects = range.getClientRects();
      return rects.length > 1 && rects[rects.length - 1].top > rects[0].top + Math.max(1, rects[0].height * minHeight);
    };
    // Normal wrapping can detach a sign, currency symbol or short unit while
    // leaving every digit together. Limit this to a whole, compact text node.
    const numericLabel = /^(?:[+−±-]\p{Zs}?)?(?:\p{Sc}\p{Zs}?)?\p{Nd}+(?:[.,]\p{Nd}+)*(?:\p{Zs}?(?:\p{Sc}|[%‰]|°[CF]?|[kmbt]|bn|bps|kg|km|ms))?$/iu;
    let budget = 1200;
    for (let i = 0; i < 3000 && budget > 0 && nodes.nextNode(); i++) {
      const node = nodes.currentNode;
      const el = node.parentElement;
      if (!el || !node.length || el.closest('style,script,svg,code,pre,kbd,[hidden]')) continue;
      const style = getComputedStyle(el);
      if (style.visibility !== 'visible') continue;
      const label = node.length <= 64 && node.data.trim();
      if (label && /[^\p{Nd}.,]/u.test(label) && numericLabel.test(label)) {
        if (style.writingMode !== 'horizontal-tb' || style.opacity === '0' ||
            el.checkVisibility?.({opacityProperty:true}) === false) continue;
        budget--;
        // Font fallback can give adjacent glyphs slightly different tops.
        if (spansLines(node, node.data.indexOf(label), label.length, .5)) {
          affected.add(el);
          numbers?.add(el);
        }
        continue;
      }
      if (style.hyphens === 'auto' ||
          (style.overflowWrap === 'normal' && style.wordBreak === 'normal')) continue;
      if (!el.getClientRects().length) continue;
      for (const token of node.data.slice(0, 2048).matchAll(/\p{Script=Latin}{5,}|\p{Nd}{2,}/gu)) {
        if (--budget < 0) break;
        if (spansLines(node, token.index, token[0].length)) {
          affected.add(el);
          if (/^\p{Nd}/u.test(token[0])) numbers?.add(el);
          if (!numbers || numbers.has(el)) break;
        }
      }
    }
    return affected;
  };
  // A narrow track can split a time label even at the original text size.
  // Detect adjacent Previous/Next controls that wrap onto different rows,
  // excluding column layouts and unrelated buttons. These are review prompts.
  const numbers = new Set();
  const split = splitWords(numbers);
  const name = el => el.getAttribute('aria-label') || el.getAttribute('rel') || el.textContent.trim();
  const control = 'button, a[href], [role="button"]';
  const wrapped = new Set();
  for (const prev of [...document.querySelectorAll(control)].slice(0, 300)) {
    if (!/^(prev(?:ious)?|earlier|back)\b/i.test(name(prev))) continue;
    const parent = prev.parentElement;
    if (!parent || parent.children.length > 5 || !prev.offsetHeight) continue;
    const style = getComputedStyle(parent);
    if (!style.display.includes('flex') || !style.flexDirection.startsWith('row') || style.flexWrap === 'nowrap') continue;
    const next = [...parent.children].find(n => n.matches(control) && /^(next|later|forward)\b/i.test(name(n)));
    if (!next?.offsetHeight || [prev, next].some(n => getComputedStyle(n).visibility !== 'visible')) continue;
    const a = prev.getBoundingClientRect(), b = next.getBoundingClientRect();
    if (a.bottom <= b.top || b.bottom <= a.top) wrapped.add(parent);
  }
  try {
    root.style.setProperty(prop, scale * 2 + 'px', 'important');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (Math.abs(parseFloat(getComputedStyle(root).fontSize) - scale * 2) > .5) return null;
    const newlyClipped = [...clipped()].filter(node => !cropped.has(node)).length;
    const enlargedPanelOverflowPx = panelOverflow();
    return {
      splitNumberCount: numbers.size,
      pairedControlWrapCount: wrapped.size,
      enlargedOverflowPx: Math.max(0, overflow() - before),
      ...(panelOverflowPx !== undefined && {panelOverflowPx}),
      ...(enlargedPanelOverflowPx !== undefined && {enlargedPanelOverflowPx}),
      enlargedClippedCount: newlyClipped,
      enlargedSplitCount: [...splitWords()].filter(el => !split.has(el)).length,
    };
  } finally {
    if (original) root.style.setProperty(prop, original, priority);
    else root.style.removeProperty(prop);
  }
}
