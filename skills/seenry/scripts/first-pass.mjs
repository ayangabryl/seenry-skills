// Choose the decision the screen has to support. Keep these independent of any
// brand, layout, visual style, reference availability or review score. Return
// fixed descriptions only. The caller keeps the original brief private.
import {requestedText, workflowEditor} from './intent.mjs';

const decisions = {
  workflow: [
    'Trace one real input through the condition to its destination. Show what made the difference. Keep the editable value, unit and active route together.',
    'At phone width, follow the same decision in reading order. Keep other outcomes discoverable and the selected sample visible while editing.',
    'Run a sample on each branch. Check just below, at and above a boundary. Reject invalid changes, reload a saved change and restore the previous rule.'
  ],
  breakdown: [
    'Show which records explain the total and which part needs attention. Derive amounts, shares and the visual breakdown from the same records. Label the scope of each figure.',
    'Keep the identity, amount and exception together. Make the breakdown inspectable without hover. Use the same identifying detail in the summary and the open record.',
    'Reconcile parts against the whole. Change one record, check every dependent figure and mark, then undo. Test an empty subset and a zero total separately.'
  ],
  outing: [
    'Show where the trip goes and what the visitor would actually do. Use a route, a view from the activity or a real stop to establish scale. Keep the departure and duration with the next step.',
    'Choose the phone crop around the participant or landmark. Leave the route and departure readable without text over the subject.',
    'Follow a departure through to the itinerary. Check the time, duration and group size wherever they appear.'
  ],
  stay: [
    'Let the visitor judge one actual stay. Pair a specific room or view with its occupancy, location and the terms that distinguish it.',
    'Keep the room identity, dates and full stay cost together when the image narrows.',
    'Change dates or guests where supported. Check that the selected room and total survive the next step.'
  ],
  visit: [
    'Help someone decide which service fits and where to go. Start with a real service, the people or place offering it and a verified way to arrange a visit.',
    'Keep location, hours and the contact route readable before secondary services. Preserve names and qualifications.',
    'Follow the contact or scheduling route. Check that it reaches the right service and location without sending a request.'
  ],
  dining: [
    'Use one real dish, menu or view of the room to explain the occasion. Give people the service hours and a way to see the menu or arrange a visit.',
    'Keep names beside prices, let long dishes wrap and preserve the way back to hours or reservations.',
    'Find a dish, its price and the right service time. Follow the visit route without making a reservation.'
  ],
  timetable: [
    'Make the choice between sessions legible. Keep each time with its activity, place and any capacity or level that affects the choice.',
    'Compare two sessions without horizontal scrolling. Keep the day visible when changing a filter or opening details.',
    'Choose a later session and return. Verify the date, location, availability and previous selection.'
  ],
  print: [
    'Let the actual artwork set the proportions. Show a complete sheet and one detail that reveals ink, texture or scale. Pair the format with its dimensions.',
    'Keep the affected part of the print visible while choosing a size or finish. Label colours in words.',
    'Try a second size or ink where available. Check the preview and the resulting file, quote or order against the same choice.'
  ],
  goods: [
    'Show one actual object in use and a detail that establishes its material or scale. Keep the decision about size, finish or capacity with the object.',
    'Retain the product identity and selected variant when the gallery stacks. Show what changes before the next action.',
    'Check a different variant where available. Compare the image, dimensions, availability and destination.'
  ],
  coffee: [
    'Ground the offer in a real roast, producer or batch. Let the bag, process or beans carry the image. Keep origin and flavour beside the choice of quantity.',
    'Preserve the label and roast identity in the crop. Keep the chosen grind, weight and price together when offered.',
    'Follow one roast to its details or order. Check its name, pack size and price through the next step.'
  ],
  work: [
    'Let a completed project speak first. Pair a specific constraint with an image or artifact that shows the resulting decision. Credit the work.',
    'Select the detail a narrow crop must preserve. Keep its caption and the next project reachable in reading order.',
    'Open a project, find the detail that supports the claim, then return to the same place in the work.'
  ],
  flowers: [
    'Let someone compare arrangements at the same scale. Pair the actual flowers with the size, price and handoff. If only one size is photographed, label it and use verified dimensions or stem counts for the others.',
    'Keep the chosen bouquet, size and pickup or delivery window together. Reserve space for the longest name and the bag total at double text size.',
    'Choose another size and date. Verify the arrangement, fulfillment and total in the bag. Change the size there without losing the date.'
  ],
  allocation: [
    'Show which assignments overlap, the shared resource and the constraint that makes a move possible. Compare the old and proposed time ranges on one scale.',
    'When a timeline narrows, keep the conflicting pair and the candidate slot comparable. Show both intervals and the limiting constraint together, even in a list.',
    'Filter to conflicts and resolve the last match in a fixture. Keep the date and active filters. Explain the empty result, offer Undo and return focus to a surviving control. Verify the restored record.'
  ],
  inventory: [
    'Put the item, SKU, location and available quantity where the stock decision happens. Distinguish on-hand, committed and incoming units when the data supports it.',
    'Keep the item and available quantity visible when columns collapse. Group phone filters in one sheet and edit the count beside the item.',
    'Find a low-stock SKU, change a filter, inspect the location and return. Verify quantities, units and the retained filter on a phone.'
  ],
  meter: [
    'Start from one measured interval. Distinguish a rate from an accumulated total and label the unit, time range and source. Let the readings determine the scale.',
    'Reserve room outside the plot for axis labels. Keep the selected reading visible at both edges and accessible without hover.',
    'Inspect a different interval and reconcile the total with the readings. Distinguish missing data from zero and test recovery.'
  ],
  series: [
    'Choose one change that matters. Show its period, unit and comparison beside the values that explain it. Base the scale on actual observations.',
    'Protect the first and last labels. Let people inspect a value without hovering or covering the trend.',
    'Change the range and check the summary against its underlying values, including an empty interval.'
  ],
  software: [
    'Demonstrate one real operation in the product with its input and resulting state. Use the smallest working excerpt that proves the claim.',
    'Frame the relevant control and its result at reading size instead of shrinking a whole desktop screen.',
    'Follow the example through the primary action. Check that the promised feature and destination agree.'
  ]
};

