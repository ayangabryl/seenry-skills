// A project declares one reversible interaction. A click alone proves nothing.
// Results contain no selectors, labels, URLs, DOM contents or timing traces.
import {assertions, verify} from './interaction_probe.mjs';

export function validateMotion(spec) {
  for (const key of ['trigger','scope']) {
    if (typeof spec?.[key] !== 'string' || !spec[key].trim()) throw new TypeError('Motion needs a trigger and a persistent scope');
  }
  if (!['repeat','Escape'].includes(spec.reverse)) throw new TypeError('Reverse with repeat or Escape');
  for (const list of [spec.before,spec.after,spec.restored]) assertions(list);
  const same = (a,b) => a.selector === b.selector && a.property === b.property && a.name === b.name;
  const roundTrip = spec.before.some(a => !['focused','fontFamily'].includes(a.property) &&
    spec.after.some(b => same(a,b) && b.expected !== a.expected) &&
    spec.restored.some(c => same(a,c) && c.expected === a.expected));
  if (!roundTrip) throw new TypeError('Assert one state that changes and returns to its original value');
}

// Sample on the actual input, before handlers can cancel an active transition.
// Ignore ambient loops. Keep the scope narrow so unrelated animation is excluded.
function watch(scope, reverse) {
  const active = () => scope.getAnimations({subtree:true}).filter(a =>
    ['running','pending'].includes(a.playState) && Number.isFinite(a.effect?.getComputedTiming().endTime));
  const travel = ['transform','translate','scale','rotate','offsetPath','filter'];
  let clicked = false, reversed = false, moving = false, spatial = false;
  const sample = () => {
    const animations = active();
    for (const animation of animations) {
      const frames = animation.effect.getKeyframes();
      if (travel.some(key => frames.some(f => f[key] && f[key] !== 'none') &&
          (frames.length < 2 || new Set(frames.map(f => f[key])).size > 1))) spatial = true;
    }
    return animations.length;
  };
  const input = e => {
    if (!e.isTrusted) return;
    if (e.type === 'click' && !clicked) { clicked = true; return; }
    if (!clicked || (reverse === 'repeat' ? e.type !== 'click' : e.key !== 'Escape')) return;
    reversed = true;
    moving = sample() > 0;
  };
  document.addEventListener('click',input,true);
  document.addEventListener('keydown',input,true);
  return {
    sample,
    async finish() {
      let quiet = 0;
      const start = performance.now();
      while (quiet < 2 && performance.now()-start < 1500) {
        await new Promise(requestAnimationFrame);
        quiet = sample() ? 0 : quiet+1;
      }
      return {observed:scope.isConnected && reversed && quiet === 2, moving, spatial};
    },
    dispose() {
      document.removeEventListener('click',input,true);
      document.removeEventListener('keydown',input,true);
    }
  };
}

export async function probeMotion(page, spec) {
  validateMotion(spec);
  const unknown = {status:'unchecked'};
  const trigger = page.locator(spec.trigger), scope = page.locator(spec.scope);
  let watchHandle;
  try {
    if (await trigger.count() !== 1 || await scope.count() !== 1) return unknown;
    if ((await verify(page,spec.before)).some(a => !a.passed)) return unknown;
    await trigger.scrollIntoViewIfNeeded({timeout:2000});
    const point = await trigger.boundingBox();
    if (!point) return unknown;
    const x = point.x + point.width / 2, y = point.y + point.height / 2;
    const hitsTrigger = () => trigger.evaluate((el,[x,y]) => el.contains(el.ownerDocument.elementFromPoint(x,y)), [x,y], {timeout:500});
    if (!await hitsTrigger()) return unknown;
    watchHandle = await scope.evaluateHandle(watch, spec.reverse, {timeout:1000});
    await page.mouse.click(x,y);
    await watchHandle.evaluate(async w => { await new Promise(requestAnimationFrame); w.sample(); });
    const opened = await verify(page, spec.after);
    if (opened.some(a => a.error)) return unknown;
    // Do not let auto-wait mask a control that becomes unreachable mid-motion.
    if (spec.reverse === 'Escape') await page.keyboard.press('Escape');
    else {
      if (!await hitsTrigger()) return {status:'fail'};
      await page.mouse.click(x,y);
    }
    const result = await watchHandle.evaluate(w => w.finish());
    if (!result.observed) return unknown;
    const restored = await verify(page, spec.restored);
    if (restored.some(a => a.error)) return unknown;
    return {
      status: [...opened,...restored].every(a => a.passed) ? 'pass' : 'fail',
      moving:result.moving, spatial:result.spatial
    };
  } catch {
    return unknown;
  } finally {
    await watchHandle?.evaluate(w => w.dispose()).catch(() => {});
    await watchHandle?.dispose().catch(() => {});
  }
}
