// Choose the decision the screen has to support. Keep these independent of any
// brand, layout, visual style, reference availability or review score. Return
// fixed descriptions only. The caller keeps the original brief private.
import {requestedText, workflowEditor} from './intent.mjs';

const decisions = {
  lending: [
    'Keep the request identity, borrowing branch, issue date, due date and actual loan term together. Show the lending rule and whether the request can dispatch.',
    'Reflow a loan into a labelled record. Keep the due date, branch and reason next to review.',
    'Try both allowed due dates, a date just outside either boundary and an empty value. Save, reopen, verify the exact dispatch date and undo the same request.'
  ],
  calibration: [
    'Keep the probe identity, measured reading, reference, editable offset and corrected value together. Derive residual and tolerance from those same values.',
    'Keep units beside values and reflow the queue into labelled records when space is short. Keep the bounds and exact step visible while editing.',
    'Reject empty or out-of-range offsets and invalid increments. Verify corrected reading and tolerance at boundaries, then save, reopen, export and undo the same probe.'
  ],
  captions: [
    'Keep each cue’s clip identity, exact in/out times and text together. Let the marked interval explain which part of the clip is affected.',
    'Keep the two timecodes and cue text together when the workbench narrows. Provide typed times as well as the timeline.',
    'Save two cue lines, try an out time before the in time and a boundary outside the clip, then verify the saved cue and actual export. Return and undo the exact cue.'
  ],
  guide: [
    'Put the reader’s decision and the evidence for it first. Keep an actual time, place, condition or instruction beside the route to its detail.',
    'Keep the relevant facts together at reading size. Put labels outside crowded diagrams and make the next section reachable.',
    'Find a specific answer, change the available choice and verify the matching fact and retained selection. Try the narrow and short landscape views.'
  ],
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
    'Keep time marks proportional. Give short intervals a full-size adjacent action or a labelled list. Keep both conflicting intervals and the limiting constraint comparable.',
    'Test an exact adjacent interval and an overlap. Reject a conflicting new assignment. Resolve the last matching existing conflict where applicable. Keep filters and date, verify saved values in the next view, offer Undo and return focus.'
  ],
  inventory: [
    'Put the item, SKU, location and available quantity where the stock decision happens. Distinguish on-hand, committed and incoming units when the data supports it.',
    'Keep the item and available quantity visible when columns collapse. Group phone filters in one sheet and edit the count beside the item.',
    'Find a low-stock or expiring batch, filter and return. For reservations or transfers, test zero, the available boundary and an invalid excess. Reconcile the saved record and all affected quantities, retain the filter and offer Undo.'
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
  queue: [
    'Show what is waiting, what is being worked on and what is late, with the oldest risk first. Each item says whose it is, how long it has waited and the one thing it needs next.',
    'Show one stage at a time and keep the counts of the others in reach. The item, its deadline and its next step stay on one card.',
    'Move one item forward and back. Check both counts, the order and the late mark. Try an empty stage, one with twenty items and a very long name.'
  ],
  calendar: [
    'Open on today with the current time marked. Let length show as size, so a long visit looks long and a gap looks free. Put the next arrival and any clash where they are seen first.',
    'Show one day as a list with its real gaps. Keep the person, time and place together. Moving between days keeps the filter and the position.',
    'Move one booking to a free gap and then into a clash. Check both days, the totals and what the clash message offers. Undo it and reload.'
  ],
  money: [
    'Answer one question first: what is left, or what changed. Show that figure large with its period, then the few entries that explain it, each with a name people recognise.',
    'Keep the figure, its period and the latest entries on the first screen. Amounts line up on the right with the same decimals.',
    'Move one entry to another category. Check the category, the total and the chart together, then undo. Try a refund, a second currency and a month with nothing in it.'
  ],
  split: [
    'Answer two questions before anything else: what nobody has claimed yet and what each person owes. Items, shares, tax and tip come from one list, and the shares always add up to the bill.',
    'Keep the item, the people on it and its share in one row that a thumb can answer. What is left to claim and your own total stay in view.',
    'Share one item between three people and check who carries the odd cent. Change the tip, remove a person and undo it. Nothing is claimed twice, and anything left over says so.'
  ],
  habit: [
    'Open on today: what is left to do, how long it takes and what it adds to the week. History explains the next step and never scolds.',
    'Put today’s one action under the thumb. A figure read during exercise is large enough to read at arm’s length.',
    'Finish one, undo it, skip one and log yesterday. Check the day, the week and the streak together, also past midnight and after a change of time zone.'
  ],
  journey: [
    'Show what comes next and how long it takes from here. Keep the place, the time and what could go wrong together. Let the map or the line carry the order of things.',
    'The next step is readable at arm’s length while walking. The map stays behind it and one sheet holds the choices.',
    'Miss one connection. Check the new arrival, what changed and what is no longer possible. Try no signal, no location and a long place name.'
  ],
  conversation: [
    'Give the thread most of the room and keep the list narrow. Show who wrote, when, and what still needs an answer. Let a reply carry its result, such as a table, a file or a change that can be undone.',
    'Show the list or the thread, never both. The message field stays above the keyboard and Back returns to the same place in the list.',
    'Send, edit and stop a message. Try a long paste, a failed send and a very long thread. A draft survives switching threads.'
  ],
  media: [
    'Let the artwork or picture set the page. One thing is open or playing, its progress is the strongest control and what comes next is visible.',
    'Keep the current item, its progress and the main control under the thumb. The list stays one swipe away and keeps its place.',
    'Change the item midway and scrub quickly. Check the title, artwork, time and queue together. Try a missing picture and a very long title.'
  ],
  calculator: [
    'Open on a result the visitor can change. Keep the input, its unit and the affected items in one comparison. Show which item crosses a limit and why.',
    'Keep the changed value and its consequence visible together while editing on a phone. Let the rest of the breakdown follow in reading order.',
    'Check the starting result by hand. Try zero, a value on the boundary and an invalid entry. Reset and check the original figures everywhere.'
  ],
  monitor: [
    'Let the visitor inspect one change over time. Show what happened to the thing being tracked and when, with the reading that explains it.',
    'Keep the selected time, value and status together on a phone. Offer a control that works without dragging.',
    'Move across a change of state in both directions. Check the time, reading, explanation and available action together. Show missing readings as unknown.'
  ],
  routes: [
    'Let the shape of the journey set the scale. Show where alternatives diverge and connect one difficult stretch to the distance, time or climb that makes it matter.',
    'Keep the selected stretch in view with its reading. Let a tap or a key step along the path without dragging the map.',
    'Select a different route and inspect its hardest stretch. Check the point, distance and route identity together, then return to the original route.'
  ],
  proofing: [
    'Let people judge neighbouring frames at equal scale. Keep captions quiet, let one image take the full viewing area for inspection and carry its identity back into the set.',
    'Give one frame enough room to judge it. Keep the pick control, position and route back to the set in thumb reach.',
    'Pick two frames, inspect one closely, remove it and return. Verify the remaining file IDs, count and position in the set.'
  ],
  specimen: [
    'Let a line the visitor can edit be the display type. Put the same words at reading size nearby so the effect of a change is visible at two scales.',
    'Wrap a long sample without squeezing the controls. Keep a distinctive letter and the changed value visible above the keyboard.',
    'Type a long name, change a supported setting and check both sizes. Verify the actual font loaded, reset and follow the specimen or licence action.'
  ],
  screenings: [
    'Use the rhythm of a programme. Let people scan times in a steady position while the title, still and running time identify each film. Carry one performance into the ticket choice.',
    'Keep the date and film attached to each time. Reveal details in place or return to the same performance after choosing seats.',
    'Change the date, pick a later show and check the ticket against its film and time. Go back and check the original date and selection.'
  ],
  software: [
    'Demonstrate one real operation with its input and result at reading size. Give the work itself the space it needs. Include the surrounding interface when it helps people act.',
    'Use the product’s own phone layout, or frame the control and its result at reading size. Never shrink a whole desktop screen.',
    'Follow the example through the primary action. Check that the promised feature and destination agree.'
  ]
};