const screen = /\b(apps?|saas|software|platform|booking engine|management system|apis?|dashboard|developer tools?|coding agents?|design tooling|analytics software|analytics platform)\b/;
const outing = /\b((?:guided|walking|cycling|kayak(?:ing)?|bike|boat|hiking|food|wildlife|whale watching|paddling|snorkeling|diving) (?:trips?|tours?|expeditions?|excursions?|adventures?)|kayak(?:ing)?|paddling|excursions?|safaris?|treks?|tour operators?)\b/;
const utilities = /\b(solar|electricity|photovoltaic|power generation|wind (?:farm|generation|power)|(?:water|gas|power|energy|electric) (?:use|usage|consumption|meter\w*|output|production|generation|monitor\w*)|kwh)\b/;

function subject(t, surface) {
  if (surface === 'dashboard') {
    if (workflowEditor(t) && !/\b(settings|preferences|permissions)\b/.test(t)) return 'workflow';
    if (/\b(settings?|invoices?|permissions?|alerts?|payment methods?|stock (?:prices?|market)|billing|bookings?|sign in|log ?in)\b/.test(t)) return;
    if (/\b(inventory|stock (?:levels?|management|counts?|control)|low stock|warehouse stock|replenishment)\b/.test(t)) return 'inventory';
    if (/\b(berths?|vessels?|docks?|bays?|crews?|shifts?|staff|resources?|rooms?|courts?|vehicles?|machines?|equipment|drivers?|fleets?|desks?|gates?)\b/.test(t) &&
        /\b(schedul\w*|assign\w*|allocat\w*|dispatch\w*|rosters?|overlaps?|double book\w*|conflicts?)\b/.test(t)) return 'allocation';
    if (utilities.test(t)) return 'meter';
    if (/\b(royalt(?:y|ies)|revenue shar(?:e|ing)|(?:cost|revenue|expense|spend|payout|traffic|channel|sales) (?:breakdowns?|splits?|mix|by \w+)|channel contributions?)\b/.test(t)) return 'breakdown';
    if (/\b(time series|trends?|traffic analysis|historical (?:data|readings)|usage (?:chart|trends?)|hourly (?:readings|metrics))\b/.test(t)) return 'series';
    return;
  }
  if (!['landing', 'marketing', 'studio', 'ecommerce'].includes(surface)) return;
  if (/\b(sign ?in|log ?in|checkout|reset password|pricing page|settings page|documentation|editorial|magazine|news site)\b/.test(t)) return;
  if (/\b(?:custom|personalized|personalised|on demand)\b.{0,42}\bprint(?:ing|ed)?\b/.test(t) && !screen.test(t)) return 'print';
  if (screen.test(t)) return surface === 'ecommerce' ? undefined : 'software';
  if (/\b(art prints?|print (?:shop|studio|store)|printmaking|risograph|screen print(?:ing)?|posters?|letterpress|fine art prints?)\b/.test(t)) return 'print';
  if (/\b(coffee (?:beans?|roast\w*|subscription|bags?)|specialty coffee|roaster(?:y|ies))\b/.test(t)) return 'coffee';
  if (/\b(ceramics?|pottery|stoneware|furniture|homeware|jewell?ery|eyewear|tableware)\b/.test(t)) return 'goods';
  if (/\b(florists?|flower shops?|bouquets?|floral arrangements?)\b/.test(t)) return 'flowers';
  if (surface === 'ecommerce' && !/\bcoffee shop\b/.test(t)) return;
  if (/\b(architects?|architecture (?:studio|practice|firm|portfolio)|interior designers?|(?:design|creative|branding) studios?|(?:creative|design|marketing|digital) agenc(?:y|ies)|selected work)\b/.test(t)) return 'work';
  if (outing.test(t)) return 'outing';
  if (/\b(hotels?|guest ?houses?|lodges?|resorts?|cabins?|hostels?|bed and breakfast)\b/.test(t)) return 'stay';
  if (/\b(clinics?|dentists?|physio(?:therapy|therapists?)?|medical practice|primary care|veterinar(?:y|ians?))\b/.test(t)) return 'visit';
  if (/\b(restaurants?|bistrot?s?|cafes?|wine bars?|pizzerias?|dinner menu|coffee shop)\b/.test(t)) return 'dining';
  if (/\b(festivals?|concerts?|conferences?|workshops?|(?:surf(?:ing)?|ski|driving|swim) schools?|(?:surf(?:ing)?|tennis|ski|driving|dance|yoga|pilates|swimming|fitness|music) (?:classes|lessons?|schedule))\b/.test(t)) return 'timetable';
}

