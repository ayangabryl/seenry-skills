import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {componentPlan} from '../skills/seenry/scripts/component-plan.mjs';
import {workScope} from '../skills/seenry/scripts/work-scope.mjs';
import {detectArchetype} from '../skills/seenry/scripts/start.mjs';

test('reuse instructions leave the requested component, behavior and reference in charge', () => {
  for (const [brief, target] of [
    ['Use our existing Select to build an affectUI filter menu for orders.', 'filter menu'],
    ['Please reuse our Popover to create an affectUI filter menu.', 'filter menu'],
    ['Using our existing Popover, build an affectUI filter menu.', 'filter menu'],
    ['Using a Combobox, build an affectUI filter menu.', 'filter menu'],
    ['Build an affectUI filter menu using our existing Popover.', 'filter menu'],
    ['Use our Disclosure to build an affectUI tool call card.', 'tool call card'],
    ['Using our Disclosure, design an affectUI tool call card.', 'tool call card'],
    ['Build an affectUI tool call card using our Disclosure.', 'tool call card'],
    ['Use the affectUI Popover to build a filter menu.', 'filter menu']
  ]) {
    const scope = workScope(brief);
    assert.equal(scope,'component',brief);
    assert.deepEqual(componentPlan(brief,scope),componentPlan('An affectUI ' + target,'component'),brief);
  }
  for (const brief of [
    'Without affectUI, use our existing Select to build a filter menu.',
    'Never use AffectUI. Use our Popover to build a filter menu.',
    'Using our Popover, build a filter menu. Never install affectUI.',
    'Use our existing Select to build a filter menu without affectUI.'
  ]) {
    assert.equal(workScope(brief),'component',brief);
    assert.deepEqual(componentPlan(brief,'component'),componentPlan('A filter menu','component'),brief);
  }
});

test('reuse also respects explicit edits, whole views and platform cues', () => {
  for (const [brief, scope] of [
    ['Using our existing Popover, fix the filter menu.', 'edit'],
    ['Use our existing Disclosure to update the tool call card.', 'edit'],
    ['Use our existing Popover to build an orders dashboard with filters.', 'page'],
    ['Using our existing Drawer, create a three-screen checkout app.', 'project'],
    ['Use a button to submit the order.', 'component'],
    ['Use SwiftUI to build a date picker.', 'component']
  ]) assert.equal(workScope(brief),scope,brief);
  assert.equal(detectArchetype('Use our design system to build an orders dashboard.'),'dashboard');
  assert.equal(detectArchetype('Use SwiftUI to build a subscription app.'),'mobile-app');
});

test('route the current interaction to the installed skill without prescribing another implementation', () => {
  for (const [brief, expected] of [
    ['A code block with a language switcher for Python and Ruby', /clipboard/],
    ['A tool call card with arguments and retry', /retry just that step/],
    ['An accessible disclosure for an invoice detail', /expanded state/],
    ['A filter menu for a list of orders', /zero results/],
    ['A responsive table with sortable columns', /selected/],
    ['A dialog for editing addresses', /scroll positions/],
    ['A date picker', /time zone/],
    ['A receipt download button', /test file/],
    ['A shared button', /two instances/]
  ]) {
    const scope=workScope(brief);
    assert.equal(scope,'component',brief);
    const plan=componentPlan(brief,scope);
    assert.equal(plan.skill,'seenry-components',brief);
    assert.match(plan.check,expected,brief);
    assert.ok(!plan.example && !plan.reference);
    assert.ok(existsSync('skills/'+plan.skill+'/SKILL.md'));
  }
  assert.equal(componentPlan('Fix a layout jump on the tool call card', 'edit'), null);
  assert.equal(componentPlan('Two options for a decision inbox','component','options'), null);
  assert.equal(componentPlan('A shop homepage with a seasonal offer','page'), null);
});

test('source references are opt-in, public and free from private prompt content', () => {
  const plan=componentPlan('An affectUI tool call card for PRIVATE_PROJECT with https://secret.invalid', 'component');
  assert.equal(plan.reference,'https://www.affectui.com/components/tool-call-card');
  assert.doesNotMatch(JSON.stringify(plan),/PRIVATE_PROJECT|secret\.invalid|npx/);
  for (const brief of ['A filter menu without affectUI', "Don't use affectUI for this card", 'A color picker using existing controls']) {
    assert.equal(componentPlan(brief,'component').reference,undefined,brief);
  }
  const skill=readFileSync('skills/seenry-components/SKILL.md','utf8');
  assert.match(skill,/existing public API/);
  assert.ok(!existsSync('skills/seenry/assets/lab/approval.html'));
});

test('common action names route to the precise interaction inside the existing view', () => {
  for (const [subject, testCase] of [
    ['copy to clipboard button', /clipboard/],
    ['back to top button', /two instances/],
    ['search box', /empty and long lists/],
    ['file dropzone', /rejected file/],
    ['sortable list', /check order/i],
    ['expandable FAQ section', /expanded state/],
    ['tree view', /collapse the parent/],
    ['multi-select', /zero results/],
    ['usage meter', /remaining amount/],
    ['before/after image slider', /landmark/],
    ['date-range picker', /time zone/],
    ['affectUI decision inbox', /decline/i]
  ]) {
    const brief = 'Build a ' + subject + ' for our dashboard';
    const scope = workScope(brief);
    assert.equal(scope, 'component', brief);
    assert.match(componentPlan(brief,scope).check,testCase,brief);
    assert.equal(workScope('Build a dashboard with a ' + subject),'page');
  }
  for (const brief of ['A date picker, affectUI is off limits', 'Build a date picker. Never import from affectUI',
      'A decision inbox. Do not install affect-ui.', 'A tool call card, AffectUI is not allowed.']) {
    assert.equal(componentPlan(brief,'component').reference,undefined,brief);
  }
  for (const brief of ['Add drag and drop to the existing list', 'Keep focus on the trigger after the menu closes', 'Make this drawer close on Escape'])
    assert.equal(workScope(brief),'edit',brief);
});

test('dates filter records without implying appointment availability', () => {
  const {check} = componentPlan('Build a date picker to filter revenue by day','component');
  assert.match(check,/boundary.*time zone.*inside and outside/);
  assert.doesNotMatch(check,/slot|booking|appointment/);
});

test('site navigation keeps its scope when written as a bar, menu or shared header', () => {
  const expected = componentPlan('Build a navigation menu', 'component');
  assert.match(expected.check, /keyboard.*Escape.*focus/);
  assert.match(expected.check, /Back/);
  for (const subject of [
    'navigation bar', 'nav bar', 'navbar', 'navigation-bar', 'nav menu',
    'mega menu', 'mega-menu', 'megamenu', 'site header', 'global nav', 'global navigation'
  ]) {
    const brief = 'Build a ' + subject + ' for a global payments company';
    for (const options of [{}, {surface:'landing'}]) {
      const scope = workScope(brief, options);
      assert.equal(scope, 'component', brief);
      assert.deepEqual(componentPlan(brief, scope), expected, brief);
    }
    const home = 'Build a payments homepage with a ' + subject;
    assert.equal(workScope(home), 'page', home);
    assert.equal(componentPlan(home, 'page'), null, home);
  }
  assert.equal(workScope('Create a three-page website with a shared site header'), 'project');
  assert.equal(workScope('Build a global navigation satellite receiver'), 'page');
  assert.equal(workScope('Fix the navbar jumping when I open a menu'), 'edit');
  assert.match(componentPlan('A locale selector in the site header', 'component').check, /chosen locale/);
});
