// A mechanism belongs to a task, not a particular skin. Keep every returned
// string fixed. The caller may be working with a private brief.
import {briefText, requestedText} from './intent.mjs';

import {displayComponent, languageTask, siteNavigation, workSubject} from './work-scope.mjs';

// A component explicitly requested inside a larger view supplements its main task.
const interactions = [
  {
    match:/\b(?:approvals?|approve|sign off)\b(?=.*\b(?:revision notes?|request(?:ed)? (?:a )?(?:change|revision)s?|send a note|ask for (?:a )?changes?)\b)/,
    build:'Pair the version under review with the change to inspect. Keep its evidence and both choices close together on a phone. Give a submitted note the same reading size as the request. Keep the version visible when the actions change.',
    check:'Try approval and a revision separately. Test a blank required note, then a long one. Verify the result against that version. If undo is offered, reverse each choice and restore focus without moving the evidence.'
  },
  {
    match:/\b(?:approvals?|approve or reject|review (?:changes?|requests?)|decision inbox|diff (?:viewer|card))\b/,
    build:'Show exactly what would change, who asked and what accepting will do. Keep the old value legible beside the proposal. Confirm only a completed operation.',
    check:'Decline once, then try a failed acceptance. Keep the original intact, prevent double submission and return focus to the next available decision.'
  },
  {
    match:/\b(?:agent (?:runs?|trace|tree|handoff|inbox)|tool calls?|run (?:trace|history)|trace (?:viewer|waterfall)|handoff (?:card|panel)|execution log)\b/,
    build:'Give each operation a stable row. Keep the owner, status and result visible as detail opens. Use real event order. Only a labelled fixture may simulate progress.',
    check:'Open a running step, fail it, then retry just that step. Check that completed work, expanded detail and focus survive. Announce state changes without reading every timer tick.'
  },
  {
    match:/\b(?:(?:image|photo|picture) (?:comparison|compare)|before (?:and |vs )?after (?:image |photo )?(?:viewer|comparison|slider|reveal)|comparison (?:slider|divider))\b/,
    build:'Register the same landmark in both images. Move only the mask and grip. Label both sides and keep the measured percentage available without pointing.',
    check:'Cross the landmark slowly. It must stay in register. Test both limits, keyboard steps and a cancelled drag while the container changes width.'
  },
  {
    match:/\b(?:(?:range|audio|recording|waveform|video|clip) (?:trim(?:mer|ming)?|editor)|trim (?:widget|control|handles?)|in and out (?:points|handles)|dual (?:thumb|handle)|two handled?)\b/,
    build:'Keep both ends on one scale. Use the same endpoints for the highlight, duration and actual output. Let each handle keep its name and focus when the values meet.',
    check:'Move each end by one unit, collide the handles and cancel a drag. Compare the selection with the resulting interval. Provide an exact alternative to dragging.'
  },
  {
    match:/\b(?:(?:language|locale) (?:picker|selector|switch(?:er|ing)?|menu|dropdown)|switch (?:the )?(?:language|locale))\b/,
    build:'Keep the active language visible in its own name. Fit the widest translation before opening. Anchor the menu to its trigger, give the current choice a mark and preserve the work under it.',
    check:'Use Escape before choosing, then commit with keys. Confirm focus returns to the same control and the chosen locale reaches its dependent content.'
  }
];

const code = {
  match:/\b(?:code (?:examples?|blocks?|samples?|snippets?|tabs?)|snippet tabs?)\b/,
  build:'Keep the active snippet, version, language tab and copy action together. Preserve indentation and keep long lines inside the code area.',
  check:'Switch language with the keyboard and copy. Compare the clipboard with the visible snippet, excluding line numbers. Deny clipboard access and keep the code selectable.'
};