// A website needs a reason for its form. These are prompts to examine actual
// source material, never requirements to add an effect or invent a fact.
const material = {
  outing: 'What changes along this particular route that the traveller needs to see?',
  stay: 'Which sightline, ritual or detail of the room clarifies this stay?',
  visit: 'Which uncertainty about arriving can the service or place itself resolve?',
  dining: 'Which detail of service or preparation explains the experience at this table?',
  timetable: 'What rhythm or sequence in the programme helps people choose?',
  print: 'Which change in process or material is visible in the finished piece?',
  flowers: 'What distinguishes these arrangements at arm’s length, and how will the same difference survive in a thumbnail?',
  goods: 'What detail in the making changes how this object feels or fits?',
  coffee: 'Which trace of the producer, roast or package helps distinguish this batch?',
  work: 'What constraint shaped this project, and where can a visitor see the decision in the result?',
  software: 'What changes in the actual work after one use of this product?'
};

export function websiteIdea(surface, kind) {
  if (!['landing', 'studio', 'marketing', 'ecommerce'].includes(surface)) return null;
  const question = Object.hasOwn(material, kind) ? material[kind]
    : 'What could a visitor recognise about this particular offering without the logo?';
  return question + ' Find the answer in the supplied material. Let it shape two linked choices, such as the crop and how the next page reveals a detail. Hide the name. If a competitor could use the page unchanged, rethink the idea. Add motion only if it explains a change.';
}

// Resolve aliases before reading the subject. An explicit task or an approved
// revision always takes precedence at the call site.
export function firstPass(brief, surface = 'landing', journey) {

  const text = requestedText(brief).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const kind = subject(text, surface);
  if (!kind) return null;
  if (journey && journey !== 'marketing' && !(surface === 'dashboard' && journey === 'app')
      && !(journey === 'product' && kind === 'flowers')) return null;
  if ((surface === 'marketing' || journey === 'marketing') && ['goods','coffee','print','flowers'].includes(kind)) {
    return {kind,
      lead:'Show what is distinctive about the work with an actual piece, material or process. Choose a detail that supports the launch promise.',
      phone:'Keep the identifying detail and its scale clear on the phone. Keep the invitation within reach.',
      check:'Follow the invitation. Verify the same work, launch details and next step at the destination.'};
  }
  const [lead, phone, check] = decisions[kind];
  return { kind, lead, phone, check };
}

