// Shared by the offline starter and the compact design direction.
// Return a fixed plan only. The brief may be private.
import {isReading, isReport} from './screen-journeys.mjs';
import {requestedText} from './intent.mjs';

export const scopes = ['edit','component','page','project'];

// Use the same names when choosing scope and when planning the interaction.
export const siteNavigation = /\b(?:nav(?:igation)?[- ]?(?:bars?|menus?)|mega[- ]?menus?|(?:site|global)[- ](?:headers?|nav(?:igation)?))\b/;

function multipleViews(text) {
  return /\b(?:(?:project|app|site)[- ]?wide|multi[- ]?(?:page|screen|route|view)s?)\b/.test(text)
    || /\b(?:two|three|four|five|six|seven|eight|nine|ten|[2-9]|[1-9]\d+)(?:[- ](?:page|screen|route|view)s?| \w+ (?:pages|screens|routes|views))\b/.test(text)
    || /\b(?:across|throughout|all|multiple|every|several) (?:the |our |this |entire |whole )*(?:app|application|project|site|website|pages?|screens?|routes?|views?)\b/.test(text);
}

const part = /\b(?:widgets?|components?|data tables?|controls?(?! panels?\b)|cards?|navbars?|tooltips?|steppers?|action sheets?|(?:language|locale|currency|country|theme) selectors?|buttons?|sliders?|dials?|timers?|scrubbers?|switch(?:es|ers?)?|toggles?|pickers?|dropdowns?|menus?|popovers?|tabs?|drawers?|modals?|dialogs?|banners?|toolbars?|sidebars?|toasts?|accordions?|carousels?|inputs?|fields?(?![- ](?:stations?|research|observations?|notes?|recordings?|guides?)\b)|badges?|chips?|spinners?|loaders?|(?:search|progress|seek) bars?|segmented controls?|range controls?|date ranges?|bottom sheets?|filters?|avatars?|checkbox(?:es)?|combobox(?:es)?|command[- ]palettes?|(?:range|recording|audio|clip|video)[- ]trimmers?|file[- ]uploaders?|(?:image|photo)[- ]comparisons?|reorderable (?:\w+ )?lists?|agent[- ]run[- ]traces?|tool[- ]call[- ]inspectors?|context[- ]meters?|trace[- ]viewers?)\b/;
const whole = /\b(?:website|site|home ?page|page|screen|dashboard|app|application|workspace|portfolio|storefront|platform|checkout|product|board|portal|queue|console|editor|tool|flow|guide|documentation|library|system)s?$/;
// Match the UI object, not a restaurant table, a disclosure policy or their host page.
function interactivePart(head) {
  // Match the requested object, not a topic such as global navigation satellites.
  const navigation = siteNavigation.exec(head);
  if (navigation && head.endsWith(navigation[0])) return true;
  if (/\bselectors?(?:$| offering | between )/.test(head) && !/\b(?:css|dom|query|attribute|class|element) selectors?\b/.test(head)) return true;
  if (/\b(?:status (?:indicators?|labels?)|colou?r swatch(?:es)?|seat maps?)$/.test(head)) return true;
  if (/\b(?:search box(?:es)?|drop ?zones?|(?:sortable|draggable) (?:\w+ )?lists?|(?:expandable|collapsible) (?:faq|sections?|panels?)|tree[- ]views?|multi[- ]?selects?|usage (?:meters?|indicators?)|(?:decision|approval) inbox(?:es)?|(?:comment|reply) threads?|context menus?|notification stacks?|reaction bars?|scroll areas?|progress trackers?|toggle groups?|drag and drop)\b/.test(head)) return true;
  if (/\b(?:code[- ](?:blocks?|snippets?|samples?|examples?)|(?:expandable|collapsible) (?:\w+ )?rows?|disclosures?(?: (?:rows?|panels?|sections?|navigation))?)$/.test(head))
    return !/\b(?:financial|legal|privacy|risk) disclosures?$/.test(head);
  if (/\btable of contents\b/.test(head)) return false;
  const subject = head.replace(/\btables? of .+$/, 'table');
  return /\b(?:sortable|expandable|editable|responsive|interactive|filterable|paginated|keyboard[- ]friendly|orders?|invoices?|transactions?|results?|records?|users?|inventory|audit log|jobs?|customers?) tables?$/.test(subject)
    || /^(?:(?:build|create|design|make|add) (?:me )?)?(?:(?:a|the) )?tables?$/.test(subject);
}
const problem = /\b(?:layout[- ]shifts?|scroll(?:bar)? (?:jumps?|drift|shifts?|lock)|stop (?:jumping|shifting)|loses? (?:my |its )?(?:place|focus|position))\b/;
const unstable = /\b(?:jumps?|jumping|shifts?|shifting)(?: sideways| horizontally| vertically| (?:to the )?(?:left|right|up|down))? (?:when(?:ever)?|every time|on open|on close|(?:by )?\d+(?:\.\d+)?\s*(?:px|pixels?))\b/;
const detail = /\b(?:shift\w*|scroll\w*|jump\w*|gutter|spacing|gap|margins?|padding|fonts?|typography|weight|colou?rs?|focus|width|height|align(?:ed|ment)?|symbols?|animation|motion|transition|overflow|clipping|table|rows?|cards?|layout|header|footer|nav(?:igation)?|labels?|trial[- ]disclaimers?|form|logo|icons?|responsive|breakpoint|wrap\w*)\b/;

