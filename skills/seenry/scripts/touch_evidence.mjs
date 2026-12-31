/** Browser-side, explicit local hit footprint check. Sample the contiguous
 * horizontal and vertical hit spans through a control's actual center. This
 * checks the current rendered state without scrolling or sending input. */
export function collectTouchEvidence(selectors) {
  if (!Array.isArray(selectors) || !selectors.length || selectors.length > 12 ||
      new Set(selectors).size !== selectors.length || selectors.some(s=>typeof s!=='string'||!s.trim())) {
    throw new TypeError('Provide 1–12 distinct touch role selectors');
  }
  const viewport=window.visualViewport;
  const width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
  return selectors.map(selector=>{
    const matches=document.querySelectorAll(selector);
    if(matches.length!==1)return {selector,status:'unchecked',reason:'Expected one target'};
    const el=matches[0],rect=el.getBoundingClientRect();
    if(!rect.width||!rect.height||el.closest('[inert]')||el.matches(':disabled,[aria-disabled=true]')||
       (el.checkVisibility&&!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))) {
      return {selector,status:'unchecked',reason:'Target unavailable in this state'};
    }
    if((viewport?.scale??1)!==1||rect.left<0||rect.top<0||rect.right>width||rect.bottom>height){
      return {selector,status:'unchecked',reason:'Position the whole target in an unzoomed visible viewport first'};
    }
    const x=(rect.left+rect.right)/2,y=(rect.top+rect.bottom)/2;
    const belongs=(px,py)=>{
      if(px<0||py<0||px>=width||py>=height)return false;
      const hit=document.elementFromPoint(px,py);
      if(!hit)return false;
      const action=hit.closest('button,a[href],input,select,textarea,[role=button],[role=switch],[role=slider],[role=tab]');
      if(el.matches('label')&&action&&action!==el.control)return false;
      return el.contains(hit)||hit.closest('label')?.control===el;
    };
    const reach=(dx,dy)=>{
      let distance=0;
      for(let step=1;step<=44;step++){
        if(!belongs(x+dx*step,y+dy*step))break;
        distance=step;
      }
      return distance;
    };
    const center=belongs(x,y);
    const hitWidthPx=center?1+reach(-1,0)+reach(1,0):0;
    const hitHeightPx=center?1+reach(0,-1)+reach(0,1):0;
    return {selector,status:hitWidthPx>=44&&hitHeightPx>=44?'pass':'fail',
      boxWidthPx:Math.round(rect.width*10)/10,boxHeightPx:Math.round(rect.height*10)/10,
      hitWidthPx,hitHeightPx,center,
      limit:'Contiguous one-pixel center-axis samples, capped at 89px. Verify actual touch and neighboring actions separately.'};
  });
}
