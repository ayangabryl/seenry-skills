// Choose the task a whole view supports. The same material can be a product,
// an exhibit or the subject of an article. Only fixed strings leave this file.
const reports = new Set(['comparison', 'cohort', 'health', 'breakdown', 'series']);
export const isReport = kind => reports.has(kind);
export const isReading = kind => kind === 'publication' || kind === 'exhibition' || kind === 'annualReport';

// Tie the measure to the event. A revenue dashboard with a login step still needs that step.
const access = String.raw`(?:log ?ins?|sign ?(?:up|in)s?|authentication|registration|password resets?|email verification|sso|oauth)`;
const accessScreen = new RegExp(String.raw`\b${access} (?:form|flow|page|screen|dialog|modal|button)\b`);
const rate = String.raw`(?:(?:success|failure|completion) (?:and )?){0,2}rates?(?! limit)`;
const accessMeasure = new RegExp(String.raw`\b(?:${access} (?:${rate}|attempts|funnel|drop ?off|analytics|metrics|performance|trends?|activity|progress by|conversion)|(?:rates?|number) of (?:failed |successful )?${access})\b`);
export function accountReport(subject) {
  const t = subject.toLowerCase().replace(/[-_]+/g, ' ');
  return !accessScreen.test(t) && accessMeasure.test(t);
}

// Called on the subject after resolving the requested surface. In a report,
// words like "signup", "checkout" and "budget" can name measurements.
export function reportKind(subject) {
  const t = subject.toLowerCase().replace(/[-_]+/g, ' ');
  if (accessScreen.test(t) || /\b(?:settings|preferences|permissions?|budget (?:planner|editor)|allocate (?:the )?budget|approve|reassign|purchase orders?|workflow editor)\b/.test(t)) return;
  if (/\b(?:cohorts?|retention (?:curve|matrix|table)|weekly retention)\b/.test(t) &&
      /\b(?:retention|returning|activation|signup|conversion|renewal|churn|analytics|growth|usage|acquisition)\b/.test(t)) return 'cohort';
  if (/\b(?:p(?:50|90|95|99)|latency|error rates?|throughput|uptime|saturation|on call|observability|service health)\b/.test(t)
      && /\b(?:telemetry|service|latency|uptime|errors?|incidents?|observability|outages?|monitoring|alerts?|requests?|on call)\b/.test(t)) return 'health';
  if (accessMeasure.test(t) || /\b(?:budget variance|revenue (?:dashboard|report)|(?:checkout|funnel) conversion|actuals? (?:vs\.?|versus|against) (?:plan|budget|forecast))\b/.test(t)) return 'comparison';
  const metric = /\b(?:revenue|margin|sales|profit|net income|budget|actuals?|forecast|spend|costs?|earnings|expenses?|conversion|retention|traffic|sessions?|sign ?ups?|cash flow|pipeline coverage)\b/.test(t);
  const comparison = /\b(?:compare|comparing|comparison|versus|vs|variance|against|change from|previous (?:period|quarter|month|week)|last year|year over year|yoy|drill ?(?:down|into)|baseline|read only|forecast vs)\b/.test(t);
  if (metric && comparison && !/\b(?:personal budget|budgeting app|categorize transactions|log expenses|expense tracker)\b/.test(t)) return 'comparison';
}

export function operatingKind(t) {
  if (/\b(?:support|help ?desk|tickets?|service desk)\b/.test(t) &&
      /\b(?:triage|sla|breaches?|overdue|workload|reassign\w*|escalat\w*)\b/.test(t)) return 'triage';
  if (/\bpurchase orders?\b/.test(t) && /\b(?:approve|approvals?|reject|decline)\b/.test(t)) return 'procurement';
}