// A brief can name the views together ("overview and detail screens") or
// describe the trip. A list of features alone doesn't establish navigation.
function connectedViews(text) {
  return /\b[\w-]+,? (?:and|plus|[&+]) (?!links?\b)(?:[\w-]+ ){1,4}(?:pages|screens|views)\b/.test(text)
    || /\b(?:views|screens|pages): [^.;:!?]{1,60}(?:,| and| [&+]) \w/.test(text)
    || /\b(?:open|inspect|review|drill into|edit|reply|reassign|assign|approve|resolve|save)\b.{0,100}\b(?:return|back) to (?:[\w-]+ ){0,4}(?:list|queue|inbox|results|overview|directory|catalog|index)\b/.test(text)
    || /\b(?:app|workspace|site|website|dashboard)\b.{0,100}\b(?:calendar|directory|catalog|list|inbox|search)\b.{0,60}\b(?:and|plus|with)\b.{0,40}\b(?:details?|edit|profile) (?:page|view|screen)\b/.test(text)
    || /\b(?:list|queue|inbox|search|browse|filter)\b.{0,70}\b(?:details?|open|inspect)\b.{0,70}\b(?:edit|back|save|return)\b/.test(text)
    || /\b(?:page|screen|view|homepage|dashboard)\b.{0,60}\b(?:and|plus)\b.{0,36}\b(?:page|screen|view|dashboard|homepage)\b/.test(text);
}

