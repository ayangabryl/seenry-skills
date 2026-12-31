/** Find rendered text boxes that occupy the same pixels. Candidates need visual review. */
export function collectTextCollisions(selector) {
  const round = value => Math.round(value * 10) / 10;
  const label = element => {
    if (element.id) return `#${element.id}`;
    const classes = [...element.classList].slice(0, 2).join('.');
    return element.tagName.toLowerCase() + (classes ? `.${classes}` : '');
  };
  // Keep the whole document in scope but intersect ranges with independent
  // scrollports. Hidden rows can otherwise overlap a footer in box geometry
  // even though their pixels are clipped. A modal is rendered in the top layer.
  const clippedBox = (rect, owner) => {
    let {left, right, top, bottom} = rect;
    for (let parent = owner; parent && parent !== document.body && parent !== document.documentElement; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const clipX = ['auto','scroll','hidden','clip'].includes(style.overflowX);
      const clipY = ['auto','scroll','hidden','clip'].includes(style.overflowY);
      if (clipX || clipY) {
        const bounds = parent.getBoundingClientRect();
        const scaleX = parent.offsetWidth ? bounds.width / parent.offsetWidth : 1;
        const scaleY = parent.offsetHeight ? bounds.height / parent.offsetHeight : 1;
        const x = bounds.left + parent.clientLeft * scaleX;
        const y = bounds.top + parent.clientTop * scaleY;
        if (clipX) { left = Math.max(left, x); right = Math.min(right, x + parent.clientWidth * scaleX); }
        if (clipY) { top = Math.max(top, y); bottom = Math.min(bottom, y + parent.clientHeight * scaleY); }
      }
      if (parent.matches('dialog:modal, :popover-open') || style.position === 'fixed') break;
    }
    return {x:left, y:top, width:right-left, height:bottom-top};
  };
  // The hidden attribute is an authoring intention; CSS can override its
  // display. Conversely, descendants with painted boxes may be fully faded
  // by an ancestor. Visibility can be overridden by a visible descendant.
  const rendered = (element, content) => {
    if (getComputedStyle(element).visibility !== 'visible') return false;
    for (let parent = element; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (style.display === 'none' || Number(style.opacity) === 0 ||
          (style.contentVisibility === 'hidden' && (content || parent !== element))) return false;
      // Top-layer paint ignores ancestor clipping and opacity.
      if (parent.matches('dialog:modal, :popover-open')) break;
    }
    return true;
  };
  // Opt-in roles identify an exact word or label that needs to occupy one
  // line. Ordinary paragraph wrapping remains a visual review decision.
  if (selector && typeof selector === 'object') {
    const roles = selector.integrityRoles;
    if (!Array.isArray(roles) || roles.length > 30) throw Error('Provide up to 30 text integrity roles');
    return roles.map(role => {
      if (typeof role?.selector !== 'string' || typeof role?.token !== 'string' ||
          !role.token.trim() || role.token.trim() !== role.token || role.token.length > 120)
        throw Error('Text integrity role needs a selector and an exact token of up to 120 characters');
      if (role.visualOrder!==undefined&&!['ltr','rtl'].includes(role.visualOrder))
        throw Error('Text integrity visualOrder must be ltr or rtl');
      const order=role.visualOrder;
      const result = {selector:role.selector,token:role.token,...(order?{visualOrder:order}:{})};
      const unchecked = reason => ({...result,status:'unchecked',reason});
      if(order&&(!/^[A-Za-z0-9._:/+\-]{2,120}$/.test(role.token)||!/[A-Za-z0-9]/.test(role.token)))
        return unchecked('Visual order needs a simple ASCII identifier token');
      const matches = document.querySelectorAll(role.selector);
      if (matches.length !== 1) return unchecked('Role needs one selected element');
      const root = matches[0];
      if (!rendered(root,true)) return unchecked('Role is not rendered');
      const nodes = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      const occurrences = [];
      while (nodes.nextNode()) {
        const node = nodes.currentNode, owner = node.parentElement;
        if (owner.closest('script,style,noscript,template,svg') || !rendered(owner,true)) continue;
        for (let start = node.data.indexOf(role.token); start >= 0; start = node.data.indexOf(role.token,start+1)) {
          occurrences.push({node,start});
          if (occurrences.length > 1) return unchecked('Exact token occurs more than once');
        }
      }
      if (occurrences.length !== 1) return unchecked('Exact token needs one visible text node');
      const {node,start} = occurrences[0], owner = node.parentElement;
      if (getComputedStyle(owner).writingMode !== 'horizontal-tb') return unchecked('Non-horizontal writing needs visual review');
      for (let parent = owner; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (style.transform !== 'none' || (style.rotate && style.rotate !== 'none') || style.perspective !== 'none' ||
          (order&&((style.scale&&style.scale!=='none')||(style.translate&&style.translate!=='none'))))
          return unchecked('Transformed text needs visual review');
        if (parent.matches('dialog:modal, :popover-open')) break;
      }
      const range = document.createRange();
      range.setStart(node,start);
      range.setEnd(node,start+role.token.length);
      const rects = [...range.getClientRects()].filter(rect=>rect.width>0 && rect.height>0);
      if (!rects.length) return unchecked('Exact token has no rendered range');
      if (rects.some(rect=>{
        const clipped = clippedBox(rect,owner);
        return clipped.width < rect.width-.5 || clipped.height < rect.height-.5;
      })) return unchecked('Token is clipped by a scrollport');
      const lines = [];
      for (const rect of rects) if (!lines.some(top=>Math.abs(top-rect.top)<=1)) lines.push(rect.top);
      const integrity={...result,status:lines.length===1?'pass':'fail',lines:lines.length,
        fragments:rects.map(rect=>({x:round(rect.x+scrollX),y:round(rect.y+scrollY),width:round(rect.width),height:round(rect.height)}))};
      if(!order||lines.length!==1)return integrity;
      // Inspect the actual layout of each simple identifier character. A
      // bidi override can reverse the visual order without changing a token's
      // DOM text or its one-line range. Complex shaping needs separate review.
      const characters=[];
      const centers=[];
      for(let i=0;i<role.token.length;i++){
        range.setStart(node,start+i);
        range.setEnd(node,start+i+1);
        const boxes=[...range.getClientRects()].filter(rect=>rect.width>0&&rect.height>0);
        if(boxes.length!==1)return unchecked('Character range is not individually measurable');
        const rect=boxes[0],clipped=clippedBox(rect,owner);
        if(![rect.left,rect.right,rect.top,rect.bottom].every(Number.isFinite)||
          clipped.width<rect.width-.5||clipped.height<rect.height-.5)
          return unchecked('Character range is clipped or unavailable');
        if(!rects.some(line=>Math.min(line.bottom,rect.bottom)>Math.max(line.top,rect.top)))
          return unchecked('Character range cannot be reconciled with the token line');
        centers.push((rect.left+rect.right)/2);
        characters.push({character:role.token[i],centerX:round((rect.left+rect.right)/2+scrollX),
          x:round(rect.left+scrollX),y:round(rect.top+scrollY),width:round(rect.width),height:round(rect.height)});
      }
      const deltas=centers.slice(1).map((center,i)=>center-centers[i]);
      if(deltas.some(delta=>Math.abs(delta)<.5))
        return {...integrity,status:'unchecked',reason:'Character centres are not distinguishable',characters};
      const observedOrder=deltas.every(delta=>delta>0)?'ltr':deltas.every(delta=>delta<0)?'rtl':'mixed';
      return {...integrity,status:observedOrder===order?'pass':'fail',observedOrder,characters};
    });
  }
  let root = document.body;
  if (selector !== undefined) {
    const matches = document.querySelectorAll(selector);
    if (matches.length !== 1) throw Error('Text collision check needs one selected panel');
    root = matches[0];
    const bounds = root.getBoundingClientRect();
    if (!bounds.width || !bounds.height || !rendered(root,true)) throw Error('Text collision check needs a rendered panel');
  }
  // A single native top-layer surface can cover a geometrically intersecting
  // background label. Only omit cross-layer pairs whose intersection is
  // wholly inside a demonstrably opaque, untransformed rectangular surface.
  // Same-layer intersections remain candidates, even when a modal is open.
  const openLayers = [...document.querySelectorAll('dialog:modal, :popover-open')];
  let opaqueLayer;
  if (openLayers.length === 1) {
    const element = openLayers[0], style = getComputedStyle(element);
    const solid = /^rgb\(\s*[\d.]+,\s*[\d.]+,\s*[\d.]+\s*\)$/.test(style.backgroundColor);
    const unsupported = ['transform','rotate','scale','translate','perspective','filter',
      'backdropFilter','webkitBackdropFilter','clipPath','maskImage','webkitMaskImage','maskBorderSource','webkitMaskBoxImageSource']
      .some(key=>style[key]&&style[key]!=='none');
    const square = ['TopLeft','TopRight','BottomLeft','BottomRight'].every(corner =>
      style['border'+corner+'Radius'].split(/\s+/).every(value=>parseFloat(value)===0));
    if (solid && square && !unsupported && rendered(element,true) &&
        Number(style.opacity)===1 && style.mixBlendMode==='normal' &&
        style.backgroundImage==='none' && style.backgroundClip==='border-box' &&
        (!style.clip||style.clip==='auto') && (!style.zoom||['1','normal'].includes(style.zoom))) {
      const bounds=element.getBoundingClientRect(), viewport=window.visualViewport;
      const vx=viewport?.offsetLeft??0, vy=viewport?.offsetTop??0;
      const vw=viewport?.width??innerWidth, vh=viewport?.height??innerHeight;
      // The solid border-box background also paints behind the scrollport
      // edge and border. Intersect that actual outer rectangle with the
      // visual viewport, not the narrower clipped text client box.
      const left=Math.max(vx,bounds.left), top=Math.max(vy,bounds.top);
      const right=Math.min(vx+vw,bounds.right), bottom=Math.min(vy+vh,bounds.bottom);
      if ([left,top,right,bottom].every(Number.isFinite)&&right>left&&bottom>top&&
          Math.abs(bounds.width-element.offsetWidth)<=1&&Math.abs(bounds.height-element.offsetHeight)<=1)
        opaqueLayer={element,left:left+scrollX,top:top+scrollY,right:right+scrollX,bottom:bottom+scrollY};
    }
  }
  const coveredCrossLayer=(first,second,a,b)=>{
    if (!opaqueLayer || opaqueLayer.element.contains(first)===opaqueLayer.element.contains(second)) return false;
    // Text range coordinates are rounded to tenths above the pair comparison.
    // Keep a small safety inset rather than claiming coverage near an edge.
    return Math.max(a.x,b.x)>=opaqueLayer.left+.5 &&
      Math.max(a.y,b.y)>=opaqueLayer.top+.5 &&
      Math.min(a.x+a.width,b.x+b.width)<=opaqueLayer.right-.5 &&
      Math.min(a.y+a.height,b.y+b.height)<=opaqueLayer.bottom-.5;
  };
  const boxes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  let truncated = false;
  while ((node = walker.nextNode())) {
    const value = node.textContent.replace(/\s+/g, ' ').trim();
    if (!value) continue;
    const element = node.parentElement;
    if (!element || element.closest('script,style,noscript,template,svg') || !rendered(element,true)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const bounds of range.getClientRects()) {
      const rect = clippedBox(bounds, element);
      if (rect.width < 2 || rect.height < 2) continue;
      if (boxes.length >= 500) { truncated = true; break; }
      boxes.push({element:label(element), text:value.slice(0, 80), owner:element,
        box:{x:round(rect.x + scrollX), y:round(rect.y + scrollY), width:round(rect.width), height:round(rect.height)}});
    }
    range.detach();
    if (truncated) break;
  }
  boxes.sort((a, b) => a.box.y - b.box.y);
  const collisions = [];
  for (let i = 0; i < boxes.length && collisions.length < 30; i++) {
    const first = boxes[i], a = first.box;
    for (let j = i + 1; j < boxes.length; j++) {
      const second = boxes[j], b = second.box;
      if (b.y >= a.y + a.height) break;
      if (first.owner === second.owner && first.text === second.text) continue;
      const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (width < 3 || height < 3 || coveredCrossLayer(first.owner,second.owner,a,b)) continue;
      const overlap = width * height / Math.min(a.width * a.height, b.width * b.height);
      if (overlap < 0.08) continue;
      collisions.push({first:{element:first.element,text:first.text,box:first.box},
        second:{element:second.element,text:second.text,box:second.box}, overlap:round(overlap)});
      if (collisions.length >= 30) break;
    }
  }
  const allPaint = [...root.querySelectorAll('*')].filter(element => {
    if (element.textContent.trim()) return false;
    const style = getComputedStyle(element), rect = element.getBoundingClientRect();
    if (rect.width < 5 || rect.height < 5 || rect.width * rect.height > innerWidth * innerHeight * 0.25) return false;
    const color = style.backgroundColor;
    const visibleColor = color !== 'transparent' && !/rgba\([^)]*,\s*0(?:\.0+)?\)$/.test(color);
    const painted = style.backgroundImage !== 'none' || visibleColor ||
      ['Top','Right','Bottom','Left'].some(side => Number.parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none');
    return painted && rendered(element,false);
  });
  const paint = allPaint.slice(0, 250).map(element => {
    const rect = clippedBox(element.getBoundingClientRect(), element);
    return {element, label:label(element), box:{x:rect.x + scrollX,y:rect.y + scrollY,width:rect.width,height:rect.height}};
  }).filter(item => item.box.width > 1 && item.box.height > 1);
  const textAgainstPaint = [];
  for (const text of boxes) {
    const a = text.box;
    for (const item of paint) {
      if (item.element.contains(text.owner) || text.owner.contains(item.element)) continue;
      const b = item.box;
      const width = Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x);
      const height = Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);
      if (width < 3 || height < 3 || coveredCrossLayer(text.owner,item.element,a,b)) continue;
      const overlap = width * height / (a.width * a.height);
      if (overlap < 0.08) continue;
      textAgainstPaint.push({text:{element:text.element,text:text.text,box:text.box},
        paint:{element:item.label,box:{x:round(b.x),y:round(b.y),width:round(b.width),height:round(b.height)}},
        overlap:round(overlap)});
      if (textAgainstPaint.length >= 30) break;
    }
    if (textAgainstPaint.length >= 30) break;
  }
  return {candidates:collisions, textAgainstPaint, textBoxes:boxes.length,
    truncated:truncated || allPaint.length > 250, scannedPaint:paint.length,
    limit:'Geometric intersections are review candidates, not visual-quality verdicts. Verified opaque native top-layer separations are omitted. Other intentional layering, transforms and pseudo-element text need separate inspection.'};
}


