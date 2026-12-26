// For explicitly chosen, static, single-colour text. Compare pixels under the
// lettering, not a box average. No PNG or page content goes into telemetry.
export function validatePhotoText(selectors) {
  if (!Array.isArray(selectors) || !selectors.length || selectors.length > 8 ||
      selectors.some(s => typeof s !== 'string' || !s.trim()) || new Set(selectors).size !== selectors.length) {
    throw new TypeError('Use 1–8 distinct photo text selectors');
  }
}

function describe(el) {
  if ([...el.children].some(c => c.localName !== 'br') || !el.textContent.trim()) return null;
  const style = getComputedStyle(el);
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(style.color);
  if (!rgb || style.webkitTextFillColor !== style.color || style.backgroundClip === 'text' ||
      parseFloat(style.webkitTextStrokeWidth) || style.visibility !== 'visible') return null;
  for (let n = el; n; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (s.opacity !== '1' || s.filter !== 'none' || s.mixBlendMode !== 'normal' || s.maskImage !== 'none') return null;
  }
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height || r.width*r.height > 2_000_000 || r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) return null;
  const size = parseFloat(style.fontSize);
  return {x:r.x, y:r.y, width:r.width, height:r.height, rgb:rgb.slice(1).map(Number),
    target:size >= 24 || (size >= 56/3 && Number(style.fontWeight) >= 700) ? 3 : 4.5};
}

// Decode only inside a separate empty page, never in the inspected document.
async function inspect({black, white, hidden, repeat, rgb, target}) {
  const pixels = async encoded => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + encoded;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    return ctx.getImageData(0,0,img.width,img.height).data;
  };
  const lum = (r,g,b) => {
    const linear = c => c <= .04045 ? c / 12.92 : ((c+.055)/1.055)**2.4;
    return .2126*linear(r/255) + .7152*linear(g/255) + .0722*linear(b/255);
  };
  const dark = await pixels(black), light = await pixels(white);
  const bg = await pixels(hidden), end = await pixels(repeat);
  if ([dark,light,end].some(v => v.length !== bg.length)) return null;
  const fg = lum(...rgb);
  let count = 0, low = 0;
  for (let i = 0; i < bg.length; i += 4) {
    // Compare decoded pixels. Chrome's subpixel rasterisation can vary slightly
    // between consecutive screenshots even when the scene is stationary.
    for (let c = i; c < i + 3; c++) if (Math.abs(bg[c]-end[c]) > 3) return null;
    // Black and white fills locate strokes even for white-on-white text.
    if (Math.min(light[i]-dark[i],light[i+1]-dark[i+1],light[i+2]-dark[i+2]) < 16) continue;
    count++;
    const back = lum(bg[i],bg[i+1],bg[i+2]);
    if ((Math.max(fg,back)+.05)/(Math.min(fg,back)+.05) < target) low++;
  }
  return count ? low > 0 : null;
}

async function sample(page, reader, selector) {
  const el = page.locator(selector);
  if (await el.count() !== 1) return null;
  const info = await el.evaluate(describe, null, {timeout:1000});
  if (!info) return null;
  const {rgb,target,...clip} = info;
  const node = await el.elementHandle({timeout:1000});
  const previous = await node.getAttribute('style');
  // Change only glyph paint. Keep shadows, layout and the backing image.
  const shot = async color => {
    await node.evaluate((n,c) => n.style.setProperty('-webkit-text-fill-color',c,'important'), color);
    const png = await page.screenshot({clip,scale:'css',timeout:3000});
    return png.toString('base64');
  };
  try {
    const hidden = await shot('transparent');
    const black = await shot('black');
    const white = await shot('white');
    const repeat = await shot('transparent');
    return await reader.evaluate(inspect,{black,white,hidden,repeat,rgb,target});
  } finally {
    await node.evaluate((n,old) => old === null ? n.removeAttribute('style') : n.setAttribute('style',old), previous);
    await node.dispose();
  }
}

export async function measurePhotoText(page, selectors) {
  validatePhotoText(selectors);
  const counts = {photoTextFailures:0,photoTextUnchecked:0};
  const reader = await page.context().browser().newPage();
  try {
    for (const selector of selectors) {
      const failed = await sample(page,reader,selector).catch(() => null);
      if (failed === null) counts.photoTextUnchecked++;
      else if (failed) counts.photoTextFailures++;
    }
    return counts;
  } finally {
    await reader.close();
  }
}