const screen = /\b(apps?|saas|software|platform|booking engine|management system|apis?|dashboard|developer tools?|coding agents?|design tooling|analytics software|analytics platform)\b/;
// The business using a tool can sell something completely different from the tool itself.
// Read what is being offered before looking for a venue or a physical product.
function productTask(t) {
  const offer = t.split(/\b(?:with|featuring|that (?:has|offers))\b/, 1)[0];
  const subject = /\b(?:shop|store|restaurant|cafe|bakery|hotel|clinic|salon|workshop|studio)\b/.test(offer) ? offer : t;
  if (/\b(?:calculators?|estimators?|costing tools?)\b/.test(subject) ||
      /\b(?:invoices?|supplier prices?|ingredient costs?)\b.{0,65}\b(?:margins?|profits?|profitability|food costs?)\b/.test(subject)) return 'calculator';
  if (/\b(?:trackers?|monitoring (?:for|tool|system|app|service)|(?:equipment|temperature|energy|condition|uptime|remote) monitoring)\b/.test(subject)) return 'monitor';
  const logistics = /\b(?:delivery|fleet|freight|dispatch|logistics|courier)\b/.test(subject);
  if (!logistics && (/\b(?:route|trail|hike|hiking|cycle|cycling|walking) (?:planners?|planning|maps?)\b|\b(?:hiking|walking|cycling|trail) routes? (?:app|software|tool)\b/.test(subject) ||
      /\b(?:compare|plan|explore|map)\b.{0,45}\b(?:trails?|hikes?|walks?|bike routes?|cycle routes?)\b/.test(subject))) return 'routes';
  if (/\b(?:photo(?:graphy)?|image|gallery|photographer) (?:proofing|culling|selection)\b|\b(?:proofing|culling) (?:photos?|images?|galleries|for photographers)\b/.test(subject) ||
      (/\b(?:contact sheet|photo gallery|photo shoot)\b/.test(subject) && /\b(?:shortlist|picks?|proofs?|select|cull)\b/.test(subject))) return 'proofing';
  if (screen.test(subject) || /\b(?:pos|point of sale|booking (?:system|service)|reservation system|(?:sales|business|web|product) analytics|analytics for)\b/.test(subject)) return 'software';
  if (/\b(?:tracking|scheduling|invoicing|reporting) tool\b/.test(subject) ||
      /\btool (?:to|that|for)\b.{0,55}\b(?:track|manage|compare|schedule|plan|forecast|analyse|analyze)\w*/.test(subject)) return 'software';
}
const outing = /\b((?:guided|walking|cycling|kayak(?:ing)?|bike|boat|hiking|food|wildlife|whale watching|paddling|snorkeling|diving) (?:trips?|tours?|expeditions?|excursions?|adventures?)|kayak(?:ing)?|paddling|excursions?|safaris?|treks?|tour operators?)\b/;
const utilities = /\b(solar|electricity|photovoltaic|power generation|wind (?:farm|generation|power)|(?:water|gas|power|energy|electric) (?:use|usage|consumption|meter\w*|output|production|generation|monitor\w*)|kwh)\b/;

// The jobs most product screens do, read in the order that settles a mixed request.
const everyday = t => {
  if (/\b(analytics|metrics|kpis?|reporting|statistics|insights|settings?)\b/.test(t)) return;
  if (/\b(calendars?|appointments?|reservations?|rotas?|rosters?|timesheets?|shift planner|(?:table|room|class|court) bookings?|(?:staff|shift|crew) schedules?|agenda)\b/.test(t)) return 'calendar';
  if (/\b(chats?|messages?|messaging|messenger|inbox|(?:e-?)?mail (?:client|app)|conversations?|assistant|copilot)\b/.test(t)) return 'conversation';
  if (/\b(split\w*(?: \w+){0,3} (?:bills?|checks?|cheques?|expenses?|costs?)|(?:bill|expense|cost)[- ]splitt\w*|shared (?:bills?|expenses?|costs?)|group expenses?)\b/.test(t)) return 'split';
  if (/\b(expenses?|budget\w*|spending|(?:personal )?finances?|savings?|net worth|banking|cash ?flow|transactions?|wallets?)\b/.test(t)) return 'money';
  if (/\b(habits?|workouts?|training (?:log|plan|diary)|fitness|running (?:app|log|tracker)|sleep (?:app|tracker|log)|meditation|streaks?)\b/.test(t)) return 'habit';
  if (/\b(transit|(?:bus|train|tram|ferry) (?:times?|app|tracker)|(?:journey|trip|route) planner|itinerar(?:y|ies)|ride[- ]?(?:shar\w*|hailing)|taxi app|flight tracker|track\w* (?:a |my |your |the )?(?:parcels?|packages?|flights?|buses|trains?))\b/.test(t)) return 'journey';
  if (/\b(music|podcasts?|audio ?books?|songs?|playlists?|(?:video|media) player|photo (?:library|gallery|app)|radio)\b/.test(t)) return 'media';
  if (/\b(jobs?|work orders?|tickets?|kanban|tasks?|to[- ]?dos?|orders?|requests?|repairs?|queue|triage|picking|dispatch|maintenance|submissions?|approvals?|issues?|backlog|deliver(?:y|ies)|shipments?|claims?|cases?)\b/.test(t)) return 'queue';
};