export function readingKind(t) {
  if (/\b(?:portfolio|commission(?:s|ed)?|editorial (?:studio|design|agency)|checkout|shopping (?:cart|bag)|add to (?:cart|bag)|online store|storefront|gift shop|shop for|buy|selling|product detail|print shop|subscription checkout)\b/.test(t)) return;
  // Treat an annual report as the publication only when it is the subject.
  // A software company can publish one, or sell a tool for making one.
  const text = t.replace(/[-_]+/g, ' ');
  if (/\bannual (?:financial )?reports?\b/.test(text) &&
      !/\b(?:include|link to|with|download|designing|creating) (?:\w+ ){0,3}annual (?:financial )?reports?\b/.test(text) &&
      !/\b(?:dashboard|workflow|report (?:generator|builder|editor|maker|templates?|design (?:studio|agency|services?))|(?:apps?|software|platforms?|tools?)(?! compan(?:y|ies)\b))\b/.test(text)) return 'annualReport';
  if (/\b(?:exhibitions?|retrospective|gallery show|wall labels?)\b/.test(t) &&
      !/\b(?:exhibition design|trade show|stand builder|conference|schedule builder|exhibition software)\b/.test(t)) return 'exhibition';
  if (/\b(?:magazine|periodical|newspaper|news site|literary (?:journal|quarterly|review)|publication|journal of|issue archive)\b/.test(t) &&
      !/\b(?:subscription (?:page|plans?)|publisher software|magazine app|advertising|media kit)\b/.test(t)) return 'publication';
}

