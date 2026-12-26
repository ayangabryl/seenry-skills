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
  const cropped = clipped();
  // A poster or button can pass the overflow check by breaking a word
  // halfway through. Sample Latin words in visible text, ignoring ordinary
  // wrapping and automatic hyphenation. Keep all ranges inside the page.
  const splitWords = () => {
    const affected = new Set();
    const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let budget = 1200;
    for (let i = 0; i < 3000 && budget > 0 && nodes.nextNode(); i++) {
      const node = nodes.currentNode;
      const el = node.parentElement;
      if (!el || !node.length || el.closest('style,script,svg,code,pre,kbd,[hidden]')) continue;
      const style = getComputedStyle(el);
      if (style.visibility !== 'visible' || style.hyphens === 'auto' ||
          (style.overflowWrap === 'normal' && style.wordBreak === 'normal')) continue;
      if (!el.getClientRects().length) continue;
      for (const token of node.data.slice(0, 2048).matchAll(/\p{Script=Latin}{5,}/gu)) {
        if (--budget < 0) break;
        range.setStart(node, token.index);
        range.setEnd(node, token.index + token[0].length);
        const rects = range.getClientRects();
        if (rects.length > 1 && rects[rects.length - 1].top > rects[0].top + 1) {
          affected.add(el);
          break;
        }
      }
    }
    return affected;
  };
  const split = splitWords();
  try {
    root.style.setProperty(prop, scale * 2 + 'px', 'important');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (Math.abs(parseFloat(getComputedStyle(root).fontSize) - scale * 2) > .5) return null;
    const newlyClipped = [...clipped()].filter(node => !cropped.has(node)).length;
    return {
      enlargedOverflowPx: Math.max(0, overflow() - before),
      enlargedClippedCount: newlyClipped,
      enlargedSplitCount: [...splitWords()].filter(el => !split.has(el)).length,
    };
  } finally {
    if (original) root.style.setProperty(prop, original, priority);
    else root.style.removeProperty(prop);
  }
}