function subject(t, surface) {
  if (surface === 'dashboard') {
    if (/\bseed library tray planning\b/.test(t) && /\b(?:planting layout review|seed lot quantities|individual cells)\b/.test(t)) return 'workflow';
    if (/\bcanal lock water budgeting\b/.test(t) && /\b(?:lockage review|whole cubic metres|reservoir capacity)\b/.test(t)) return 'workflow';
    if (/\bstreet tree watering allocation\b/.test(t) && /\b(?:tank load review|whole litre allocations|priority tree beds)\b/.test(t)) return 'workflow';
    if (/\bpacking handoff\b/.test(t) && /\b(?:foam clearance|inner case dimensions)\b/.test(t)) return 'workflow';
    if (/\bcut list handoff\b/.test(t) && /\b(?:saw kerfs|mitred side cut lengths)\b/.test(t)) return 'workflow';
    if (/\bmetal sort inventory reconciliation\b/.test(t) && /\b(?:case sensitive line|repeated sort identities|letterpress)\b/.test(t)) return 'workflow';
    if (/\b(?:paint batch review|coverage reconciliation)\b/.test(t) && /\b(?:250 ml cans|panel width and height|coverage model)\b/.test(t)) return 'workflow';
    if (/\bspoke inventory reconciliation\b/.test(t) && /\b(?:combined stock|alternating rim marks|32 hole wheel)\b/.test(t)) return 'workflow';
    if (/\bseal reconciliation\b/.test(t) && /\b(?:alternating weight check digit|seven digit seal)\b/.test(t)) return 'workflow';
    if (/\b(?:bookbinding imposition|signature imposition|folio reconciliation)\b/.test(t) && /\b(?:complementary page pair|two sided print|unique folio)\b/.test(t)) return 'workflow';
    if (/\bbooking interval review\b/.test(t) && /\b(?:half open interval|adjacent non overlapping)\b/.test(t)) return 'workflow';
    if (/\bresistance reconciliation\b/.test(t) && /\b(?:series parallel equivalent resistance|current limit)\b/.test(t)) return 'workflow';
    if (/\btwo side bevel review\b/.test(t) && /\b(?:included angle rule|edge directions)\b/.test(t)) return 'workflow';
    if (/\bingredient substitution review\b/.test(t) && /\b(?:declared allergen matrix|allergen identities)\b/.test(t)) return 'workflow';
    if (/\bdilution review\b/.test(t) && /\b(?:fixed total|rational factor|proportional fill)\b/.test(t)) return 'workflow';
    if (/\bseam allowance review\b/.test(t) && /\b(?:uniform seam allowance|cut bounds)\b/.test(t)) return 'workflow';
    if (/\bgermination count review\b/.test(t) && /\b(?:fixed denominator|seed[- ]cell identities)\b/.test(t)) return 'workflow';
    if (/\baccessory compatibility review\b/.test(t) && /\b(?:finite inventory|compatible cable)\b/.test(t)) return 'workflow';
    if (/\bregistration offset\b/.test(t) && /\b(?:screenprinting|registration marks|alignment tolerance)\b/.test(t)) return 'workflow';
    if (/\bdmx address\b/.test(t) && /\b(?:universe bounds|overlap rules|occupied channels)\b/.test(t)) return 'workflow';
    if (/\bnumeric braille code\b/.test(t) && /\b(?:digit legend|dot identities)\b/.test(t)) return 'workflow';
    if (/\bassembly dependencies\b/.test(t) && /\b(?:dependency sequence|required parts)\b/.test(t)) return 'workflow';
    if (/\b(?:graduated bar arrangement|engraved bar id)\b/.test(t) && /\b(?:pitch|order)\b/.test(t)) return 'workflow';
    if (/\b(?:mosaic|tile set)\b/.test(t) && /\b(?:stock reserve|reserve rule)\b/.test(t)) return 'workflow';
    if (/\b(?:vehicle width|side[- ]clearance)\b/.test(t) && /\b(?:dispatch|clearance review)\b/.test(t)) return 'workflow';
    if (/\bcrop\b/.test(t) && /\b(?:aspect[- ]ratio|pixel bounds)\b/.test(t)) return 'workflow';
    if (/\b(?:wall[- ]length|wall spacing)\b/.test(t) && /\b(?:gap|placement|artwork)\b/.test(t)) return 'workflow';
    if (/\b(?:language exchange|reciprocal[- ]language)\b/.test(t) && /\b(?:pairing|compatible|reciprocal)\b/.test(t)) return 'workflow';
    if (/\baccession\b/.test(t) && /\b(?:unique identifier|duplicate validation)\b/.test(t)) return 'workflow';
    if (/\b(?:glossary|terminology)\b/.test(t) && /\b(?:localized equivalents?|terminology rule|translation glossary)\b/.test(t)) return 'workflow';
    if (/\b(?:rights clearance|licen[cs]e clearance)\b/.test(t) && /\b(?:grant|usage|publication)\b/.test(t)) return 'workflow';
    if (/\bmulti[- ]?route\b/.test(t) && /\b(?:reorder\w*|ordered)\b/.test(t) && /\b(?:timecodes?|fixed (?:programme |program )?duration|contiguous)\b/.test(t) &&
        /\b(?:review|edit)\b/.test(t) && /\bhandoff\b/.test(t)) return 'workflow';
    if (/\bmulti[- ]?route\b/.test(t) && /\b(?:page|record|scan) coverage\b/.test(t) && /\b(?:missing|duplicates?)\b/.test(t) &&
        /\b(?:assign\w*|replace|correct)\b/.test(t) && /\bhandoff\b/.test(t)) return 'workflow';
    if (/\bcumulative (?:temperature )?exposure\b/.test(t) && /\b(?:timestamp\w*|adjacent intervals?)\b/.test(t) &&
        /\b(?:threshold|minutes|temperature)\b/.test(t) && /\bhandoff\b/.test(t)) return 'workflow';
    if (/\bmass reconciliation\b/.test(t) && /\b(?:contaminat\w*|quarantine)\b/.test(t) &&
        /\b(?:parcel|stream|mass conservation)\b/.test(t) && /\bhandoff\b/.test(t)) return 'workflow';
    if (/\bmulti[- ]?route\b/.test(t) && /\b(?:connectivity|reachability)\b/.test(t) && /\b(?:protected|rule|constraint)\b/.test(t) &&
        /\b(?:toggle|isolat\w*|assign\w*|connect\w*)\b/.test(t) && /\bhandoff\b/.test(t)) return 'workflow';
    if (workflowEditor(t) && !/\b(settings|preferences|permissions)\b/.test(t)) return 'workflow';
    if (/\b(?:workbenches?|benches?|resources?|equipment|machines?)\b/.test(t) && /\b(?:booking|reservation)s?\b/.test(t)
        && /\b(?:conflict|overlap|time interval)s?\b/.test(t)) return 'allocation';
    if (/\b(settings?|invoices?|permissions?|alerts?|payment methods?|stock (?:prices?|market)|billing|(?<!table |room |class |court )bookings?|sign in|log ?in)\b/.test(t)) return;
    if (/\b(?:interlibrary|inter library)\b/.test(t) && /\b(?:loan|lending|dispatch)\b/.test(t) && /\b(?:due date|lending rule|loan term)\b/.test(t)) return 'lending';
    if (/\b(?:calibrat\w*)\b/.test(t) && /\b(?:sensors?|probes?)\b/.test(t) && /\b(?:offset|reference|corrected)\b/.test(t)) return 'calibration';
    if (/\b(?:captions?|subtitles?)\b/.test(t) && /\b(?:cue|cues|timecod(?:e|ed|es)|timing|transcript|delivery)\b/.test(t)) return 'captions';
    if (/\b(inventory|stock (?:levels?|management|counts?|control)|low stock|warehouse stock|replenishment)\b/.test(t)) return 'inventory';
    if (/\b(berths?|vessels?|docks?|bays?|crews?|shifts?|staff|resources?|rooms?|courts?|vehicles?|machines?|equipment|drivers?|fleets?|desks?|gates?)\b/.test(t) &&
        /\b(schedul\w*|assign\w*|allocat\w*|dispatch\w*|rosters?|overlaps?|double book\w*|conflicts?)\b/.test(t)) return 'allocation';
    if (utilities.test(t)) return 'meter';
    if (/\b(royalt(?:y|ies)|revenue shar(?:e|ing)|(?:cost|revenue|expense|spend|payout|traffic|channel|sales) (?:breakdowns?|splits?|mix|by \w+)|channel contributions?)\b/.test(t)) return 'breakdown';
    if (/\b(time series|trends?|traffic analysis|historical (?:data|readings)|usage (?:chart|trends?)|hourly (?:readings|metrics))\b/.test(t)) return 'series';
    if (/\bmulti[- ]?route\b/.test(t) && /\bfilter\b/.test(t) && /\b(?:rule|constraint|eligibility|thresholds?)\b/.test(t) &&
        /\bhandoff\b/.test(t) && /\b(?:select|choose|assign|edit|adjust|set|correct|enter|measure|record)\b/.test(t)) return 'workflow';
    return everyday(t);
  }
  if (surface === 'mobile-app') return /\b(settings?|permissions?|sign in|log ?in|onboarding|paywall|checkout)\b/.test(t) ? undefined : everyday(t);
  if (!['landing', 'marketing', 'studio', 'ecommerce'].includes(surface)) return;
  if (surface !== 'ecommerce' && /\bcontent led\b/.test(t) && /\bwildlife tracking field guide\b/.test(t) &&
      /\b(?:toe counts|pad identities|track plates)\b/.test(t)) return 'guide';
  if (surface !== 'ecommerce' && /\bcontent led\b/.test(t) && /\bmineral thin section atlas\b/.test(t) &&
      /\b(?:crossed polarizers|cleavage|twin band)\b/.test(t)) return 'guide';
  if (surface !== 'ecommerce' && /\bhalftone field guide\b/.test(t) && /\b(?:dot screen plates|pitch)\b/.test(t)) return 'guide';
  if (surface !== 'ecommerce' && /\bwing shape field guide\b/.test(t) && /\b(?:diagram span|aspect ratio)\b/.test(t)) return 'guide';
  if (surface !== 'ecommerce' && /\bfolded pamphlet\b/.test(t) && /\b(?:gathering diagrams|safe handling)\b/.test(t)) return 'guide';
  if (surface !== 'ecommerce' && /\bletterform field guide\b/.test(t) && /\b(?:baseline|x[- ]height)\b/.test(t)) return 'guide';
  const requested = t.split(/\b(?:for|with|about|using|featuring)\b/, 1)[0];
  if (surface !== 'ecommerce' && /\bcontent led\b/.test(requested) && /\bguide\b/.test(requested) &&
      /\b(?:specimens?|material samples?|comparative samples?)\b/.test(t) && /\b(?:comparison|selector)\b/.test(t) &&
      !/\b(?:sales|landing page|marketing|campaign|signup|download|ebook)\b/.test(requested)) return 'guide';
  if (/\b(sign ?in|log ?in|checkout|reset password|pricing page|settings page|documentation|editorial|magazine|news site)\b/.test(t)) return;
  if (surface !== 'ecommerce' && /\bcontent led\b/.test(requested) && /\b(?:lesson|teaching page|explanation|field notes)\b/.test(requested)
      && /\bannotated\b/.test(t) && /\b(?:diagrams?|specimens?|drawings?)\b/.test(t) && /\b(?:selector|comparison)\b/.test(t)
      && !/\b(?:sales|landing page|marketing|campaign|signup)\b/.test(requested)) return 'guide';
  if (surface !== 'ecommerce' && /\bcontent led\b/.test(requested) && /\b(?:programme|program|bulletin|schedule|notice|transcript|information|checklist)s?\b/.test(t)
      && !/\b(?:sales|landing page|marketing|campaign|signup)\b/.test(requested)) return 'guide';
  if (surface !== 'ecommerce' && /\b(?:content led|field|visitor|access|trail|walking|museum|exhibition)\b.{0,70}\bguide\b/.test(requested)
      && !/\b(?:download|sales|landing page|marketing|campaign|signup|ebook)\b/.test(requested)) return 'guide';
  if (surface !== 'ecommerce' && /\b(?:railway|railroad|train|ferry|bus|transit|tram)\b/.test(t)
      && /\b(?:(?:trip|journey|route) (?:planner|finder|search)|departures?|timetables?|train times)\b/.test(t)
      && !/\b(?:museum|photography|portfolio|model railway|merchandise)\b/.test(t)) return 'journey';
  const task = productTask(t);
  if (task && surface !== 'ecommerce') return task;
  if (surface === 'ecommerce' && screen.test(t)) return;
  const offer = t.split(/\b(?:with|using|featuring|styled in)\b/, 1)[0];
  if (/\b(?:type (?:shop|foundr(?:y|ies)|specimens?)|font (?:shop|store|specimens?|tester)|typeface (?:shop|specimens?|tester)|variable (?:fonts?|typefaces?))\b/.test(offer)) return 'specimen';
  if (/\b(?:(?:independent|repertory|arthouse) cinema|cinema (?:programme?|listings?|tickets?|showtimes?|screenings?|schedule|website)|(?:film|movie) (?:screenings?|showtimes?|listings?)|movie theat(?:er|re))\b/.test(offer)) return 'screenings';
  if (/\b(?:custom|personalized|personalised|on demand)\b.{0,42}\bprint(?:ing|ed)?\b/.test(t)) return 'print';
  if (surface !== 'ecommerce' && /\bworkshops?\b/.test(t) && /\b(?:teaches|classes|lessons?|weekends?|schedules?|timetable|every|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b/.test(t)
      && !/\b(?:repair|mechanic) workshops?\b/.test(t)) return 'timetable';
  if (/\b(art prints?|print (?:shop|studio|store)|printmaking|risograph|screen print(?:ing)?|posters?|letterpress|fine art prints?)\b/.test(t)) return 'print';
  if (/\b(coffee (?:beans?|roast\w*|subscription|bags?)|specialty coffee|roaster(?:y|ies))\b/.test(t)) return 'coffee';
  if (/\b(ceramics?|pottery|stoneware|furniture|homeware|jewell?ery|eyewear|tableware)\b/.test(t)) return 'goods';
  if (/\b(florists?|flower shops?|bouquets?|floral arrangements?)\b/.test(t)) return 'flowers';
  if (surface === 'ecommerce' && !/\bcoffee shop\b/.test(t)) return;
  if (/\b(architects?|architecture (?:studio|practice|firm|portfolio)|interior designers?|(?:design|creative|branding) studios?|(?:creative|design|marketing|digital) agenc(?:y|ies)|selected work)\b/.test(t)) return 'work';
  if (outing.test(t)) return 'outing';
  if (/\b(hotels?|guest ?houses?|lodges?|resorts?|cabins?|hostels?|bed and breakfast)\b/.test(t)) return 'stay';
  if (/\b(clinics?|dentists?|physio(?:therapy|therapists?)?|medical practice|primary care|vets?|veterinar(?:y|ians?)|(?:bike|bicycle|car|auto|phone|shoe|watch|boat|repair) (?:repairs?|workshops?|garages?|mechanics?)|repair (?:shop|service)s?|barbers?(?: ?shops?)?|(?:hair|nail|beauty) salons?|hairdressers?|tailors?|opticians?|locksmiths?|plumbers?|electricians?|law firms?|lawyers?|solicitors?|notar(?:y|ies)|accountants?)\b/.test(t)) return 'visit';
  if (/\b(restaurants?|bistrot?s?|cafes?|wine bars?|cocktail bars?|pubs?|pizzerias?|(?:ramen|sushi|noodle|oyster) bars?|baker(?:y|ies)|patisseries?|delis?|tea ?rooms?|food trucks?|dinner menu|coffee shop)\b/.test(t)) return 'dining';
  if (/\b(festivals?|concerts?|conferences?|workshops?|(?:surf(?:ing)?|ski|driving|swim) schools?|(?:surf(?:ing)?|tennis|ski|driving|dance|yoga|pilates|swimming|fitness|music) (?:classes|lessons?|schedule))\b/.test(t)) return 'timetable';
}

// A website needs a reason for its form. These are prompts to examine actual
// source material, never requirements to add an effect or invent a fact.
const material = {
  guide: 'Which actual detail changes what the reader can do? Try beginning with that answer, then use a mapped relationship, specimen or annotated sequence to explain it.',
  routes: 'Where does the route change enough to affect the choice? Try following the path into that detail, then try starting at the obstacle and revealing the whole journey.',
  proofing: 'Which difference decides the pick? Compare scanning a run of images with starting from a close pair and pulling back to the set.',
  specimen: 'Which letter or pair best reveals the cut? Compare one editable word with a passage showing the same cut at two sizes.',
  screenings: 'Does the visitor know the film or the time first? Compare a schedule that opens into a still with a still that reveals its available performances.',
  outing: 'What changes along this particular route that the traveller needs to see?',
  stay: 'Which sightline, ritual or detail of the room clarifies this stay?',
  visit: 'Which uncertainty about arriving can the service or place itself resolve?',
  dining: 'Which detail of service or preparation explains the experience at this table?',
  journey: 'What connects the places riders recognise and the departures they can take? Try using the landscape or line itself to explain the stops.',
  timetable: 'What rhythm or sequence in the programme helps people choose?',
  print: 'Which change in process or material is visible in the finished piece?',
  flowers: 'What distinguishes these arrangements at arm’s length, and how will the same difference survive in a thumbnail?',
  goods: 'What detail in the making changes how this object feels or fits?',
  coffee: 'Which trace of the producer, roast or package helps distinguish this batch?',
  work: 'What constraint shaped this project, and where can a visitor see the decision in the result?',
  calculator: 'Which real input changes the decision? Try editing the figure inside the working document, then try a large result that opens into its contributing amounts.',
  monitor: 'Which visible detail changes with the reading? Compare following an interval across the page with inspecting the subject at the instant something changed.',
  software: 'What changes in the actual work? Try opening inside that work, then try starting with the finished output and tracing it back to one editable input.'
};

export function websiteIdea(surface, kind) {
  if (!['landing', 'studio', 'marketing', 'ecommerce'].includes(surface)) return null;
  const question = Object.hasOwn(material, kind) ? material[kind]
    : 'What could a visitor recognise about this particular offering without the logo?';
  return question + ' Use real material. Vary what fills the frame and how it leads to the next decision. If a competitor could use both unchanged, rethink the sequence.';
}

// The one change a person causes and can follow with their eyes. Each entry is
// fixed: the pattern in references/moments.md, what moves, the next step to
// offer in the same place and the base moves that do it. Never a layout.
const moments = {
  lending: ['One identity everywhere', 'Changing a due date updates its exact calendar loan term. Invalid dates leave the saved loan intact.', 'Carry the same request and valid date into dispatch and allow undo.', 'swap, count'],
  calibration: ['Change spreads from the touch', 'A valid offset updates the corrected reading, residual and tolerance together. Invalid input preserves the saved probe.', 'Carry the exact saved probe into export and restore the previous offset when needed.', 'swap, count'],
  captions: ['Change spreads from the touch', 'Editing a time or cue line changes the corresponding interval and preview together. Invalid times leave the saved cue intact.', 'Carry the same cue into delivery review with a way to restore its previous values.', 'swap, count'],
  guide: ['One identity everywhere', 'Selecting a place, time or condition changes its linked information and corresponding mark together.', 'Keep the selected answer available while reading the next relevant section.', 'swap'],
  routes: ['The number follows the hand', 'Moving through the journey highlights the same point on the route and in the readings.', 'Offer to compare the other way through or keep this route.', 'chart, swap'],
  proofing: ['The object travels', 'Picking a frame puts that same image in the selection. Removing it restores its place in the set.', 'Let the person inspect just their picks and return to the last frame.', 'travel, reflow'],
  specimen: ['The number follows the hand', 'Adjusting the type changes the same letters in the display and reading sample together.', 'Let the visitor restore the original cut or keep this setting.', 'count, swap'],
  screenings: ['The button opens into its next step', 'Choosing a time reveals that performance and its available seats. Each choice changes the ticket total.', 'Show the date, film and seats together with a way to change them.', 'unfold, count'],
  workflow: ['The object travels', 'Changing the rule sends the sample record down the other path. It leaves its old outcome, the path it takes becomes the strong one and both counts follow.', 'Offer to run the rule on the last ten real records.', 'travel, swap, count'],
  breakdown: ['Change spreads from the touch', 'Changing one share moves that part of the whole first, then its neighbours, then every amount that depends on it. The parts still add up.', 'Offer to keep it for this period or for all later ones.', 'radiate, count'],
  allocation: ['The object travels', 'Moving a booking carries the block itself to the free slot. The clash it leaves behind clears, both rows and the totals follow, and Undo sends it back the same way.', 'Ask the second question in the same spot: who needs to know?', 'drag, travel, reflow, unfold'],
  inventory: ['The object travels', 'Moving stock empties one shelf and fills the other. Both levels, the total and the reorder flag follow the amount that moved.', 'Offer the order or the transfer note on the same row.', 'travel, count, toast'],
  meter: ['The number follows the hand', 'Dragging across the readings selects a stretch of time. Usage, cost and the comparison follow while the hand still moves.', 'Offer to compare that stretch or set an alert there.', 'chart, count, swap'],
  series: ['The number follows the hand', 'Moving along the line changes the value, the comparison and the records behind that point. A new range moves the same line into its new shape.', 'Offer to pin the point and write down why it happened.', 'chart, swap'],
  queue: ['The object travels', 'Moving a job carries its card to the next stage. The gap it leaves closes, both counts follow and whoever takes it shows up on the card.', 'Offer the next waiting job, or a message to its owner, in the same spot.', 'drag, travel, reflow, count'],
  calendar: ['The object travels', 'Moving a booking carries the block itself to the free gap. Its length stays, the clash clears and both days follow.', 'Ask who needs to know, right where it landed.', 'drag, travel, reflow, unfold'],
  money: ['Change spreads from the touch', 'Moving an entry to another category shrinks one part and grows the other, then what is left follows.', 'Offer to do the same for this shop from now on.', 'travel, count, chart'],
  split: ['Change spreads from the touch', 'Tapping a dish puts the person on it. It splits into equal shares, every total follows and what is left to claim shrinks toward nothing.', 'When nothing is left, the same spot offers to send everyone their share.', 'travel, radiate, count, unfold'],
  habit: ['The object travels', 'Finishing today’s item drops it into its place in the week. The week fills by that much and the next item moves up under the thumb.', 'Offer Undo and the next one in the same spot.', 'hold, travel, reflow, count'],
  journey: ['The number follows the hand', 'Dragging along the route moves the time, the place and the next step together, and the arrival follows.', 'Offer to leave now, or to be told when to go, in the same spot.', 'swap, count, radiate'],
  conversation: ['The button opens into its next step', 'A suggested step in the reply opens in place, can be changed there and leaves its result in the thread.', 'Offer the next likely step beside that result.', 'unfold, swap, toast'],
  media: ['The page is the stage', 'Choosing another item carries its cover into the player, and the page takes its colour from it.', 'Offer to keep it or queue it where the cover landed.', 'morph, travel, swap'],
  'mobile-app': ['The object travels', 'The thing the person opened the app for is done with one thumb. It leaves its place, lands in what they have so far and the next one moves up.', 'Offer Undo and the likely next step in the tray at the bottom.', 'hold, travel, reflow, count'],
  dashboard: ['The object travels', 'Dealing with the item that needs a person sends it to the place it now belongs. The queue closes the gap and the total follows.', 'Show the result, the next item and Undo in one place.', 'hold, travel, reflow, count'],
  crm: ['The object travels', 'Moving a deal carries its card to the next stage. Both totals change and its next step opens on the card.', 'Offer to write the follow-up or set the date right there.', 'drag, travel, count, unfold'],
  outing: ['The page is the stage', 'Choosing a departure moves along the drawn route. The stop, the conditions and the time back change together.', 'Offer the places left and what to bring for that departure.', 'radiate, swap'],
  stay: ['The page is the stage', 'Choosing a room or dates changes the view itself: the picture, what the window looks out on and the price of the whole stay.', 'Offer to hold it and say what that costs.', 'swap, count'],
  visit: ['The choice becomes the control', 'Choosing a reason folds the list into one line that already says who, where and when.', 'Offer the two nearest times in that line.', 'data-pick, data-unfold, swap'],
  dining: ['The object travels', 'Choosing a time and a party size seats the party on a plan of the real room, and the sentence above it now says where and when.', 'Offer the menu for that evening or a note for the kitchen.', 'travel, swap'],
  timetable: ['The object travels', 'Choosing a session carries it from the programme into the visitor’s own day. A clash shows before it lands.', 'Offer the nearest session that fits.', 'drag, travel, reflow'],
  print: ['The number follows the hand', 'Changing the size grows the sheet at true scale beside something people know the size of. The price follows.', 'Offer a second ink or a frame on the same sheet.', 'count, swap'],
  flowers: ['The number follows the hand', 'Choosing a size adds stems to the same arrangement at the same scale. The price follows.', 'Offer the delivery window and a card.', 'radiate, count'],
  goods: ['One identity everywhere', 'Changing the finish or size changes the object itself, and adding it carries that exact one into the bag.', 'Offer the piece that belongs with it inside the bag.', 'swap, travel, count'],
  coffee: ['One identity everywhere', 'Choosing a weight and grind rewrites the label on the bag, and adding it carries that bag to the order.', 'Offer how often it should come.', 'swap, travel'],
  work: ['The page is the stage', 'Opening a project grows its picture from the index into the page. Closing it returns the picture to the same place.', 'Offer the next project that answers the same constraint.', 'morph'],
  calculator: ['Change spreads from the touch', 'Changing one input updates the affected entries and the result together. Keep the original value available for comparison.', 'Let the visitor keep the change or restore the original without retyping.', 'count, swap'],
  monitor: ['The number follows the hand', 'Moving through time changes the subject, the reading and the next available action together. Stop at the instant the state changes.', 'Explain the change there and let the visitor move back one step.', 'chart, swap'],
  software: ['The object travels', 'The visitor does the product’s main job once, inside the real interface on the page. What they changed is still changed further down.', 'Carry what they made into sign-up, so they continue instead of starting over.', 'the product in a .frame, travel, count'],
  landing: ['The number follows the hand', 'The visitor tries one real part of the offer and sees what it would mean for them.', 'Put the next step where the result appears.', 'swap, count'],
  video: ['Change spreads from the touch', 'Choosing a chapter moves the poster, the transcript and the written offer to the same point, with or without sound.', 'Keep the next step beside whatever they are reading.', 'swap'],
  pricing: ['The number follows the hand', 'Dragging real usage changes the total on every plan, and the plan that fits best comes forward.', 'Say what happens at the next step up.', 'count, swap'],
  docs: ['Change spreads from the touch', 'Running the example shows its real reply, and every later step fills in the value it returned.', 'Offer the next request with that value already in it.', 'swap']
};
const momentAlias = {ecommerce:'goods', vsl:'video', studio:'work', marketing:'landing'};

export function momentPlan({archetype, kind, settings = false}) {
  if (settings) return null;
  const key = Object.hasOwn(moments, kind) ? kind : momentAlias[archetype] || archetype;
  if (!Object.hasOwn(moments, key)) return null;
  const [pattern, change, next, moves] = moments[key];
  return {pattern, change, next, moves};
}

// Finished ordinary parts for a project that has none. The answers to the open
// settings belong to the product, so they stay blanks here.
export function basePlan(archetype) {
  const mode = archetype === 'mobile-app' ? 'phone' : ['dashboard','crm','docs'].includes(archetype) ? 'app' : 'site';
  return `node scripts/base.mjs --out base --mode ${mode} --theme <dark, light or both> --accent "<colour from the product>" --tone <…> --radius <…> --surface <…> --density <…>`;
}

// Resolve aliases before reading the subject. An explicit task or an approved
// revision always takes precedence at the call site.
export function firstPass(brief, surface = 'landing', journey) {

  const text = requestedText(brief).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const kind = subject(text, surface);
  if (!kind) return null;
  if (journey && journey !== 'marketing' && !(surface === 'dashboard' && journey === 'app')
      && !(journey === 'product' && ['flowers','specimen'].includes(kind))
      && !(journey === 'docs' && kind === 'guide')) return null;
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
  lending: {
    layout: 'Place each book, request identifier, borrowing branch and due date in a readable catalogue row. Keep issue date, rule and calculated term together in review.',
    choice: 'Can this request be dispatched? Show readiness and the actual lending limits, and distinguish a pending date from the saved date.',
    motion: 'Preserve the selected loan and filter while a new date updates the term. Retain useful focus after returning.',
    verify: 'Check calendar dates at both bounds, outside either bound and empty input. Reopen the same saved request, verify the dispatch date and undo.',
    measure: 'Reconcile issue date, due date, loan term and actual dispatch data.'
  },
  calibration: {
    layout: 'Keep readings, reference and offset together. Mark the residual against its actual tolerance on a labelled scale; show values beyond the scale.',
    choice: 'Which probe needs calibration? Show the measured residual and tolerance, and mark the pending offset separately from the saved record.',
    motion: 'Derive preview, tolerance and counts from current inputs. Preserve the selected probe and cancel stale queue results.',
    verify: 'Try invalid increments, empty input and both bounds. Save an offset, verify exact corrected value and focus, navigate to export, reopen and undo.',
    measure: 'Reconcile the actual exported offset, corrected value and residual against the reference and queue.'
  },
  captions: {
    layout: 'Keep the selected clip, timecodes and preview close. Use a timeline with an actual time scale; align text to its cue, and leave room for the longest line.',
    choice: 'Which cue needs repair before delivery? Show the exact failed condition, times and text, and distinguish the pending edit from the saved cue.',
    motion: 'A changed input updates the preview and the active interval together. Cancel stale completion and keep neighboring cues stable.',
    verify: 'Try an inverted interval, boundary times, rapid selection and an unavailable local preview source. Reopen the exact saved cue, check both lines at delivery and undo.',
    measure: 'Compare valid exported cues and recovery from invalid intervals, not click counts.'
  },
  guide: {
    layout: 'Give the answer priority over the masthead. Keep comparative facts and the relevant illustration adjacent; use space for annotations.',
    choice: 'What does a reader need to know before proceeding? Use the actual source, limits and current condition.',
    motion: 'Update only the detail that the reader changes. Preserve reading position and the selected mark.',
    verify: 'Find the answer without the illustration; change a selection and check associated facts, focus, reload and the next section.',
    measure: 'Check correct answers and retained context, including missing sources.'
  },
  landing: {
    layout: 'Try the real focal detail on a short laptop and a narrow phone. Keep a clear route to the next action in both crops. Move copy off a variable image if one crop loses contrast.',
    choice: 'What must someone know before acting? Match the entry promise to the offer. Place the relevant proof, cost or commitment beside a verb that predicts the destination.',
    motion: 'Show the promise and action immediately. Let the demonstration be what moves, and update its result with the input. Keep the action still and skip entrance delays.',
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
    motion: 'Update image, total and availability from one selection. Keep targets fixed. The chosen item may travel to the bag. A detail zoom may reverse from its current position. Skip travel with keys or reduced motion.',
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
    motion: 'Answer filters at once and update related rows and totals together. Ignore stale responses and keep reading positions stable. Save travel for the change that matters. Skip row staggers and numbers that count up on load.',
    verify: 'Reverse a filter before it finishes. Return from detail to the same record and focus. Distinguish loading, no results, zero and failure. Where records can change, remove the last match from the result. Keep active filters, date and a useful focus target when the list empties. Reopen saved views and verify those values.',
    measure: 'Compare correct decisions per attempt, time to a correct answer and recovery errors. Faster wrong answers are a regression.'
  }
};

export function interactionPlan({archetype, journey, kind, settings = false}) {
  if (settings || journey === 'portfolio' || (journey === 'docs' && kind !== 'guide')) return null;
  let key;
  if (kind === 'guide') key = 'guide';
  else if (['dashboard','crm'].includes(archetype)) key = 'dashboard';
  else if (!['landing','marketing','ecommerce','vsl','studio'].includes(archetype)) return null;
  else if (journey === 'campaign') key = 'landing';
  else if (journey === 'vsl' || archetype === 'vsl') key = 'video';
  else if (journey === 'product' || archetype === 'ecommerce') key = 'product';
  else if (journey === 'marketing' || archetype === 'marketing') key = 'landing';
  else if (['goods','coffee','print','flowers'].includes(kind)) key = 'product';
  else if (archetype === 'landing' && !journey) key = 'landing';
  if (!key) return null;
  const path = key === 'dashboard' && ['workflow','captions','calibration','lending'].includes(kind) ? kind : key;
  return {kind:key, ...paths[path]};
}

// Shared by local start and the MCP director. Keep these choices upstream of
// layout so a design kit cannot silently add an unnecessary third family.
export const identityPass = 'Preserve brand tokens and marks. Start with one family, regular and emphasis, a short scale and tabular figures. Compare two faces on real labels. For a new name, tune the lettering alone. Drop a symbol that could fit any competitor. Proof small in one colour. Try quieter controls and a neutral ground beside the artwork. Distinguish selection without colour. Check text on every fill.';

// The component study is local. Only fixed guidance crosses the MCP boundary.
// A specific job selects what to inspect, never a layout, hue or illustration.
const studies = {
  lending: 'Study a request with a real issue date and two due dates. Keep the borrowing branch, calendar duration and lending boundary in the same record; use the saved value in dispatch review.',
  calibration: 'Study one measured probe and its reference at two offsets. Align units, tolerance boundaries and actual needle positions; link validity and saved export to the exact selected probe.',
  captions: 'Build one cue from real text and time metadata. Put its interval on the same scale as its neighbors; compare a valid and invalid interval and the exported text. Use a readable static representation when the local media is missing.',
  guide: 'Build one meaningful section with its real supporting detail. Compare a direct answer and a labelled relationship at both widths. Remove ornamental maps and offer verbs that obscure the information.',
  dashboard: 'Start with one record, the comparison it contributes to and the action that changes it. Carry an identifying detail into selection and recovery. Align units, exceptions and adjacent controls. Remove the name and check whether this still reads as the right kind of work.',
  workflow: 'Build one editable condition and its two outcomes together. Derive the selected route, connector, labels and preview from the same rule. Check endpoints at each width. Make the active path readable by shape or text as well as color.',
  breakdown: 'Design one contributor, its share of the whole and a changed record together. Make the proportion inspectable and keep identity legible at thumbnail size. Use a stable visual key plus a label. Changing one input must update every affected amount, mark and state.',
  landing: 'Show a specific outcome in the opening. Use a different scale to explain the decision behind it, then carry that evidence to the action. Check the full scroll without the logo. Repeated claims and interchangeable bands need stronger material.',
  calculator: 'Try the result first and the editable source first. Keep the version where people can tell which input changed the outcome. Align the units and show the previous figure without moving the control.',
  monitor: 'Build the subject and its reading from one record. Compare two moments on either side of a change. Make the difference readable without colour, motion or a tooltip.',
  software: 'Build one operation with an actual input and a working result. Compare what visitors can recognise from the whole workspace and from the changed detail. Keep the better entry point on each device and carry the result into setup.',
  timetable: 'Compare two real sessions where the choice is difficult. Carry a relevant detail of the activity from its introduction to its time, cost and place. Check whether the person can recognise their choice in the confirmation.',
  product: 'Study one real variant at two useful scales. Link the detail that distinguishes it to the precise change in fit, price, proof or availability. Keep the choice recognisable in the next step.',
  video: 'Study the decisive frame, its written equivalent and the next action. Verify the same evidence survives a blocked player, captions and phone controls.'
};

export function componentStudy(interaction, kind) {
  if (!interaction || !Object.hasOwn(studies, interaction.kind)) return null;
  const key = (interaction.kind === 'dashboard' && ['breakdown','workflow','captions','calibration','lending'].includes(kind)) ||
    (interaction.kind === 'landing' && ['software', 'calculator', 'monitor', 'timetable'].includes(kind)) ? kind : interaction.kind;
  return {
    content: studies[key],
    craft: 'Take ordinary parts finished from the project or the base. Build the one to three custom pieces first, with real content and a changed state. Put 2× crops beside a reference and check edges, alignment, contrast and focus, then look at real size.',
    refine: 'Name up to three visible weaknesses, fix the worst first and compare again. Keep the better version.'
  };
}

// Review a complete render even when the project needs no custom parts.
export const decisionPass = 'Second pass on the whole page, phone and short laptop (1280×720). Name the decision and its answer. Try smaller titles, content-width buttons with comfortable targets, and no dividers. Restore what aids scanning or action. Keep large type when it is the work. Hide each chart. If a value or list answers as well, use it. Otherwise label the pattern, units and range.';

// Keep this common build step in the default path, even with no references.
export const firstBuild = 'Trace one choice through its result and Back, and decide what must survive. Build every view the navigation names. Try the longest label at 320px and double text in an open panel. Check each photo crop and the loaded type in the delivery format. Reverse movement midway and repeat with keys and reduced motion.';

// What separates a finished first draft from a wireframe. Things to count, not taste.
const finish = {
  app: 'Give the product its whole frame: working navigation, an account, a view title and one main action. Give each screen one loudest thing, such as a large figure with a small unit or one card in inverted colour. Fill it like an ordinary Tuesday: 8 to 14 uneven rows, one long name, one missing value, one exception, and totals that agree.',
  phone: 'Design it for one hand first: the main action within reach of the thumb, safe areas kept, tabs only when there are three or more places to go, and otherwise one tray with the total and the next step. Give each screen one loudest thing, such as a large figure with a small unit. Fill it like an ordinary Tuesday: uneven rows, one long name, one missing value, one exception, and totals that agree. In a wide window show it at phone size, or put the list and the detail side by side. Never draw a handset around it.',
  docs: 'Put the reader’s task beside a working example. Keep the current step visible and let the reader copy, run and recover from an error. Verify commands and results against the project.',
  site: 'Respect the requested layout. Where open, try two arrangements with different dominant shapes and reading order. Show software working. Hide words, colour and imagery (scripts/silhouette.mjs for local HTML). Compare the opening and next step with recent work on desktop and phone. If both repeat, change scale, density or sequence to suit this task. Use real prices, times and terms.'
};
export function finishPass(archetype) {
  if (archetype === 'docs') return finish.docs;
  const brief = archetype === 'mobile-app' ? finish.phone : ['dashboard','crm'].includes(archetype) ? finish.app : finish.site;
  return brief + ' Use supplied facts first. Disclose assumptions and label any simulated actions.';
}
