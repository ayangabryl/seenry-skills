// Ordinary requests, the way people type them. Each lists the kinds of page that would be a fair reading. Getting this
// wrong sends every later step after the wrong screen, so the list only grows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {detectArchetype} from '../skills/seenry/scripts/start.mjs';
import {basePlan, firstPass, momentPlan} from '../skills/seenry/scripts/first-pass.mjs';
import {intent} from '../skills/seenry/scripts/intent.mjs';

const requests = JSON.parse(readFileSync(new URL('./fixtures/requests.json', import.meta.url), 'utf8'));
const read = ask => {
  const page = detectArchetype(ask), decision = firstPass(ask, page, intent(ask).journey);
  return {page, kind: decision?.kind, decision};
};

test('an ordinary request is read as the page it asks for', () => {
  const wrong = [];
  for (const {ask, page, never = []} of requests) {
    const got = read(ask);
    if (!page.includes(got.page) || never.includes(got.kind)) wrong.push(`${ask} → ${got.page}/${got.kind}`);
  }
  assert.deepEqual(wrong, []);
});

test('the noun someone asks for wins over the words that describe who it is for', () => {
  for (const [ask, page] of [
    ['dashboard for a landing page agency', 'dashboard'], ['landing page for a dashboard', 'landing'], ['website for a folk museum', 'landing'],
    ['CRM for a pottery studio', 'crm'], ['studio booking calendar', 'dashboard'], ['app to split bills with friends', 'mobile-app'],
    ['web app to split bills for an office', 'dashboard'], ['pricing page for an iOS app', 'mobile-app'], ['pricing page for a web app', 'pricing'],
    ['point of sale for a wine shop', 'dashboard'], ['to-do list for a wedding', 'dashboard'],
    ['bus times app', 'mobile-app'], ['an app that splits a restaurant bill', 'mobile-app'], ['app for managing bus drivers', 'dashboard']
  ]) assert.equal(read(ask).page, page, ask);
});

test('a repair workshop is not an events programme, and each everyday product gets its own decision', () => {
  assert.equal(read('landing page for a bike repair workshop').kind, 'visit');
  assert.equal(read('landing page for weekend pottery workshops').page, 'landing');
  assert.equal(read('website for a writing conference with workshops').kind, 'timetable');
  for (const [ask, kind] of [
    ['job board for a bike repair workshop', 'queue'], ['appointments screen for a dentist', 'calendar'], ['expense tracker web app', 'money'],
    ['chat interface for an AI assistant', 'conversation'], ['music player', 'media'], ['podcast app', 'media'], ['warehouse stock levels tool', 'inventory'],
    ['phone app for splitting a restaurant bill between friends', 'split'], ['web app to split bills for an office', 'split'], ['workout app', 'habit'],
    ['bus times app', 'journey'], ['phone screen for tracking a parcel', 'journey']
  ]) {
    const {page, decision} = read(ask);
    assert.equal(decision?.kind, kind, ask);
    assert.ok(decision.lead && decision.phone && decision.check, ask);
    assert.match(momentPlan({archetype: page, kind}).moves, /\w/);
    assert.match(basePlan(page), page === 'mobile-app' ? /--mode phone/ : /--mode app/, ask);
  }
  // Settings, sign-in and numbers about a thing are not the thing itself.
  for (const ask of ['inbox settings screen', 'analytics dashboard for orders', 'login page for a chat app']) assert.equal(read(ask).decision, null, ask);
});

test('a tool and the business that uses it lead to different first actions', () => {
  for (const [offer, expected] of [
    ['a restaurant ingredient cost calculator', 'calculator'],
    ['a service estimating how supplier invoices change restaurant profits', 'calculator'],
    ['a kiln tracker for pottery studios', 'monitor'],
    ['equipment monitoring for ceramics workshops', 'monitor'],
    ['a booking system for restaurants', 'software'],
    ['a tool for clinics to schedule appointments', 'software'],
    ['sales analytics for coffee roasters', 'software'],
    ['a restaurant with an app for loyalty points', 'dining'],
    ['a restaurant menu', 'dining'],
    ['a pottery workshop on Saturdays', 'timetable'],
    ['a pottery shop with workshops', 'goods'],
    ['a guest house with online booking', 'stay'],
    ['a bakery without an app or calculator', 'dining']
  ]) {
    const {page, kind} = read('landing page for ' + offer);
    assert.equal(kind, expected, offer);
    assert.ok(momentPlan({archetype:page, kind})?.change, offer);
  }
  assert.equal(firstPass('a cost calculator for a cafe', 'landing', 'campaign'), null);
  assert.equal(firstPass('pottery with a size calculator', 'ecommerce').kind, 'goods');
});

test('website openings follow the comparison, including two tools for different kinds of work', () => {
  const changes = new Set();
  for (const [kind, terms, lead, phone] of [
    ['routes', ['walking route planner', 'compare coastal walks', 'a cycling map'], /diverge/, /stretch/],
    ['proofing', ['image culling tool', 'photography proofing software', 'contact sheet for client picks'], /frames/, /position/],
    ['specimen', ['type foundry', 'a font tester', 'a variable typeface'], /reading size/, /keyboard/],
    ['screenings', ['arthouse cinema', 'movie showtimes', 'film screenings'], /times/, /date/],
    ['monitor', ['kiln tracker', 'energy monitoring tool'], /time/, /time/],
    ['calculator', ['ingredient cost calculator', 'rent estimator'], /input/, /editing/]
  ]) {
    for (const term of terms) {
      const {decision,page} = read('website for ' + term);
      assert.equal(decision?.kind, kind, term);
      assert.match(decision.lead, lead);
      assert.match(decision.phone, phone);
      changes.add(momentPlan({archetype:page,kind}).change);
    }
  }
  assert.equal(changes.size, 6);
});

test('the product outranks incidental content, typography instructions and negated requests', () => {
  for (const [brief, kind] of [
    ['delivery route planning software', 'software'], ['cinema booking software', 'software'], ['a bakery using a variable font', 'dining'],
    ['a guest house with film screenings', 'stay'], ['a clinic without a trail map', 'visit'],
    ['a restaurant with a variable typeface', 'dining'], ['photo editing software', 'software'],
    ['font size calculator', 'calculator'], ['a medical screening clinic', 'visit']
  ]) assert.equal(firstPass(brief)?.kind, kind, brief);
  assert.equal(firstPass('photo proofing software', 'landing', 'campaign'), null);
  assert.equal(firstPass('movie showtimes', 'docs'), null);
});
