import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {componentPlan} from '../skills/seenry/scripts/component-plan.mjs';
import {workScope, scopedPlan} from '../skills/seenry/scripts/work-scope.mjs';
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

test('quantity buttons step within bounds while sliders and dials keep their scale', () => {
  for (const brief of [
    'Build an inline quantity stepper for a bakery basket with a stock limit of six.',
    'A ticket count control with minus/plus buttons',
    'A quantity selector with +/- buttons',
    'A numeric stepper'
  ]) {
    const scope = workScope(brief);
    assert.equal(scope,'component',brief);
    const {build,check} = componentPlan(brief,scope);
    assert.match(build,/buttons.*widest value/i,brief);
    assert.match(check,/repeat.*limit.*step back.*total/i,brief);
    assert.doesNotMatch(build + check,/marks|pointer|scale|drag/i,brief);
  }
  for (const brief of ['A quantity slider control with +/- buttons','A volume dial']) {
    const part = componentPlan(brief,workScope(brief));
    assert.match(part.build,/one scale/,brief);
    assert.match(part.check,/interrupted drag/,brief);
  }
  const progress = componentPlan('A checkout progress stepper','component');
  assert.doesNotMatch(progress.build + progress.check,/increment|drag|widest value/i);
});

test('plan the relationship that can break when a value changes', () => {
  for (const [brief, build, check] of [
    ['A colour picker with an editable hex field', /partial input/, /incomplete.*invalid/],
    ['An angle dial and numeric input', /exact value/, /both directions.*precision/],
    ['A component to select a seat with extra legroom', /option IDs/, /unavailable.*conflict/],
    ['A selector for choosing a parking space', /option IDs/, /unavailable.*conflict/],
    ['A locker picker', /selected and unavailable/, /never silently/i],
    ['A donation amount selector offering one-time or monthly giving', /recurring commitment/, /currency and recurrence/],
    ['A billing toggle between monthly and annual plans', /billing period/, /rejected value/]
  ]) {
    const scope = workScope(brief);
    assert.equal(scope,'component',brief);
    const part = componentPlan(brief + ' for PRIVATE_NAME',scope);
    assert.match(part.build,build,brief);
    assert.match(part.check,check,brief);
    assert.doesNotMatch(JSON.stringify(part),/PRIVATE_NAME/i);
  }
});

test('visual parts have their own checks without an invented trigger or action', () => {
  for (const [brief,check] of [
    ['A status badge for open support requests',/longest label/],
    ['A static approval badge',/without colour/],
    ['A status label for a pending transaction',/without colour/],
    ['An avatar beside the author name',/failed load/],
    ['A read-only temperature card',/smallest size/],
    ['A non-interactive seat map component',/smallest size/],
    ['A colour swatch',/smallest size/]
  ]) {
    const scope = workScope(brief);
    assert.equal(scope,'component',brief);
    const plan = scopedPlan(scope,brief);
    const part = componentPlan(brief,scope);
    assert.match(part.check,check,brief);
    assert.match(plan.check,/monochrome/);
    assert.doesNotMatch(JSON.stringify([plan,part]),/trigger|main action|click|focus|swatch with a keyboard|submit|approval|conflict/i,brief);
  }
  for (const brief of ['An avatar that opens a menu', 'An avatar with a menu', 'A clickable badge', 'A badge with a dismiss button'])
    assert.match(scopedPlan('component',brief).check,/trigger/,brief);
});

test('host content does not replace another interaction or expand the task', () => {
  for (const [brief, check] of [
    ['An export button for monthly payments', /test file/],
    ['A date picker for selecting a room', /time zone/],
    ['A filter menu for monthly subscriptions', /zero results/],
    ['A code block showing a color picker', /clipboard/]
  ]) assert.match(componentPlan(brief,'component').check,check,brief);
  for (const brief of ['A CSS selector', 'A plan selector app', 'A dashboard with a seat selector', 'A homepage with a donation amount selector']) {
    assert.equal(workScope(brief),'page',brief);
    assert.equal(componentPlan(brief,'page'),null,brief);
  }
  assert.equal(workScope('Fix the seat selector on the checkout page'),'edit');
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

test('a revision request stays attached to its evidence across both decisions', () => {
  for (const q of ['Client approval component with a revision note, confirm, undo', 'Approve this version or request changes']) {
    const part = componentPlan(q,'component');
    assert.match(part.build,/version under review/);
    assert.match(part.check,/blank.*undo/);
    assert.doesNotMatch(part.check,/next available decision/);
  }
  assert.match(componentPlan('Review an approval queue','component').check,/Decline/);
});