// Plan from the relationship between values before choosing a menu, slider
// or other implementation. Only a component request can take this path.
function linkedChoice(text, head) {
  // A checkout progress stepper can describe a sequence of screens.
  const numericStep = /\bsteppers?\b/.test(head) && /\b(?:quantity|qty|count|number|numeric|increment|decrement)\b/.test(text);
  const stepButtons = /\b(?:steppers?|controls?|selectors?|buttons?|inputs?)\b/.test(head)
    && /\b(?:plus(?: and | ?\/ ?| )minus|minus(?: and | ?\/ ?| )plus|increment and decrement)\b/.test(text);
  if ((numericStep || stepButtons) && !/\b(?:sliders?|dials?|scrubbers?)\b/.test(head)) return {
    build:'Give the decrease and increase buttons accessible names. Reserve room for the widest value so both targets stay still. Show when a limit prevents a change.',
    check:'Repeat taps and keyboard presses at each limit. Step back once. Verify the displayed value, announced value and any dependent total agree.'
  };
  // An export button on a billing screen is still an export button.
  if (!/\b(?:pickers?|selectors?|switch(?:es|ers?)?|toggles?|sliders?|dials?|controls?|components?|inputs?|fields?|editors?|widgets?|seat maps?|segmented controls?)\b/.test(head)) return null;
  if (/\b(?:language|locale|date|time|calendar)(?: range)? (?:picker|switcher|selector|input|field)\b/.test(head)) return null;
  if (/\b(?:colou?r pickers?|colou?r editors?|(?:hex|rgb|hsl) (?:fields?|inputs?|editors?))\b/.test(text)
      || (/\b(?:sliders?|dials?|swatch(?:es)?)\b/.test(text) && /\b(?:precise|exact|numeric|editable|number) (?:fields?|inputs?|values?|entry)\b/.test(text)))
    return {
      build:'Pair the visual choice with its exact value. Derive both from one stored value. If direct entry is supported, preserve partial input separately and leave the last valid preview intact.',
      check:'Choose visually and verify the stored value. For typed input, test both directions for lost precision. Try an incomplete entry and an invalid one. Verify cancellation restores the original preview and value.'
    };
  if (/\b(?:seats?|berths?|lockers?|rooms?|parking (?:spaces?|spots?)|(?:time |appointment )?slots?|availability) (?:pickers?|selectors?|selection|choosers?|maps?)\b/.test(text)
      || /\b(?:select(?:ing)?|choos(?:e|ing)|reserv(?:e|ing)|pick(?:ing)?|book(?:ing)?) (?:\w+ ){0,3}(?:seats?|berths?|lockers?|rooms?|parking (?:spaces?|spots?)|slots?)\b/.test(text)
      || (/\b(?:selector|picker|choose|select)\b/.test(text) && /\b(?:unavailable|already taken|sold out|fully booked)\b/.test(text)))
    return {
      build:'Keep each option beside the feature that distinguishes it. Show available, selected and unavailable states without relying on colour. Preserve position on a map or time on a schedule. Use the same option IDs for keyboard selection and the summary.',
      check:'Select by keyboard. Make that option unavailable in a fixture before confirmation. Explain the conflict beside the choice, keep the other selections and offer another valid option. Never silently substitute one.'
    };
  if (/\b(?:amounts?|billing|payments?|prices?|plans?|subscriptions?|donations?|pledges?|contributions?|fees?)\b/.test(text)
      && /\b(?:monthly|annually|annual|yearly|weekly|recurring|billing (?:cycle|period|interval)|frequency|cadence)\b/.test(text))
    return {
      build:'Set the amount beside the billing period. Make a recurring commitment explicit where the person confirms it. If a per-period equivalent differs from the amount due, label both.',
      check:'Change the amount, switch the period and go back. Verify the amount, currency and recurrence in the summary and test payload. Check rounding and a rejected value. Stop before a real charge.'
    };
  return null;
}

function visualPart(head) {
  if (/\bavatars?\b/.test(head)) return {
    build:'Frame the identifying feature at the smallest size. Keep the portrait and fallback in the same footprint. Let an adjacent name carry identity when it already does the job.',
    check:'Try a tall image, a wide one and a failed load beside the same name. Check the crop and text baseline. Verify that the name is announced once.'
  };
  if (/\b(?:badges?|status[- ](?:indicators?|labels?))\b/.test(head)) return {
    build:'Place the state next to the item it describes. Start with the word or number alone. Keep a shape or mark only if it helps distinguish states at reading size.',
    check:'Compare adjacent items with similar states and one without a state. Try the longest label and verify that the row is still legible without colour.'
  };
  return {
    build:'Identify the detail this part adds to its parent. Match the optical weight and spacing of its neighbours. Give the content a clear silhouette without adding a control.',
    check:'Compare the composition with and without this part. Verify the useful detail still reads at its smallest size and no decoration implies an action.'
  };
}

