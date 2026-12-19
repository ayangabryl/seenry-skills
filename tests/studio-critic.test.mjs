import test from 'node:test';
import assert from 'node:assert/strict';
import {STUDIO_AXES, ANTI_SLOP_CAP, buildCriticSchema, applyStudioCaps} from '../skills/seenry/scripts/critic.mjs';
import {
  STUDIO_AXES as EVAL_AXES,
  ANTI_SLOP_CAP as EVAL_CAP,
  SCHEMA as EVAL_SCHEMA,
  PASS,
  judgePrompt,
  applyStudioJudgeCaps,
  studioAxesPass,
} from '../evals/level/run.mjs';

const EXPECTED_AXES = [
  'concept_originality',
  'typographic_craft',
  'grid_negative_space',
  'color_surface_restraint',
  'media_integration',
  'domain_mechanics_conversion',
  'copy_authenticity',
  'zero_slop',
  'visual_richness_depth',
  'identity_originality',
  'section_rhythm_variety',
  'production_believability',
];

test('critic.mjs and evals/level/run.mjs score all 12 v5.0 studio axes alongside execution, impact, human_authorship, and looks_ai', () => {
  assert.deepEqual(STUDIO_AXES, EXPECTED_AXES);
  assert.deepEqual(EVAL_AXES, EXPECTED_AXES);
  assert.equal(ANTI_SLOP_CAP, 6);
  assert.equal(EVAL_CAP, 6);

  const criticSchema = buildCriticSchema({refs: ['ref1.png'], beyond: true});
  for (const axis of [...EXPECTED_AXES, 'execution', 'impact', 'human_authorship', 'looks_ai', 'overall']) {
    assert.ok(criticSchema.properties.scores.required.includes(axis), `critic schema missing ${axis}`);
  }
  assert.ok(criticSchema.required.includes('generic_template'));
  assert.ok(criticSchema.required.includes('wireframe_prototype'));
  assert.ok(criticSchema.required.includes('passes_squint_test'));
  assert.ok(criticSchema.required.includes('tier3_template_smell'));
  assert.ok(criticSchema.required.includes('tier3_saas_template'));
  assert.ok(criticSchema.properties.scores.required.includes('studio_lineage_fidelity'));

  for (const axis of [...EXPECTED_AXES, 'execution', 'impact', 'human_authorship', 'looks_ai', 'generic_template', 'below_reference']) {
    assert.ok(EVAL_SCHEMA.required.includes(axis), `eval schema missing ${axis}`);
  }
  const prompt = judgePrompt(2);
  assert.match(prompt, /HARD ANTI-SLOP CAP/i);
  assert.match(prompt, /clean generic SaaS template/i);
  assert.match(prompt, /11–12\.5px tabular monospace/i);
  assert.match(prompt, /domain_mechanics_conversion/i);
  assert.match(prompt, /human_authorship/i);
});

const fullScores = (overrides = {}) => ({
  concept_originality: 9,
  typographic_craft: 9,
  grid_negative_space: 9,
  color_surface_restraint: 9,
  media_integration: 9,
  domain_mechanics_conversion: 9,
  copy_authenticity: 9,
  zero_slop: 9,
  visual_richness_depth: 9,
  identity_originality: 9,
  section_rhythm_variety: 9,
  production_believability: 9,
  execution: 9,
  impact: 9,
  human_authorship: 9,
  looks_ai: 9,
  seniority: 9,
  clarity: 9,
  premium: 9,
  clean: 9,
  no_slop: 9,
  idea: 9,
  identity: 9,
  category_fit: 9,
  imagery: 9,
  typography: 9,
  layout: 9,
  craft: 9,
  mobile: 9,
  overall: 9,
  ...overrides,
});

test('critic Hard Prototype Cap clamps sparse wireframe prototypes (<= 6/10 impact & overall)', () => {
  const protoVerdict = {
    generic_template: false,
    wireframe_prototype: true,
    scores: fullScores({impact: 9, overall: 9, visual_richness_depth: 5, identity_originality: 5, production_believability: 5}),
    slop: [],
    ai_tells: [],
  };
  const capped = applyStudioCaps(protoVerdict);
  assert.equal(capped.prototype_capped, true);
  assert.ok(capped.scores.impact <= 6);
  assert.ok(capped.scores.overall <= 6);
  assert.equal(capped.capped.by, 'prototype_cap');

  const lowBelievability = applyStudioCaps({
    generic_template: false,
    wireframe_prototype: false,
    scores: fullScores({impact: 9, overall: 9, production_believability: 5}),
    slop: [],
    ai_tells: [],
  });
  assert.equal(lowBelievability.prototype_capped, true);
  assert.ok(lowBelievability.scores.overall <= 6);
});

