// Run in the browser. Keep the elements and their geometry here. A detached
// group, unchanged selection or replaced page tells us nothing about movement.
function trackChoice(target) {
  const selector = '[role="tab"][aria-selected], [role="radio"][aria-checked], button[aria-pressed], [role="button"][aria-pressed]';
  const choice = target.closest(selector);
  if (!choice) return null;
  const group = choice.closest('[role="tablist"], [role="radiogroup"], [role="group"]') || choice.parentElement;
  if (!group) return null;
  const state = () => choice.getAttribute('aria-selected') ?? choice.getAttribute('aria-checked') ?? choice.getAttribute('aria-pressed');
  const initial = state();
  const peers = [...group.querySelectorAll(selector)].filter(el => el.offsetWidth && el.offsetHeight);
  if (peers.length < 2 || !peers.includes(choice)) return null;
  // Layout offsets ignore scroll, focus outlines and transforms such as a pressed scale.
  const box = el => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight];
  const before = peers.map(box);
  return () => {
    if (state() === initial || state() === null) return null;
    if (peers.some(el => !el.isConnected || !group.contains(el) || !el.offsetWidth || !el.offsetHeight)) return null;
    return peers.some((el, i) => box(el).some((v, k) => v !== before[i][k]));
  };
}

function openDialogs() {
  const modals = document.querySelectorAll('dialog:modal, :is([role="dialog"], [role="alertdialog"])[aria-modal="true"]');
  return [...modals].filter(el => {
    const style = getComputedStyle(el);
    return el.getClientRects().length && style.visibility === 'visible' && style.opacity !== '0'
      && !el.closest('[hidden], [aria-hidden="true"]');
  }).length;
}

// Runs in-page after ordinary Tab steps and requested actions. Only return flags.
// A visible gap between strokes matters. Ignore depth shadows, coincident edges,
// browser-supplied outlines and the user's high contrast overrides.
function fieldFocus() {
  const field = document.activeElement;
  if (!field?.matches('input,textarea,select,[role="textbox"],[contenteditable="true"],[contenteditable=""]')) return null;
  if (field.localName === 'input' && !/^(text|search|password|email|tel|url|number|date|time|datetime-local|month|week)$/.test(field.type)) return null;
  const box = field.getBoundingClientRect(), style = getComputedStyle(field);
  if (!box.width || !box.height || style.visibility !== 'visible' || Number(style.opacity) < .1) return null;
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
  try {
    await perform();
    await observeFieldFocus(page, stats);
    const dialogs = await page.evaluate(openDialogs).catch(() => null);
    if (dialogs !== null) stats.maxOpenDialogs = Math.max(stats.maxOpenDialogs ?? 0, dialogs);
    if (snapshot) {
      const moved = await snapshot.evaluate(check => check?.()).catch(() => null);
      if (typeof moved === 'boolean') stats.selectionShiftCount = (stats.selectionShiftCount ?? 0) + Number(moved);
    }
  } finally {
    await snapshot?.dispose().catch(() => {});
  }
}