// Give the builder a falsifiable expectation before choosing a layout. These
// are prompts for a local fixture. Never include the raw brief or emit events.
const paths = {
  landing: {
    layout: 'Try the real focal detail on a short laptop and a narrow phone. Keep a clear route to the next action in both crops. Move copy off a variable image if one crop loses contrast.',
    choice: 'What must someone know before acting? Match the entry promise to the offer. Place the relevant proof, cost or commitment beside a verb that predicts the destination.',
    motion: 'Show the promise and action immediately. If a demo changes, update its result with the input. Keep the action still and skip entrance delays.',
    verify: 'Follow the action with images unavailable. Compare its wording, terms and result with the destination. Correct an error without losing valid fields.',
    measure: 'Test one uncertainty at a time. Compare qualified completions per eligible visitor and cancellations. Clicks alone cannot show a lift.'
  },
  video: {
    layout: 'Let a specific moment from the demonstration shape the opening and the still poster. Keep terms beside the decision. Use an inline or compact review for a short confirmation.',
    choice: 'Can a viewer judge fit without pressing play? Put the written offer, evidence, terms and next step within reach from the start. Never gate them on a timer.',
    motion: 'With real footage, let the viewer start, pause and seek. Keep captions, transcript and controls usable. Without it, use the written route and flag missing media. Follow playback events, stop competing animation and never move the offer on a cue.',
    verify: 'Block playback and use the text route. With media, try captions, seek, pause and resume. Match terms and destination without a wait.',
    measure: 'Compare completed bookings or purchases per eligible visitor with cancellations or refunds. Watch time is diagnostic. Include non-viewers.'
  },
  product: {
    layout: 'Compare variants at the same scale. Identify which option the image shows when it cannot change. Edit a single choice in place. Use a bag panel when there is a collection to review.',
    choice: 'Can the shopper tell what changes? Show the selected option, matching price and availability together on the phone. Keep image controls clear of the subject.',
    motion: 'Update image, total and availability from one selection. Keep targets fixed. A detail zoom may reverse from its current position. Skip travel with keys or reduced motion.',
    verify: 'Use arrow keys to change the option. Keep one visible focus ring on the selected option. Check the total at the destination, then use browser Back and verify the exact trigger, scroll and choice.',
    measure: 'Compare correct completed orders per eligible shopper. Check corrections, returns and cancellations before interpreting a higher order rate.'
  },
  workflow: {
    layout: 'Follow the path from input through the rule to the result at reading size. Anchor connections to their actual controls as text wraps. Give each action a stable label across the path and its editor.',
    choice: 'Which rule put this record here? Show the matching condition and the consequence of editing it. Distinguish a preview from a saved or sent result.',
    motion: 'Update the matching path and outcome together. Interrupt a running preview with a new input. Keep the result legible without motion.',
    verify: 'Change the rule using the keyboard. Check every route and a failed save. Keep the last valid result intact. Recover focus, then reopen the saved version.',
    measure: 'Check whether people can predict the destination of an unseen record and correct an unexpected path.'
  },
  dashboard: {
    layout: 'Keep the comparison visible while acting. Anchor short desktop filters to their trigger after scroll lock. Use one content-sized sheet for grouped phone filters. Reserve a side panel for detail read alongside the work.',
    choice: 'Which exception changes the next decision? Keep the unit, time range, baseline and source with the value. Let people inspect the record and recover the previous view.',
    motion: 'Acknowledge filters immediately. Update related rows and totals together. Ignore stale responses. Keep reading positions stable and skip count-ups and row staggers.',
    verify: 'Reverse a filter before it finishes. Return from detail to the same record and focus. Distinguish loading, no results, zero and failure. Where records can change, remove the last match from the result. Keep active filters, date and a useful focus target when the list empties. Reopen saved views and verify those values.',
    measure: 'Compare correct decisions per attempt, time to a correct answer and recovery errors. Faster wrong answers are a regression.'
  }
};

