// A mechanism belongs to a task, not a particular skin. Keep every returned
// string fixed. The caller may be working with a private brief.
import {requestedText} from './intent.mjs';

const examples = [
  {
    id:'approval',
    match:/\b(?:approval|approvals|approve or reject|review (?:changes?|requests?)|decision inbox|diff (?:viewer|card))\b/,
    build:'Show exactly what would change, who asked and what accepting will do. Keep the old value legible beside the proposal. Confirm only a completed operation.',
    check:'Decline once, then try a failed acceptance. Keep the original intact, prevent double submission and return focus to the next available decision.'
  },
  {
    id:'trace',
    match:/\b(?:agent (?:runs?|trace|tree|handoff|inbox)|tool calls?|run (?:trace|history)|trace (?:viewer|waterfall)|handoff (?:card|panel)|execution log)\b/,
    build:'Give each operation a stable row. Keep the owner, status and result visible as detail opens. Use real event order. Only a labelled fixture may simulate progress.',
    check:'Open a running step, fail it, then retry just that step. Check that completed work, expanded detail and focus survive. Announce state changes without reading every timer tick.'
  },
  {
    id:'compare',
    match:/\b(?:(?:image|photo|picture) (?:comparison|compare)|before (?:and |vs )?after (?:image |photo )?(?:viewer|comparison|slider|reveal)|comparison (?:slider|divider))\b/,
    build:'Register the same landmark in both images. Move only the mask and grip. Label both sides and keep the measured percentage available without pointing.',
    check:'Cross the landmark slowly. It must stay in register. Test both limits, keyboard steps and a cancelled drag while the container changes width.'
  },
  {
    id:'range',
    match:/\b(?:(?:range|audio|recording|waveform|video|clip) (?:trim(?:mer|ming)?|editor)|trim (?:widget|control|handles?)|in and out (?:points|handles)|dual (?:thumb|handle)|two handled?)\b/,
    build:'Keep both ends on one scale. Use the same endpoints for the highlight, duration and actual output. Let each handle keep its name and focus when the values meet.',
    check:'Move each end by one unit, collide the handles and cancel a drag. Compare the selection with the resulting interval. Provide an exact alternative to dragging.'
  },
  {
    id:'locale',
    match:/\b(?:(?:language|locale) (?:picker|selector|switch(?:er|ing)?|menu|dropdown)|switch (?:the )?(?:language|locale))\b/,
    build:'Keep the active language visible in its own name. Fit the widest translation before opening. Anchor the menu to its trigger, give the current choice a mark and preserve the work under it.',
    check:'Use Escape before choosing, then commit with keys. Confirm focus returns to the same control and the chosen locale reaches its dependent content.'
  }
];

const patterns = [
  {
    match:/\b(?:press and hold|hold to|long press|push to talk|press to confirm)\b/,
    build:'Track the press against one deadline. Show progress at the point of contact. Offer a keyboard and single-activation confirmation path with the same consequence.',
    check:'Release early, move outside, cancel or lose focus. None may commit. Check rejection after completion and verify that one deliberate confirmation fires once.'
  },
  {
    match:/\b(?:reorder(?:able|ing)?|sortable (?:list|rows?)|drag and drop)\b/,
    build:'Keep the moving item identifiable and preview its destination between its actual neighbours. Preserve the active item by ID. Offer move controls without dragging.',
    check:'Move the last item first. Cancel a second move, filter and undo. Check order, current item and keyboard focus by ID after each change.'
  },
  {
    match:/\b(?:upload(?:er|s)?|drop ?zone|file picker)\b/,
    build:'Keep file name, size and the action for this file together. Show actual progress only when measured. Reserve the same space for retry as for cancel.',
    check:'Mix a valid and rejected file, cancel in progress and retry just one. Check names, count, final attachment and focus.'
  },
  {
    match:/\b(?:command (?:menu|palette)|combobox|autocomplete|search (?:input|box|field)|navigation (?:bar|menu)|nav menu|popover|dropdown|drawer|bottom sheet)\b/,
    build:'Choose the surface by how much context must stay visible. Anchor a short list at its control. Constrain it to available space. Keep results and the active item in view with the keyboard open.',
    check:'Open near the last screen edge. Reach the last item with keys, close with Escape and reopen. Confirm the same trigger, scroll owner and focus. Check empty and long lists.'
  },
  {
    match:/\b(?:context (?:window|meter|budget)|usage (?:meter|indicator))\b/,
    build:'Show consumed and available capacity in the same units. Let each contribution explain the total. Expose a precise reading without requiring colour or hover.',
    check:'Try zero, near capacity and over the limit. Remove one contributor. Reconcile the remaining amount and verify the action that becomes available.'
  },
  {
    match:/\b(?:data table|table rows?|record list|results table)\b/,
    build:'Line up the fields people compare. As soon as the longest row stops fitting, regroup the same fields around identity, decisive value and action. Use the container width.',
    check:'Resize through the first collision while sorted and selected. Verify the same IDs, units, action and focus on both sides. Keep column comparison where it matters.'
  },
  {
    match:/\b(?:sliders?|dials?|timers?|scrubbers?|steppers?|volume control)\b/,
    build:'Let marks express a real increment. Derive the pointer, readout and accessible value from one scale. Keep digits steady and provide a precise step without dragging.',
    check:'Try the limit, move one step back and cancel an interrupted drag. Verify the result, including where it is used next.'
  }
];

export function componentPlan(brief, scope, action = 'build') {
  if (action !== 'build' || scope === 'edit') return null;
  const text = requestedText(brief).replace(/[-_]+/g,' ').replace(/\s+/g,' ');
  // A product category in a marketing brief isn't a request to implement
  // its internals. Keep explicit actions and components in the brief.
  const context = scope === 'component' ? text : text
    .replace(/\b(?:about|for|of|selling|promoting|marketing) (?:an? |the |our )?(?:[\w]+ ){0,2}(?:approval software|approval platform|video editor|audio editor|photo editor|image comparison (?:app|service)|agent (?:handoff|trace) (?:software|platform))\b/g, ' ')
    .replace(/\b(?:approval software|video editor|audio editor|photo editor) (?:(?:marketing|landing) )?(?:site|website|page|homepage)\b/g, ' ');
  const candidates = scope === 'component' ? [...examples,...patterns] : examples;
  // A page may mention several controls. Keep the main task and add just
  // the first relevant interaction, never a whole second direction.
  const selected = candidates.map(item => ({item,at:context.search(item.match)}))
    .filter(({at})=>at>=0).sort((a,b)=>a.at-b.at)[0]?.item;
  if (!selected) return null;
  const {id,build,check} = selected;
  return {build,check,...(id ? {example:id} : {})};
}
