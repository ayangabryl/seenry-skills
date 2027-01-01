import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {workScope, scopedPlan, inputCheck, languageTask} from '../skills/seenry/scripts/work-scope.mjs';
import {firstPass} from '../skills/seenry/scripts/first-pass.mjs';

const start = (...args) => JSON.parse(execFileSync(process.execPath, [
  'skills/seenry/scripts/start.mjs', '--no-taste', '--json', ...args
], {encoding:'utf8'}));

test('the four published continuity briefs keep their requested size and action', () => {
  const doc = readFileSync(new URL('../evals/continuity/README.md', import.meta.url), 'utf8');
  const briefs = Object.fromEntries([...doc.matchAll(/^\| (Edit|Component|Page|Project) \| (.+) \|$/gm)]
    .map(([,key,brief]) => [key.toLowerCase(), brief]));
  const checks = {
    edit:/scroll positions/,
    component:/exact downstream value/,
    page:/Switch language/,
    project:/saved value.*component_compare/
  };
  for (const [scope, cue] of Object.entries(checks)) {
    assert.ok(briefs[scope], scope);
    const plan = start(briefs[scope]);
    assert.equal(plan.scope,scope,briefs[scope]);
    if (scope === 'project') {
      assert.equal(plan.decision.kind,'record');
      assert.match(plan.check,/similar names/);
      assert.match(plan.moment.change,/saved change/);
    }
    if (scope === 'page') assert.equal(plan.decision.kind,'journey');
    assert.match(plan.check,cue);
    assert.equal(Boolean(plan.playbook), ['page','project'].includes(scope));
  }
});

test('distinguish the object of a request from contents and surrounding project', () => {
  for (const [scope, briefs] of Object.entries({
    edit:[
      'On the checkout screen, please fix the jump when payment fails.',
      'I want you to make this button smaller',
      'Can you unify the typography across the app?',
      'Update button styles across all pages of our app',
      'Make the existing menu accessible',
      'Add an email field to the contact form',
      'On our donation form, make the currency symbol align with the amount. Keep everything else as it is.',
      'Make this modal nicer'
    ],
    component:[
      'Design a date picker for a booking dashboard',
      'Build a responsive data table for our admin dashboard',
      'Build an inline star rating control for our recipe cards. Let readers change their rating without reloading.',
      'Build a reusable button for every page',
      'A field station search field',
      'Design reusable form fields',
      'A language switcher for a multi-page site',
      'Make a responsive timer with a slider',
      'A navigation menu for a restaurant'
    ],
    page:[
      'Design a booking dashboard with a date picker',
      'Add a new settings page with a table and switches',
      'Make a responsive landing page with a carousel',
      'A timer app with a dial',
      'Design a pricing page for a multi-page website',
      'Restaurant menu',
      'Marine ecology field station',
      'Field research and observations',
      'An archive of field recordings',
      'A contact form with two fields',
      'Menu for a cafe',
      'A page about multi-screen devices',
      'A two column page',
      'Create a queue with search and filtering'
    ],
    project:[
      'Build three screens for a mobile checkout',
      'Design a dashboard and a separate billing page',
      'Build 3 checkout screens',
      'Build a volunteer scheduling app with a shift calendar, a volunteer directory and a shift detail screen. Let a coordinator reassign someone and undo it.',
      'A 4-page site for a recording studio',
      'Design a homepage and a pricing page',
      'Create a workspace. Filter the list. Open an appointment, save a note and return.',
      'Redesign the app across all screens'
    ]
  })) for (const brief of briefs) assert.equal(workScope(brief), scope, brief);
});

test('separate mobile upgrade routes from their entry controls and paywall copy', () => {
  for (const [brief, scope] of [
    ['Build a multi-screen iOS upgrade flow from the usage meter to payment failure and back', 'project'],
    ['Design a three-screen Android upgrade flow from a usage indicator to checkout', 'project'],
    ['Change only the trial disclaimer on the mobile paywall', 'edit'],
    ['Build a mobile paywall with a trial disclaimer', 'page'],
    ['Update the iOS usage meter screen', 'page'],
    ['Build a usage meter for a multi-screen iOS upgrade flow', 'component'],
    ['Design an upgrade button for the mobile paywall', 'component']
  ]) assert.equal(workScope(brief), scope, brief);
});