export function interactionPlan({archetype, journey, kind, settings = false}) {
  if (settings || ['docs','portfolio'].includes(journey)) return null;
  let key;
  if (['dashboard','crm'].includes(archetype)) key = 'dashboard';
  else if (!['landing','marketing','ecommerce','vsl','studio'].includes(archetype)) return null;
  else if (journey === 'campaign') key = 'landing';
  else if (journey === 'vsl' || archetype === 'vsl') key = 'video';
  else if (journey === 'product' || archetype === 'ecommerce') key = 'product';
  else if (journey === 'marketing' || archetype === 'marketing') key = 'landing';
  else if (['goods','coffee','print','flowers'].includes(kind)) key = 'product';
  else if (archetype === 'landing' && !journey) key = 'landing';
  if (!key) return null;
  const path = key === 'dashboard' && kind === 'workflow' ? 'workflow' : key;
  return {kind:key, ...paths[path]};
}

// Shared by local start and the MCP director. Keep these choices upstream of
// layout so a design kit cannot silently add an unnecessary third family.
export const identityPass = 'Preserve brand tokens. For new work, compare two licensed faces separately on real copy, numbers and the smallest label. Start with one family, regular and emphasis. Use tabular figures. Add a face only for a distinct job. Try quieter controls beside the artwork. Pair a restrained selection tint with a shape or label. Check text on every fill.';

// The component study is local. Only fixed guidance crosses the MCP boundary.
// A specific job selects what to inspect, never a layout, hue or illustration.
const studies = {
  dashboard: 'Start with one record, the comparison it contributes to and the action that changes it. Carry an identifying detail into selection and recovery. Align units, exceptions and adjacent controls. Remove the name and check whether this still reads as the right kind of work.',
  workflow: 'Build one editable condition and its two outcomes together. Derive the selected route, connector, labels and preview from the same rule. Check endpoints at each width. Make the active path readable by shape or text as well as color.',
  breakdown: 'Design one contributor, its share of the whole and a changed record together. Make the proportion inspectable and keep identity legible at thumbnail size. Use a stable visual key plus a label. Changing one input must update every affected amount, mark and state.',
  landing: 'Show a specific outcome in the opening. Use a different scale to explain the decision behind it, then carry that evidence to the action. Check the full scroll without the logo. Repeated claims and interchangeable bands need stronger material.',
  software: 'Build a working slice of the product at reading size. Start with an actual input and let a visitor change it. Carry the resulting artifact into the next section as evidence. Recompose that proof for the phone. Connect the demonstration to the setup step.',
  timetable: 'Compare two real sessions where the choice is difficult. Carry a relevant detail of the activity from its introduction to its time, cost and place. Check whether the person can recognise their choice in the confirmation.',
  product: 'Study one real variant at two useful scales. Link the detail that distinguishes it to the precise change in fit, price, proof or availability. Keep the choice recognisable in the next step.',
  video: 'Study the decisive frame, its written equivalent and the next action. Verify the same evidence survives a blocked player, captions and phone controls.'
};

export function componentStudy(interaction, kind) {
  if (!interaction || !Object.hasOwn(studies, interaction.kind)) return null;
  const key = (interaction.kind === 'dashboard' && ['breakdown','workflow'].includes(kind)) ||
    (interaction.kind === 'landing' && ['software', 'timetable'].includes(kind)) ? kind : interaction.kind;
  return {
    content: studies[key],
    craft: 'Before assembly, prototype the 3–5 parts carrying the task. Map essential facts, states and recovery. Make one visual explanation from the actual content. Compare 2× crops to a relevant reference, then inspect real size. Check ink alignment, nested edges, contrast, hit areas, focus and whether accessible names include the visible wording.',
    refine: 'Name up to three visible weaknesses. Patch and retest only those states, up to three focused passes. Stop when the evidence holds. If no reference fits, compare the two arrangements and explain the gap.'
  };
}

// Keep this common build step in the default path, even with no references.
export const firstBuild = 'Before styling, trace one choice through the result and Back. Name what changes and what must survive. Pick a detail from the work to shape both the opening and the next state. Across briefs, compare unbranded silhouettes and marks for accidental reuse. Try the longest label at 320px and double text in the open panel. Shrink grid tracks, stack actions and cap sheet height with internal scrolling. Keep short numbers, times and paired navigation intact. Avoid global break-anywhere rules. Check each photo crop and the loaded type in the delivery format. Reverse movement midway and repeat with keys and reduced motion.';
