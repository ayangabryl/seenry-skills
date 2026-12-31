// Run in the browser. Keep the elements and their geometry here. A detached
// group, unchanged selection or replaced page tells us nothing about movement.
function trackChoice(target) {
  const selector = '[role="tab"][aria-selected], [role="radio"][aria-checked], button[aria-pressed], [role="button"][aria-pressed]';
  // A native radio is often a tiny visually hidden input inside the real hit target.
  // Measure the labels, and keep unrelated groups on the same sheet out of the result.
  const control = target.matches('input') ? target : target.closest('label')?.control;
  const radio = control?.matches('input[type="radio"]') && control.name ? control : null;
  const hit = el => el.closest('label') ?? el;
  const choice = radio ? hit(radio) : target.closest(selector);
  if (!choice) return null;
  const group = choice.closest('[role="tablist"], [role="radiogroup"], [role="group"], fieldset') || choice.parentElement;
  if (!group) return null;
  const state = () => radio ? radio.checked :
    choice.getAttribute('aria-selected') ?? choice.getAttribute('aria-checked') ?? choice.getAttribute('aria-pressed');
  const initial = state();
  const candidates = radio ? [...group.querySelectorAll('input[type="radio"]')]
    .filter(el => el.name === radio.name && el.form === radio.form).map(hit) : [...group.querySelectorAll(selector)];
  const peers = candidates.filter(el => el.offsetWidth && el.offsetHeight);
  if (peers.length < 2 || !peers.includes(choice)) return null;
  // A scrollbar can move a centered group without changing any child's local
  // offset. Follow each padding edge, ignoring scroll and pressed transforms.
  const box = el => {
    let x = el.offsetLeft, y = el.offsetTop;
    for (let parent = el.offsetParent; parent; parent = parent.offsetParent) {
      x += parent.offsetLeft + parent.clientLeft;
      y += parent.offsetTop + parent.clientTop;
    }
    return [x, y, el.offsetWidth, el.offsetHeight];
  };
  const before = peers.map(box);
  return () => {
    if (state() === initial || state() === null) return null;
    if (peers.some(el => !el.isConnected || !group.contains(el) || !el.offsetWidth || !el.offsetHeight)) return null;
    return peers.some((el, i) => box(el).some((v, k) => v !== before[i][k]));
  };
}

// A detail dialog can turn straight into an edit dialog without two ever
// being open together. Compare the two steps inside the page. Return counts
// only, even if the title contains private data.
function trackDialogs(target) {
  const visible = el => {
    const style = getComputedStyle(el);
    return el.getClientRects().length && style.visibility === 'visible' && style.opacity !== '0'
      && !el.closest('[hidden], [aria-hidden="true"]');
  };
  const dialogs = () => [...document.querySelectorAll('dialog:modal, :is([role="dialog"], [role="alertdialog"])[aria-modal="true"]')].filter(visible);
  const heading = el => {
    const id = el.getAttribute('aria-labelledby')?.trim().split(/\s+/)[0];
    const title = id ? document.getElementById(id) : [...el.querySelectorAll('h1,h2,h3,[role="heading"]')].find(visible);
    return title?.textContent.trim() || el.getAttribute('aria-label') || '';
  };
  const before = dialogs();
  const from = before.length === 1 && before[0].contains(target) ? before[0] : null;
  const label = from && heading(from);
  return () => {
    const after = dialogs();
    let replaced = null;
    if (from && after.length === 1) {
      const to = after[0], next = heading(to);
      // Don't count a live counter, validation or a rerender of the same step.
      replaced = from !== to ? !label || label !== next
        : !!label && !!next && label !== next && (!target.isConnected || !visible(target));
    }
    // A modal can scroll sideways even when the locked document fits.
    // Measure its boundary, not a deliberately scrollable table inside it.
    const overflow = after.reduce((n, el) => Math.max(n, el.scrollWidth - el.clientWidth), 0);
    return {peak: Math.max(before.length, after.length), replaced, overflow};
  };
}