test('count named destinations and trips back to a collection, not dashboard metrics', () => {
  const support = 'Design a full support dashboard with a ticket inbox, ticket detail and team workload views.';
  const trip = 'Triage SLA breaches, reply to a customer, reassign the ticket, then return to the same filtered queue.';
  for (const brief of [
    support, support + ' ' + trip, 'Build a support workspace. ' + trip,
    'Build a reporting dashboard with overview and transaction detail views.',
    'Design a volunteer app with calendar, registration, and profile screens.',
    'Build a dashboard with these views: trends, overview, details.',
    'Design a theatre website with season, performance and booking pages.',
    'Build the whole museum website, from visiting information to exhibitions.',
    'Design a full marketing site with a homepage, product catalogue and checkout.',
    'Build a directory. Open a listing and go back to the same search results.',
    'Review a volunteer and return to the same filtered registration list.',
    'Build an analytics dashboard. Drill into one region and return to the overview.'
  ]) assert.equal(workScope(brief),'project',brief);

  for (const brief of [
    'Design an analytics dashboard showing sessions and page views.',
    'Build an analytics dashboard with counts of subscriptions and video views.',
    'Build a chart comparing 200 page views with 42 clicks.',
    'Build a dashboard with a list of open tickets and return rates.',
    'Design a full support dashboard with inbox counts, ticket volume and team workload.',
    'Build a theatre website showing four performances and ticket prices.',
    'Build a homepage with a logo and links to the product pages.',
    'Build a complete single-page website with opening hours and contact details.',
    'Build a pricing page for the whole museum website.'
  ]) assert.equal(workScope(brief),'page',brief);
  assert.equal(workScope('Build a filter for a dashboard with inbox and workload views.'),'component');
  assert.equal(workScope('Build a menu for the whole museum website.'),'component');
});

test('recognize standalone controls without expanding edits or shrinking their host pages', () => {
  for (const object of [
    'hold-to-release button for a sample freezer', 'hold to delete button',
    'sign-in button for a workspace', 'before-and-after image comparison',
    'reorderable cue list', 'file uploader', 'approval control', 'agent run trace',
    'tool call inspector', 'handoff card', 'command palette', 'language switcher',
    'push-to-talk control', 'segmented control', 'range trimmer', 'context meter', 'trace viewer'
  ]) {
    const article = /^[aeiou]/.test(object) ? 'an' : 'a';
    assert.equal(workScope(object), 'component', object);
    assert.equal(workScope(`Could you please design ${article} ${object} with keyboard support?`), 'component', object);
    assert.equal(workScope(`Build a dashboard with ${article} ${object}`), 'page', object);
    assert.equal(workScope(`Adjust the existing ${object}`), 'edit', object);
  }
  for (const brief of [
    'Build a trace viewer app', 'A tool call inspector dashboard',
    'A page to inspect a file uploader', 'A sign-in page for our workspace',
    'Build a console showing a context meter', 'A dashboard containing a handoff card',
    'A medical records viewer', 'Compare two pricing plans'
  ]) assert.equal(workScope(brief), 'page', brief);
});

test('an opening visual reference leaves the requested object and action intact', () => {
  for (const [brief, scope] of [
    ['Inspired by AffectUI, build a hold-to-release button for a sample freezer', 'component'],
    ['Like affectui.com, make a command palette for a multi-page app', 'component'],
    ['Like https://affectui.com, I’d like you to build a sign in button', 'component'],
    ['Like affectui.com, update the file uploader on the settings page', 'edit'],
    ['Inspired by AffectUI, build a workspace with a command palette', 'page'],
    ['Inspired by AffectUI, build three screens with a language switcher', 'project']
  ]) assert.equal(workScope(brief), scope, brief);
});

