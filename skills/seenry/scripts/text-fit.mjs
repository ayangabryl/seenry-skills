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
  try {
    root.style.setProperty(prop, scale * 2 + 'px', 'important');
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (Math.abs(parseFloat(getComputedStyle(root).fontSize) - scale * 2) > .5) return null;
    const newlyClipped = [...clipped()].filter(node => !cropped.has(node)).length;
    return {
      enlargedOverflowPx: Math.max(0, overflow() - before),
      enlargedClippedCount: newlyClipped,
    };
  } finally {
    if (original) root.style.setProperty(prop, original, priority);
    else root.style.removeProperty(prop);
  }
}
