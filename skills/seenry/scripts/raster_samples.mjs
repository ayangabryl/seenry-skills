// Local, explicitly declared samples of static rendered color. Only the
// measured RGB values and patch spread leave this observation.
const hexColor = /^#[0-9a-f]{6}$/i;
const limit = 64;
const coordinate=n=>Number.isFinite(n)&&n>0&&n<1&&Math.abs(n-Math.round(n*1e6)/1e6)<=1e-12;
const validPoint=p=>p&&!Array.isArray(p)&&typeof p==='object'&&Object.keys(p).length===2&&coordinate(p.x)&&coordinate(p.y);

export function validateRasterSamples(assertion) {
  const {points,expected}=assertion;
  if(!Array.isArray(points)||!points.length||points.length>limit||!points.every(validPoint)||
    new Set(points.map(p=>p.x+':'+p.y)).size!==points.length||!Array.isArray(expected)||
    expected.length!==points.length||expected.some(color=>typeof color!=='string'||!hexColor.test(color)))
    throw new TypeError('Raster color samples need 1–64 unique interior normalized six-decimal points and one opaque hex RGB color per point');
}

export function sameRasterSamplePoints(a,b) {
  return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((p,i)=>validPoint(p)&&validPoint(b[i])&&p.x===b[i].x&&p.y===b[i].y);
}

export function sameRasterSampleValue(actual,expected) {
  const reference=Array.isArray(expected)?expected:expected?.colors;
  const tolerance=Array.isArray(expected)?3:6;
  const colors=actual?.colors;
  const stable=value=>Array.isArray(value?.colors)&&Array.isArray(value.spread)&&value.spread.length===value.colors.length&&
    value.spread.every(n=>Number.isInteger(n)&&n>=0&&n<=3);
  if(!stable(actual)||(!Array.isArray(expected)&&!stable(expected))||!Array.isArray(reference)||!colors.length||colors.length!==reference.length||
     colors.length>limit||![...colors,...reference].every(c=>typeof c==='string'&&hexColor.test(c)))return false;
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  return colors.every((color,i)=>rgb(color).every((n,c)=>Math.abs(n-rgb(reference[i])[c])<=tolerance));
}

