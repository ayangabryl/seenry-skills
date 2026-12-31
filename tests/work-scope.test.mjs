import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {workScope, scopedPlan, inputCheck} from '../skills/seenry/scripts/work-scope.mjs';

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
