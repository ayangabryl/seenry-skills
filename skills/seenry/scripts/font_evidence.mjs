/** Inspect selected local roles without returning their text. Chromium can
 * report the faces that painted glyphs. Other engines still report computed
 * declarations and actual FontFace status, with glyph evidence unavailable. */
export async function collectFontEvidence(page, selectors) {
  if (!Array.isArray(selectors) || !selectors.length || selectors.length > 12 ||
      new Set(selectors).size !== selectors.length || selectors.some(s => typeof s !== 'string' || !s.trim())) {
    throw new TypeError('Provide 1–12 distinct font role selectors');
  }
  let session, rootId;
  if (page.context().browser()?.browserType().name() === 'chromium') {
    try {
      session = await page.context().newCDPSession(page);
      await session.send('DOM.enable');
      await session.send('CSS.enable');
      const {root} = await session.send('DOM.getDocument',{depth:0});
      rootId = root.nodeId;
    } catch {
      await session?.detach().catch(()=>{});
      session = undefined;
    }
  }
  try {
    const roles = [];
    for (const selector of selectors) {
      const el = page.locator('css='+selector);
      if (await el.count() !== 1 || !await el.isVisible()) {
        roles.push({selector,status:'unchecked',reason:'Role must match one visible element'});
        continue;
      }
      const declared = await el.evaluate(node=>{
        const css = getComputedStyle(node);
        const first = css.fontFamily.match(/^(?:"([^"]+)"|'([^']+)'|([^,]+))/);
        const family = (first?.[1] || first?.[2] || first?.[3] || '').trim();
        const normalize = value => value.replace(/^['"]|['"]$/g,'').toLowerCase();
        const faces = [...document.fonts].filter(f=>normalize(f.family)===normalize(family))
          .map(f=>({status:f.status,weight:f.weight,style:f.style}));
        return {family,weight:css.fontWeight,style:css.fontStyle,faces,fontSetStatus:document.fonts.status};
      });
      let platformFonts = null;
      if (session && rootId) {
        try {
          const {nodeId} = await session.send('DOM.querySelector',{nodeId:rootId,selector});
          if (nodeId) {
            const {fonts} = await session.send('CSS.getPlatformFontsForNode',{nodeId});
            platformFonts = fonts.filter(f=>f.glyphCount>0);
          }
        } catch {}
      }
      roles.push({selector,...declared,platformFonts,status:platformFonts?.length?'observed':'declared-only'});
    }
    return roles;
  } finally {
    await session?.detach().catch(()=>{});
  }
}
