// These are reasons to compare two renders, never automatic faults. Shared by
// the local audit and design_review. Send counts only, never page content.
export const decisionChecks = {
  displacedChoiceCount: 'A tall title precedes choices below the fold. Try a smaller title or less lead space and compare the first usable choices. Keep expressive type that is the work',
  broadActionCount: 'A short label fills a large painted control. Compare a content-width action or a quieter fill. Keep comfortable hit areas, visible focus and necessary full-width steps',
  pairedRuleCount: 'Two section rules meet at the same boundary. Try spacing alone or keep one line if it helps scanning',
  repeatedRuleGroupCount: 'Several siblings carry the same line. Compare them without it. Can you still trace each value to its label? Keep a boundary only where that association breaks',
  smallFigureCount: 'A large image in a figure renders at icon size. Check the crop and computed width against the source. Look for a thumbnail class on the artwork and keep intentional miniatures',
  unlabelledChartCount: 'A chart has no visible value or caption inside it or its figure. State the answer with units and range. Try a direct comparison instead if the plot adds no useful pattern'
};

// Self-contained for page.evaluate. Read the resting layout before any zoom,
// scroll or interaction probe. Only inspect recognisable tasks and data graphics.
export function measureDecisions({preview = false, root = 'body'} = {}) {
  const counts = {displacedChoiceCount: 0, broadActionCount: 0, pairedRuleCount: 0, repeatedRuleGroupCount: 0, smallFigureCount: 0, unlabelledChartCount: 0};
  const visible = el => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 0 && r.right > 0 && r.left < innerWidth &&
      !el.closest('[hidden], [inert], dialog:not([open])') &&
      getComputedStyle(el).visibility === 'visible' &&
      (el.checkVisibility?.({checkOpacity: true}) ?? true);
  };
  const main = document.querySelector('main, [role=main]') || document.body || document.documentElement;
  const title = [...document.querySelectorAll('h1')].find(visible);
  if (title && !title.closest('[contenteditable], [data-seenry-hero-visual]')) {
    const t = title.getBoundingClientRect();
    if (t.top >= 0 && t.height > innerHeight * .18 && parseFloat(getComputedStyle(title).fontSize) >= 36) {
      const choices = main.querySelectorAll('form, table, [role=grid], [role=listbox], [role=radiogroup], [data-seenry-choices], li :is(button,a[href])');
      const first = [...choices].find(el => visible(el) && !el.closest('nav,footer') && (title.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (first && first.getBoundingClientRect().top >= innerHeight) counts.displacedChoiceCount++;
    }
  }
  for (const el of document.querySelectorAll('button, [role=button], a[href]')) {
    if (!visible(el) || el.closest('[role=option], [role=tab], [role=row]') || el.querySelector('img, p, small')) continue;
    const r = el.getBoundingClientRect(), style = getComputedStyle(el);
    if (r.height < 52 || r.width < 240 || r.height > 120 || style.backgroundImage !== 'none') continue;
    if (/^(transparent|rgba\(.+,\s*0\))$/.test(style.backgroundColor)) continue;
    const label = (el.innerText || '').trim();
    if (!label || label.length > 48 || label.includes('\n')) continue;
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = range.getBoundingClientRect();
    if (text.width && text.width < r.width * .45 && text.height <= parseFloat(style.fontSize) * 1.8) counts.broadActionCount++;
  }
  // Only compare consecutive section edges. A ledger, outlined panel,
  // focus ring or selected tab has its own reason for a boundary.
  const sections = 'section,article,header,footer,hr';
  const gapLimit = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const edge = (el, side) => {
    const s = getComputedStyle(el);
    if (el.matches('hr')) return el.getBoundingClientRect().height <= 4;
    return !parseFloat(s.borderLeftWidth) && !parseFloat(s.borderRightWidth) &&
      parseFloat(s['border' + side + 'Width']) > 0 &&
      !/^(transparent|rgba\(.+,\s*0\))$/.test(s['border' + side + 'Color']);
  };
  for (const el of main.querySelectorAll(sections)) {
    const next = el.nextElementSibling;
    if (!next?.matches(sections) || el.closest('table,[role=table],[role=grid],[role=row],nav')) continue;
    if (!visible(el) || !visible(next) || !edge(el,'Bottom') || !edge(next,'Top')) continue;
    const a = el.getBoundingClientRect(), b = next.getBoundingClientRect();
    const gap = b.top - a.bottom;
    if (gap >= 0 && gap < gapLimit && Math.min(a.right,b.right) - Math.max(a.left,b.left) >= 120) counts.pairedRuleCount++;
  }
  // A single CSS rule can draw a line between every item. Compare the
  // rendered siblings, including narrow side panes and an opened dialog.
  // Protect controls, data grids, complete outlines and explicit selection.
  const groups = new Map(), styles = [];
  const protectedArea = 'table,[role=table],[role=grid],[role=row],[role=treegrid],[role=tablist],nav,button,input,select,textarea,[role=button],[role=tab],[aria-current],[aria-selected=true],[aria-pressed=true],svg,[data-audit-ignore]';
  const region = document.querySelector(root);
  // Native showModal makes the rest of the document inert without adding
  // inert attributes. A background list is not part of the open panel.
  const modal = document.activeElement?.closest('dialog:modal,[aria-modal=true][role=dialog]') ||
    [...document.querySelectorAll('dialog:modal,[aria-modal=true][role=dialog]')].find(visible);
  for (const el of region?.querySelectorAll('hr,section,article,div,li,dt,dd,header,footer,details,aside,a[href],[role=listitem]') || []) {
    if (modal && !modal.contains(el)) continue;
    if (el.parentElement.childElementCount < 3 || el.closest(protectedArea) || el.parentElement.closest('a') || !visible(el)) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 120 || box.width < el.parentElement.clientWidth * .6) continue;
    const s = getComputedStyle(el);
    // A linked record can itself own the row separator. Leave ordinary
    // links, active records and keyboard focus indicators untouched.
    if (el.matches(':focus-within')) continue;
    if (el.matches('a') && (!['grid','flex'].includes(s.display) ||
        box.height < 40 || el.childElementCount < 2 || box.width < el.parentElement.clientWidth * .85)) continue;
    const rule = el.matches('hr') && box.height <= 4;
    if (!rule && (parseFloat(s.borderLeftWidth) || parseFloat(s.borderRightWidth))) continue;
    const sides = ['Top','Bottom'].filter(side => edge(el,side));
    // Only a single, unblurred one-pixel inset. Do not erase raised edges,
    // combined shadows, control outlines or a vertical selection mark.
    const shadow = s.boxShadow.replace(/rgba?\([^)]*\)/g,'').trim();
    const inset = /^(?:inset 0px -?1px 0px 0px|0px -?1px 0px 0px inset)$/.test(shadow)
      && !/rgba\([^)]*,\s*0\)/.test(s.boxShadow);
    if (!rule && !sides.length && !inset) continue;
    if (!groups.has(el.parentElement)) groups.set(el.parentElement, []);
    groups.get(el.parentElement).push({el,rule,sides,inset});
  }
  // Use only structural indices in local preview CSS. Keep all text, IDs,
  // class names and the stylesheet itself out of shared review measurements.
  const index = new Map();
  const path = el => {
    const steps = [];
    while (el.parentElement) {
      if (!index.has(el)) Array.from(el.parentElement.children).forEach((child,i) => index.set(child,i+1));
      steps.unshift(':nth-child(' + index.get(el) + ')');
      el = el.parentElement;
    }
    return ':root > ' + steps.join(' > ');
  };
  for (const group of groups.values()) {
    if (group.length < 3) continue;
    counts.repeatedRuleGroupCount++;
    if (!preview) continue;
    for (const {el,rule,sides,inset} of group) {
      if (styles.length >= 300) break;
      const hide = rule ? 'opacity:0!important;' :
        sides.map(side=>'border-'+side.toLowerCase()+'-color:transparent!important;').join('') +
        (inset ? 'box-shadow:none!important;' : '');
      styles.push(path(el) + '{' + hide + '}');
    }
  }
  // A colliding utility class can shrink an entire illustration without
  // causing overflow. Compare intrinsic and visible extents, not file bytes.
  for (const figure of main.querySelectorAll('figure')) {
    if (!visible(figure) || figure.closest('nav, aside, button, li, table, [role=grid], [aria-hidden=true]')) continue;
    const images = [...figure.querySelectorAll(':scope > img, :scope > picture > img')]
      .filter(img => img.alt.trim() && !img.closest('[aria-hidden=true], [data-person], [data-mark], [data-seenry-avatar]') &&
        !img.matches('[role=presentation], [role=none]') && visible(img));
    if (images.length !== 1) continue;
    const [img] = images;
    if (Math.min(img.naturalWidth, img.naturalHeight) < 360) continue;
    const {width, height} = img.getBoundingClientRect();
    if (Math.max(width, height) <= 64) counts.smallFigureCount++;
  }
  const selector = '[data-chart], [data-seenry-chart], [role=graphics-document], .chart, .recharts-wrapper';
  for (const el of document.querySelectorAll(selector)) {
    if (!visible(el) || el.parentElement?.closest(selector) || el.getBoundingClientRect().width < 120) continue;
    if (!el.matches('svg,canvas,img,[role=graphics-document],[data-chart],[data-seenry-chart]') && !el.querySelector('svg,canvas,img')) continue;
    const figure = el.closest('figure');
    const labels = (figure || el).querySelectorAll('figcaption, output, text, [data-chart-summary], td, th, span, p');
    if (![...labels].some(node => visible(node) && (node.matches('figcaption,[data-chart-summary]') ? node.textContent.trim() : /\p{N}/u.test(node.textContent)))) counts.unlabelledChartCount++;
  }
  return preview ? {counts, style:styles.join('\n')} : counts;
}
