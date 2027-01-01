// Choose the decision the screen has to support. Keep these independent of any
// brand, layout, visual style, reference availability or review score. Return
// fixed descriptions only. The caller keeps the original brief private.
import {requestedText, passengerJourney, supportQueue, preferenceScreen, workflowEditor} from './intent.mjs';
import {calendarExport, workSubject} from './work-scope.mjs';

import {isReading, isReport, operatingKind, readingKind, reportKind, screenJourneys} from './screen-journeys.mjs';

const decisions = {
  apiDocs: [
    'Keep the API version beside the endpoint. Carry it through the quickstart, reference and release notes wherever those views exist.',
    'Show the version and operation above the example. Let long lines scroll inside the code area. Keep the copy action reachable.',
    'Choose another supported version and follow a deep link. Verify the endpoint, copied example and expected response against that release. Return with Back. Explain unavailable operations instead of silently switching versions.'
  ],
  codeExample: [
    'Pair one operation with its request and expected response. Keep the active language and copy action beside the sample.',
    'Keep the line starts readable. Scroll long code within the sample and expose error details beside the affected step.',
    'Copy the visible example and run it in a local fixture. Check the active language, response and recovery from a documented error. Opening details should preserve the reader’s place.'
  ],
  network: [
    'Trace one request from origin to response. Show the exact step the service changes. Build the picture and its readable explanation from the same trace.',
    'Recompose the path in reading order as space narrows. Keep the changed hop, its label and the outcome together.',
    'Follow a second request or condition where available. Match hops, units and outcome to the example, then return. Label simulated data and never claim measured performance from it.'
  ],
  fieldwork: [
    'Start with one observation in its habitat. Pair its place and date with the evidence, who recorded it and what they found.',
    'Preserve the feature that identifies the specimen or site. Keep the scale, credit and observation in reading order.',
    'Follow one observation to its field note, method or source. Check the date, attribution and route back. Respect sensitive locations.'
  ],
  workflow: [
    'Trace one real input through the condition to its destination. Show what made the difference. Keep the editable value, unit and active route together.',
    'At phone width, follow the same decision in reading order. Keep other outcomes discoverable and the selected sample visible while editing.',
    'Run a sample on each branch. Check just below, at and above a boundary. Reject invalid changes, reload a saved change and restore the previous rule.'
  ],
  breakdown: [
    'Show which records explain the total and which part needs attention. Derive amounts, shares and the visual breakdown from the same records. Label the scope of each figure.',
    'Keep the identity, amount and exception together. Make the breakdown inspectable without hover. Use the same identifying detail in the summary and the open record.',
    'Reconcile parts against the whole. Narrow the period or filter to one contributor. Verify that every dependent figure, unit and mark agrees. Test an empty subset and a zero total separately.'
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
  record: [
    'Keep the same record recognisable in the list, detail and editor. Lead with the value being checked. Pair it with the evidence needed to edit it and show which changes are still drafts.',
    'Keep the record name and edited value in view above the keyboard. Return to the updated row with its filter and scroll position intact.',
    'Use two records with similar names. Edit the second, cancel, then save a different value. Check that only its row and dependent totals change. Undo and verify both records.'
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
    'Map the route and its connections. Pair scheduled and revised times so riders recognise a delayed service.',
    'Make the next departure readable at arm’s length. List stops, times, changes and platform as text.',
    'Open a ticket or service detail. Delay it past another departure. Go Back and check the same service ID, route and date, revised arrival and connections.'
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
  const offer = t.split(/\b(?:with|using|featuring|that (?:has|offers))\b/, 1)[0];
  const subject = /\b(?:shop|store|restaurant|cafe|bakery|hotel|clinic|salon|workshop|studio)\b/.test(offer) ? offer : t;
  if (/\b(?:calculators?|estimators?|costing tools?)\b/.test(subject) ||
      /\b(?:invoices?|supplier prices?|ingredient costs?)\b.{0,65}\b(?:margins?|profits?|profitability|food costs?)\b/.test(subject)) return 'calculator';
  if (/\b(?:trackers?|monitoring (?:for|tool|system|app|service)|(?:equipment|temperature|energy|condition|uptime|remote) monitoring)\b/.test(subject)) return 'monitor';
  if (/\b(?:edge (?:networks?|computing|cloud|functions?|platform)|cloudflare workers|content delivery networks?|cdn|serverless functions?|global load balanc(?:er|ing)|request routing)\b/.test(offer)) return 'network';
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
  if (passengerJourney(t)) return 'journey';
  if (!supportQueue.test(t) && /\b(transit|(?:bus|train|tram|ferry) (?:times?|app|tracker)|(?:journey|trip|route) planner|itinerar(?:y|ies)|ride[- ]?(?:shar\w*|hailing)|taxi app|flight tracker|track\w* (?:a |my |your |the )?(?:parcels?|packages?|flights?|buses|trains?))\b/.test(t)) return 'journey';
  if (/\b(music|podcasts?|audio ?books?|songs?|playlists?|(?:video|media) player|photo (?:library|gallery|app)|radio)\b/.test(t)) return 'media';
  if (/\b(?:jobs?|work orders?|records?|files?|entries|cases?|tickets?|proofs?)\b/.test(t)
      && /\b(?:edit|revise|update|amend|correct|change)\b/.test(t)
      && /\b(?:detail|details|open|inspect|editor)\b/.test(t)) return 'record';
  if (/\b(jobs?|work orders?|tickets?|kanban|tasks?|to[- ]?dos?|orders?|requests?|repairs?|queue|triage|picking|dispatch|maintenance|submissions?|approvals?|issues?|backlog|deliver(?:y|ies)|shipments?|claims?|cases?)\b/.test(t)) return 'queue';
};

// The person watching a dispatch board may have no authority to dispatch.
// Read what the two views show together before assuming a writable queue.
function locationReport(t) {
  return /\bmaps?\b/.test(t) && /\b(?:tables?|lists?|rows?|markers?)\b/.test(t)
    && /\b(?:routes?|locations?|vehicles?|stations?|regions?|sites?|facilities|shipments?|delays?)\b/.test(t)
    && !/\b(?:(?:re)?assign\w*|(?:re)?allocat\w*|reschedul\w*|schedul(?:e|ing) (?:a |the )?(?:shift|vehicle|driver|crew|job)s?|move|drag|edit|manage|approv\w*|triage|book|dispatch (?:a |the )?(?:crews?|vehicles?|drivers?|jobs?))\b/.test(t);
}

const limitComparison = /\b(?:thresholds?|capacity|occupancy|limits?|targets?|allowance|safety margin)\b/;

function subject(t, surface) {
  if (surface === 'crm') {
    // A directory can include sales information without granting write access.
    if (/\b(?:read only|view only|without editing|no editing)\b/.test(t)) return 'directory';
    if (/\b(?:pipeline|kanban|deal stages?|move deals?|stage changes?)\b/.test(t)) return;
    if (/\b(?:edit|editing|editable|update|save|reassign|change (?:the )?owner)\b/.test(t)) return 'record';
    return 'directory';
  }
  if (surface === 'docs' && /\b(?:api|sdk|developer portal)\b/.test(t)) {
    if (/\b(?:versions?|versioned|versioning|v\d+)\b/.test(t)) return 'apiDocs';
    if (/\b(?:examples?|snippets?|code samples?)\b/.test(t)) return 'codeExample';
  }
  if (surface === 'dashboard') {
    if (workflowEditor(t) && !/\b(settings|preferences|permissions)\b/.test(t)) return 'workflow';
    if (!preferenceScreen(t)) {
      const view = operatingKind(t) || reportKind(t);
      if (view) return view;
      if (locationReport(t)) return;
      // A report may drill into orders or jobs without granting write
      // access. Preserve the limit comparison before considering a queue.
      if (limitComparison.test(t) && /\b(?:read only|view only|inspect|drill ?(?:down|into)|compare)\b/.test(t)
          && !/\b(?:edit|manage|update|assign|move|schedule|reschedule|allocate|dispatch|triage)\b/.test(t)) return;
    }
    if (/\b(settings?|invoices?|permissions?|alerts?|payment methods?|stock (?:prices?|market)|billing|(?<!table |room |class |court )bookings?|sign in|log ?in)\b/.test(t)) return;
    if (/\b(inventory|stock (?:levels?|management|counts?|control)|low stock|warehouse stock|replenishment)\b/.test(t)) return 'inventory';
    if (/\b(berths?|vessels?|docks?|bays?|crews?|shifts?|staff|resources?|rooms?|courts?|vehicles?|machines?|equipment|drivers?|fleets?|desks?|gates?)\b/.test(t) &&
        /\b(schedul\w*|assign\w*|allocat\w*|dispatch\w*|rosters?|overlaps?|double book\w*|conflicts?)\b/.test(t)) return 'allocation';
    if (utilities.test(t)) return 'meter';
    if (/\b(royalt(?:y|ies)|revenue shar(?:e|ing)|(?:cost|revenue|expense|spend|payout|traffic|channel|sales) (?:breakdowns?|splits?|mix|by \w+)|channel contributions?)\b/.test(t)) return 'breakdown';
    if (/\b(time series|trends?|traffic analysis|historical (?:data|readings)|usage (?:chart|trends?)|hourly (?:readings|metrics))\b/.test(t)) return 'series';
    return everyday(t);
  }
  if (surface === 'mobile-app') {
    if (!preferenceScreen(t) && /\b(?:paywall|subscription plans?|subscription (?:offer|purchase|upgrade)|upgrade (?:screen|flow|page|plans?|to (?:pro|premium)))\b/.test(t)
        && !/\b(?:(?:edit|change|rewrite|update) (?:only )?(?:the )?(?:trial )?disclaimer|paywall (?:copy|headline|button|conversion|analytics)|subscription (?:settings|cancellation))\b/.test(t)) return 'upgrade';
    return /\b(settings?|permissions?|sign in|log ?in|onboarding|paywall|checkout)\b/.test(t) ? undefined : everyday(t);
  }
  if (!['landing', 'marketing', 'studio', 'ecommerce'].includes(surface)) return;
  // A careers page and a homepage linking to it serve different readers.
  if (surface !== 'ecommerce' && /\b(?:careers?|jobs?|open roles?|open positions?)\b/.test(t)
      && /\b(?:(?:careers?|jobs?|job listings?|job openings?|open roles?|open positions?) (?:page|site|website)|job listings)$/.test(workSubject(t).head)) return 'careers';
  if (surface === 'studio' && /\beditorial design (?:studio|agency)\b/.test(t) && /\b(?:portfolio|selected work|case studies)\b/.test(t)) return 'work';
  if (surface !== 'ecommerce') {
    // A client's audience can be a profession. Launching lighting for architects
    // is different from presenting the architect's own projects.
    const collection = /\b(?:launch|launching|unveil|introducing)\b/.test(t)
      && /\b(?:stockists?|swatch(?:es)?|finishes|colourways?|colorways?|hand[- ]blown|kiln|collection|glass shades?|lighting|furniture|tableware)\b/.test(t)
      && !/\b(?:app|platform|software|sdk|api|data collection|game|exhibition|launch funnel)\b/.test(t);
    if ((collection || /\b(?:brand launch|editorial product launch)\b/.test(t))
        && !/\b(?:shop|store|storefront|cart|bag|checkout|buy|sell(?:ing)?|order online|portfolio|case stud(?:y|ies))\b/.test(t)) return 'launch';
    const reading = readingKind(t);
    if (reading) return reading;
    if (/\b(?:accounting|accountancy|legal|advisory|tax|consulting|consultancy|law) (?:services|practice|firm|studio|office)\b/.test(t)
        && !/\b(?:software|saas|platform|app|tool|portfolio)\b/.test(t)) return 'services';
  }
  if (/\b(sign ?in|log ?in|checkout|reset password|pricing page|settings page|documentation|editorial|magazine|news site)\b/.test(t)) return;
  if (surface !== 'ecommerce' && passengerJourney(t)) return 'journey';
  // The studio builds tools for clients. Its project index is the offer.
  if (surface === 'studio' && /\b(?:developer tools?|software|digital|design|development) studio\b/.test(t) && /\b(?:projects?|portfolio|selected work|case studies)\b/.test(t)) return 'work';
  const task = productTask(t);
  if (task && surface !== 'ecommerce') return task;
  if (surface === 'ecommerce' && screen.test(t)) return;
  const offer = t.split(/\b(?:with|using|featuring|styled in)\b/, 1)[0];
  if (surface !== 'ecommerce' && /\b(?:field (?:stations?|research|observations?)|(?:marine|wildlife|wetlands?|ecology|ecological|conservation) (?:research|observator(?:y|ies)|surveys?))\b/.test(offer)) return 'fieldwork';
  if (surface !== 'ecommerce' && /\b(?:pottery|ceramics?|printmaking|letterpress|drawing|weaving|painting|bookbinding) workshops?\b/.test(offer)) return 'timetable';
  if (/\b(?:type (?:shop|foundr(?:y|ies)|specimens?)|font (?:shop|store|specimens?|tester)|typeface (?:shop|specimens?|tester)|variable (?:fonts?|typefaces?))\b/.test(offer)) return 'specimen';
  if (/\b(?:(?:independent|repertory|arthouse) cinema|cinema (?:programme?|listings?|tickets?|showtimes?|screenings?|schedule|website)|(?:film|movie) (?:screenings?|showtimes?|listings?)|movie theat(?:er|re))\b/.test(offer)) return 'screenings';
  if (/\b(?:custom|personalized|personalised|on demand)\b.{0,42}\bprint(?:ing|ed)?\b/.test(t)) return 'print';
  if (surface !== 'ecommerce' && /\bworkshops?\b/.test(t) && /\b(?:teaches|classes|lessons?|weekends?|schedules?|timetable|every|(?:mon|tues|wednes|thurs|fri|satur|sun)days?)\b/.test(t)
      && !/\b(?:repair|mechanic) workshops?\b/.test(t)) return 'timetable';
  if (/\b(art prints?|print (?:shop|studio|store)|printmaking|risograph|screen print(?:ing)?|posters?|letterpress|fine art prints?)\b/.test(t)) return 'print';
  if (/\bcoffee\b/.test(t) && /\b(?:grinds?|whole beans?|decaf)\b/.test(t)) return 'coffee';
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
  careers: 'What will someone actually work on? Connect one example of the team’s work to the matching opening.',
  services: 'Which question distinguishes two services, and whose work helps a visitor choose?',
  annualReport: 'Which sentence from the report explains the change? Set it beside the relevant figures and keep its attribution.',
  publication: 'Which line, image or argument makes this issue worth opening? Contrast the pace of its lead with one short piece.',
  exhibition: 'Which relationship between two works tells visitors what the curator saw? Show it at a scale where the difference is visible.',
  launch: 'Which detail could a visitor recognise again in the collection and at its destination?',
  network: 'Where do two requests part ways? Try a continuous path with the point of divergence enlarged, then a pair of aligned traces that makes the difference immediate.',
  fieldwork: 'What would someone in the field notice first? Compare a close study that opens onto the habitat with a site view that leads to the evidence.',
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
  if (kind === 'annualReport') return question;
  return question + ' Use real material. Vary what fills the frame and how it leads to the next decision. If a competitor could use both unchanged, rethink the sequence.';
}

// Choose a relationship worth drawing. These are checks against the actual
// content, independent of any reference's typeface, colour or composition.
const compositions = [
  [['network', 'workflow', 'software', 'calculator', 'monitor'],
    'Let the changed step set the geometry. Align input and result across a common edge. Draw from the example itself. Make the cause and effect legible in a still image.'],
  [['fieldwork', 'outing', 'stay', 'visit', 'dining'],
    'Choose the viewpoint a participant would have. Frame one detail that gives the place scale. Set the type against a quiet edge or outside the image. On a phone choose the viewpoint again.'],
  [['specimen', 'print', 'work', 'proofing'],
    'Set the work at its own proportions. Echo one decision from it in the surrounding type or spacing. Pull back to show the whole piece and let the reader inspect one telling detail at reading size.'],
  [['timetable', 'screenings', 'journey', 'routes'],
    'Compose the programme or route as a whole. Give the eye a fixed edge for comparing times or distances. Break the rhythm at the exception that changes a choice. Keep that break visible on a phone.'],
  [['flowers', 'goods', 'coffee'],
    'Use the object’s proportions to judge the space around it. Hold the camera still between variants. Come close enough to see what makes a difference, then show its size in use.']
];

// A subject bucket cannot tell a designer what must stay fixed between two
// views. Look for the evidence and its relationship in the requested work.
// Select authored directions only. Never quote private brief text into MCP.
function visualEvidence(brief) {
  const text = requestedText(brief);
  const compare = /\b(?:compar\w+|difference|versus|vs|side by side|same|before and after|contrast|variants?)\b/.test(text);
  if (compare && /\b(?:translations?|translated|bilingual|original text|rewrit\w*|revised text|redlines?)\b/.test(text))
    return 'Pair one original passage with the corresponding revision or translation. Align by sentence or paragraph so different line lengths can breathe. On a phone alternate matched passages. Keep the changed words in view.';
  if (compare && /\b(?:season\w*|spring|summer|autumn|winter|growth|maturity|over time|year by year)\b/.test(text)
      && /\b(?:trees?|gardens?|landscap\w*|canop\w*|plants?|seedlings?|habitats?|forests?|orchards?)\b/.test(text))
    return 'Use a fixed ground line and the same scale across dates. Let the changing silhouette show growth or seasonal cover. Pair each view with its date or stage and retain a landmark for scale in the phone crop.';
  if (compare && /\b(?:lenses|lens|optics|camera\w*|exposure|photo\w*|scans?|restoration|retouch\w*|same scene)\b/.test(text))
    return 'Register both views on the same detail. Match framing and exposure unless either is the variable under study. Pair the full scene with equal-size crops of the edge or texture that reveals the difference. Mark any unmatched conditions.';
  if (/\b(?:payouts?|transactions?|payments?|settlements?|bank transfers?|refunds?)\b/.test(text)
      && /\b(?:timeline|arrival|settles?|settlement|pending|delays?|processing time|cutoff|cut-off|clears?|cleared)\b/.test(text))
    return 'Follow one amount from initiation to availability. Let the waiting interval occupy the space between time stamps. Distinguish estimated arrival from a recorded event. Carry the amount and status to the corresponding receipt or record.';
  if (/\b(?:itinerary|checkpoints?|stops?|waypoints?)\b/.test(text) && /\b(?:map|distance|trail|route|elevation)\b/.test(text))
    return 'Trace the route through its actual stops. Key a place in the list to its position on the map. Use distance or duration for spacing only when known. Keep the selected stop in frame when the map narrows.';
  if (compare && /\b(?:thermal|insulation|performance|benchmark|speed|battery|duration|output|efficiency|energy)\b/.test(text)
      && /\b(?:conditions?|measurements?|tested|samples?|test results?|under load|baseline)\b/.test(text))
    return 'Put the test conditions next to the readings. Align units and the shared reference point so the difference is visible without switching panels. Mark where the conditions change before comparing any apparent advantage.';
  if (compare && /\b(?:two|both|versions?|variants?|alternatives?|original|before and after)\b/.test(text))
    return 'Put the two actual examples within one glance. Hold the common feature still while the differing feature changes. Label the difference where it occurs and test whether switching views on a phone preserves the reference point.';
  return null;
}

// Read prohibitions before requestedText removes negated examples. A static
// build target or a request for reduced-motion support isn't a ban on motion.
export function wantsStillness(brief) {
  return /\b(?:(?:no|zero|avoid|skip|without|remove|disable|never use|do not use|don['’]t use)\s+(?:any |all |the |decorative |unnecessary |extra )?(?:animations?|motion|transitions?|animated effects?)|(?:do not|don['’]t|never) animate|(?:animation|motion)[ -]free|keep (?:it|the page|the interface) (?:still|static))\b/i.test(String(brief || '').slice(0,4096));
}

// A reading, comparison or calculation can be complete in one view. Pick
// evidence by the relationship in the brief, independent of the brand.
// Everything returned here is authored text, including the fallback.
export function contentPlan(brief, archetype, kind) {
  if (kind || !['landing','marketing','studio','editorial','dashboard','docs'].includes(archetype)) return null;
  const t = requestedText(brief).replace(/[-_]+/g,' ');
  const report = archetype === 'dashboard';
  const interactive = calendarExport.test(t) || /\b(?:choose|adjust|enter|change|set|select|interactive|picker|controls?|calculator|sliders?|links?|sign up|register|playback|inputs?)\b/.test(t);
  const make = (focus, job, composition, check, active = interactive) => ({focus,job,composition,interactive:active,
    check:active && ['interval','limits','compare','schedule'].includes(focus)
      ? check + ' Measure a control that should stay put while the shortest, longest and error results replace one another. Use references/stability.md with classic scrollbars. Fix jumps over 1px and retest.' : check,
    finish:'Set the actual words, figures or images first. At reading size, check the first thing you notice and what you look at next. Remove a heading, icon or frame if the work already says it.'});
  if (/\b(?:reassign|approve|triage|manage|edit records?|checkout|cart|payment form|api|sdk|cli|documentation|settings|log ?in|sign ?in)\b/.test(t)) return null;
  if (!report && /\b(?:listen|audition|play(?:back)?)\b/.test(t)
      && /\b(?:recordings?|audio|sound design|podcasts?|tracks?|voice reels?|sound clips?)\b/.test(t)) {
    return make('listening', 'Which excerpt lets a visitor hear the work? Put the first playable example within reach and credit the people involved.',
      'Keep the title, role and actual recording together. Use duration and current position to tell samples apart. A waveform needs real audio data. Leave room for long credits while keeping the playing item identifiable.',
      'Start with silence. Play, pause and switch excerpts by keyboard and touch. Check that only the chosen clip plays. Preserve focus and handle a missing recording. Verify any requested contact route.', true);
  }
  // A duration must fit inside an interval. A timetable alone doesn't
  // imply there is an input, a reservation or even a choice to make.
  if (/\b(?:duration|takes?|minutes?|hours?|buffer|time left)\b/.test(t)
    && /\b(?:deadline|window|time to spare|to spare|cut ?off|before|in time|how late|closing time)\b/.test(t)
    && /\b(?:start(?:ing)?|leav\w*|departure|depart|arrival|arrive|finish|return|end time)\b/.test(t)) {
    return make('interval', 'Can the complete activity fit in the available time? Show the finish and the margin together. State what limits the interval.',
      'Use the actual subject to explain the interval. Place the start, finish and boundary in one frame. If distance encodes time, keep a common scale. Let the changing margin stand out. Keep its sign, unit and meaning together on a phone.',
      'Calculate the result independently. Test just before, at and after the boundary, a start outside the interval and a gap between intervals. Reconcile each label with the same inputs. Preserve all supplied limitations.');
  }
  if (report && locationReport(t)) {
    const selection = /\b(?:select\w*|highlight\w*|click\w*|tap|pick|focus|filter\w*)\b/.test(t);
    return make('location', 'Which location or route explains this reading? Keep the same identifier on the map and in the corresponding record.',
      'Use geography to show where and aligned values to show how much. Match a marker to its row by name or number as well as colour. Keep that relationship visible when the views stack. Distinguish stale or missing positions.',
      selection ? 'Select a record by keyboard and touch. Verify the corresponding markers, then change the row order and refresh the values. Track the selection by ID. Check a missing location.'
        : 'Match the two closest markers to the correct records. Verify labels and values in the source data. Check a missing location.', selection);
  }
  if (report && limitComparison.test(t)) {
    const inspect = /\b(?:inspect|drill ?(?:down|into)|open (?:the )?details?|see (?:the )?breakdown)\b/.test(t);
    return make('limits', 'Which readings are near or beyond the limit? Put the distance to it beside the measured value.',
      'Align actual and allowed values by unit. Mark the boundary and show the excess there. Keep unequal capacities explicit. At phone size, show the first exception in context before adding a title block or totals. Keep the time and unit legible at double text size.',
      'Check a reading on each side and one exactly at the limit. Show missing readings separately from zero. Verify source and time.' +
      (inspect ? ' Open the exceptional value and reconcile its details with the total. Return to the same item and scroll position.' : ''), interactive || inspect);
  }
  if (report && /\b(?:closures?|availability|open or closed|unavailable|out of service|outages?)\b/.test(t)) {
    return make('schedule', 'What is unavailable, where, and for how long?', 'Keep each location, status and affected time together. Distinguish a scheduled closure from a current one in words. Leave room for an unknown reopening time.',
      'Verify the date and time zone at both edges of an interval. Test an overnight closure and missing updates.');
  }
  const evidence = visualEvidence(brief);
  if (evidence && (report || /\b(?:translations?|bilingual|original text|revised text|lenses|same scene|canopies|test conditions)\b/.test(t))
      && !/\b(?:book|save|filter|sort|register|apply|buy|purchase|subscribe|sell|signup|sign up)\b/.test(t)) {
    return make('compare', 'What changes between the supplied examples? Make the difference visible in the work itself.', evidence,
      'Compare the closest pair at actual size. Use the longest labels and unequal content on a phone. Check that the shared point of comparison survives.');
  }
  if (report || /\b(?:portfolio|purchase|order online|booking engine|software|product launch)\b/.test(t)) return null;
  if (/\b(?:photo(?:graphic)? essays?|visual essays?|oral histor(?:y|ies)|portrait series|documentary photography)\b/.test(t)
      || /\b(?:photographs?|portraits?|illustrations?)\b/.test(t) && /\b(?:captions?|transcripts?|interviews?|editorial)\b/.test(t)) {
    return make('caption', 'Which image introduces the subject, and what can only the accompanying words tell us?',
      'Read the sequence as a contact sheet first. Choose the lead for its subject, then set the next image to change distance or point of view. Place each caption, credit or speaker beside its source. Use natural proportions where a crop loses evidence.',
      'Read from the first image into the next passage. Check the phone crop, the longest caption and attribution. Keep transcripts readable in source order.');
  }
  if (/\b(?:step by step|instructions?|tutorial|how to|illustrated guide|recipe|(?:two|three|four|five|six|seven|eight|nine|ten|\d+) steps)\b/.test(t) && !/\b(?:registration|onboarding|sign ?up)\b/.test(t)) {
    return make('instruction', 'What should the reader see at the end of each step?',
      'Set one instruction beside the exact detail it explains. Keep a consistent viewpoint between adjacent steps. Preserve sequence on a phone, placing the detail before the next instruction.',
      'Follow the instructions in order without relying on effects. Check that a reader can match every illustration and warning to the correct step.');
  }
  if (/\b(?:opening times?|visiting hours|opening hours|business hours|hours of operation|when to visit|service times?|invitation|event page)\b/.test(t)
      || calendarExport.test(t) && /\b(?:sessions?|events?|workshops?|weekend|concert|exhibition)\b/.test(t)
      || /\b(?:address|venue|location)\b/.test(t) && /\b(?:ceremony|invitation|memorial|event|date and time)\b/.test(t)) {
    return make('schedule', 'When and where can someone attend? Keep the identifying name, time and place within a glance.',
      'Set the name at its natural length. Group the time with the day it applies to. Keep the address together for reading and copying. When a photo carries the invitation, show its identifying detail on the first phone screen. Let the date and action share that space. Test the longest state at double text size.',
      'Check the longest date and the full address on a phone. Match exceptions to the right day. Verify any supplied directions or links.');
  }
  if (/\b(?:question|problem|poem|prompt|puzzle|story|quote) of the (?:day|week|month)\b/.test(t)) {
    return make('passage', 'Let someone read this edition’s actual contribution before deciding whether to join.',
      'Give the featured material enough room to be read in full. Keep its date and author close. Distinguish participation details from the contribution itself.',
      'Try a longer edition and check that its reading order and the route to participate still make sense.');
  }
  if (wantsStillness(brief) || /\b(?:static (?:page|poster|guide|illustration)|read only page|single poster|no interaction)\b/.test(t)) {
    return make('still', 'What should someone understand in one reading?', 'Start with the source material at reading size. Use scale and placement to connect it to the one detail that explains it.',
      'Check what remains clear at a glance and when enlarged. Preserve requested links and actions without adding a demonstration.');
  }
  return null;
}

export function artDirection(archetype, kind, brief = '') {
  if (Object.hasOwn(screenJourneys, kind)) return screenJourneys[kind].composition;
  if (!['landing', 'marketing', 'studio', 'ecommerce', 'vsl'].includes(archetype)) return archetype === 'dashboard' && brief ? visualEvidence(brief) : null;
  const compose = (brief && visualEvidence(brief)) || compositions.find(([kinds]) => kinds.includes(kind))?.[1]
    || 'Pick the actual line, object or record that would change a visitor’s choice. Set that first at reading size. Try the same content with its consequence first. Keep the arrangement that makes the connection easier to see.';
  return compose + ' Compare the opening, a later view and the result at actual size. Hide the brand. If another client could inherit the sequence, change the composition or the words. Keep a repeated grid when people compare peers.';
}

// The one change a person causes and can follow with their eyes. Each entry is
// fixed: the pattern in references/moments.md, what moves, the next step to
// offer in the same place and the base moves that do it. Never a layout.
const moments = {
  apiDocs: ['One identity everywhere', 'The selected version follows the reader to the matching reference and example.', 'Return to the same operation in the original release.', 'swap'],
  codeExample: ['One identity everywhere', 'The visible sample and copied text refer to the same operation and language.', 'Keep the expected response and the recovery step within reach.', 'swap'],
  network: ['Change spreads from the touch', 'Changing a request highlights only the steps that changed. The response and explanation follow the same input.', 'Keep the original route available for comparison or open the matching example.', 'radiate, swap'],
  fieldwork: ['One identity everywhere', 'Opening a field note connects the detail to the same observation in context. Its date and credit stay attached.', 'Return to the same place in the survey.', 'swap'],
  routes: ['The number follows the hand', 'Moving through the journey highlights the same point on the route and in the readings.', 'Offer to compare the other way through or keep this route.', 'chart, swap'],
  proofing: ['The object travels', 'Picking a frame puts that same image in the selection. Removing it restores its place in the set.', 'Let the person inspect just their picks and return to the last frame.', 'travel, reflow'],
  specimen: ['The number follows the hand', 'Adjusting the type changes the same letters in the display and reading sample together.', 'Let the visitor restore the original cut or keep this setting.', 'count, swap'],
  screenings: ['The button opens into its next step', 'Choosing a time reveals that performance and its available seats. Each choice changes the ticket total.', 'Show the date, film and seats together with a way to change them.', 'unfold, count'],
  workflow: ['The object travels', 'Changing the rule sends the sample record down the other path. It leaves its old outcome, the path it takes becomes the strong one and both counts follow.', 'Offer to run the rule on the last ten real records.', 'travel, swap, count'],
  breakdown: ['One identity everywhere', 'Choosing a contributor reveals its records and share of the whole. Keep the full total and the filtered amount distinct.', 'Clear the filter and verify the original denominator and position.', 'swap'],
  allocation: ['The object travels', 'Moving a booking carries the block itself to the free slot. The clash it leaves behind clears, both rows and the totals follow, and Undo sends it back the same way.', 'Ask the second question in the same spot: who needs to know?', 'drag, travel, reflow, unfold'],
  inventory: ['The object travels', 'Moving stock empties one shelf and fills the other. Both levels, the total and the reorder flag follow the amount that moved.', 'Offer the order or the transfer note on the same row.', 'travel, count, toast'],
  meter: ['The number follows the hand', 'Dragging across the readings selects a stretch of time. Usage, cost and the comparison follow while the hand still moves.', 'Offer to compare that stretch or set an alert there.', 'chart, count, swap'],
  series: ['The number follows the hand', 'Moving along the line changes the value, the comparison and the records behind that point. A new range moves the same line into its new shape.', 'Offer to pin the point and write down why it happened.', 'chart, swap'],
  record: ['One identity everywhere', 'Opening the record carries its identifying detail into the editor. A saved change appears against the same item in the list.', 'Show the exact old and new values where someone can undo the change.', 'swap, reflow'],
  queue: ['The object travels', 'Moving a job carries its card to the next stage. The gap it leaves closes, both counts follow and whoever takes it shows up on the card.', 'Offer the next waiting job, or a message to its owner, in the same spot.', 'drag, travel, reflow, count'],
  calendar: ['The object travels', 'Moving a booking carries the block itself to the free gap. Its length stays, the clash clears and both days follow.', 'Ask who needs to know, right where it landed.', 'drag, travel, reflow, unfold'],
  money: ['Change spreads from the touch', 'Moving an entry to another category shrinks one part and grows the other, then what is left follows.', 'Offer to do the same for this shop from now on.', 'travel, count, chart'],
  split: ['Change spreads from the touch', 'Tapping a dish puts the person on it. It splits into equal shares, every total follows and what is left to claim shrinks toward nothing.', 'When nothing is left, the same spot offers to send everyone their share.', 'travel, radiate, count, unfold'],
  habit: ['The object travels', 'Finishing today’s item drops it into its place in the week. The week fills by that much and the next item moves up under the thumb.', 'Offer Undo and the next one in the same spot.', 'hold, travel, reflow, count'],
  journey: ['One identity everywhere', 'Choosing a departure reveals its stops. A delay updates the arrival and connections while the same service stays selected.', 'Back restores the search and returns focus to that service even if its row moved.', 'swap, reflow'],
  conversation: ['The button opens into its next step', 'A suggested step in the reply opens in place, can be changed there and leaves its result in the thread.', 'Offer the next likely step beside that result.', 'unfold, swap, toast'],
  media: ['The page is the stage', 'Choosing another item carries its cover into the player, and the page takes its colour from it.', 'Offer to keep it or queue it where the cover landed.', 'morph, travel, swap'],
  'mobile-app': ['The object travels', 'The thing the person opened the app for is done with one thumb. It leaves its place, lands in what they have so far and the next one moves up.', 'Offer Undo and the likely next step in the tray at the bottom.', 'hold, travel, reflow, count'],
  dashboard: ['One identity everywhere', 'Inspecting a result carries its identity and source into detail. The current range and filters survive the return.', 'Return to the same result and check the focus and reading position.', 'swap'],
  crm: ['The object travels', 'Moving a deal to the next stage updates both totals.', 'Keep the same deal identifiable and restore its previous stage if the change fails.', 'travel, count'],
  outing: ['The page is the stage', 'Choosing a departure moves along the drawn route. The stop, the conditions and the time back change together.', 'Offer the places left and what to bring for that departure.', 'radiate, swap'],
  stay: ['The page is the stage', 'Choosing a room or dates changes the view itself: the picture, what the window looks out on and the price of the whole stay.', 'Offer to hold it and say what that costs.', 'swap, count'],
  visit: ['The choice becomes the control', 'Choosing a reason folds the list into one line that already says who, where and when.', 'Offer the two nearest times in that line.', 'data-pick, data-unfold, swap'],
  dining: ['The object travels', 'Choosing a time and a party size seats the party on a plan of the real room, and the sentence above it now says where and when.', 'Offer the menu for that evening or a note for the kitchen.', 'travel, swap'],
  timetable: ['One identity everywhere', 'Opening a session keeps the place, time and identifying detail together. If the programme supports a personal schedule, show any clash before adding it.', 'Keep the route back to nearby times.', 'unfold, swap'],
  print: ['The number follows the hand', 'Changing the size grows the sheet at true scale beside something people know the size of. The price follows.', 'Offer a second ink or a frame on the same sheet.', 'count, swap'],
  flowers: ['The number follows the hand', 'Choosing a size adds stems to the same arrangement at the same scale. The price follows.', 'Offer the delivery window and a card.', 'radiate, count'],
  goods: ['One identity everywhere', 'Changing the finish or size changes the object itself, and adding it carries that exact one into the bag.', 'Offer the piece that belongs with it inside the bag.', 'swap, travel, count'],
  coffee: ['One identity everywhere', 'Choosing a weight and grind rewrites the label on the bag, and adding it carries that bag to the order.', 'Offer how often it should come.', 'swap, travel'],
  work: ['The page is the stage', 'Opening a project grows its picture from the index into the page. Closing it returns the picture to the same place.', 'Offer the next project that answers the same constraint.', 'morph'],
  calculator: ['Change spreads from the touch', 'Changing one input updates the affected entries and the result together. Keep the original value available for comparison.', 'Let the visitor keep the change or restore the original without retyping.', 'count, swap'],
  monitor: ['The number follows the hand', 'Moving through time changes the subject, the reading and the next available action together. Stop at the instant the state changes.', 'Explain the change there and let the visitor move back one step.', 'chart, swap'],
  software: ['The object travels', 'The visitor does the product’s main job once, inside the real interface on the page. What they changed is still changed further down.', 'Carry what they made into sign-up, so they continue instead of starting over.', 'the product in a .frame, travel, count'],
  video: ['Change spreads from the touch', 'Choosing a chapter moves the poster, the transcript and the written offer to the same point, with or without sound.', 'Keep the next step beside whatever they are reading.', 'swap'],
  pricing: ['The number follows the hand', 'Dragging real usage changes the total on every plan, and the plan that fits best comes forward.', 'Say what happens at the next step up.', 'count, swap'],
  docs: ['Change spreads from the touch', 'Running the example shows its real reply, and every later step fills in the value it returned.', 'Offer the next request with that value already in it.', 'swap']
};
const momentAlias = {ecommerce:'goods', vsl:'video', studio:'work', marketing:'landing'};

export function momentPlan({archetype, kind, settings = false, brief = ''}) {
  if (settings || wantsStillness(brief) || contentPlan(brief, archetype, kind)) return null;
  if (Object.hasOwn(screenJourneys, kind)) {
    const {change, next} = screenJourneys[kind];
    return {pattern:'One identity everywhere', change, next, use:'Keep the transition immediate unless movement clarifies the change. Try the complete path by keyboard and touch.'};
  }
  const key = Object.hasOwn(moments, kind) ? kind : momentAlias[archetype] || archetype;
  if (!Object.hasOwn(moments, key)) return null;
  if (brief && key === 'work' && !/\b(?:morph|expand|zoom|shared (?:image|element)|image transition)\b/.test(requestedText(brief))) return null;
  if (brief && !kind && ['dashboard','mobile-app','docs','pricing','work'].includes(key)) {
    const t = requestedText(brief);
    if (key === 'dashboard' && !/\b(?:inspect|open|filter|select|drill down|detail|records?)\b/.test(t)) return null;
    if (key === 'mobile-app' || key === 'docs' && !/\b(?:request|command|response|run|code sample)\b/.test(t)) return null;
    if (key === 'pricing' && !/\b(?:calculator|usage|estimate|metered|slider)\b/.test(t)) return null;
  }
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
  const product = ['mobile-app','dashboard','crm'].includes(surface);
  const task = product && !preferenceScreen(text) ? text.replace(/\b(?:settings|preferences)\b/g, '') : text;
  // The deliverable takes precedence over the industry mentioned inside
  // an article. A shop in a photograph isn't a shopping request.
  if (!product && /\b(?:photo(?:graphic)? essays?|portrait series|illustrated guide|oral histor(?:y|ies))\b/.test(workSubject(text).head)
      && contentPlan(brief, surface)) return null;
  let kind = subject(task, surface);
  if (!kind) return null;
  if (kind === 'work' && contentPlan(brief, surface)?.focus === 'listening') return null;
  if (journey && journey !== 'marketing' && !(surface === 'dashboard' && journey === 'app')
      && !(surface === 'crm' && ['crm','app'].includes(journey))
      && !(surface === 'mobile-app' && journey === 'app' && ['upgrade','journey'].includes(kind))
      && !(journey === 'portfolio' && isReading(kind))
      && !(surface === 'docs' && journey === 'docs')
      && !(kind === 'work' && journey === 'portfolio')
      && !(journey === 'product' && ['flowers','specimen','goods','coffee','print'].includes(kind))) return null;
  if ((surface === 'marketing' || journey === 'marketing') && ['goods','coffee','print','flowers'].includes(kind)
      && !/\b(?:cart|bag|buy|shop|checkout|purchase|order online)\b/.test(text)) kind = 'launch';
  if (['visit','dining','stay'].includes(kind) &&
      /\b(?:opening (?:times?|hours)|visiting hours|hours of operation|business hours)\b/.test(text)
      && !/\b(?:reserve|reservations?|booking|book|order|checkout|menu|services|appointments?|price|rooms?)\b/.test(text)) {
    const info = contentPlan(brief, surface);
    if (info?.focus === 'schedule') return {kind, lead:info.job, phone:info.composition, check:info.check, informationOnly:true};
  }
  if (Object.hasOwn(screenJourneys, kind)) {
    const {lead, phone, check} = screenJourneys[kind];
    return {kind, lead, phone, check};
  }
  const [lead, phone, check] = decisions[kind];
  return { kind, lead, phone, check };
}

// Give the builder a falsifiable expectation before choosing a layout. These
// are prompts for a local fixture. Never include the raw brief or emit events.
const filterChecks = 'Distinguish zero, missing data and no matches. Check local filters against the source rows. Only if filters send requests, change one during loading, ignore stale replies and test recovery after failure.';
const paths = {
  directory: {
    layout: 'Align the names and the field that distinguishes similar records. A long name can wrap without pushing the next value sideways.',
    choice: 'Which person or account is this? Show the detail that resolves ambiguity at the point of selection.',
    motion: 'Keep the active row and adjacent actions still when results change.',
    verify: 'Check long names, a missing field and two identical names. Where search exists, clear a query with no matches and recover the previous list.',
    measure: 'Check whether someone can identify the right record on the first try.'
  },
  careers: {
    layout: 'Group openings by the distinction applicants use most. Keep the listing easy to scan when one team has several positions.',
    choice: 'Can I do this work from where I live? Keep the location and eligibility details together.',
    motion: 'Keep filters still as the count changes. Preserve focus when the last result disappears.',
    verify: 'Where listings have their own links, open a closed role directly. Explain its status and offer a route back to current openings.',
    measure: 'Check whether someone can find an eligible role and return to compare another one.'
  },
  upgrade: {
    layout: 'Place the change in access beside its cost and start date. Keep a clear option to decline.',
    choice: 'What will I pay now and after the trial, and what happens if I leave?',
    motion: 'Keep the selected option and button still as terms load. Announce pending and failed states without moving focus off the payment step.',
    verify: 'Test a declined payment and a delayed confirmation in a fixture. Block duplicate submissions and restore access only from a verified entitlement.',
    measure: 'Check whether someone can explain the renewal charge and return to their original work.'
  },
  journey: {
    layout: 'Align departures and arrivals for comparison. Put changes beside the relevant leg. Keep times and stop names readable without opening the map.',
    choice: 'Which service arrives in time? Show the travel day, transfers and last usable connection before selection.',
    motion: 'Track the selection by service ID and travel date. When a delay changes the order, keep the selected row in view and announce the revised time.',
    verify: 'Try a departure across midnight, a cancelled service and a missed connection. Keep the original search and offer alternatives without silently switching the selected service.',
    measure: 'Check whether a traveller can find a feasible arrival and recover when that service is unavailable.'
  },
  annualReport: {
    layout: 'Align the summary and statements on one edge. Keep the period, currency and scale in view when comparing columns.',
    choice: 'Which result changed and where can I verify it?',
    motion: 'Keep rows still while reading. Make note links work by keyboard and touch. Show exact values without a count-up.',
    verify: 'Open a note by direct link. Check its heading and focus, then repeat from the corresponding row. Test the widest figure with enlarged text.',
    measure: 'Ask a reader to find the same result in the summary and its source and explain which year and division it covers.'
  },
  reading: {
    layout: 'Give the index and the work distinct reading distances. Keep identity and attribution together at both scales.',
    choice: 'Which piece do I want to spend time with? Show enough of the work to judge it before opening.',
    motion: 'Keep the selected entry in view on return. Preserve browser navigation and make each work reachable without a gesture.',
    verify: 'Open the last entry directly and navigate between two works. Check credits, heading order and the route back. Try the primary image unavailable.',
    measure: 'Check whether a reader can identify a work, find its credit and locate another from the same collection.'
  },
  launch: {
    layout: 'Let the opening introduce the collection and the next view explain one decision in its making. Keep the invitation close to its subject.',
    choice: 'Which detail supports the launch promise, and where can I see that piece next?',
    motion: 'Keep the invitation visible while the work changes. Let a still tell the story when motion adds nothing.',
    verify: 'Check the piece or edition at the destination. Where visitors compare sizes, measure the rendered proportions against the stated dimensions.',
    measure: 'Check whether visitors recognise the collection at the destination and can find the piece they chose.'
  },
  analysis: {
    layout: 'Give the primary comparison one shared axis or aligned column. Place the evidence for the selected value next to it on a wide screen and immediately after it in reading order.',
    choice: 'Which exception deserves a closer look? Keep the unit, time range, baseline and source in view.',
    motion: 'Keep the selected mark under the pointer. Update related figures together. Offer the same inspection with keyboard and touch.',
    verify: 'Return from detail and check the same interval, selection and focus. ' + filterChecks,
    measure: 'Check whether someone can name the comparison, trace one value to its source and get back without rebuilding the query.'
  },
  landing: {
    layout: 'Try the real focal detail on a short laptop and a narrow phone. Keep a clear route to the next action in both crops. Move copy off a variable image if one crop loses contrast.',
    choice: 'What must someone know before acting? Match the entry promise to the offer. Place the relevant proof, cost or commitment beside a verb that predicts the destination.',
    motion: 'Show the promise and action immediately. Let the demonstration be what moves, and update its result with the input. Keep the action still and skip entrance delays.',
    verify: 'Follow the action with images unavailable. Compare its wording, terms and result with the destination. For a form, correct an error without losing valid fields.',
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
    motion: 'Answer filters at once and update related rows and totals together. Keep reading positions stable. Skip row staggers and numbers that count up on load.',
    verify: 'Return from detail to the same record and focus. ' + filterChecks + ' Where records can change, remove the last match. Keep active filters, date and a useful focus target when the list empties. Verify saved views where supported.',
    measure: 'Compare correct decisions per attempt, time to a correct answer and recovery errors. Faster wrong answers are a regression.'
  }
};

export function interactionPlan({archetype, journey, kind, settings = false}) {
  if (settings) return null;
  if (archetype === 'mobile-app' && (kind === 'upgrade' || kind === 'journey')) return {kind, ...paths[kind]};
  if (isReading(kind)) return {kind:'reading', ...(paths[kind] || paths.reading)};
  if (kind === 'directory') return {kind:'dashboard', ...paths.directory};
  if (kind === 'careers') return {kind:'landing', ...paths.careers};
  if (kind === 'services') return {kind:'landing', ...paths.landing};
  if (['docs','portfolio'].includes(journey)) return null;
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
  const path = key === 'dashboard' && isReport(kind) ? 'analysis'
    : key === 'landing' && (kind === 'launch' || (!kind && archetype === 'marketing' && !journey)) ? 'launch'
    : key === 'dashboard' && kind === 'workflow' ? 'workflow'
    : key === 'landing' && kind === 'journey' ? 'journey' : key;
  return {kind:key, ...paths[path]};
}

// Shared by local start and the MCP director. Keep these choices upstream of
// layout so a design kit cannot silently add an unnecessary third family.
export const identityPass = 'Preserve the identity. Test one family, regular and emphasis, on real labels and figures. Set a new name alone. Drop marks that fit a competitor. Try quieter controls beside artwork. Check contrast and selection without colour.';

// The component study is local. Only fixed guidance crosses the MCP boundary.
// A specific job selects what to inspect, never a layout, hue or illustration.
const studies = {
  record: 'Use the real artifact or a distinguishing field at both row and inspection scale. Align the value and unit across rows. Compare the active row, the editor, then the saved state for unnecessary changes in type, emphasis or control position.',
  dashboard: 'Start with one record, the comparison it contributes to and the decision it supports. Carry an identifying detail into selection and recovery. Align units, exceptions and adjacent controls. Remove the name and check whether this still reads as the right kind of work.',
  workflow: 'Build one editable condition and its two outcomes together. Derive the selected route, connector, labels and preview from the same rule. Check endpoints at each width. Make the active path readable by shape or text as well as color.',
  breakdown: 'Design one contributor, its share of the whole and the supporting records together. Make the proportion inspectable and keep identity legible at thumbnail size. Use a stable visual key plus a label. Changing one input must update every affected amount, mark and state.',
  landing: 'Show a specific outcome in the opening. Use a different scale to explain the decision behind it, then carry that evidence to the action. Check the full scroll without the logo. Repeated claims and interchangeable bands need stronger material.',
  calculator: 'Try the result first and the editable source first. Keep the version where people can tell which input changed the outcome. Align the units and show the previous figure without moving the control.',
  monitor: 'Build the subject and its reading from one record. Compare two moments on either side of a change. Make the difference readable without colour, motion or a tooltip.',
  software: 'Build one operation with an actual input and a working result. Compare what visitors can recognise from the whole workspace and from the changed detail. Keep the better entry point on each device and carry the result into setup.',
  journey: 'Compare the last direct service and a faster connection. Open one leg and keep its destination, time and transfer point aligned with the original row.',
  timetable: 'Compare two real sessions where the choice is difficult. Carry a relevant detail of the activity from its introduction to its time, cost and place. Check whether the person can recognise their choice in the confirmation.',
  product: 'Study one real variant at two useful scales. Link the detail that distinguishes it to the precise change in fit, price, proof or availability. Keep the choice recognisable in the next step.',
  video: 'Study the decisive frame, its written equivalent and the next action. Verify the same evidence survives a blocked player, captions and phone controls.'
};

export function componentStudy(interaction, kind) {
  if (!interaction || !Object.hasOwn(studies, interaction.kind) && !Object.hasOwn(screenJourneys, kind)) return null;
  const key = (interaction.kind === 'dashboard' && ['breakdown','workflow','record'].includes(kind)) ||
    (interaction.kind === 'landing' && ['software', 'calculator', 'monitor', 'timetable', 'journey'].includes(kind)) ? kind : interaction.kind;
  return {
    content: Object.hasOwn(screenJourneys, kind) ? screenJourneys[kind].study : studies[key],
    craft: 'Reuse the project components. Test the part that carries the decision with real content and a changed state. Put 2× crops beside a reference and check edges, alignment, contrast and focus, then look at real size.',
    refine: 'Name up to three visible weaknesses, fix the worst first and compare again. Keep the better version.'
  };
}

// Review a complete render even when the project needs no custom parts.
export const decisionPass = 'Second pass at phone size and 1280×720. Try quieter titles, content-width buttons and fewer dividers. Keep what aids scanning. Hide each chart. Prefer a direct answer if equally clear, otherwise label the pattern, units and range.';

// Keep this common build step in the default path, even with no references.
export const firstBuild = 'Trace a choice to its result and Back. Wire each destination. Test long labels at 320px and double text in open panels. Check crop and loaded fonts. Reverse motion midway, then try keys and reduced motion.';
export function buildCheck(brief, still = wantsStillness(brief)) {
  return still ? 'Keep changes immediate. Verify the action, its result and Back with a keyboard. Preserve the reading position. Check crop and loaded type at phone size.' : firstBuild;
}

// What separates a finished first draft from a wireframe. Things to count, not taste.
const finish = {
  app: 'Compare the busiest view with a single result. Fit three real rows together. Align comparable fields, keep labels closer to their values than to the next record and reserve space for the widest count. Remove a badge or icon that repeats nearby text. Match glyph weight to the type at actual size. Keep the source and required disclosures visible. Label illustrative data beside the figures. Test a long name, a missing value, an exception and totals that agree.',
  phone: 'Start with one hand, safe areas and the keyboard open. Put the frequent action within reach. Keep the identifying detail and next action together as the view narrows. Try a long name, a missing value and an exception. In a wide window keep phone size or show list and detail together. Never draw a handset around it.',
  docs: 'Put the reader’s task beside a working example. Keep the current step visible and let the reader copy, run and recover from an error. Verify commands and results against the project.',
  site: 'Respect the requested layout. Where open, try two arrangements with different dominant shapes and reading order. Let a specific detail recur at a different scale further down. For software, show one real operation. Hide words, colour and imagery (scripts/silhouette.mjs for local HTML). Compare the opening and next step with recent work on desktop and phone. If both repeat, change scale, density or sequence to suit this task. Verify supplied facts.'
};
export function finishPass(archetype, kind) {
  if (kind === 'careers') return 'Check the openings against the supplied listings. Distinguish a search with no matches from a team with no open positions. Keep any sample roles clearly labelled.';
  if (kind === 'annualReport') return 'Follow one reported change across the supplied sections on desktop and phone. Use verified figures and documents only. Identify missing source material.';
  if (archetype === 'docs') return finish.docs;
  const brief = archetype === 'mobile-app' ? finish.phone : ['dashboard','crm'].includes(archetype) ? finish.app : finish.site;
  return brief + ' Use supplied facts first. Disclose assumptions and label any simulated actions.';
}
