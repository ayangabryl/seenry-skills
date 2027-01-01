import {displayComponent} from './work-scope.mjs';

// The local starter and the MCP both use these questions. They describe a
// comparison to make, never a claim that a screenshot has been seen.
export const studySources = ['supplied', 'project', 'trial'];
export const comparisonSources = [...studySources, 'capture'];
const sources = {
  supplied: 'Open the person’s example at the relevant size. Ignore unrelated style suggestions.',
  project: 'Put the current view or closest approved sibling beside the change at the same width.',
  capture: 'Open the matching state first. Discard it if the relevant detail is missing.',
  trial: 'Use the same real content in two rough local arrangements. Keep one.'
};
const questions = {
  type: [
    'Read the main words, then the supporting words with colour removed. Which line break or change in weight sets that order? Try the longest real wording.',
    'Set the actual words in the delivered font. Adjust the line measure and breaks before adding a weight. Check the last line at intermediate widths.'
  ],
  grouping: [
    'Hide repeated rules, redundant badges and decorative icons. Can you still pair each label with its value and action across two adjacent groups?',
    'Align the related baselines. Tighten each pair and open the gap between groups. Restore only cues needed to disambiguate the two groups or convey state.'
  ],
  crop: [
    'Point to the detail that explains the subject. Is that detail still visible beside its caption in the narrow crop?',
    'Move the crop around that detail or change the narrow composition. Move type off essential detail and verify both extremes of the frame.'
  ],
  control: [
    'Compare the control inside its real parent. Try a long value and a reversal. Can you tell what changed while the trigger and its neighbours stay put?',
    'Keep the hit area anchored to the parent. Reserve space for the longer state, check the scroll owner and compare the first moving frame with the resting state.'
  ],
  data: [
    'Read across two adjacent records, then narrow the layout. Can you still trace each distinguishing fact to the right name without losing context?',
    'Move the identifying label beside the value. Align comparable facts on a shared edge and try a wrapped name and a missing value.'
  ],
  hierarchy: [
    'Which exact object, passage or result earns the first look? Cover the brand and headline. Can you still identify the subject and follow it into the next section?',
    'Lead with the strongest real example. Give it enough room to read and move its explanation next to it. Remove one competing introduction and recheck the handoff.'
  ]
};
export const studyFocuses = Object.keys(questions);
export const repairStudy = focus => questions[focus][1];

export function visualStudy({brief = '', scope, archetype, surface, source, focus, hasCapture, project}) {
  const supplied = /\b(?:attached|provided|supplied|my|these) (?:[\w.-]+ )?(?:screenshots?|references?|mockups?|examples?)\b|\b(?:in the style of|take inspiration from|match the reference|at the level of)\b|\b(?:like|inspired by|quality of)\s+(?:https?:\/\/)?[\w-]+\.[a-z]{2,}\b/i.test(brief);
  source ??= supplied ? 'supplied' : scope === 'edit' || project ? 'project' : hasCapture ? 'capture' : 'trial';
  // Explicit direction wins. Defaults concern the reading task, never a brand or style.
  const display = scope === 'component' && displayComponent(brief);
  focus ??= /\b(?:typography|typesetting|type scale|font weights?|line breaks?)\b/i.test(brief) ? 'type'
    : /\b(?:spacing|dividers?|separators?|badges?|decorative icons?)\b/i.test(brief) ? 'grouping'
    : /\b(?:cropping|image crop|art direction for photos)\b/i.test(brief) ? 'crop'
    : display ? 'grouping'
    : scope === 'component' || (scope === 'edit' && /\b(?:layout|scroll\w*|gutter|jump(?:s|ing)?|shift(?:s|ing)?)\b/i.test(brief)) ? 'control'
    : ['dashboard', 'crm'].includes(archetype) || surface === 'dashboard' ? 'data' : 'hierarchy';
  return {
    source, focus,
    compare: sources[source] + ' ' + questions[focus][0],
    verify: 'Name the visible difference and its effect locally. Recheck it at each width. If the source is unavailable, use a local trial and report the actual source.'
  };
}