test('critic Hard Anti-Slop Cap clamps a clean generic SaaS template to <= 6/10 impact and overall', () => {
  const genericVerdict = {
    generic_template: true,
    scores: fullScores({impact: 8, overall: 8, concept_originality: 6, zero_slop: 7}),
    slop: [],
    ai_tells: ['predictable centered SaaS hero + 3 equal feature cards'],
  };
  const capped = applyStudioCaps(genericVerdict);
  assert.equal(capped.anti_slop_capped, true);
  assert.ok(capped.scores.impact <= 6, `expected impact <= 6, got ${capped.scores.impact}`);
  assert.ok(capped.scores.overall <= 6, `expected overall <= 6, got ${capped.scores.overall}`);
  assert.equal(capped.capped.by, 'anti_slop_cap');
});

test('critic Hard Anti-Slop Cap triggers when zero_slop <= 5 or multiple slop tells are present', () => {
  const sloppy = applyStudioCaps({
    generic_template: false,
    scores: fullScores({zero_slop: 5, impact: 9, overall: 8}),
    slop: ['purple SaaS gradient', '3-column icon cards'],
    ai_tells: [],
  });
  assert.equal(sloppy.anti_slop_capped, true);
  assert.equal(sloppy.scores.impact, 6);
  assert.equal(sloppy.scores.overall, 6);
});

test('critic allows a genuinely studio-caliber page to keep its 9/10 scores uncapped', () => {
  const studio = applyStudioCaps({
    generic_template: false,
    scores: fullScores(),
    slop: [],
    ai_tells: [],
  });
  assert.equal(studio.anti_slop_capped, undefined);
  assert.equal(studio.scores.impact, 9);
  assert.equal(studio.scores.overall, 9);
});

test('critic v6.0 Squint & Swap Test hard-caps Tailwind/v0/Tremor templates at <= 6/10', () => {
  const failedSquint = applyStudioCaps({
    generic_template: false,
    wireframe_prototype: false,
    passes_squint_test: false,
    tier3_template_smell: true,
    tier3_saas_template: true,
    scores: fullScores({impact: 9, overall: 9, studio_lineage_fidelity: 6}),
    slop: ['announcement pill above H1', 'fake macOS window dots'],
    ai_tells: [],
  });
  assert.equal(failedSquint.tier3_capped, true);
  assert.equal(failedSquint.anti_slop_capped, true);
  assert.equal(failedSquint.capped.by, 'tier3_template_cap');
  assert.ok(failedSquint.scores.impact <= 6);
  assert.ok(failedSquint.scores.overall <= 6);

  const lowLineageOnly = applyStudioCaps({
    generic_template: false,
    wireframe_prototype: false,
    passes_squint_test: true,
    tier3_template_smell: false,
    tier3_saas_template: false,
    scores: fullScores({impact: 8, overall: 8, studio_lineage_fidelity: 5}),
    slop: [],
    ai_tells: [],
  });
  assert.equal(lowLineageOnly.tier3_capped, true);
  assert.ok(lowLineageOnly.scores.overall <= 6);

  const passingLevel3 = applyStudioCaps({
    generic_template: false,
    wireframe_prototype: false,
    passes_squint_test: true,
    tier3_template_smell: false,
    tier3_saas_template: false,
    scores: fullScores({studio_lineage_fidelity: 9}),
    slop: [],
    ai_tells: [],
  });
  assert.equal(passingLevel3.tier3_capped, undefined);
  assert.equal(passingLevel3.scores.overall, 9);
});

test('evals/level/run.mjs Hard Anti-Slop Cap caps generic SaaS template at <= 6 impact and fails studio bar', () => {
  const rawGeneric = {
    execution: 8,
    impact: 8,
    looks_ai: 7,
    concept_originality: 6,
    typographic_craft: 8,
    grid_negative_space: 8,
    color_surface_restraint: 8,
    media_integration: 8,
    copy_authenticity: 7,
    zero_slop: 7,
    generic_template: true,
    below_reference: false,
    gaps: ['hero: generic split SaaS layout'],
  };
  const capped = applyStudioJudgeCaps(rawGeneric);
  assert.equal(capped.impact, 6);
  assert.equal(capped.below_reference, true);
  assert.equal(capped.anti_slop_capped, true);
  assert.equal(studioAxesPass(capped), false);

  const realStudio = applyStudioJudgeCaps({
    execution: 9,
    impact: 9,
    looks_ai: 9,
    concept_originality: 9,
    typographic_craft: 9,
    grid_negative_space: 9,
    color_surface_restraint: 9,
    media_integration: 8,
    copy_authenticity: 9,
    zero_slop: 10,
    generic_template: false,
    below_reference: false,
    gaps: [],
  });
  assert.equal(realStudio.impact, 9);
  assert.equal(realStudio.below_reference, false);
  assert.equal(studioAxesPass(realStudio), true);
  assert.ok(realStudio.execution >= PASS.execution && realStudio.impact >= PASS.impact);
});