test('a quality comparison leaves the requested control or whole screen in charge', () => {
  for (const [brief, scope] of [
    ['Make the dashboard filters feel as polished as Otherkind’s Cloudflare site', 'component'],
    ['Make our Django ticket filters look as refined as the Notion app', 'component'],
    ['Build a price slider as precise as the Airbnb website', 'component'],
    ['Adjust the ticket filters to feel as polished as the Notion app', 'edit'],
    ['Build a dashboard with filters as polished as the Notion app', 'page'],
    ['Build a dashboard as polished as Stripe’s filter menu.', 'page'],
    ['Build a dashboard as polished as otherkind.design with inbox and workload views', 'project'],
    ['Design the price slider website', 'page'],
    ['Design a price slider for the website', 'component']
  ]) assert.equal(workScope(brief),scope,brief);
  const filter = start('Build a filter menu as polished as the affectUI website for our Django ticket dashboard');
  assert.equal(filter.scope,'component');
  assert.match(filter.component.check,/zero results/);
  assert.equal(filter.component.reference,'https://www.affectui.com/components/filter-menu');
  const report = start('Build a revenue dashboard as refined as the Stripe website with a comparison against budget.');
  assert.equal(report.archetype,'dashboard');
  assert.equal(report.decision.kind,'comparison');
});

test('reports of shifting controls are repairs even without the word fix', () => {
  for (const brief of [
    'Our dashboard shifts sideways every time the filter drawer opens. Keep the toolbar still.',
    'On the API docs page, make the code tabs stop jumping as I switch languages.',
    'The header jumps to the left whenever the page gets a scrollbar.',
    'The table shifts by 15px as the scrollbar appears.',
    'The whole table is shifting on open.'
  ]) {
    assert.equal(workScope(brief),'edit',brief);
    assert.equal(workScope(brief,{surface:'component'}),'edit',brief);
    assert.match(scopedPlan('edit',brief).check,/scroll positions/);
  }
  assert.equal(workScope('Make a drawer that avoids layout shifts when opened'),'component');
  assert.equal(workScope('Build a glossary of layout shifts with working examples'),'page');
  assert.equal(workScope('Staff shift calendar with a list of open shifts'),'page');
});

test('disclosures, code examples and record tables keep their own scope', () => {
  for (const brief of [
    'Create an accessible disclosure for the invoice detail. Show line items and preserve the total.',
    'Design a disclosure row for a work queue, with a chevron and optional retry details.',
    'An expandable row for an employee directory',
    'Build an expandable orders table with a nested line-items view.',
    'Create a keyboard-friendly table with sticky headers, sortable columns and resizable widths.',
    'Design a shared invoice table with pagination.',
    'A sortable table of invoices',
    'Design a code block with a copy button and a language menu for Python and TypeScript.',
    'A code snippet for our API docs'
  ]) assert.equal(workScope(brief),'component',brief);
  for (const brief of [
    'A legal disclosure', 'A table of contents', 'Periodic table', 'A restaurant table booking page',
    'Design a pricing table for a SaaS plan', 'A dashboard with expandable orders tables',
    'Write a code examples page with a language selector', 'Create a disclosure policy for a journal'
  ]) assert.equal(workScope(brief),'page',brief);
  assert.equal(workScope('Adjust the disclosure row'),'edit');
  assert.equal(workScope('Build a docs site with two pages of code samples'),'project');
});