const patterns = [
  {
    match:/\b(?:download(?:able)?|export)\b/,
    build:'Name the file or record and its format. Show preparation separately from a file being ready. Leave the source and action reachable if preparation fails.',
    check:'Download a test file. Open it and verify the format and record against the source. Deny the request, then retry once and check the number of downloads.'
  },
  {
    match:/\b(?:copy (?:to )?clipboard|copy button|copy link)\b/,
    build:'Keep the action beside the value it copies. Preserve its footprint while confirming success. Leave the value selectable if the clipboard is unavailable.',
    check:'Compare the clipboard with the exact source. Deny permission, then retry. Verify focus and feedback on just the initiating button.'
  },
  {
    match:/\b(?:tree view|file tree)\b/,
    build:'Use nested disclosures for simple navigation. For a tree widget, keep one tab stop, indent by depth and distinguish selection from keyboard focus.',
    check:'Open a nested branch, move to its last child and collapse the parent. Verify focus remains visible. Reopen it and check the selected item by ID.'
  },
  {
    match:/\b(?:disclosures?|accordions?|(?:expandable|collapsible) (?:\w+ )?(?:rows?|panels?|sections?|faq))\b/,
    build:'Keep the summary in the trigger. Reveal the related content below it. Use a native disclosure where possible. Keep other actions outside the trigger.',
    check:'Toggle with the keyboard and close again. If animated, reverse mid-open. Verify the expanded state and focus. If answers have links, open one directly and try Back.'
  },
  {
    match:/\b(?:date|time|calendar)(?: range)? (?:picker|input|field)\b/,
    build:'Pair a precise typed value with the visual choice. Keep the selected value distinct from today, keyboard focus and unavailable choices. Use the project calendar and time zone.',
    check:'Choose a value across a day or month boundary. Verify the result in the project time zone. For a filter, check which records fall just inside and outside the range. Cancel another choice with Escape and verify the original value and focus.'
  },
  {
    match:/\b(?:dialog|modal|sheet|drawer)s?\b/,
    build:'Keep the subject and consequence visible together. Use the existing dialog primitive. Only a modal makes the rest of the page inert. Size the body for the available height.',
    check:'Open with a scrolled page and enough content to scroll the panel. Reach the last action with the keyboard. Cancel with Escape and verify focus, the original draft and both scroll positions.'
  },
  {
    match:/\b(?:segmented control|tab bar|tabs|tab switcher)\b/,
    build:'Choose a setting with a grouped control. Use tabs to switch related panels. Keep selection, visible content and the accessible relationship synchronized.',
    check:'Move focus with the keyboard, select the last choice and return. Change to an empty panel. Confirm which view is visible, what keeps its state and where focus lands.'
  },
  {
    match:/\b(?:filter menu|filters?|multi ?select)\b/,
    build:'Keep the active criteria recoverable when the menu closes. Show the count beside the results. Preserve the query when a single constraint is removed.',
    check:'Narrow to zero results, clear one criterion and reset. Verify the result IDs, focus and adjacent controls when the scrollbar disappears. Ignore a late reply to an earlier query.'
  },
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
    match:siteNavigation,
    build:'Use links for destinations and separate buttons to reveal groups. Keep the current destination visible. Fit the longest labels before switching to compact navigation.',
    check:'Reach the last link by keyboard and touch. If a group opens, try it near the screen edge, close with Escape and check focus at its trigger. Follow a link and use Back. Verify the current page, scroll position and header alignment.'
  },
  {
    match:/\b(?:command (?:menu|palette)|combobox|autocomplete|search (?:input|box|field)|popover|dropdown|select menu)\b/,
    build:'Choose the surface by how much context must stay visible. Anchor a short list at its control. Constrain it to available space. Keep results and the active item in view with the keyboard open.',
    check:'Open near the last screen edge. Reach the last item with keys, close with Escape and reopen. Confirm the same trigger, scroll owner and focus. Check empty and long lists.'
  },
  {
    match:/\b(?:context (?:window|meter|budget)|usage (?:meter|indicator))\b/,
    build:'Show consumed and available capacity in the same units. Let each contribution explain the total. Expose a precise reading without requiring colour or hover.',
    check:'Try zero, near capacity and over the limit. Remove one contributor. Reconcile the remaining amount and verify the action that becomes available.'
  },
  {
    match:/\b(?:tables?|table rows?|record list)\b/,
    build:'Line up the fields people compare. As soon as the longest row stops fitting, regroup the same fields around identity, decisive value and action. Use the container width.',
    check:'Resize through the first collision while sorted and selected. Verify the same IDs, units, action and focus on both sides. Keep column comparison where it matters.'
  },
  {
    match:/\b(?:sliders?|dials?|timers?|scrubbers?|volume control)\b/,
    build:'Let marks express a real increment. Derive the pointer, readout and accessible value from one scale. Keep digits steady and provide a precise step without dragging.',
    check:'Try the limit, move one step back and cancel an interrupted drag. Verify the result, including where it is used next.'
  }
];

