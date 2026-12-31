import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectArchetype} from '../skills/seenry/scripts/start.mjs';
import {finishPass, firstPass, interactionPlan, momentPlan} from '../skills/seenry/scripts/first-pass.mjs';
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

test('links to documentation or a store preserve the requested homepage', () => {
  const payments = 'Create the marketing homepage for a global payments company. Highlight instant settlement';
  for (const suffix of [' and link to API documentation.', ' with links to pricing and our API docs.', ' with developer documentation links.']) {
    assert.deepEqual(plan(payments + suffix), plan(payments), suffix);
  }
  const cars = 'Design a corporate homepage for an electric car manufacturer';
  for (const suffix of [' that links to its online store.', ' linking to the web shop.', ' with an online store link.']) {
    assert.deepEqual(plan(cars + suffix), plan(cars), suffix);
  }
  // A real destination can have links of its own.
  assert.equal(plan('Build an online store that links to the company homepage.').archetype,'ecommerce');
  assert.equal(plan('Build a website for our API documentation with a link to the online store.').archetype,'docs');
  assert.equal(plan('Build a website for our online store. Link to API documentation.').archetype,'ecommerce');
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

test('a delayed departure keeps its selection from the results to the ticket and Back', () => {
  for (const [brief, surface] of [
    ['Build a rail website with train departures.', 'landing'],
    ['Build an iPhone app for train departures.', 'mobile-app']
  ]) {
    const result = plan(brief);
    assert.equal(result.archetype, surface);
    assert.equal(result.decision?.kind, 'journey');
    const trip = brief + ' Pick the 08:15 York to Leeds service from search results, open the ticket and go back. Keep it selected if delayed to 08:35.';
    assert.deepEqual(plan(trip), result);
    assert.ok(!intent(trip).signals.includes('app.operation'));
    assert.match(result.decision.check, /ticket.*delay.*Back.*service ID/i);
    assert.match(result.moment.change, /delay.*selected/i);
    assert.match(result.moment.next, /focus/);
  }
});

test('a support queue can contain tickets about train departures', () => {
  for (const brief of [
    'A rail support team dashboard. Search tickets about delayed train departures.',
    'A transit dashboard with a ticket queue. Search tickets about delayed departures.'
  ]) {
    const result = plan(brief);
    assert.equal(result.journey, 'app');
    assert.equal(result.decision?.kind, 'queue');
    assert.equal(plan(brief + ' Reassign SLA breaches.').decision?.kind, 'triage');
  }
});

test('a dashboard comparison and a live workflow require different decisions', () => {
  for (const [brief,kind,check] of [
    ['Read-only revenue dashboard for a CFO, comparing actuals with budget by region.', 'comparison', /zero baseline/],
    ['A dashboard showing signup conversion cohorts at weekly intervals', 'cohort', /rate from source counts/],
    ['An on-call dashboard with service latency and errors', 'health', /timestamps/],
    ['A support dashboard with a ticket inbox. Reassign SLA breaches and inspect workload.', 'triage', /reply draft/],
    ['Purchase order approval dashboard with stock levels', 'procurement', /on-hand stock/]
  ]) {
    const {archetype,decision,moment} = plan(brief);
    assert.equal(archetype, 'dashboard', brief);
    assert.equal(decision.kind,kind,brief);
    assert.match(decision.check,check,brief);
    assert.doesNotMatch(moment.change,/another category|empties one shelf|suggested step in the reply/,brief);
  }
  assert.equal(plan('A personal expense tracker app for my phone').decision.kind,'money');
  assert.equal(plan('A dashboard for inventory and stock levels').decision.kind,'inventory');
  assert.equal(plan('A landing page for analytics software for monitoring service latency').archetype,'landing');
});

test('the same physical object can be for sale, on display or in a launch story', () => {
  for (const [brief,kind] of [
    ['A museum website for an exhibition of union posters with wall labels', 'exhibition'],
    ['A homepage for a literary magazine about poster design with an issue archive','publication'],
    ['An accounting studio website presenting client services, staff bios and careers','services'],
    ['A brand launch page for a ceramics collection with a kiln photo essay and stockists','launch']
  ]) {
    const {decision,moment} = plan(brief);
    assert.equal(decision.kind,kind,brief);
    assert.doesNotMatch(JSON.stringify([decision,moment]),/variants?|to the bag|to cart|checkout|grind|pack size/i);
  }
  for (const q of ['Design a literary quarterly from a small coastal town. Let readers browse current and past issues and read a contribution on a laptop or a phone.', 'A website for a literary review']) {
    const out = plan(q);
    assert.equal(out.archetype,'studio');
    assert.equal(out.decision.kind,'publication');
    assert.match(out.moment.use,/complete path/);
  }
  assert.equal(plan('Build an app that tracks magazine subscriptions').archetype,'dashboard');
  assert.equal(plan('A museum gift shop website selling limited edition posters').decision.kind,'print');
  assert.equal(plan('Online store selling ceramics').decision.kind,'goods');
  assert.equal(plan('An editorial design studio portfolio showing selected work').decision.kind,'work');
});

test('a public annual report keeps the year and evidence attached to each figure', () => {
  for (const brief of [
    'Build an annual report website for a global semiconductor company. Let readers switch divisions, read the CFO letter, and download the matching financial statements.',
    'Annual report website for investors',
    'A software company annual financial report microsite'
  ]) {
    const {archetype, journey, decision, moment} = plan(brief);
    assert.equal(archetype, 'studio', brief);
    assert.equal(decision?.kind, 'annualReport', brief);
    assert.match(decision.check, /source.*year.*division.*download/);
    assert.match(moment.next, /Back.*row/);
    const path = interactionPlan({archetype, journey, kind:decision.kind});
    assert.equal(path.kind, 'reading');
    assert.match(path.verify, /note.*direct link/);
    assert.doesNotMatch(JSON.stringify([decision, moment, path, finishPass(archetype, decision.kind)]),
      /offer\b|price|software|artwork|credits|cart|save|undo/i);
  }
  for (const brief of [
    'A website for an annual report builder',
    'An annual report design studio website',
    'A company website with a link to its annual report',
    'A website for a studio designing annual reports'
  ]) assert.notEqual(plan(brief).decision?.kind, 'annualReport', brief);
  assert.equal(plan('A landing page for software that produces annual reports').decision.kind, 'software');
  assert.equal(plan('Internal annual report dashboard comparing revenue against plan').decision.kind, 'comparison');
});

test('the plan and price travel together through a mobile upgrade', () => {
  for (const brief of [
    'Build a multi-screen iOS upgrade flow from the usage meter to payment failure and back',
    'Design a mobile paywall with trial terms.',
    'Build a mobile paywall with a trial disclaimer',
    'Design an Android subscription offer with monthly and annual pricing.'
  ]) {
    const {decision, moment} = plan(brief);
    assert.equal(decision?.kind, 'upgrade', brief);
    assert.match(decision.lead, /renewal price.*eligible.*first charge date/);
    assert.match(decision.check, /sandbox.*interrupted payment.*receipt/);
    assert.match(moment.change, /verified success/);
    assert.doesNotMatch(moment.next, /undo/i);
  }
  for (const q of ['Change only the trial disclaimer on the mobile paywall', 'Mobile paywall analytics', 'Subscription settings on iOS'])
    assert.notEqual(firstPass(q,'mobile-app')?.kind,'upgrade',q);
});

test('a launch for an audience of designers is about the product', () => {
  for(const q of ['Glass lighting launch, compare shades and request a sample', 'Launching furniture for architects. Show finishes and stockists.']) {
    assert.equal(firstPass(q,'landing')?.kind,'launch',q);
    assert.equal(plan(q).decision?.kind,'launch',q);
  }
  for(const q of ['Launch a lighting design app', 'Launch a data collection service', 'A portfolio case study on a furniture launch', 'Launch a collection with checkout'])
    assert.notEqual(firstPass(q,'landing')?.kind,'launch',q);
  for (const q of ['A brand launch for hand-blown glass lamps for architects. Compare three shades and request a sample.',
    'An editorial product launch for a light designed for interior designers']) {
    assert.equal(plan(q).decision?.kind, 'launch', q);
    assert.equal(firstPass(q,'landing')?.kind, 'launch', q);
    assert.notEqual(firstPass(q,'ecommerce')?.kind, 'launch', q);
  }
  assert.equal(plan('Design a portfolio for an architecture practice with selected work.').decision?.kind,'work');
});