test('code examples switch languages independently of the page locale', () => {
  for (const brief of [
    'Create a language picker that switches code examples between JavaScript and Python in API docs.',
    'A language menu for Python and TypeScript',
    'Keep the selected line when switching languages between C++ and C#',
    'Make the code tabs stop jumping as I switch languages.',
    'Add a programming-language selector to the editor'
  ]) {
    assert.deepEqual(languageTask(brief),{code:true,locale:false},brief);
    assert.match(inputCheck(brief),/same example/);
    assert.doesNotMatch(inputCheck(brief),/dates|translations?|document language/);
  }
  for (const brief of [
    'Build a language menu using JavaScript', 'A language picker for a Python app',
    'Add a locale selector to a page of code examples', 'Switch languages on the ticket page'
  ]) assert.deepEqual(languageTask(brief),{code:false,locale:true},brief);
  const both = 'A multilingual API reference with code tabs';
  assert.deepEqual(languageTask(both),{code:true,locale:true});
  assert.match(inputCheck(both),/same example.*longest translation/);
  assert.equal(inputCheck('Use JavaScript to render a code block without a language menu'),'');
});

test('a shared part still gets compared across views without expanding the work', () => {
  for (const [brief,scope] of [
    ['Fix the button spacing across all pages','edit'],
    ['Build a date picker for a multi-screen app','component']
  ]) {
    const plan = scopedPlan(workScope(brief),brief);
    assert.equal(workScope(brief),scope);
    assert.match(plan.check,/component_compare.*matching widths.*--states rest,hover,focus/);
    assert.doesNotMatch(plan.check,/filtered list/);
  }
  assert.equal(workScope('multi-screen app',{edit:{weight:500}}),'edit');
  assert.equal(workScope('Design three pages',{surface:'component'}),'component');
  assert.equal(workScope('Fix button spacing',{override:'project'}),'project');
});

test('local options and studio checks stay in context', () => {
  const spoken = start('Show me two options for a volume slider');
  assert.equal(spoken.scope,'component');
  assert.equal(spoken.action,'options');
  for (const flags of [[],['--studio']]) {
    const plan = start(...flags, '--options', 'Design a slider for the homepage PRIVATE_TOKEN');
    assert.equal(plan.action,'options');
    assert.equal(plan.scope,'component');
    assert.match(plan.steps.join(' '),/options on Canvas/);
    assert.match(plan.check,/exact downstream value/);
    assert.doesNotMatch(plan.steps.join(' '),/full page|hero|logo/i);
    assert.equal(plan.briefExpansion,undefined);
    assert.doesNotMatch(JSON.stringify(plan),/PRIVATE_TOKEN/);
  }
});

test('preserve the product workflow alongside account and input checks', () => {
  const plan = start('Build a multi-screen order dashboard with login and filters');
  assert.equal(plan.scope,'project');
  assert.equal(plan.interaction.kind,'dashboard');
  assert.match(plan.check,/account step/);
  assert.match(plan.check,/component_compare/);
  assert.match(inputCheck('A multilingual control with a dial'),/Switch language.*exact downstream value/);
  assert.equal(inputCheck('A site without a language switcher or a slider'),'');
});

test('art direction must not replace the task or imply a portfolio', () => {
  for (const [brief,kind] of [
    ['An illustrated railway website. Let riders find a train. Original editorial design.','journey'],
    ['A website for a cafe with editorial typography','dining'],
    ['An editorial-style website for a guest house','stay']
  ]) {
    const plan = start(brief);
    assert.equal(plan.decision?.kind,kind,brief);
    assert.doesNotMatch(plan.check,/contact path/);
  }
  for (const brief of ['An editorial magazine website', 'An editorial design studio website','A website for an editorial photography business']) {
    assert.equal(start(brief).archetype,'studio',brief);
  }
});

test('context before the command leaves its subject intact', () => {
  for (const q of ['On the dashboard, design a volume slider', 'Design a volume slider for the dashboard',
    'Like the existing media player; design a volume slider', 'Inside the dashboard, please design a volume slider'])
    assert.equal(workScope(q), 'component', q);
  assert.equal(workScope('Design a dashboard with a volume slider'), 'page');
});