function describe(node,points) {
  const html='http://www.w3.org/1999/xhtml',svg='http://www.w3.org/2000/svg';
  const viewport=window.visualViewport;
  if(!node.isConnected||!(node.namespaceURI===html||
     (node.namespaceURI===svg&&node.localName==='svg'&&!node.ownerSVGElement))||node.getClientRects().length!==1||
     (node.checkVisibility&&!node.checkVisibility({visibilityProperty:true,opacityProperty:true,contentVisibilityAuto:true})))
    throw Error('Raster color samples need a rendered unfragmented HTML or outer SVG role');
  if((viewport?.scale??1)!==1||Math.abs(viewport?.offsetLeft??0)>.05||Math.abs(viewport?.offsetTop??0)>.05||
     innerWidth*innerHeight>2_000_000)
    throw Error('Raster color samples need a bounded unzoomed viewport');
  const rect=node.getBoundingClientRect(),scroll=[],clips=[];
  if(![rect.left,rect.top,rect.right,rect.bottom,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)
    throw Error('Raster color samples need a finite rendered box');
  for(let parent=node;parent;parent=parent.parentElement){
    if(parent!==node&&parent.namespaceURI!==html)throw Error('Raster color samples need an HTML coordinate ancestry');
    const css=getComputedStyle(parent);
    if(css.display==='none'||css.visibility!=='visible'||Number(css.opacity)===0||css.contentVisibility==='hidden')
      throw Error('Raster color samples need a visible role');
    if(css.clipPath!=='none'||(css.clip&&css.clip!=='auto')||(css.maskImage&&css.maskImage!=='none')||
       (css.mask&&css.mask!=='none'))throw Error('Raster color samples cannot verify explicitly clipped or masked roles');
    const matrix=css.transform==='none'?null:new DOMMatrixReadOnly(css.transform);
    const scale=css.scale&&css.scale!=='none'?css.scale.trim().split(/\s+/).map(Number):[];
    const translation=css.translate&&css.translate!=='none'?css.translate.match(/(?:[a-z]+\([^()]*\)|[^\s()]+)/g)||[]:[];
    if((matrix&&(!matrix.is2D||![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f].every(Number.isFinite)||
       Math.abs(matrix.b)>1e-8||Math.abs(matrix.c)>1e-8||matrix.a<=0||matrix.d<=0))||
       (css.perspective&&css.perspective!=='none')||(css.offsetPath&&css.offsetPath!=='none')||
       (css.rotate&&css.rotate!=='none'&&css.rotate!=='0deg')||scale.length>2||
       scale.some(n=>!Number.isFinite(n)||n<=0)||translation.length>2)
      throw Error('Raster color samples need a positive axis-aligned planar coordinate system');
    if(parent!==node){
      const rootStyle=getComputedStyle(document.documentElement);
      const rootBoundary=parent===document.scrollingElement||(parent===document.body&&
        rootStyle.overflowX==='visible'&&rootStyle.overflowY==='visible');
      const paintContainment=/\b(?:paint|strict|content)\b/.test(css.contain)||css.contentVisibility==='auto';
      const clipX=paintContainment||['hidden','clip','auto','scroll'].includes(css.overflowX);
      const clipY=paintContainment||['hidden','clip','auto','scroll'].includes(css.overflowY);
      if(!rootBoundary&&(clipX||clipY)){
        const boundary=parent.getBoundingClientRect(),sx=boundary.width/parent.offsetWidth,sy=boundary.height/parent.offsetHeight;
        const left=boundary.left+parent.clientLeft*sx,top=boundary.top+parent.clientTop*sy;
        const right=left+parent.clientWidth*sx,bottom=top+parent.clientHeight*sy;
        if(![left,top,right,bottom,sx,sy].every(Number.isFinite)||sx<=0||sy<=0)
          throw Error('Raster color sample ancestor clip is ambiguous');
        const radius=(value,span,scale)=>value.endsWith('%')?parseFloat(value)*span/100*scale:parseFloat(value)*scale;
        const corners=['TopLeft','TopRight','BottomRight','BottomLeft'].map(edge=>{
          const [x,y=x]=css['border'+edge+'Radius'].split(/\s+/);
          return [radius(x,parent.offsetWidth,sx),radius(y,parent.offsetHeight,sy)];
        });
        if(corners.flat().some(n=>!Number.isFinite(n)))throw Error('Raster color sample rounded clip is ambiguous');
        clips.push({clipX,clipY,left,top,right,bottom,corners});
      }
    }
    if(scroll.length>=128)throw Error('Raster color samples exceeded the ancestor observation limit');
    scroll.push(parent.scrollLeft,parent.scrollTop);
    if(parent.matches('dialog:modal, :popover-open'))break;
  }
  const width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
  const samples=points.map(({x,y})=>{
    const px=Math.floor(rect.left+x*rect.width),py=Math.floor(rect.top+y*rect.height);
    // Every pixel of the 3x3 patch must be inside the role and the viewport.
    if(px-1<Math.max(0,rect.left)||px+2>Math.min(width,rect.right)||
       py-1<Math.max(0,rect.top)||py+2>Math.min(height,rect.bottom))
      throw Error('Raster color sample patch is outside the visible viewport or role');
    for(const clip of clips){
      if((clip.clipX&&(px-1<clip.left||px+2>clip.right))||
         (clip.clipY&&(py-1<clip.top||py+2>clip.bottom)))
        throw Error('Raster color sample patch is clipped by an ancestor');
      const [tl,tr,br,bl]=clip.corners;
      if(clip.clipX&&clip.clipY&&((px-1<clip.left+tl[0]&&py-1<clip.top+tl[1])||
         (px+2>clip.right-tr[0]&&py-1<clip.top+tr[1])||
         (px+2>clip.right-br[0]&&py+2>clip.bottom-br[1])||
         (px-1<clip.left+bl[0]&&py+2>clip.bottom-bl[1])))
        throw Error('Raster color sample patch crosses an ambiguous rounded clip corner');
    }
    return [px,py];
  });
  for(let i=0;i<samples.length;i++)for(let j=i+1;j<samples.length;j++){
    if(Math.abs(samples[i][0]-samples[j][0])<3&&Math.abs(samples[i][1]-samples[j][1])<3)
      throw Error('Raster color sample patches overlap at the rendered size');
  }
  return {width:innerWidth,height:innerHeight,samples,
    geometry:[rect.left,rect.top,rect.right,rect.bottom,width,height,scrollX,scrollY,...scroll,
      ...clips.flatMap(c=>[c.left,c.top,c.right,c.bottom,Number(c.clipX),Number(c.clipY),...c.corners.flat()])]};
}

function sameSnapshot(a,b) {
  return a.width===b.width&&a.height===b.height&&a.geometry.length===b.geometry.length&&
    a.geometry.every((n,i)=>Number.isFinite(n)&&Math.abs(n-b.geometry[i])<=.05)&&
    a.samples.every(([x,y],i)=>x===b.samples[i][0]&&y===b.samples[i][1]);
}

// Like photo-text evidence, decode the screenshots in a separate empty page,
// without inserting anything into the inspected document or returning images.
async function readPatches({encoded,samples,width,height}) {
  const patches=samples.map(()=>[[],[],[]]);
  for(const image of encoded){
    const img=new Image();img.src='data:image/png;base64,'+image;await img.decode();
    if(img.width!==width||img.height!==height)throw Error('Raster color sample screenshot dimensions do not match the viewport');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    for(const [i,[x,y]] of samples.entries()){
      const data=ctx.getImageData(x-1,y-1,3,3).data;
      for(let j=0;j<data.length;j+=4){
        if(data[j+3]!==255)throw Error('Raster color sample patch does not have opaque pixels');
        for(let c=0;c<3;c++)patches[i][c].push(data[j+c]);
      }
    }
  }
  const colors=[],spread=[];
  for(const patch of patches){
    const range=Math.max(...patch.map(channel=>Math.max(...channel)-Math.min(...channel)));
    if(range>3)throw Error('Raster color sample patch is mixed or unstable');
    const rgb=patch.map(channel=>channel.sort((a,b)=>a-b)[Math.floor(channel.length/2)]);
    colors.push('#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join(''));spread.push(range);
  }
  return {colors,spread};
}

export async function observeRasterSamples(page,locator,points) {
  const browser=page.context().browser();
  if(!browser)throw Error('Raster color samples need a local browser reader');
  const node=await locator.elementHandle({timeout:1000});
  if(!node)throw Error('Raster color sample role is unavailable');
  let reader,focus;
  try{
    focus=await page.evaluateHandle(()=>document.activeElement);
    const before=await node.evaluate(describe,points),encoded=[];
    for(let i=0;i<2;i++){
      const png=await page.screenshot({scale:'css',fullPage:false,animations:'allow',caret:'initial',timeout:3000});
      encoded.push(png.toString('base64'));
      if(!sameSnapshot(before,await node.evaluate(describe,points)))throw Error('Raster color sample role or scroll changed during capture');
    }
    reader=await browser.newPage();
    const result=await reader.evaluate(readPatches,{encoded,samples:before.samples,width:before.width,height:before.height});
    await reader.close();reader=undefined;
    if(!sameSnapshot(before,await node.evaluate(describe,points))||!await focus.evaluate(el=>el===document.activeElement))
      throw Error('Raster color sample role, scroll or focus changed during observation');
    return result;
  }finally{
    await reader?.close().catch(()=>{});
    await focus?.dispose().catch(()=>{});
    await node.dispose().catch(()=>{});
  }
}