// Local classifier input. Never echo either part in a public response.
export function workSubject(brief) {
  // Strip introductory context ("On the orders page, fix ...") before reading the verb.
  const text = requestedText(brief).trim().replace(/\s+/g,' ')
    .replace(/^(?:(?:inspired by|like) (?:https?:\/\/)?[^,;:]{1,90})?[,;:] */, '')
    .replace(/^(?:(?:can|could|would) you |i(?: want| need| would like|['’]d like) (?:you )?to |please |just |only |(?:on|in|for|inside) [^,.;:]{1,90}[,:] )+/, '')
    .replace(/^(?:show|give|make|compare) (?:me )?(?:two|three|2|3|some) (?:design |visual )?(?:options|alternatives|directions|concepts) for /,'');
  // Read the requested object before its host ("a picker for a dashboard")
  // or its contents ("a dashboard with a picker"). Keep action names
  // like "hold to delete" and "sign-in" together when splitting on prepositions.
  const head = text.replace(/\b(hold|push|press|swipe|slide|copy|back|scroll) to /g, '$1-to-')
    .replace(/\b(sign|log) in\b/g, '$1-in')
    // A meter or button after "upgrade flow from" is the starting point.
    .replace(/\b(upgrade flows?) from .*/, '$1')
    .split(/ (?:for|about|with|on|inside|within|that|where|so|next to|beside|to|in|including|featuring|showing|containing|using|across|throughout) |[,.;:]/,1)[0].trim();
  return {text, head};
}

// A mark beside a control does not inherit the control's interaction. Keep
// interactive variants ("an avatar that opens the menu") on the control path.
export function displayComponent(brief) {
  const {head,text} = workSubject(brief);
  const subject = head.replace(/-/g,' ').replace(/ components?$/,'');
  if (/\b(?:clickable|interactive|editable|selectable|dismissible|pressable|button|picker|selector|switch|toggle|slider|link|input|filter|control)s?\b/.test(subject.replace(/\bnon interactive\b/g,''))) return false;
  if (/\b(?:opens|to open|clicks?|taps?|press(?:es)?|reveals?|triggers?|dismiss|edit|select|links? to|expands?|changes? on|on hover|with (?:an? )?(?:\w+ ){0,2}(?:button|menu|link|popover|tooltip))\b/.test(text)) return false;
  return /\b(?:avatars?|badges?|status (?:indicators?|labels?)|colou?r swatch(?:es)?)$/.test(subject)
    || /\b(?:static|display only|read only|non interactive|presentational|purely visual)\b/.test(subject);
}

export function workScope(brief, {edit, surface, override} = {}) {
  if (override && scopes.includes(override)) return override;
  if (edit) return 'edit';
  const {text, head} = workSubject(brief);
  const wholeFirst = whole.test(head);
  const partFirst = (part.test(head) || interactivePart(head)) && !wholeFirst
    && !/\b(?:gift|credit|debit|business|greeting|post|membership) cards?\b/.test(head)
    && !/\b(?:restaurant|bistro|cafe|dinner|lunch|breakfast|tasting|food|drinks?) menus?\b/.test(head)
    && !/^(?:(?:make|build|design|create) )?(?:a |the )?menu for (?:a |the |our )?(?:restaurant|bistro|cafe)\b/.test(text);
  const localChange = /^(?:prevent|stop|remove|adjust|tweak|tighten|resize|align|polish|restyle|change|move|reduce|increase|decrease|smooth|replace|correct|update|improve|unify|standardize|standardise|add)\b/.test(text)
    || /^keep (?:the )?(?:keyboard )?focus\b/.test(text)
    || /^make (?:this|that|our|the) .{0,48}\b(?:open|close|dismiss|respond|return|submit)\b/.test(text)
    || /^(?:make|keep) (?!an? ).*\b(?:responsive|smaller|bigger|larger|sticky|align(?:ed)?|scrollable|stable|consistent|accessible|still|fixed|work|nicer)\b/.test(text);
  // Count the object of the change. A new page that includes a button is still a page.
  if (/^(?:fix|repair|animate)\b/.test(text) ||
      (localChange && !wholeFirst && (partFirst || detail.test(head))) ||
      ((problem.test(text) || unstable.test(text)) && !/^(?:build|create|design|make (?:me )?an?)\b/.test(text))) return 'edit';
  if (surface === 'component' || partFirst) return 'component';
  // A host can have many screens even if only one is being designed.
  const host = text.slice(head.length);
  if (wholeFirst && !multipleViews(head) && /^ (?:for|about) (?:an? |the |our |this )?multi[- ]?(?:page|screen|route|view)/.test(host)) return 'page';
  if (/\b(?:whole|entire|full|complete)(?: [\w-]+){0,4} (?:site|website)$/.test(head)
      && !/\b(?:one|single|1)[- ]page\b/.test(head)) return 'project';
  // "200 page views" and "open tickets and return rates" are measurements.
  const views = text.replace(/\b(?:(?:page|video|unique|total)[- ]views|return (?:rates?|counts?))\b/g, 'metric');
  return multipleViews(views) || connectedViews(views) ? 'project' : 'page';
}

export const continuity = 'List the requested views and the job of each. Apply page advice only where it fits. Share components and data for repeated roles. Build a dense view and its quietest neighbour together. Keep type, controls, colours and state cues consistent. At the first collision, reflow around the same record, value and next action. Check both sides of the breakpoint.';
export const stable = 'Scroll the page and any inner list first. Open and reopen. If animated, reverse halfway. Track the trigger and a neighbour frame by frame. Check short and overflowing content. Reserve the gutter on the actual scroll owner. Check focus, visible anchors and both scroll positions on return, also with a classic scrollbar. With the full skill, see references/stability.md.';
const compare = 'Compare the same variant across views with scripts/component_compare.mjs at matching widths and themes. Check --states rest,hover,focus on keyboard controls. With fixture data inspect --board .seenry/review.';
export const projectCheck = 'Follow one item into another view and back. Verify its identity, focus and position. Retry with the longest name and after resizing. ' + compare;
export function routeCheck(kind) {
  if (kind === 'record') return 'Keep drafts tied to the right item during filtering or resize. Verify the saved value in the filtered list and test undo when available. ' + compare;
  if (kind === 'upgrade') return 'Open the offer from the original task. Dismiss it, then reopen it. Verify the same work, access and focus after cancellation and the correct access after a sandbox purchase. ' + compare;
  if (isReport(kind) || isReading(kind) || kind === 'launch' || kind === 'services' || kind === 'journey' || kind === 'careers') {
    return 'Open a detail from a later result and by direct link. Return to the same source, selection, focus and position. Repeat after changing the width. ' + compare;
  }
  return projectCheck;
}
const delivery = 'Try keyboard and touch, long text, reduced motion and 320px, 390px and 1440px in the supported themes. Verify the delivered result in Chromium and WebKit. Report unchecked cases.';
const displayPlan = {
  job:'Build only the requested visual part. Place it beside real content in its smallest and largest uses.',
  build:'Compare the visible shape to the text baseline and line height. Keep informative content accessible. Hide purely decorative duplicates from assistive technology.',
  check:'Inspect at actual size and twice the text size. Try the longest content and a missing value. Check that meaning survives in monochrome and neighbouring items keep their alignment.',
  delivery:'Check 320px, 390px and 1440px in the supported themes. Verify the delivered result in Chromium and WebKit. Report unchecked cases.'
};
const scopedPlans = {
  edit: {
    job: 'Preserve the approved structure, content and unrelated choices. Reproduce the problem in the smallest affected state.',
    build: 'Use the approved component and tokens. Compare an untouched sibling before and after at matching widths. Use scripts/component_compare.mjs --save then --against with the full skill, or compare screenshots and element bounds in the project test. Fix the cause at the narrowest shared owner. Keep the original focus and reading order.',
    check: 'Check adjacent states, the longest label and the nearest breakpoint. ' + stable,
    delivery
  },
  component: {
    job: 'Build just the requested component in its real context. Match the nearest sibling. Without a host, use a plain surface. Leave out invented navigation, page titles and repeated status. Size the part to its longest useful state.',
    build: 'Check the label, action and result at actual size. Derive visible and accessible values from the same state. Reserve space for the widest state and keep adjacent targets still. Give immediate feedback. Use motion only to explain a change.',
    check: 'Try the main action beside a real sibling. Verify the result beyond the control. Try cancellation and recovery where supported. If it moves, interrupt halfway and repeat with reduced motion. Track the trigger and a neighbour through every frame. Test short and overflowing content at normal and double text size with classic scrollbars. Reserve the gutter on the scroller that changes.',
    delivery
  }
};

// A code example's language is independent of the page locale. A framework
// or one implementation language alone tells us nothing about the picker.
export function languageTask(brief) {
  const text = requestedText(brief).replace(/[-_]+/g,' ').replace(/\s+/g,' ');
  const picker = /\b(?:language (?:picker|selector|switch(?:er|ing)?|menu|dropdown|tabs?)|(?:switch(?:ing)?|chang(?:e|ing)) (?:the )?languages?)\b/.test(text);
  const translation = /\b(?:locale (?:picker|selector|switch(?:er|ing)?|menu|dropdown|tabs?)|(?:switch|change) (?:the )?locales?|multi ?lingual|locali[sz]e (?:the |this )?(?:site|app|page)|(?:site|page|interface|display|ui) language)\b/.test(text);
  const snippet = /\b(?:(?:code|api|sdk) (?:samples?|examples?|snippets?|blocks?)|(?:code|programming) languages?)\b/.test(text);
  const languages = text.match(/\b(?:c(?:\+\+|#)|(?:python|javascript|typescript|js|ts|ruby|rust|go|java|php|kotlin|swift|curl|sql|bash|shell)\b)/g) || [];
  const code = /\b(?:code|snippet|sdk) tabs?\b/.test(text)
    || (picker && (snippet || new Set(languages).size > 1));
  return {code, locale:translation || (picker && !code)};
}

export const calendarExport = /\b(?:calendar (?:file|download|export)|add to (?:my |your )?calendar|icalendar|ics file)\b/;

// A cue can belong to one control inside a larger project. Preserve the
// project task and append only the specific check the brief warrants.
export function inputCheck(brief) {
  const text = requestedText(brief);
  const cues = [];
  const {code,locale} = languageTask(brief);
  if (calendarExport.test(text))
    cues.push('If options exist, switch times. Show the selected start, end and time zone. Check the calendar file against the selected date, time zone, duration and location. A download alone cannot confirm a reservation.');
  if (code)
    cues.push('Switch code languages. Keep the same example, version, keyboard focus and page language.');
  if (locale)
    cues.push('Switch language with a selection in progress. Preserve its identity, focus and position. Change visible copy, accessible names, dates, units and document language together. Try the longest translation and switch back mid-transition.');
  // A material request carries a selection. A code sample or demo request does not.
  if (/\b(?:(?:request|order|get) (?:(?:an?|the|their|my|two|three|free|finish|material|fabric|glass|paint) )*(?:samples?|swatch(?:es)?)|(?:finish|material|fabric|glass|paint) (?:sample|swatch) request)\b/.test(text)
      && !/\b(?:sample (?:response|code|data|report|app|payload|request body|file|api|query|rate)|(?:api|sdk|code|audio|music) samples?)\b/.test(text))
    cues.push('Choose a non-default option. Match the sample request to its name, finish and image. Recover from an error with the choice intact. Use a fixture and stop before sending.');
  else if (/\bswatch(?:es)?\b/.test(text))
    cues.push('Change the swatch with a keyboard and by touch. Verify the selected name against the visible finish. Show selection without relying on colour.');
  // A comparison slider reveals registered artwork. It has no marked scale.
  const scales = text.replace(/\b(?:before[- /](?:and[- ]|vs[- ])?after[- ](?:image[- ]|photo[- ])?|(?:image[- ]|photo[- ])?(?:comparison|compare)[- ])sliders?\b/g,' ');
  if (/\b(?:dial|ruler|slider|scrubber|seek bar|range (?:control|input)|timer widget)s?\b/.test(scales))
    cues.push('Tap a visible mark near each end and one in the middle. Check the exact downstream value, keyboard steps and a cancelled drag. Offer precise steps on touch when marks crowd. Ignore taps outside the active scale. Avoid a second native thumb mapping. Use the tap action in references/outcome-checks.md.');
  return cues.join(' ');
}

export function scopedPlan(scope, brief, action='build') {
  const display = scope === 'component' && displayComponent(brief);
  const plan = display ? displayPlan : scopedPlans[scope];
  if (!plan) return null;
  const text = requestedText(brief);
  const shared = multipleViews(text) || /\b(?:shared|reusable|across \w+ and \w+)\b/.test(text);
  const options = action === 'options'
    ? 'Compare two or three options on Canvas in the same surrounding layout and state. Vary only the requested part. Build the chosen version in place. '
    : '';
  return {...plan,
    job:options + plan.job,
    check:[plan.check, !display && inputCheck(brief), shared && compare].filter(Boolean).join(' ')
  };
}