test('a careers page owns the path from a filtered role through its description and Back', () => {
  const brief = 'Build our careers page so engineers can filter open roles by location and read each job description.';
  const plan = start(brief);
  assert.equal(plan.scope, 'page');
  assert.equal(plan.decision.kind, 'careers');
  assert.match(plan.composition, /title.*location.*work arrangement/);
  assert.match(plan.moment.change, /role.*description/);
  assert.match(plan.moment.next, /Back.*filters.*focus.*position/);
  assert.match(plan.check, /no matches.*clear one.*role/i);
  assert.match(plan.interaction.verify, /closed role/);
  assert.doesNotMatch(JSON.stringify(plan.decision), /engineers/);
  for (const q of ['Job listings page for a software company', 'Build a careers site with open roles', 'Create a jobs page for a creative agency']) {
    assert.equal(firstPass(q)?.kind, 'careers', q);
  }
  for (const q of ['Make a filter for the careers page', 'Build a filter so candidates can search the careers page']) {
    assert.equal(workScope(q), 'component', q);
    assert.notEqual(firstPass(q)?.kind, 'careers', q);
  }
  for (const q of [
    'Build the company homepage linking to the careers page',
    'Create a homepage with job listings',
    'A landing page for a career coaching company',
    'Build the internal recruitment dashboard with job listings',
    'A job listing management tool'
  ]) assert.notEqual(firstPass(q)?.kind, 'careers', q);
  assert.notEqual(firstPass('Job listings page for an internal hiring dashboard', 'dashboard')?.kind, 'careers');
});

test('sample requests preserve the choice made in a comparison', () => {
  for (const q of ['Compare three shades and request a sample.', 'Order a fabric swatch', 'Get three paint swatches', 'A material sample request form'])
    assert.match(inputCheck(q), /non-default option.*finish.*choice intact.*before sending/,q);
  assert.match(inputCheck('Choose a fabric swatch'),/selected name.*without relying on colour/);
  for (const q of ['Compare sample API requests.', 'Request a sample response.', 'Request a demo', 'Choose a fabric swatch', 'Find the nearest stockist'])
    assert.doesNotMatch(inputCheck(q), /sample request/,q);
});

test('project checks only ask for a saved record when editing one', () => {
  for (const q of [
    'Design a three-page architecture portfolio. Index, case study and contact.',
    'A multi-page hotel website with rooms and local excursions.',
    'Design a multi-page API reference with code examples.'
  ]) {
    const plan = start(q);
    assert.equal(plan.scope, 'project',q);
    assert.match(plan.check,/focus.*position.*component_compare/,q);
    assert.doesNotMatch(plan.check,/drafts tied|saved value in the filtered list|then undo it/,q);
  }
});

test('screen purpose survives device support, shift names and a negated editing request', () => {
  const report = start('Weekly capacity dashboard. Inspect the jobs for a shift and return. I shouldn’t need to edit anything. It should work on a phone and desktop without layout shifts.');
  assert.equal(report.scope,'page');
  assert.equal(report.archetype,'dashboard');
  assert.equal(report.visualStudy.focus,'data');
  assert.match(report.check,/limit.*reconcile.*same item/);
  assert.doesNotMatch(report.check,/cancel|undo|save/i);
  assert.equal(start('Fix the filter toolbar jumping sideways when its menu opens').visualStudy.focus,'control');
  assert.equal(start('Build an order dashboard. Open job details, edit a record, save and return.').decision.kind,'record');
});

test('the calendar is an export from the invitation, not its layout', () => {
  const page = start('Single-page invitation for an exhibition weekend. Make it feel like an independent design studio made it. Choose a session and save a calendar file. Work on a phone and desktop without layout shifts.');
  assert.equal(page.scope,'page');
  assert.notEqual(page.archetype,'mobile-app');
  assert.equal(page.visualStudy.focus,'hierarchy');
  assert.match(page.check,/calendar file.*duration/);
  assert.doesNotMatch(page.check,/move one booking|open a project/i);
  assert.equal(start('Build an iOS calendar app to schedule appointments').decision.kind,'calendar');
  assert.equal(start('Approval component. Aim for the supplied affectUI example.').visualStudy.source,'supplied');
});
