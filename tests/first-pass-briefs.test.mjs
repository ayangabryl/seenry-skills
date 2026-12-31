import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectArchetype} from '../skills/seenry/scripts/start.mjs';
import {firstPass, momentPlan} from '../skills/seenry/scripts/first-pass.mjs';
import {intent} from '../skills/seenry/scripts/intent.mjs';

function plan(brief) {
  const archetype = detectArchetype(brief);
  const {journey} = intent(brief);
  const decision = firstPass(brief, archetype, journey);
  return {archetype, journey, decision, moment:momentPlan({archetype,kind:decision?.kind})};
}

test('an offer for a documentation product is distinct from its actual docs', () => {
  for (const brief of ['Create a landing page for an API documentation startup.', 'A homepage for our docs platform']) {
    const result = plan(brief);
    assert.equal(result.archetype,'landing');
    assert.notEqual(result.journey,'docs');
    assert.doesNotMatch(result.moment.next,/next request/);
  }
  for (const brief of ['API documentation website for a startup', 'Build a website for our API documentation', 'Developer portal for an SDK'])
    assert.equal(plan(brief).archetype,'docs',brief);
});

test('a developer tools studio leads with its actual projects', () => {
  const work = plan('Make a website for a developer tools studio showing two projects and a contact address.');
  assert.equal(work.decision.kind,'work');
  assert.match(work.decision.lead,/completed project/);
  assert.doesNotMatch(work.moment.next,/sign-up/);
  assert.equal(plan('A landing page for developer tools to manage studio projects').decision.kind,'software');
  assert.equal(plan('A website for a print studio showing three projects').decision.kind,'print');
});

test('a visual comparison keeps the task and the interaction of the requested site', () => {
  const festival = plan('A film festival website');
  assert.equal(festival.decision.kind,'timetable');
  for (const brief of [
    "A film festival website inspired by Otherkind's work on Cloudflare Workers",
    'A film festival website inspired by Otherkind × Cloudflare Workers',
    'A film festival website. Use Otherkind’s Cloudflare Workers as a visual reference.',
    'Use the Cloudflare Workers case study by Otherkind for inspiration. Build a film festival website.'
  ]) assert.deepEqual(plan(brief),festival,brief);

  for (const brief of [
    'Otherkind Cloudflare Workers',
    'A landing page for Cloudflare Workers inspired by Otherkind',
    'Build a website for Cloudflare Workers. Use Otherkind as a visual reference.'
  ]) assert.equal(plan(brief).decision?.kind,'network',brief);
});

test('a versioned developer portal follows the same operation between releases', () => {
  const portal = plan('Build a developer portal with a quickstart, API reference, and changelog. Share the API version across all three.');
  assert.equal(portal.decision.kind,'apiDocs');
  assert.match(portal.decision.check,/version.*deep link.*copied example.*response/);
  assert.match(portal.moment.change,/version.*reference/);
  const docs = plan('Design the API docs page with examples in cURL, Python and JS. Make error payloads expandable.');
  assert.equal(docs.decision.kind,'codeExample');
  assert.match(docs.decision.check,/Copy.*language.*error/);
  assert.equal(plan('API documentation').decision,null);
  assert.equal(plan('Handbook with onboarding examples').decision,null);
});