// Each entry follows one piece of information across the whole design.
// Keep details conditional on what the brief and the source data support.
export const screenJourneys = {
  directory: {
    lead:'Show what distinguishes one person or account from the next. Use an available detail such as team, location or member number.',
    phone:'Pair the name and distinguishing field before secondary details. Let long names wrap.',
    check:'Compare two similar names. Where details open, follow the second record and return to the same selection with the original filters intact.',
    composition:'Set a common edge for scanning names. Give the next column to the detail people compare. Check the rhythm with short, long and missing values beside one another.',
    change:'Narrowing the list keeps the information that distinguishes each match visible.',
    next:'On return, restore focus and reading position at the same record.',
    study:'Compare two records that share a name. Check whether someone can tell them apart using only the supplied text at both widths.'
  },
  upgrade: {
    lead:'What does this plan unlock for the task in progress? Show the charge today, billing interval and renewal price in the store’s currency. Show a trial only when eligible and include the first charge date.',
    phone:'Keep the full terms beside the action at larger text sizes. Keep Close reachable above the safe area. Include Restore Purchases where supported.',
    check:'Use a store sandbox or local fixture. Switch plans, cancel the sheet and return. Try a double tap and an interrupted payment. Check the receipt before retrying. On confirmed failure preserve the selection and offer a retry.',
    composition:'Set the recurring amount and interval together. Align like charges across options. Give the selected plan a clear text or shape cue. Check the longest local price beside the action without hiding the exit.',
    change:'Choosing a plan updates its terms and action together. Unlock access only after verified success.',
    next:'Return to the same task. Dismissing the offer preserves the work and current access.',
    study:'Compare the same offer for an eligible and an ineligible account. Trace the charge, date and plan from selection to the payment sheet. With no price available, offer to reload it.'
  },
  careers: {
    lead:'Which opening fits the applicant? Pair the role with its team, location and working conditions. Use a specific responsibility from the supplied description to distinguish similar jobs.',
    phone:'Let the longest job title wrap above its location and work arrangement. Keep any restrictions on remote work visible beside the role.',
    check:'Where filters exist, narrow to no matches and clear one condition. Open a role and check the description and application destination against the same listing. Stop before submitting.',
    composition:'Give the title the strongest line. Align location and work arrangement across openings. Carry that order into the description, then narrow the measure for reading responsibilities.',
    change:'Opening a role carries the same title, team and location into the description and application link.',
    next:'Back restores the filters, focus and reading position at the same role.',
    study:'Compare two openings with the same title in different locations. Verify that the working conditions and next step still identify the right one on a phone.'
  },
  services: {
    lead:'What does the practice help with, who does that work and how can a visitor reach them? Use the client’s own problem to distinguish similar services.',
    phone:'Carry the service name and scope from the overview to its detail. Keep a relevant person or enquiry route within reach. Keep careers and client enquiries distinct.',
    check:'Choose between two similar services. Follow the one that fits, identify who handles it and check the contact destination. If hiring is included, confirm a candidate reaches the right role and application instructions.',
    composition:'Give a short service explanation more room than its category. Use real work, a useful example or the people doing it to establish trust. Let the next view expand that evidence. Keep staff names attached to their roles.',
    change:'Choosing a service reveals its scope, the people responsible and the relevant contact route.',
    next:'Return to the same place in the service list or follow the named contact.',
    study:'Compare how a client and a candidate reach different destinations. Check the first meaningful link in each path and the point where those paths diverge.'
  },
  comparison: {
    lead:'What changed against the baseline, and which group explains the gap? Put the measure, period, unit and comparison together. Follow the largest meaningful difference into its source.',
    phone:'Keep the selected period and baseline visible above the ranked contributors. Pair each name with the signed difference. Put the exact values a tap away.',
    check:'Trace a variance from summary to a contributor and back. Reconcile the values, units and time window with the source. Check a zero baseline, missing data and a partial period separately.',
    composition:'Align the total and its comparator on one baseline. If direction matters, anchor both gains and losses to the same zero. Let the largest contributor lead into the breakdown. Use a shared number column to compare rows. If the task is to explain a gap, give it more weight than the gross total. Show offsetting amounts with their signs.',
    change:'Selecting a period or contributor updates the heading, comparison and supporting records together.',
    next:'Return to the same period, filters, focus and scroll position. Show which data the comparison covers.',
    study:'Compare a small shortfall with a large gain. Separate percentage points from percent change. A lower cost can be favourable. Explain the direction in words before assigning colour.'
  },
  cohort: {
    lead:'Which groups changed at the same age? State the entry event, denominator and observation window. Compare equivalent intervals and mark future intervals as unavailable.',
    phone:'Keep group names and the selected age together. Offer an exact reading for the selected cell, with the numerator, denominator and unit. Preserve the comparison when the grid scrolls.',
    check:'Choose an older group and a recent one. Verify the rate from source counts. Distinguish a measured zero, an empty group and a period that has not elapsed. Return to the same row and column.',
    composition:'Use aligned intervals to reveal where groups diverge. Carry one selected column through the comparison. Label the scale in the units people use. Check the pattern in greyscale and the numbers with keys.',
    change:'The selected interval connects the cohort comparison to its underlying counts. Missing observations stay distinct from zero.',
    next:'Move to the same interval in another group without resetting the first selection.',
    study:'Set a mature cohort beside the newest one. Check that the same shade means the same value in both and that the newest group never appears to have failed in the future.'
  },
  health: {
    lead:'Is a service degraded, when did it start and who is affected? Put the selected service, time window, freshness and normal range next to the signal that changed.',
    phone:'Carry the same time window across the related signals. Keep the selected instant and value readable without hover. Let the incident evidence follow in reading order.',
    check:'Inspect a spike beside a quiet interval. Align timestamps and units across signals. Try delayed samples and a gap. A refresh must keep the inspected time, service and reading position.',
    composition:'Use one time axis across related plots. Align the incident boundary, annotate the first real deviation and keep unrelated units on separate scales. Give gaps in telemetry a visible break.',
    change:'Inspecting one timestamp lines up the signals and events for that instant, even while new samples arrive.',
    next:'Return to the live window deliberately. Make the time zone and last successful sample visible.',
    study:'Check whether the same interval tells a coherent story at a glance and with exact values. A slow percentile and high request volume can coincide without proving a cause.'
  },
  triage: {
    lead:'Which ticket risks a breach, who owns it and who has capacity? Keep the queue, ticket history and workload connected by the same ticket ID, owner and deadline.',
    phone:'Show urgency, requester, owner and remaining time in the queue. Carry the ticket title into detail. Keep an unsent reply with that ticket when inspecting another assignee.',
    check:'Filter to an at-risk ticket. Reassign it in a fixture and verify both workloads and the queue. Reject a second assignment and preserve the reply draft. Return to the same filtered queue and a reachable row.',
    composition:'Read one column of deadlines without moving your eye sideways. Keep that edge fixed across a short subject, a wrapped one and an unassigned request. Group each subject with its sender. In detail, put the proposed change beside the current value before the reply. When names match, emphasize the differing identifiers beside the action.',
    change:'A confirmed reassignment changes the named owner and the two affected workload counts. A failed one leaves all three intact.',
    next:'Keep the active filter. If the ticket leaves the queue, focus its next neighbour or explain why the list is empty.',
    study:'Inspect the same ticket as a queue row, a conversation and an assignment. Match its identity and deadline across all three. Compare a breach with a long routine request.'
  },
  procurement: {
    lead:'Which purchase order needs a decision and what would approval commit? Show the supplier, amount, currency and exception beside the evidence. Separate ordered stock from received stock.',
    phone:'Keep the order number, total and decision in reach. Show each line with its quantity, unit cost and extended price. Keep any approval limits visible.',
    check:'Reconcile one order against its line items. Decline a test order and simulate a failed approval. Confirm that retry commits once and approval alone never increases on-hand stock.',
    composition:'Use the purchase order as the visual anchor. Align line totals with the order total and mark the field that needs review. Keep the supplier and order identity visible in the queue and detail.',
    change:'A completed decision changes the order status and pending count. Physical stock changes only on receipt.',
    next:'Return to the same queue and verify the next decision remains reachable.',
    study:'Compare one routine order with one over the approval limit. Check permission, amount and consequence before enabling the action.'
  },
  launch: {
    lead:'Choose an actual piece, material or stage in the process that demonstrates the launch promise. Let people see the whole and then the detail that explains it.',
    phone:'Preserve the identifying detail on a phone. Put the requested action beside the piece or edition it concerns.',
    check:'Follow the requested action. Verify the same piece, launch details and next step. Return to the same selection in the collection.',
    composition:'Let one object set the opening scale. Move close to show a decision in its making. For comparison, show peers under matched conditions at a common scale.',
    change:'The selected piece keeps its name, finish and identifying detail through the next step.',
    next:'Carry the selection into the action in the brief. Check its result and the route back.',
    study:'Test whether the piece remains recognisable across a large image, a small detail and its destination. Remove a repeat that adds no information.'
  },
  annualReport: {
    lead:'What changed this year? Pair one result with the prior year’s figure when comparable. Connect the explanation to the statement or note that supports it.',
    phone:'Keep each figure with its row label, year and unit. Give wide tables their own scroll area and keep the column headers in reach.',
    check:'Trace one figure from the letter or summary to its source. Check the year, division, unit and rounding. Open any offered download and verify the document itself.',
    composition:'Give the letter a narrow reading column. Widen for the financial statements, align the figures by decimal point and keep note references beside their rows.',
    change:'Where readers can switch years or divisions, keep the heading, figures, notes and available documents in agreement. Label company totals separately.',
    next:'Follow a note and use Back to recover the same selection, row and reading position.',
    study:'Compare a loss, a zero and a missing value. Preserve the sign, currency and scale when the table narrows.'
  },
  publication: {
    lead:'What is worth reading in this issue? Lead with a real title, byline and an opening passage or image. Set a different pace for the remaining pieces. Give older issues a clear route back.',
    phone:'Recompose the headline with the byline. Put captions next to their images. Keep the reading measure comfortable with enlarged text and preserve source order.',
    check:'Open a story from an older issue, follow a contributor and return. Verify the title, byline, image credit and issue. Test the direct article link and Back to the same place in the index.',
    composition:'Set the lead and a short item against the same text edge. Let the lead’s line breaks and opening material establish the pace. Narrow to a reading column for the article. Check the transition into a caption or pull quote in the middle of the piece.',
    change:'The selected title and author carry from the issue index to the article. The opening gives way to a comfortable reading measure.',
    next:'Continue within that issue or return to the exact entry in the archive.',
    study:'Set a long title and a short one on the same issue. Check the distinction between headline, standfirst, byline and body without relying on a photograph.'
  },
  exhibition: {
    lead:'Let a visitor understand the exhibition through a specific work. Keep artist, title, date and credit attached. For a physical show, make the venue and visiting dates easy to find.',
    phone:'Show the whole work at its natural proportions before an optional detail. Keep the wall label readable beside or below it. Check the subject at both crops.',
    check:'Open a work directly, inspect a detail and return to the same work in the sequence. Verify its caption and credit. For an in-person show, follow the visit link and check the venue, dates and hours.',
    composition:'Use the dimensions of the work to choose the opening crop. Give the label a consistent edge. Let the next work change the scale or context without forcing portrait and landscape pieces into identical frames.',
    change:'Inspecting a work reveals its detail and label. Returning preserves the original sequence and selection.',
    next:'Continue to the adjacent work or use the supplied visit information.',
    study:'Compare a tall work, a wide one and the longest credit. The viewer must be able to identify the artist and recover the full work at every size.'
  }
};