// Capture the same geometry with doubled root-relative text and restore the
// original inline declaration, including priority. Fixed-pixel text needs a
// separate device text-size check.
export async function collectScaledTextCollisions(page, capture) {
  const original = await page.evaluate(() => {
    const root = document.documentElement;
    const size = parseFloat(getComputedStyle(root).fontSize);
    if (!(size > 0)) return null;
    const original = {size, value:root.style.getPropertyValue('font-size'), priority:root.style.getPropertyPriority('font-size')};
    root.style.setProperty('font-size', size * 2 + 'px', 'important');
    return original;
  });
  if (!original) return null;
  try {
    const reached = await page.evaluate(async size => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      await document.fonts.ready;
      return Math.abs(parseFloat(getComputedStyle(document.documentElement).fontSize) - size * 2) <= .5;
    }, original.size);
    if (!reached) return null;
    const result = await page.evaluate(collectTextCollisions);
    if (capture) await capture();
    return result;
  } finally {
    await page.evaluate(({value, priority}) => {
      const root = document.documentElement;
      if (value) root.style.setProperty('font-size', value, priority);
      else root.style.removeProperty('font-size');
    }, original);
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  }
}

// Print faces can retain a screen flip or a mirror. Inspect projected
// orientation of DOM text through composed transforms. Perspective, canvas,
// raster art and pagination still need inspection of the rendered document.
export function collectMirroredText() {
  const candidates = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let scanned = 0, truncated = false;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const text = node.data.trim();
    const owner = node.parentElement;
    if (!text || owner.closest('script,style,noscript,template,svg') || getComputedStyle(owner).visibility !== 'visible') continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (!Array.from(range.getClientRects()).some(r => r.width > 1 && r.height > 1)) continue;
    if (++scanned > 1500) { truncated = true; break; }
    let matrix = new DOMMatrix(), visible = true;
    for (let parent = owner; parent; parent = parent.parentElement) {
      const css = getComputedStyle(parent);
      if (css.display === 'none' || Number(css.opacity) === 0 || css.contentVisibility === 'hidden') {
        visible = false;
        break;
      }
      const local = new DOMMatrix(css.transform === 'none' ? undefined : css.transform);
      // Individual scale is applied before the transform property.
      if (css.scale && css.scale !== 'none') {
        const [x,y=x,z=1] = css.scale.split(/\s+/).map(v => v.endsWith('%') ? parseFloat(v)/100 : Number(v));
        local.preMultiplySelf(new DOMMatrix().scale(x,y,z));
      }
      matrix = local.multiply(matrix);
      if (parent.matches('dialog:modal, :popover-open')) break;
    }
    if (!visible) continue;
    const orientation = matrix.m11 * matrix.m22 - matrix.m12 * matrix.m21;
    if (orientation < -.001) {
      candidates.push({element:owner.id ? '#'+owner.id : owner.localName, text:text.slice(0,80)});
      if (candidates.length >= 30) { truncated = true; break; }
    }
  }
  return {candidates, scanned, truncated,
    limit:'Projected CSS transform orientation is a review candidate. Confirm both print faces, pagination, individual rotation, perspective and artwork visually.'};
}