// Runs in-page after ordinary Tab steps and requested actions. Only return flags.
// A visible gap between strokes matters. Ignore depth shadows, coincident edges,
// browser-supplied outlines and the user's high contrast overrides.
function fieldFocus() {
  const field = document.activeElement;
  if (!field?.matches('input,textarea,select,[role="textbox"],[contenteditable="true"],[contenteditable=""]')) return null;
  const box = field.getBoundingClientRect(), style = getComputedStyle(field);
  if (!box.width || !box.height || style.visibility !== 'visible') return null;
  const visible = value => !/transparent|rgba\([^)]*,\s*0\)|\/\s*0%?\)/.test(value);
  const edges = css => {
    const outline = !['none', 'auto'].includes(css.outlineStyle) && parseFloat(css.outlineWidth) > 0 && visible(css.outlineColor);
    const border = ['Top','Right','Bottom','Left'].every(side =>
      parseFloat(css['border'+side+'Width']) > 0 && visible(css['border'+side+'Color']));
    const spread = Math.max(0, ...css.boxShadow.split(/,(?![^(]*\))/).map(layer =>
      visible(layer) ? Number(layer.match(/(?:^|\s)0px 0px 0px (\d+(?:\.\d+)?)px\b/)?.[1] || 0) : 0));
    const gap = parseFloat(css.outlineOffset);
    return {outline, border, shadow: spread >= 1, layered: outline && gap - spread >= 1 && (border || spread >= 1)};
  };
  if (Number(style.opacity) < .1) {
    const label = field.parentElement;
    if (!label?.matches('label') || label.control !== field) return null;
    const edge = edges(getComputedStyle(label));
    return {layered: null, wrapperIndicator: edge.outline || edge.shadow};
  }
  if (field.localName === 'input' && !/^(text|search|password|email|tel|url|number|date|time|datetime-local|month|week)$/.test(field.type)) return null;
  const inner = edges(style);
  let layered = inner.layered, wrapperIndicator = false;
  const parent = field.parentElement;
  const outer = parent?.getBoundingClientRect();
  if (outer && !parent.matches('body,html,dialog,[role="dialog"]') && outer.width >= box.width && outer.height >= box.height
      && outer.width - box.width <= 128 && outer.height - box.height <= 40) {
    const edge = edges(getComputedStyle(parent));
    const separated = outer.width - box.width >= 4 || outer.height - box.height >= 4;
    wrapperIndicator = edge.outline || edge.shadow;
    layered ||= edge.layered || (separated && (
      ((inner.outline || inner.shadow) && (wrapperIndicator || edge.border)) ||
      (wrapperIndicator && inner.border)
    ));
  }
  return {layered: matchMedia('(forced-colors: active)').matches ? null : layered, wrapperIndicator};
}

export async function observeFieldFocus(page, stats) {
  const result = await page.evaluate(fieldFocus).catch(() => null);
  if (typeof result?.layered === 'boolean') stats.layeredFocusCount = (stats.layeredFocusCount ?? 0) + Number(result.layered);
  return result;
}

// Observe only actions the caller was already going to perform. A navigation can
// invalidate the handle. Never turn a missing observation into a failed action.
export async function observeInteraction(page, target, stats, perform) {
  const snapshot = await target.evaluateHandle(trackChoice, null, {timeout: 1000}).catch(() => null);
  const dialogs = await target.evaluateHandle(trackDialogs, null, {timeout: 1000}).catch(() => null);
  try {
    await perform();
    await observeFieldFocus(page, stats);
    const step = await dialogs?.evaluate(read => read()).catch(() => null);
    if (step) stats.maxOpenDialogs = Math.max(stats.maxOpenDialogs ?? 0, step.peak);
    if (step?.overflow > 1) stats.panelOverflowPx = Math.max(stats.panelOverflowPx ?? 0, step.overflow);
    if (typeof step?.replaced === 'boolean') stats.dialogStepCount = (stats.dialogStepCount ?? 0) + Number(step.replaced);
    if (snapshot) {
      const moved = await snapshot.evaluate(check => check?.()).catch(() => null);
      if (typeof moved === 'boolean') stats.selectionShiftCount = (stats.selectionShiftCount ?? 0) + Number(moved);
    }
  } finally {
    await dialogs?.dispose().catch(() => {});
    await snapshot?.dispose().catch(() => {});
  }
}