export function componentPlan(brief, scope, action = 'build') {
  if (action !== 'build' || scope === 'edit') return null;
  const text = requestedText(brief).replace(/before\/after/g,'before after')
    .replace(/\+\s*\/\s*[-−]|[-−]\s*\/\s*\+/g,'plus minus').replace(/[-_]+/g,' ').replace(/\s+/g,' ');
  // A product category in a marketing brief isn't a request to implement
  // its internals. Keep explicit actions and components in the brief.
  const context = scope === 'component' ? text : text
    .replace(/\b(?:about|for|of|selling|promoting|marketing) (?:an? |the |our )?(?:[\w]+ ){0,2}(?:approval software|approval platform|video editor|audio editor|photo editor|image comparison (?:app|service)|agent (?:handoff|trace) (?:software|platform))\b/g, ' ')
    .replace(/\b(?:approval software|video editor|audio editor|photo editor) (?:(?:marketing|landing) )?(?:site|website|page|homepage)\b/g, ' ');
  const candidates = scope === 'component' ? [...interactions,...patterns] : interactions;
  // A page may mention several controls. Keep the main task and add just
  // the first relevant interaction, never a whole second direction.
  const head = scope === 'component' && workSubject(brief).head.replace(/[-_]+/g,' ');
  const choice = head && (displayComponent(brief) ? visualPart(head) : linkedChoice(context,head));
  const selected = languageTask(brief).code || code.match.test(context) && scope === 'component'
    ? code : choice || candidates.map(item => ({item,at:context.search(item.match)}))
    .filter(({at})=>at>=0).sort((a,b)=>a.at-b.at)[0]?.item;
  if (!selected && scope !== 'component') return null;
  const {build,check} = selected || {
    build:'Identify what someone can see or do here that the surrounding view cannot show alone. Use the nearest existing part. Fit its longest state beside a real neighbour.',
    check:'Compare the result with the source value. For repeated controls, try two instances and verify only the intended one changes. Keep keyboard focus visible through recovery.'
  };
  const source = referenceFor(context, brief);
  return {skill:'seenry-components',build,check,...(source ? {reference:source} : {})};
}

// Refer to the official public source only when requested. A benchmark is
// not an install instruction. Never put a private brief into a URL.
function referenceFor(text, brief) {
  if (!/\baffect ?ui\b/.test(briefText(brief).replace(/[-_\s]+/g,' '))) return;
  const request = String(brief).slice(0,4096).toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ');
  if (/\b(?:avoid|without|no|never|not|don['’]?t|exclude|skip|omit) (?:\w+ ){0,4}affect ?ui\b|\baffect ?ui (?:is |remains )?(?:off limits|prohibited|forbidden|banned|excluded|unavailable|not (?:allowed|permitted))\b/.test(request)) return;
  const page = [
    [/\btool calls?\b/,'tool-call-card'], [/\b(?:decision inbox|approval queue)\b/,'decision-inbox'],
    [/\bfilter menu\b/,'filter-menu'], [/\bcode (?:block|snippet)\b/,'code-block'],
    [/\bdate picker\b/,'date-picker'], [/\btime picker\b/,'time-picker'],
    [/\btree view\b/,'tree-view'], [/\bthinking loader\b/,'thinking-loader'],
    [/\bsegmented control\b/,'segmented-control'], [/\bcontext menu\b/,'context-menu'],
    [/\bcomment thread\b/,'comment-thread'], [/\bcolou?r picker\b/,'color-picker']
  ].find(([pattern]) => pattern.test(text))?.[1];
  return page ? 'https://www.affectui.com/components/' + page : 'https://github.com/flohoeller/affectui';
}
