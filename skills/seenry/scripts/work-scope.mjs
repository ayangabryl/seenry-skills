// Shared by the offline starter and the compact design direction.
// Return a fixed plan only. The brief may be private.
import {requestedText} from './intent.mjs';

export const scopes = ['edit','component','page','project'];

export function workScope(brief, {edit, surface, override} = {}) {
  if (override && scopes.includes(override)) return override;
  if (edit) return 'edit';
  const text = requestedText(brief).trim().replace(/^(?:(?:can|could|would) you |please |just |only )+/, '');
  const project = /\b(?:project[- ]wide|app[- ]wide|site[- ]wide|multi[- ]?(?:page|screen|route|view)|(?:across|throughout|all|multiple|every|several) (?:the |our |this |entire |whole )*(?:app|project|site|pages?|screens?|routes?|views?)|(?:list|queue|inbox|search|browse)\b.{0,45}\bdetails?\b.{0,45}\b(?:edit|back|save|return))\b/.test(text);
  // Read the requested object before its host ("a picker for a dashboard")
  // or its contents ("a dashboard with a picker").
  const head = text.split(/\b(?:for|with|on|inside|within|that|where|to|in|comparing|explaining)\b|[,.;:\n]/,1)[0];
  const part = /\b(?:geneva indexing drives?|four[- ]wheel tally counters?|rack[- ]and[- ]pinion linear carriages?|ratchet indices|ratchet index(?:es)?|hydraulic piston demonstrators?|pulley demonstrators?|two[- ]pan balances?|iris apertures?|slide[- ]rule(?: indices| index)?|folding rulers?|calipers?|abac(?:us|uses|i)|compass(?:es)?|hourglass timers?|levers?|faders?|widgets?|components?|cards?|navbars?|tooltips?|steppers?|action sheets?|(?:language|currency|country|theme) selectors?|buttons?|sliders?|dials?|switch(?:es|ers?)?|toggles?|pickers?|dropdowns?|menus?|popovers?|tabs?|drawers?|modals?|dialogs?|banners?|toolbars?|sidebars?|toasts?|accordions?|carousels?|inputs?|fields?|badges?|chips?|spinners?|loaders?|progress bars?|segmented controls?|range controls?|date ranges?|bottom sheets?|filters?|avatars?)\b/;
  const whole = /\b(?:website|site|home ?page|page|screen|dashboard|app|application|workspace|portfolio|storefront|platform|checkout|product|board|portal|queue|console|editor|tool|flow|guide|documentation|library|system)s?$/;
  const noun = head.trim();
  const namedControl = /\b(?:tactile|rotary|mechanical|analog(?:ue)?|range|segmented)\b.*\b(?:controls?|selectors?|rockers?|(?:mixing|control) pads?)$/.test(noun);
  const namedMechanism = (/\b(?:tactile mechanical|mechanical tactile)\b/.test(noun)
    || /\btactile\b.*\b(?:demonstrators?|teaching components?)$/.test(noun))
    && !/\b(?:experience|exhibits?|exhibition|installation|showcase|theme|themed|simulators?|viewers?|browsers?)\b/.test(noun);
  const partFirst = (part.test(noun)||namedControl||namedMechanism) && !whole.test(noun)
    && !/\b(?:gift|credit|debit|business|greeting|post|membership) cards?\b/.test(noun);
  // A preservation request can name its existing host before the edit verb.
  const changeText = text.replace(/^(?:on|in|within) (?:an? |the |our |this )?(?:existing|approved|current)\b[^,;:\n]{0,120}[,;:]\s*/, '');
  const preserve = /^(?:keep|preserve) (?:the |our |this )?(?:existing|approved|current)\b.*\b(?:except|only|just)\b/.test(text)
    || /^(?:keep|preserve) (?:the |our |this )?(?:existing|approved|current)\b[^.!?\n]{1,180}[.!]\s+(?:add|adjust|fix|change|update|replace|remove)\b/.test(text)
    || /^keep\b.{1,140}\bunchanged\s+(?:except|apart from)\b/.test(text);
  const localChange = preserve || /^(?:fix|repair|prevent|stop|remove|adjust|tweak|tighten|resize|align|polish|animate|restyle|change|move|reduce|increase|decrease|smooth|replace|correct|update|improve|add)\b/.test(changeText)
    || /^(?:make|keep)\b.*\b(?:responsive|smaller|bigger|larger|sticky|aligned|scrollable|stable|consistent|accessible|still|fixed|work)\b/.test(changeText)
    || /\b(?:layout shifts?|scroll(?:bar)? (?:jumps?|drift|shifts?|lock)|jumps? when|shifts? when|loses? (?:my |its )?(?:place|focus|position))\b/.test(text) && !/^(?:build|create|design)\b/.test(text);
  if (localChange && (preserve || part.test(text) || /^animate\b/.test(text) || /\b(?:shift\w*|scroll\w*|jump\w*|gutter|spacing|gap|margin|padding|font|weight|color|colour|focus|width|height|alignment|animation|motion|transition|overflow|clipping|table|rows?|cards?|layout|header|footer|nav(?:igation)?|label|form|logo|icon|responsive|breakpoint|wrap\w*)\b/.test(text))) return 'edit';
  if (surface === 'component' || (partFirst && !project)) return 'component';
  return project ? 'project' : 'page';
}

export const continuity = 'Use one shared component and data source for each repeated role. Build a dense view and its quietest neighbour with their own meaningful records and states. Keep type, controls, colours and rhythm consistent. At the first collision, reflow around the same record, value and next action. Check both sides of the breakpoint.';
export const stable = 'Scroll the page and any inner list first. Open, reverse halfway and reopen. Check focus, visible anchors and peak drift in both scroll owners and visual viewport, including classic scrollbars. See references/stability.md.';
export const projectCheck = 'Follow the same record into another view and back, including the opened decision at 200% text. Verify filters, saved value, focus and position. Compare shared controls with scripts/component_compare.mjs at matching widths and themes.';
const delivery = 'Try keyboard and touch, 200% text, short landscape, reduced motion and 320px, 390px and 1440px in the supported themes. Verify the delivered result in Chromium and WebKit. Report unchecked cases.';
const scopedPlans = {
  edit: {
    job: 'Preserve the approved structure, content and unrelated choices. Reproduce the problem in the smallest affected state.',
    build: 'Use the approved component and tokens. Compare an unchanged sibling before and after with scripts/component_compare.mjs. Fix the cause at the narrowest shared owner. Keep the original focus and reading order.',
    check: 'Check adjacent states, the longest label and the nearest breakpoint. ' + stable,
    delivery
  },
  component: {
    job: 'Build just the requested component in its real context. Match the nearest sibling. Without one, choose type, scale and material from the object being handled.',
    build: 'Make one detail explain the value or action. Bind the readout, accessible value and motion to the same state. Reserve space for the widest value. Anchor movement at the point of input and keep adjacent targets still.',
    check: 'Try the main action beside a real sibling. Verify a changed result beyond the control, cancellation and recovery. Repeat with a second input mid-motion and with reduced motion.',
    delivery
  }
};

// A cue can belong to one control inside a larger project. Preserve the
// project task and append only the specific check the brief warrants.
export function inputCheck(brief) {
  const text = requestedText(brief);
  if (/\b(?:as[- ]captured)[-/ ]north[- ]up\b/.test(text) && /\b(?:astronomical|star|plate)\b/.test(text))
    return 'Keep the exact plate/star pair, original star art and capture angle canonical. Resolve the actual visible selected star through its live transform before changing orientation, compensate both independent scroll axes after the rotation and preserve the current reading point when the star is outside view. Keep the original crop with neutral pan slack when exact rotation would otherwise be unreachable, and normalize numerically near-integer scroll requests before native scrolling to avoid cumulative rounding drift. Verify the actual north direction and handedness, all capture angles, reachable scroll boundaries, root/index positions and repeated reverse/reload. Reserve a stable orientation control footprint and measure fallback versus loaded heading wraps; use a metric-compatible readable fallback. Retain latest explicit travel through delayed local font/layout readiness.';
  if (/\bembossing pressure\b/.test(text) && /\b(?:depth detents|offset relief|raised.*stamp)\b/.test(text))
    return 'Use one current painted depth to determine the actual face-to-relief vector length, direction, opacity and any magnified explanatory detail. Independently measure the live geometry and readout at zero, both endpoints, all detents and interrupted reversal frames; use the local svgPathBounds assertion for visible filled relief bounds when applicable. Zero relief must have no visible displaced paint. Keep the original cut and control footprint intact, lock Save during motion and verify native cancellation, keyboard endpoints, reduced motion and exact reload.';
  if (/\bcyanotype\b/.test(text) && /\b(?:tonal field guide|tonal sample strip|painted swatches)\b/.test(text))
    return 'Derive the plate, exact declared color labels and every corresponding swatch from the same selected specimen. Sample actual rendered pixels at solid interior points in the plate and strip using local rasterColorSamples, and reject stale paint even when the text is correct. Keep each useful tonal interpretation and original print mark clear; reflow the compact strip at the content breakpoint, exercise selection, deliberate reveal, local font fallback and reload.';
  if (/\b(?:paint batch review|coverage reconciliation)\b/.test(text) && /\b(?:250 ml cans|panel width and height|coverage model)\b/.test(text))
    return 'Keep exact whole-number centimetres, coats and can count canonical. Calculate required coat area and available coverage in integer square centimetres and compare before formatting. Check exact equality, one-unit excess, invalid dimensions and stock limit independently. Draw the actual panel at one shared scale for both axes with aligned dimension endpoints and no fabricated invalid shape; verify proportional bounds locally. Keep the opened coverage arithmetic and close action reachable at short enlarged heights, recover invoking focus and reject late focus theft from the next real input, retain exact committed batch and independent draft, repeated Save, handoff, reload and record-owned prior Undo.';
  if (/\b(?:catalog|catalogue)[-/ ](?:field|excavation) notation\b/.test(text) && /\b(?:fragment|excavation context|rim profile)\b/.test(text))
    return 'Keep the exact accession and excavation context as independent identifiers, including repeated field notations. Switch only their requested presentation and retain the original plate, order and existing selected row. Reserve the wider control and longer rendered heading before changing the visible label. Restore the detail, index and root positions after the actual saved font/layout is ready; a deliberate user movement supersedes a pending restore. Test duplicate contexts, the actual visible identity pair, both scroll owners, latest focused anchor and reload.';
  if (/\bpantograph\b/.test(text) && /\b(?:parallelogram links|tracer detents|output pen)\b/.test(text))
    return 'Solve every joint from the declared scale relationship and fixed link lengths at the current painted tracer position. Independently measure the four actual directed link lengths, shared attachments, parallel opposite edges, origin/tracer/output alignment and exact output ratio at each detent and intermediate reversal frame. Bind readouts to the painted geometry, reserve their widest state at the content breakpoint, lock Save during motion and verify native cancellation, keyboard endpoints, reduced motion and reload.';
  if (/\bcloud classification field guide\b/.test(text) && /\b(?:altitude scale|base and top bands|cloud silhouettes)\b/.test(text))
    return 'Draw all selected structures against one declared altitude coordinate system. Measure the actual transformed outline extents, base and top lines against the stated band, and the physical scale ticks. Keep distinct silhouettes and useful identification text, verify actual containment and annotation clearance for every choice at enlarged text, fallback fonts and reload. Label the altitude intervals as declared teaching examples.';
  if (/\bspoke inventory reconciliation\b/.test(text) && /\b(?:combined stock|alternating rim marks|32[- ]hole wheel)\b/.test(text))
    return 'Validate exact integral counts and required left/right alternation for the declared rim, then aggregate both sides by identical stock length before comparing against available quantities. Reject blank or mismatched allocations without fabricated marks. Verify every actual rendered rim mark in angular order, centre/radius, side and length with the local svgCircleRing assertion when applicable against the wheel and exact required/available readout. Keep an opened stock explanation and close action reachable at short enlarged heights; recover invoking focus. Retain independent draft, committed wheel-owned decision and prior Undo through repeated Save, filter, handoff and reload.';
  if (/\bmicrofilm inspection reader\b/.test(text) && /\b(?:magnification|inspection mark)\b/.test(text))
    return 'Resolve the actual selected inspection mark in the film coordinate system before magnification; after changing scale, adjust the independent film scroll to retain that same visible viewport point. If it is outside view, preserve the current reading anchor and respect the actually reachable scroll limit, which can differ from the nominal scroll extent with stable gutters. Verify both axes, the root and index scroll owners, intermediate frames, exact artwork/frame identity, reverse scaling, keyboard and reload without treating deliberate pan as drift.';
  if (/\bcentrifugal governor\b/.test(text) && /\b(?:flyweight|sleeve[- ]displacement|constant[- ]length links)\b/.test(text))
    return 'Derive both flyweight centres and the sleeve pin from one current painted angle and the fixed link lengths. Independently measure symmetry, all four actual directed link lengths and their attachments to upper pivot, weights and sleeve across every detent and intermediate reversal frame. Bind angle and sleeve readout to the same painted geometry, lock Save during motion, verify native cancellation, keyboard endpoints, reduced motion and exact reload.';
  if (/\breed[- ]structure field guide\b/.test(text) && /\b(?:opening clearance|airflow direction)\b/.test(text))
    return 'Measure opening clearance between the actual two selected surfaces along the stated axis. Verify the directed dimension endpoints and opening text, then sample the actual airflow centreline through the open region and inspect the arrow direction. Keep the selected silent section, useful explanation and annotations coherent through enlarged text, local font fallback and reload.';
  if (/\bseal reconciliation\b/.test(text) && /\b(?:alternating[- ]weight check digit|seven[- ]digit seal)\b/.test(text))
    return 'Keep the seal as an exact seven-character digit string, including leading zeros. Apply alternating weights from the first payload digit, verify a correct and wrong one-leading-zero checksum and reject invalid inputs without fabricating marks. Compare the exact exclusive seal with other records and check all seven actual rendered digit positions and check-cell identity, using the local svgTextStrip assertion when applicable. Keep draft and committed seal distinct, repeat Save idempotently and retain the same sample and prior state through filter, handoff, reload and Undo.';
  if (/\bcommon[- ]name\/scientific[- ]name\b/.test(text) && /\b(?:cultivar|accented name|accession)\b/.test(text))
    return 'Keep accession and cultivar identity exact, including accents and punctuation; a shared common or scientific name never identifies a unique record. Switch only the requested display and its language/type treatment, retain original list order and artwork, and reserve the longer rendered name using out-of-flow measurement so a temporary shorter specimen cannot clamp root scroll, and keep the toggle footprint stable. Verify duplicate-name specimens, actual visible text, a readable local-font fallback during loading, latest focused/row anchors, both scroll owners and reload.';
  if (/\bscissor[- ]lift\b/.test(text) && /\b(?:crossed links|hinge and platform|platform[- ]height)\b/.test(text))
    return 'Solve horizontal span from the fixed link length and current painted height. Measure both actual directed link endpoints and lengths, their common hinge midpoint and each base/platform attachment at every detent and intermediate reversal frame. Keep the platform level and the live height coherent with geometry, lock Save during motion, then verify keyboard endpoints, native cancellation, reduced motion and exact reload.';
  if (/\bleaf venation field guide\b/.test(text) && /\b(?:vein branching|vein containment|pinnate|palmate)\b/.test(text))
    return 'Trace each actual vein centreline inside its rendered blade with the local svgPathWithinFill check, including the tip and branch/attachment endpoints. Reconcile true midrib, radiating or lengthwise structure, actual mark count and continuous petiole contact with the stated pattern. Check meaningful annotation containment, choice and label readability at enlarged text, local font fallback and exact reload.';
  if (/\b(?:bookbinding imposition|signature imposition|folio reconciliation)\b/.test(text) && /\b(?:complementary page[- ]pair|two[- ]sided print|unique folio)\b/.test(text))
    return 'Verify all exact folios occur once, every complementary pair and the intended left/right order on each actual front and back. Inspect the rendered print reverse for upright glyphs, orientation marks and actual face order; check printed page count against the exact number of faces, including WebKit print-media evidence. Retain the exact job and committed signature, separate draft, repeat Save idempotently, and verify handoff, reload and record-owned prior Undo.';
  if (/\b12[- ]hour\/24[- ]hour\b/.test(text) && /\b(?:midnight|noon|next[- ]day identity)\b/.test(text))
    return 'Keep absolute service minutes and the day offset canonical. Verify midnight is 12 AM, noon is 12 PM and the next-day marker survives either display mode. Toggle only the requested reading, preserve the existing list and artwork, reserve the same control footprint and reflow the label/readout together at the first content collision. Retain the latest visible focused and selected-row anchors during delayed local font reflow; deliberate travel supersedes pending restoration. Test the real boundary values, both scroll owners, keyboard and reload.';
  if (/\beccentric cam\b/.test(text) && /\b(?:roller|contact model)\b/.test(text))
    return 'Solve the constrained roller centre from the exact rotated cam centre and sum of both radii. Independently measure actual centre distance and constant radii (local svgCircleClearance check), and the guide axis at every detent and intermediate reversal frame. Bind the live angle and displacement readout to that same painted geometry, reserve the widest value, lock Save during motion, and check native cancellation, keyboard endpoints, reduced motion and exact reload.';
  if (/\bstratigraphy field guide\b/.test(text) && /\b(?:angular unconformity|fault|shared boundary geometry)\b/.test(text))
    return 'Derive neighboring strata from shared boundaries and verify actual sampled layer coverage, distinguishing the intended exposed surface from an accidental void or overlapping layer. Correlate every displaced interface with the declared offset, verify each label sits inside its own layer and its boundary annotation stays contained and clear. Keep ordered interpretation and the selected cross-section coherent at enlarged text, fallback font and reload.';
  if (/\bbooking interval review\b/.test(text) && /\b(?:half[- ]open interval|adjacent non[- ]overlapping)\b/.test(text))
    return 'Validate canonical whole-minute start and end with start strictly before end. Compare half-open intervals using strict overlap on both endpoints; accept adjacency before and after, reject one-minute overlap, blank and reversed intervals, and show no fabricated window or mark. Reconcile actual occupied/proposed endpoints and duration. Explain the exact shared interval when there is a conflict; if shown in an overlay, verify actual containment and a visible close action at short enlarged heights, focus recovery and deliberate scroll. Copy committed fields into an independent draft, preserve record-owned prior state across repeated Save and reload, and verify exact garment identity, filter, handoff and Undo.';
  if (/\bgram[- ]to[- ]ounce\b/.test(text) && /\b(?:canonical integer grams|exact conversion constant)\b/.test(text))
    return 'Keep canonical integer grams untouched and calculate displayed ounces from the exact declared conversion constant, rounding only the final display. Check a rounding boundary against independent arithmetic, each ingredient and recipe, repeated toggles and reload. Update the selected row in place, retain the original illustration and both scroll positions. Reserve the same toggle footprint in both states so its label cannot change wrapping or clamp the root scroll at a content breakpoint; ensure the full conversion constant wraps at enlarged text.';
  if (/\bspirit[- ]level\b/.test(text) && /\b(?:bubble displacement|inclination detents)\b/.test(text))
    return 'Derive the actual tube centreline, bubble centre and tangent orientation from the declared model and the same current painted inclination. Sample centre, tangent, conserved bubble size and live readout at every detent and intermediate reversal frame. Reserve the widest readout, lock Save during motion, and verify native cancellation, keyboard endpoints, exact saved reload and reduced-motion reset.';
  if (/\bknot field guide\b/.test(text) && /\b(?:rope[- ]path|crossing annotations)\b/.test(text))
    return 'Tie each end and crossing annotation to the actual selected rope geometry. Derive the overpass from the same centreline at a real crossing and independently sample the overlay against that path with the local svgPathProximity check, avoiding ghost rope strokes. Check visible strand order, meaningful structure, annotation containment and separation, every choice, font failure and reload. Clearly identify a schematic teaching diagram.';
  if (/\bresistance reconciliation\b/.test(text) && /\b(?:series[- ]parallel equivalent resistance|current limit)\b/.test(text))
    return 'Validate positive exact resistor inputs separately from an open branch and reject invalid values without a fabricated reading. Reduce the equivalent resistance and current as exact fractions and compare the inclusive current limit before rounding. Verify actual circuit branch geometry and labels, committed versus draft status, repeated Save, same board handoff, reload and board-owned prior Undo.';
  if (/\bfilm[- ]frame bookmark\b/.test(text) && /\b(?:roll and frame identity|independent scrolling position)\b/.test(text))
    return 'Store the exact roll-and-frame pair, including leading zeros, and update the existing selected frame mark without replacing its scroll owner or changing photograph geometry. Bookmark the same frame number on two different rolls, repeat Save, Undo and reload. Reserve the photo slot during a failed local image and keep its exact identity readable on retry. Measure both actual scroll owners, visible anchors and focus before and after a real action.';
  if (/\bgeneva indexing drive\b/.test(text) && /\b(?:dwell and drive|engaged drive pin)\b/.test(text))
    return 'Derive the driven wheel angle from the actual crank pin during its engagement arc and keep the wheel still through both dwell intervals. Sample actual pin-to-slot alignment and signed movement at intermediate frames, quarter-turn endpoints and a reversed interruption. Lock Save until a real indexed position; verify cancellation, reduced motion and exact reload/reset.';
  if (/\broof drainage details\b/.test(text) && /\b(?:rise and run|slope percentages)\b/.test(text))
    return 'Use the same declared scale for both axes. Independently measure each rendered slope and its rise/run dimension endpoints, including the shorter run and the small true rise. Align the outline and annotation with the selected section, preserve the useful explanation and choice through enlarged text, local font fallback and reload.';
  if (/\btwo[- ]side bevel review\b/.test(text) && /\b(?:included[- ]angle rule|edge directions)\b/.test(text))
    return 'Validate exact whole side angles and equality to the required included angle, rejecting both under and over. Derive both actual edge directions from the same side angles relative to the centreline, not a rounded readout or an incorrect projected length. Retain the exact blade identity and unchanged side through filter, repeated Save, handoff, reload and prior committed Undo.';
  if (/\bpickup[- ]location change\b/.test(text) && /\b(?:reversible popover|until confirmed)\b/.test(text))
    return 'Keep the saved location, draft choice and prior committed value separate. Verify an unconfirmed choice, Cancel, Escape, repeat Confirm and exact reload/Undo. In the actual opened panel check its own horizontal overflow, scrollable actions at enlarged text, invoking focus recovery, unchanged artwork and reading position after deliberate panel travel.';
  if (/\btwo[- ]tab safety latch\b/.test(text) && /\b(?:simultaneous press|spring[- ]loaded)\b/.test(text))
    return 'Track each actual pointer owner independently and require overlapping presses on distinct tabs. Cancel one pending pointer, release the other, reject repeat presses on one tab and keep the saved latch untouched until Save. Provide a separate sequential keyboard path, verify exact bolt-to-catch clearance during real release, reduced motion and reload/reset.';
  if (/\b(?:repair workshop application guide|application[- ]step selector)\b/.test(text) && /\b(?:form fragment|annotated form)\b/.test(text))
    return 'Link each application step to a distinct useful instruction and the actual corresponding form field. Verify the rendered highlight bounds and annotation endpoint move with the selected field, preserve the original readable form and choice through enlarged text, font fallback and reload.';
  if (/\bingredient substitution review\b/.test(text) && /\b(?:declared allergen matrix|allergen identities)\b/.test(text))
    return 'Compare the union of declared allergens across the unchanged base ingredients and the exact substitute with the stated avoidance set. Reject a locally compatible substitute when another ingredient conflicts, retain the saved meal, and reconcile visible ingredient marks, allergen identities, filter, handoff, repeated Save, reload and prior committed Undo. Clearly label the fictional teaching matrix.';
  if (/\b(?:humidity alert threshold|upper humidity alert)\b/.test(text) && /\b(?:exact tenths|current reading)\b/.test(text))
    return 'Keep the reading and threshold in canonical integer tenths. Reject excess precision and invalid bounds, check the exact inclusive alert boundary and repeated Save, then restore the prior committed threshold with Undo after reload. Preserve the original illustration, identity and reading position.';
  if (/\bfour[- ]wheel tally counter\b/.test(text) && /\b(?:decimal carry|borrow|wrap)\b/.test(text))
    return 'Verify actual visible digits and one-row directional travel on every affected wheel at decimal carry, borrow and both wrap endpoints. Keep the unaffected wheels still; reverse from the current painted position on interrupted input. Try native hold cancellation, exact four-digit saved reload, reduced motion and reset.';
  if (/\bhalftone field guide\b/.test(text) && /\b(?:dot[- ]screen plates|pitch)\b/.test(text))
    return 'Derive every plate from its declared rows, columns and pitch. Independently measure actual mark count, both centre spacings and containment rather than trusting the caption; distinguish the selected plates at equal scale. Verify each choice, readable type, local font fallback and reload.';
  if (/\bdilution review\b/.test(text) && /\b(?:fixed total|rational factor|proportional fill)\b/.test(text))
    return 'Validate the exact sample bounds and invalid precision, calculate the diluent from the fixed total and reduce the dilution factor as an exact fraction. Handle zero as undefined. Measure actual contiguous proportional fill and total height, then check filter, same sample handoff, repeated Save, reload and prior committed Undo.';
  if (/\benglish and arabic caption switch\b/.test(text) && /\b(?:bidirectional text|intact accession)\b/.test(text))
    return 'Scope language and direction to the changed caption. Isolate the unchanged Latin accession in the Arabic text, verify actual rendered reading order, Arabic glyphs and line spacing, and preserve the original page direction, artwork, focus and reading position. Try both languages, font fallback and exact reload at enlarged text.';
  if (/\brack[- ]and[- ]pinion linear carriage\b/.test(text) && /\b(?:tooth[- ]pitch detents|carriage travel)\b/.test(text))
    return 'Map each real pitch detent to its exact accessible travel and actual rack/gear geometry. Derive linear displacement and pinion angle from one current value and the same tooth pitch; compare them at endpoints and intermediate reversal frames, with visible engagement. Verify native cancellation, reduced motion and exact saved position after reload/reset.';
  if (/\bwing[- ]shape field guide\b/.test(text) && /\b(?:diagram span|aspect ratio)\b/.test(text))
    return 'Derive the displayed span and filled area from the actual selected silhouette; align both span marks with its extremities and calculate the ratio from that same geometry. Label the teaching model and rounding, preserve meaningful differences between silhouettes, and verify every choice, font fallback and exact reload.';
  if (/\bseam allowance review\b/.test(text) && /\b(?:uniform seam allowance|cut bounds)\b/.test(text))
    return 'Verify the exact minimum, values just outside the rule and invalid precision. Derive cut bounds from the stitch geometry plus the allowance on every edge, measure the rendered gap independently on all four sides, and keep grain marks and the same pattern identity visible. Check idempotent saves, prior committed Undo, filter and exact handoff/reload.';
  if (/\bdegrees[- ]minutes[- ]seconds\b/.test(text) && /\b(?:coordinate display switch|hemisphere identity)\b/.test(text))
    return 'Retain the exact signed coordinate at canonical precision. Round only the displayed arcseconds, normalize a 60-second or 60-minute carry, and retain the latitude/longitude hemisphere separately. Verify rounding boundaries, exact decimal return and reload, intact sample identity, original mark and reading position at enlarged text.';
  if (/\bratchet index\b/.test(text) && /\b(?:pawl|tooth engagement|thirty[- ]degree detents)\b/.test(text))
    return 'Map all twelve actual rim targets to their exact accessible angles. Measure rendered pawl-to-tooth contact, and sample the actual clockwise and counterclockwise seam travel at intermediate frames, including a rapid retarget from the current angle. Verify native cancellation, reduced motion, exact position and direction after reload and reset.';
  if (/\bfolded pamphlet\b/.test(text) && /\b(?:gathering diagrams|safe handling)\b/.test(text))
    return 'Link each selected observation to its exact instruction and actual crease, support or attachment mark. Show the support geometry under both sides with a free spine, check selected mark contrast against its backing, preserve the useful text and choice through local font failure and reload.';
  if (/\bgermination count review\b/.test(text) && /\b(?:fixed denominator|seed[- ]cell identities)\b/.test(text))
    return 'Validate integer counts including zero, the exact inclusive threshold, the full denominator and invalid values. Reconcile the visible ordered tally, each germinated cell identity and classification with the same count and sample. Keep labels separate from their symbols at enlarged text, then verify exact row-major order, filter, handoff, repeated saves, reload and prior committed Undo.';
  if (/\b(?:utc\/local time switch|clock[- ]change interval)\b/.test(text) && /\b(?:elapsed duration|reading position)\b/.test(text))
    return 'Keep canonical instants and compute elapsed duration from them. At a repeated autumn local hour show the time-zone offset or abbreviation for each endpoint, verify the distinct instants and exact reload, and preserve the original identity, artwork and reading position. Check enlarged text without fragmenting times.';
  if (/\bhydraulic piston demonstrator\b/.test(text) && /\b(?:conserved fluid volume|displacement detents)\b/.test(text))
    return 'Derive both piston displacements from the same transferred volume and visible piston-area ratio. Measure the actual widths, piston positions and filled fluid geometry at every marked detent; the drawn volume must stay conserved. Verify both endpoints, accessible values, native cancellation, keyboard, exact save/reload and reset.';
  if (/\bletterform field guide\b/.test(text) && /\b(?:baseline|x[- ]height)\b/.test(text))
    return 'Use actual rendered glyph metrics to locate the baseline and x-height annotation, and recheck them after the local font loads or fails. Compare the same original reading specimen at all offered sizes, including enlarged text, exact selected setting and reload. Keep labels readable and the editorial content useful without the font asset.';
  if (/\baccessory compatibility review\b/.test(text) && /\b(?:finite inventory|compatible cable)\b/.test(text))
    return 'Reject incompatible and already allocated accessories before committing. Reconcile every exact cable identity and stock owner, mark the actual connector type and compatibility visibly, and carry the same kit and accessory into handoff. Repeated saves must be idempotent; Undo restores the previous committed allocation, stock and filter after reload.';
  if (/\bdeposit and balance breakdown\b/.test(text) && /\bminor[- ]unit currency\b/.test(text))
    return 'Use integer minor units for the total, editable deposit and remaining balance. Check zero, one cent, exact total, overpayment, invalid precision and repeated saves. Undo the previous committed deposit and verify exact reload, original ticket identity, intact currency amounts and reading position at enlarged text.';
  if (/\bpulley demonstrator\b/.test(text) && /\b(?:reeving|supporting strands|pull force)\b/.test(text))
    return 'Tap each actual one-, two- and four-strand detent and measure the supporting rope segments, wheel centers and tangent connections. Compute the ideal force from the same strand count and load, label the ideal model, and verify exact accessible value, native cancellation, rapid input, save/reload and reset.';
  if (/\b(?:quiet enclosure|dog garden)\b/.test(text) && /\b(?:step[- ]free entries|water stations)\b/.test(text))
    return 'Match the exact opening windows, gate and water station to each enclosure. Highlight its actual route with sufficient graphical contrast against the path and backing, keep the common level entry fixed, and verify choice, checklist, font fallback and reload.';
  if (/\bregistration offset\b/.test(text) && /\b(?:screenprinting|registration marks|alignment tolerance)\b/.test(text))
    return 'Keep signed X and Y offsets in canonical precision and test each inclusive tolerance boundary, just outside each bound and malformed input. Verify actual marks at both distant corners and an enlarged registration detail on the same proportional geometry. Carry the edition-specific artwork and exact layer into handoff and reload; idempotent saves and Undo restore the prior committed offset and filter.';
  if (/\b(?:signal[- ]box|signal lever pair)\b/.test(text) && /\binterlock\w*\b/.test(text))
    return 'Exercise every offered detent on both levers, including the incompatible pair in both input orders. Compare the actual linkage and gate clearance for every admitted pair; a visually overlapping allowed gate is still a defect. Keep the exact pair and accessible value together, cancel a native hold without committing, verify rapid input, save/reload and reset.';
  if (/\btable availability\b/.test(text) && /\b(?:beginner session|quiet practice tables)\b/.test(text))
    return 'Show actual individual table identities and availability, not a generic group placeholder. Reconcile the exact free and occupied table counts, selected area, session time and step-free route together; check quiet practice, checklist and selection through font fallback and reload.';
  if (/\bdmx address\b/.test(text) && /\b(?:universe bounds|overlap rules|occupied channels)\b/.test(text))
    return 'Validate whole-number start and inclusive end against the universe and every other occupied interval, excluding the fixture itself. Test overlap, adjacent ranges and exact upper endpoint, reject invalid values before saving. Pair the full universe overview with a legible proportional address window that contains every proposed channel, reconcile actual occupied channels, and verify the same fixture and range at handoff and reload. Repeated saves are idempotent; Undo restores the prior committed allocation and filter counts.';
  if (/\bcanonical millimet(?:re|er) reading\b/.test(text) && /\b(?:inch|inches)\b/.test(text))
    return 'Keep one canonical millimetre measurement. Convert each display directly from it with explicit decimal precision and rounding, never from a previously rounded display. Toggle repeatedly and reload the exact unit preference; retain the original stake, station, complete measurement, focus and reading position at enlarged text.';
  if (/\btwo[- ]pan balance\b/.test(text) && /\b(?:mass|masses|mass placement)\b/.test(text))
    return 'Place each calibrated mass independently on the bench or either pan. Verify actual visible masses, each side total, signed difference, fixed pivot and level or correctly tilted beam from the same placement. Reverse before motion settles, cancel a native press before committing, exercise equal and unequal loads and save/reload the exact placement array.';
  if (/\bshowtimes\b/.test(text) && /\b(?:sensory[- ]friendly|dark[- ]room transition)\b/.test(text))
    return 'Put the actual showtime, duration, capacity, lighting and access conditions beside each choice. Selecting the sensory-friendly show changes its exact facts and actual aisle-light indication while the level entry remains fixed. Verify the same selected show and useful instructions after reload and font fallback.';
  if (/\bnumeric braille code\b/.test(text) && /\b(?:digit legend|dot identities)\b/.test(text))
    return 'Use explicit numeric sign and digit mappings. Reject a missing or extra dot, wrong digit or missing sign before saving. Check all six actual slots in each physical two-column cell and the exact raised subset, including a single-dot digit. Keep all six edit targets reachable at enlarged text, then verify identical room identity, pattern, handoff, filter, reload and Undo.';
  if (/\biris aperture\b/.test(text) && /\b(?:full[- ]stop|polygon opening)\b/.test(text))
    return 'Map every marked full stop to the actual hit coordinate and accessible value. Derive the opening radius inversely from the f-number and area from its square; compare actual polygon vertices, fixed center and relative area at each stop. Try both endpoints, keyboard, repeated input, native cancellation, exact save/reload and reset.';
  if (/\bassembly dependencies\b/.test(text) && /\b(?:required parts|dependency sequence)\b/.test(text))
    return 'Reject a step whose prerequisites or required parts are missing, including an attempted jump to the final step. Repeated completion must be idempotent. Verify the exact ordered completed steps, kit identity, actual part availability, filter counts and same handoff after reload, then Undo with invoking focus.';
  if (/\binspection note disclosure\b/.test(text) && /\b(?:accession|reading position)\b/.test(text))
    return 'Open and close the named inspection note by real touch and keyboard, verify the expanded state and unchanged artwork and accession. At enlarged text keep the full title and note readable; preserve the reading position and return focus on close.';
  if (/\bcollection windows?\b/.test(text) && /\b(?:sorting station|indoor alternative)\b/.test(text))
    return 'Select each collection or sorting station and compare the exact time, capacity, access route and highlighted map mark. Keep the neighboring choices still, verify the indoor alternative, accepted-item instructions, checklist and exact selected station after reload and font fallback.';
  if (/\bsigned length comparison\b/.test(text) && /\btolerance\b/.test(text))
    return 'Keep the reference measurement and exact decimal precision separately. Verify the signed negative and positive tolerance boundaries, exact zero, just outside each bound and invalid input. Never truncate the measured value; keep the signed result and unit together, retain the original mark, identifier, reading position and exact reload.';
  if (/\bslide[- ]rule\b/.test(text) && /\b(?:logarithmic|multiplication)\b/.test(text))
    return 'Map each actual logarithmic scale mark and hit coordinate to the same factor. Tap both endpoints and crowded intermediate marks, verify independent keyboard steps and the exact product’s own logarithmic position. Cancel a native press, reverse repeated input, save the exact pair and reload/reset.';
  if (/\b(?:graduated bar arrangement|engraved bar id)\b/.test(text) && /\b(?:pitch|order)\b/.test(text))
    return 'Validate the complete set and exact engraved identity in ascending pitch order. Reject a misplaced or missing bar before saving, move one bar with retained focus and compare the actual visual slot order and the same identity at assembly handoff, filter counts, reload and Undo.';
  if (/\btask choices\b/.test(text) && /\b(?:accessible raised beds|indoor alternative)\b/.test(text))
    return 'Change each task station and verify its exact time window, capacity and actual highlighted route or mark together. Keep neighboring choices fixed while selecting the seated indoor alternative, verify reload and the same useful content during font fallback.';
  if (/\bcalendar[- ]days?\b/.test(text) && /\b(?:elapsed|leap[- ]day|local[- ]date)\b/.test(text))
    return 'Compare validated civil dates, not elapsed hours. Check exact zero, leap day, an invalid rollover date, a daylight-saving boundary and reload in different time zones. Keep the printed date, ticket identity, invoking focus and reading position.';
  if (/\bfolding ruler\b/.test(text) && /\b(?:hinge|joint|reach)\w*\b/.test(text))
    return 'Test each independent joint at every offered angle, including the second relative to the first. Derive the actual endpoint, equal section lengths and straight-line reach from the same geometry. Repeated changes and cancellation use current rendered angles; save exact angles, not a rounded distance, and verify reload/reset.';
  if (/\b(?:mosaic|tile set)\b/.test(text) && /\b(?:stock reserve|reserve rule)\b/.test(text))
    return 'Count the actual tiles by colour and reconcile every allocated panel with starting stock. Reject any allocation crossing a per-colour reserve and repeated allocation of the same panel. Check the exact boundary, same labelled tile sequence and remaining stock at handoff, surviving filter and Undo.';
  if (/\bsession capacity\b/.test(text) && /\b(?:observation[- ]only|step[- ]free observation)\b/.test(text))
    return 'Keep each session’s exact capacity, clothing or access condition and corresponding route mark together. Select the observation-only alternative and back, keep neighbouring marks stable, verify reload and readable guidance during font fallback.';
  if (/\b(?:lot[- ]code|batch[- ]code)\b/.test(text) && /\bchecksum\b/.test(text))
    return 'Use the stated checksum weights and modulus from canonical digits, including leading zeros. Verify a known valid code, a wrong digit, a zero check digit, malformed input and reload. Preserve the original printed identity, art and reading position.';
  if (/\bcombination[- ]lock\b/.test(text) && /\b(?:direction|gates?|stops?)\b/.test(text))
    return 'Try the entire sequence with correct numbers but wrong turn direction, then the exact ordered direction and stop pairs. Separate preview from gate commitment, cancel a pending turn, reverse actual motion midway and check repeated input, gate geometry, saved unlocked state and reset.';
  if (/\b(?:vehicle width|side[- ]clearance)\b/.test(text) && /\b(?:dispatch|clearance review)\b/.test(text))
    return 'Compare the vehicle width plus both required side clearances with the exact available width, including a boundary and insufficient clearance. Reject closed routes even when they fit, verify actual street and vehicle geometry, surviving filter counts, dispatch eligibility and Undo.';
  if (/\bsize bands?\b/.test(text) && /\b(?:fit(?:ting)?|measure(?:ment)?)\b/.test(text))
    return 'State which size band owns each shared boundary and what to do outside the offered range. Verify each selected band, exact fitting advice and matching mark, including reload. Keep measurements and units together at enlarged text.';
  if (/\bservings?\b/.test(text) && /\b(?:ingredient|recipe)\w*\b/.test(text))
    return 'Scale from canonical ingredient quantities. Verify exact fractions at every offered serving count, repeated changes and reload. Keep the original recipe identity, illustration, focus and reading position.';
  if (/\bcalipers?\b/.test(text) && /\b(?:jaw|millimetre|millimeter)\w*\b/.test(text))
    return 'Tap both endpoints and interior marks against the actual thumb travel in both engines. Derive the distance between opposing jaw faces, scale and accessible readout from one exact step value. Try cancellation, repeated steps, save/reload and reset.';
  if (/\bcrop\b/.test(text) && /\b(?:aspect[- ]ratio|pixel bounds)\b/.test(text))
    return 'Check nonempty whole-pixel coordinates, source bounds and exact requested ratio by cross multiplication. Reject invalid edits without changing the saved crop; compare the actual source rectangle and crop view against exact positions, filter counts, handoff and Undo.';
  if (/\b(?:(?:language|locale) (?:picker|selector|switch(?:er)?|menu|dropdown)|multi[- ]?lingual|locali[sz]e (?:the |this )?(?:site|app|page))\b/.test(text))
    return 'Switch language with a selection in progress. Preserve its identity, focus and position. Change visible copy, accessible names, dates, units and document language together. Try the longest translation and switch back mid-transition.';
  if (/\blow[- ]light theme\b/.test(text) && /\b(?:switch|toggle)\b/.test(text))
    return 'Switch the actual theme repeatedly and reload. Check decisive text, control and selected mark contrast in both states, including the selected route or record. Keep chart/map geometry, identity, focus and reading position stable at enlarged text.';
  if (/\bhourglass timer\b/.test(text) && /\b(?:pause|resume|interval)\b/.test(text))
    return 'Verify the exact interval against elapsed wall time, pause at a partial second, retain the same paused value after reload, resume from that value and complete once. Reset and repeat rapid input; keep the sand, reading and status coherent without repeated live announcements. Reserve the longest status so adjacent controls stay still.';
  if (/\b(?:wall[- ]length|wall spacing)\b/.test(text) && /\b(?:gap|placement|artwork)\b/.test(text))
    return 'Reconcile all placed widths plus gaps between neighbors, including the exact capacity and excess. Keep the common proportional wall scale and actual limit marker, reject a placement that clips beyond it, and verify saved identities, handoff, filter counts and Undo.';
  if (/\b(?:pickup note|editable note)\b/.test(text) && /\bcharacter limit\b/.test(text))
    return 'Check the note at its exact character boundary using ordinary text, emoji and composed characters. Preserve composition while editing, verify the visible count and exact saved/reopened note, Cancel and Undo. Keep the receipt and identifier intact; restore invoking focus and pre-edit reading position after deliberate editor travel.';
  if (/\bdrafting compass\b/.test(text) && /\b(?:radius|detents?)\b/.test(text))
    return 'Tap both radius endpoints and every interior detent. Map the actual arc, pencil endpoint and equal leg lengths to the same radius while the needle stays fixed. Verify accessible value, exact save/reload and reset; check rapid adjacent taps and enlarged reach.';
  if (/\b(?:language exchange|reciprocal[- ]language)\b/.test(text) && /\b(?:pairing|compatible|reciprocal)\b/.test(text))
    return 'Verify reciprocal languages, a shared time and both participants unmatched. Reject missing availability, already matched or repeated saves. Reconcile the two removed records and exact saved pair/time at handoff, then undo with focus recovery.';
  if (/\b(?:magnified detail|magnify|zoomed detail)\b/.test(text) && /\b(?:disclosure|focus|overlay)\b/.test(text))
    return 'Open the actual artwork detail, verify its named panel and visible close action at double text, and check selected panel overflow independently of the root and its internal text collisions. Close with Escape and real touch, restore invoking focus and preserve the artwork, identifier and reading position.';
  if (/\b(?:date[- ]stamp|impression)\b/.test(text) && /\b(?:press[- ]and[- ]hold|release|lever)\b/.test(text))
    return 'Hold the actual lever without committing, then release once. Cancel a native pointer press, release outside and blur during keyboard hold; each leaves the saved impression count untouched. Repeated keys must not stamp twice. Reserve the widest preview and check adjacent controls throughout press and release; verify exact saved count and reset.';
  if (/\baccession\b/.test(text) && /\b(?:unique identifier|duplicate validation)\b/.test(text))
    return 'Compare the exact identifier with every other specimen, excluding its own record. Reject missing, malformed and duplicate codes, update both records when a duplicate clears, and verify the exact saved printable tag, filter counts, focus and Undo.';
  if (/\b(?:bilingual|translated) caption\b/.test(text) && /\b(?:toggle|switch)\b/.test(text))
    return 'Switch to the longest translated caption and back. Keep the accession, artwork, nearby control positions and reading anchor intact. Verify the exact caption, its own language attribute, accessible selection and local reload.';
  if (/\bpaper punch\b/.test(text) && /\b(?:guide|latch)\w*\b/.test(text))
    return 'Move each guide independently and exercise all four combinations. Verify both hole centers from the two exact setbacks and a constant pitch, with matching visible guide positions and accessible values. Repeat, save/reload and reset.';
  if (/\b(?:glossary|terminology)\b/.test(text) && /\b(?:localized equivalents?|terminology rule|translation glossary)\b/.test(text))
    return 'Compare the exact localized equivalent with the approved term in its context, including accents and Unicode normalization. Reject empty and unapproved edits, keep the saved record, verify unresolved counts and actual UTF-8 export, then Undo.';
  if (/\blegend visibility\b/.test(text) && /\b(?:map|chart|diagram)\b/.test(text))
    return 'Toggle the actual legend twice. Check that its visible and accessible state agrees with the control, while the map or chart, selected mark, neighboring controls and reading position stay stable.';
  if (/\babac(?:us|uses|i)\b/.test(text) && /\b(?:decimal|carr(?:y|ies)|place value)\b/.test(text))
    return 'Cross 9→10 and 99→100, borrow backwards, and check both bounds. Derive each bead position, place value and total from one number. Reverse while moving, verify exact save/reload and reset, and keep keys reachable at enlarged text.';
  if (/\b(?:rights clearance|licen[cs]e clearance)\b/.test(text) && /\b(?:grant|usage|publication)\b/.test(text))
    return 'Compare requested channels with the explicit granted channels. Check a full match, an ungranted channel and no requested use; only a nonempty fully covered request qualifies. Verify the same record, filter counts, handoff eligibility and Undo.';
  if (/\b(?:calendar[- ]file|calendar export|icalendar|ics file)\b/.test(text))
    return 'Download the actual local calendar file. Parse its event, start/end and timezone against the displayed session, including daylight-saving offset, and check escaped venue text and stable event identity.';
  if (/\btare\b/.test(text) && /\b(?:scale|gross|net)\b/.test(text))
    return 'Change tare at both bounds and one interior step. Derive net weight and physical pointer from the same gross-minus-tare value. Verify repeated input, exact save/reload, and reset without moving adjacent actions.';
  if (/\bcapacity rule\b/.test(text) && /\b(?:overload\w*|power|assigned load|circuit)\b/.test(text))
    return 'Reconcile the other assignments and candidate with the actual resource capacity. Check exact capacity, an excess and a zero load. Preserve the saved record on invalid input, keep the proportional limit mark and verify the same totals at handoff and Undo.';
  if (/\bcopy\b/.test(text) && /\b(?:clipboard|code|reference)\b/.test(text)) {
    const check = 'Verify the exact clipboard value and only confirm success after the write resolves. Deny the local clipboard operation, retain the exact code in a selectable fallback, and recover on retry. Test a slow failed write followed by a successful retry; an older completion must not overwrite the latest confirmation. Keep invoking focus, the original mark and reading position when the fallback closes.';
    return /\b(?:selected|selection)\b/.test(text)
      ? check + ' Bind each pending write and its feedback to the selected identity. Change selection during a pending write, suppress its stale fallback and status, reserve feedback space and check both actual scroll owners at enlarged text.'
      : check;
  }
  if (/\bvolumetric[- ]weight\b/.test(text))
    return 'Derive volumetric and chargeable weight from the same measured dimensions and actual mass. Label units and divisor. Reject missing or invalid inputs; test equal and different weights, the exact saved label, filter counts and Undo.';
  if (/\b(?:celsius|fahrenheit|metric|imperial|measurement units?)\b/.test(text) && /\b(?:toggle|switch|convert|unit)\w*\b/.test(text))
    return 'Keep canonical measurements. Switch units repeatedly and reload, checking every exact converted value, preserved chart marks, selection, focus and reading position. Never convert rounded display values back into stored data.';
  if (/\btab[- ]stops?\b/.test(text) && /\b(?:independent|selectable|ruler)\w*\b/.test(text))
    return 'Toggle each actual stop independently, including the first and last. Verify the sample line and exact saved pattern, an empty pattern, keyboard navigation and reset. Keep all targets reachable at enlarged text.';
  if (/\b(?:two[- ]sided|double[- ]sided|duplex)\b/.test(text) && /\bprint\w*\b/.test(text))
    return 'Inspect both actual print-media sides, check readable reverse orientation and exact retained values in Chromium and WebKit. Invoke the print action and distinguish browser preview from physical duplex output.';
  if (/\b(?:tactile|mechanical|detent\w*)\b/.test(text) && /\blevers?\b/.test(text))
    return 'Tap both endpoint marks and an interior detent. Verify the lever rail is fully visible, preview and resulting value use the same scale, cancellation restores the committed value, and exact keyboard/save/reload agree.';
  if (/\b(?:two|dual)[- ](?:handles?|thumbs?)\b/.test(text) &&
      /\b(?:range|interval|endpoints?|slider)\b/.test(text))
    return 'Derive both handle positions, accessible bounds and selected span from the same exact pair. At both outer endpoints and the minimum allowed separation, reject crossing and preserve the other handle. Check actual hit reach of each handle when close, independent pointer ownership and cancellation, exact keyboard and saved reload values, and enlarged labels.';
  if (/\b(?:mixing|two[- ]axis|two[- ]dimensional) (?:control |touch )?pads?\b/.test(text))
    return 'Tap opposite corners and a separate interior cell. Change each axis independently, preserve the other value and verify the same swatch or result. Test both keyboard axes, edge clamping, exact saved pair and cancellation.';
  if (/\b(?:steppers?|rocker switches?|(?:tactile|mechanical|pressure|analog(?:ue)?)\b[^.,;]{0,50}\brockers?)\b/.test(text))
    return 'Tap both adjacent actions, including near their shared edge, and prove their actual hit reach. Check each endpoint, exact saved and reloaded values, rapid steps, undo or reset, and enlarged labels.';
  if (/\bdetents?\b/.test(text) && /\bselectors?\b/.test(text))
    return 'Tap the actual endpoint marks and an interior detent. Verify the exact dependent result, including a genuine zero state. Check cancellation, keyboard steps, saved value and reload, and keep adjacent actions stationary.';
  if (/\b(?:dial|ruler|fader|slider|scrubber|seek bar|range (?:control|input)|timer widget)s?\b/.test(text))
    return 'Tap the actual endpoint marks and one interior mark. Check exact visible and saved values after reload, keyboard steps and cancellation. Share mark and input mapping; thin crowded labels while keeping every detent. Use the tap action in references/outcome-checks.md.';
  if (/\b(?:prior|previous)\b/.test(text) && /\b(?:uncertainty interval|uncertainty intervals|measurement uncertainty)\b/.test(text) &&
      /\b(?:preserv\w*|unchanged)\b/.test(text) && /\b(?:comparison|compare)\b/.test(text))
    return 'Compute the previous and current uncertainty bounds from the exact record and units. Check the original artwork geometry and both scroll owners before, during and after the disclosure at enlarged text, including closing from a deliberately travelled root position where content shrink may clamp the scroll. Preserve the selected identity and invoking focus, then reload the comparison and its reading position with the exact intervals.';
  if (/\bproportional divider\b/.test(text) && /\b(?:ratio|scaled output)\b/.test(text) && /\b(?:points|opening|detents?)\b/.test(text))
    return 'Use one exact ratio and fixed input span to derive both output endpoints and the shared pivot on the two straight arms of conserved length. Reconcile the actual rendered opening, pivot and visible readout at each detent and intermediate reversal frame, reserving live numeric width. Verify native cancellation, keyboard endpoints, reduced motion, exact saved ratio and reload.';
  if (/\bcontour intervals?\b/.test(text) && /\b(?:elevation|contour maps?)\b/.test(text) && /\b(?:guide|comparison)\b/.test(text))
    return 'Maintain the same hill and scale across all intervals. Verify each actual visible contour identity and elevation step, the summit and the relative spacing on the same slope. Attach each label to its own line, declare meaningful annotation clearance pairs and inspect the actual map at narrow and enlarged sizes, local font fallback and reload.';
  if (/\bmass reconciliation\b/.test(text) && /\b(?:contaminat\w*|quarantine)\b/.test(text) &&
      /\b(?:parcel|stream|mass conservation)\b/.test(text) && /\bhandoff\b/.test(text))
    return 'Keep each weighed parcel in canonical integer grams and exactly one eligible stream. Verify every actual stream sum and the unchanged total including small gram values, plus the visible distribution against those sums. Reject a contaminated parcel outside its mandatory stream. Keep the exact batch, parcel-owned focus and prior committed state across an unconfirmed edit, repeated commit, handoff, reload and Undo.';
  if (/\bkerning comparison\b/.test(text) && /\b(?:glyph pair|pair spacing)\b/.test(text) &&
      /\b(?:preserv\w*|unchanged)\b/.test(text))
    return 'Measure the actual shaped glyph-pair range with kerning enabled and disabled in the same loaded face and size, rather than the surrounding frame. Repeat different pairs in both states; if a renderer retains the prior shaping despite computed kerning, set the explicit OpenType kern feature while preserving other features. Reconcile the displayed advance and difference during delayed local font load, fallback and resize. Real reading travel during loading supersedes a pending initial scroll restore; preserve the latest focused and selected-row anchors during font reflow, and fit fallback glyphs only when their actual range exceeds the stage. Keep the original specimen composition, actual row nodes, independent scroll owners, selected pair and accessible toggle state through real taps, keyboard and reload.';
  if (/\b(?:optical polarizer|optical polariser|crossed polarizers|crossed polarisers)\b/.test(text) &&
      /\b(?:cosine[- ]squared|transmission axis|model intensity)\b/.test(text))
    return 'Drive the actual analyzer axis, live readout and calibrated patch from the same current painted angle, including exact zero transmission at the crossed endpoint. Apply the cosine-squared intensity to the declared light model and verify actual sampled patch colors separately from the readout. Reconcile intermediate reversal frames, detents, reduced motion, keyboard, cancellation and exact saved reload.';
  if (/\beclipse\b/.test(text) && /\b(?:solar disc|lunar occlusion|visible portion)\b/.test(text) &&
      /\b(?:total|annular|partial)\b/.test(text))
    return 'Derive visible solar area from the actual projected circle intersection, including contained, aligned and offset discs, rather than subtracting nominal areas for every state. Check the model radii, centre offsets, visible solid patches and associated annotations in each choice and at the common scale; preserve the explanation, enlarged readability, font fallback and reload, including the longest heading in the actual fallback face.';
  if (/\bcumulative (?:temperature )?exposure\b/.test(text) && /\b(?:timestamp\w*|adjacent intervals?)\b/.test(text) &&
      /\b(?:threshold|minutes|temperature)\b/.test(text) && /\bhandoff\b/.test(text))
    return 'Integrate exact elapsed minutes across each valid adjacent interval under the declared reading convention, rather than counting hot samples. Reject missing or invalid temperatures and duplicate or reversed timestamps; the final reading closes the interval. Verify the inclusive threshold boundary, actual interval identity, proportional extents and hot paint, total exposure and eligibility, then preserve the same crate, independent draft, repeated commit and record-owned prior state/focus through handoff, reload and Undo.';
  // Cross-domain checks are deliberately last: a more specific existing
  // instruction still takes precedence. These cues change verification only,
  // leaving the project's visual direction and layout open.
  if (/\b(?:toggle|switch)\b/.test(text) && /\b(?:selected|current) (?:[a-z]+ ){0,3}(?:row|record|item)\b/.test(text) &&
      /\bundo\b/.test(text) && /\b(?:saved|persist\w*)\b/.test(text))
    return 'Bind the state change and its prior value to the exact record identity. Select a different row before Undo, then repeat input and reload. Keep the selected row, accessible toggle state, visible per-record mark and saved value coherent; reserve both status labels and keep the original scroll owners and focus intact.';
  if (/\b(?:ink[- ]layer|print[- ]layer|ink separation)\b/.test(text) && /\b(?:isolation|isolate|preview)\b/.test(text) &&
      /\b(?:composed|composite|registration)\b/.test(text) && /\b(?:preserv\w*|unchanged)\b/.test(text))
    return 'Keep the original proof, registration geometry and exact ink identities. Sample meaningful actual solid and overprinted patches in the original composite, each isolated layer and the restored composite. Ensure the preview controls and feedback retain the same art scale, selected record, both scroll owners and focus at enlarged text and after reload.';
  if (/\b(?:two[- ]gear|gear pair|driven gears?)\b/.test(text) && /\b(?:teeth|tooth)\b/.test(text) &&
      /\b(?:engagement|pitch circles?|ratio)\b/.test(text))
    return 'Derive driven rotation from the exact tooth-count ratio and unwrapped driver rotation. Verify the actual tooth counts, tangent pitch circles, engagement phase, opposite signed motion and paired endpoint geometry at each ratio and during interruption. Keep each frame’s angular travel distinguishable at the tooth pitch during long cancellation; inspect visible tooth flanks for interference and adjacent labels for actual crowding. Keep the saved exact configuration independent of motion; check cancellation, keyboard, reduced motion and reload.';
  if (/\bcontent[- ]led\b/.test(text) && /\b(?:footprints?|tracks?|prints?)\b/.test(text) && /\b(?:toe count|stride distance)\b/.test(text) &&
      /\b(?:selector|comparison)\b/.test(text))
    return 'Verify the actual visible toe marks on each matching print and reconcile them with the exact stated count. Measure stride from the two reference points using the common scale, check the directed travel arrow and actual annotation containment, and test solid painted marks, enlarged text, asset fallback, selected choice and reload.';
  if (/\bmulti[- ]?route\b/.test(text) && /\b(?:connectivity|reachability)\b/.test(text) && /\b(?:protected|rule|constraint)\b/.test(text) &&
      /\b(?:toggle|isolat\w*|assign\w*|connect\w*)\b/.test(text) && /\bhandoff\b/.test(text) && /\bundo\b/.test(text))
    return 'Compute actual graph reachability from the source across all available paths independent of edge order. Verify the exact connected and isolated downstream identities, including a protected branch and an alternate path. Reconcile actual node and edge marks with the valve state and complete protected-bed rule, block an invalid or unchanged commit, and retain the same zone, selected valve focus, handoff, reload and record-owned Undo.';
  if (/\b(?:measurement[- ]line|dimension[- ]line)\b/.test(text) && /\boverlay\b/.test(text) &&
      /\b(?:selected|current)\b/.test(text) && /\b(?:preserv\w*|unchanged)\b/.test(text))
    return 'Compare the exact original art, selected identity and reading position before and after revealing the measurement. Independently measure the visible line endpoints against the declared scale and actual specimen. Keep both scroll owners and visible anchors fixed, reserve both feedback states at enlarged text, change selection with the overlay open, then hide, reload and verify keyboard and touch.';
  if (/\b(?:pendulum|oscillat\w*)\b/.test(text) && /\b(?:period|phase)\b/.test(text) && /\b(?:length|radius|pivot)\b/.test(text))
    return 'Derive the actual pivot-to-bob distance, path and model period from the same exact length. Sample the rendered bob phase against elapsed time across multiple oscillations, across a length change, pause and resume; integrate the current phase before retargeting and carry it through pause and resume. Keep the saved exact length separate from running phase, and verify rapid input, cancellation, keyboard, reduced motion and reload.';
  if (/\b(?:mark|set)\b.{0,45}\b(?:selected|current)\b.{0,40}\b(?:ready|complete|approved)\b/.test(text) &&
      /\b(?:confirm\w*|confirmation)\b/.test(text) && /\bundo\b/.test(text))
    return 'Bind confirmation, committed status and prior value to the exact selected record. Confirm only once, cancel or Escape and restore its invoking focus, then select another record before Undo. Verify exact independent status and identity after reload. Reserve the longest feedback at enlarged text without changing the original artwork, list or scroll owners.';
  if (/\b(?:tactile|detents?)\b/.test(text) && /\b(?:waterline|fluid level)\b/.test(text) &&
      /\b(?:displaced volume|conserved|conservation)\b/.test(text))
    return 'Derive the live level, submerged mark, volume and readout from one current painted value. Compare the conserved physical relation at each detent and every sampled intermediate frame, including rapid reversal. Render the meaningful scale, keep the widest detent reachable and lock Save during motion. Cancel to the exact committed value, then check keyboard endpoints, reduced motion and reload.';
  if (/\b(?:coarse|whole[- ]turn)\b/.test(text) && /\b(?:fine|fractional)\b/.test(text) &&
      /\b(?:carry|seam|signed motion)\b/.test(text) && /\b(?:turns?|rotation|rotary|mechanical)\b/.test(text))
    return 'Use one exact unwrapped value for the coarse and fine positions. Verify the actual rendered marks before measuring, including quoted SVG attributes and visible paint. Cross the carry and borrow seam in both directions, sample the signed full-turn travel and corresponding linear displacement, reverse from the current painted value, clamp the first frame’s elapsed time, and require no opposite drift during same-direction rapid input. Lock Save during movement. Check exact endpoints, cancellation, reduced motion and reload.';
  if (/\b(?:over[- ]under|crossing|interlacing)\b/.test(text) && /\b(?:sequences?|patterns?|repeat)\b/.test(text) &&
      /\b(?:comparison|selector)\b/.test(text))
    return 'Keep the compared specimens on the same declared spacing. Verify every actual visible crossing’s top strand and the complete stated repeat or offset, including rows and columns, against the teaching explanation. Inspect painted order as well as the stored pattern, and retain the exact choice at enlarged text, font fallback and reload.';
  if (/\b(?:reorder\w*|ordered)\b/.test(text) && /\b(?:fixed (?:programme |program )?duration|timecodes?|contiguous)\b/.test(text) &&
      /\bhandoff\b/.test(text) && /\bundo\b/.test(text))
    return 'Recompute every contiguous start and end from the exact new segment order and fixed individual durations. Compare actual rendered sequence and proportional spans with the exact timecodes and total. Keep the moved segment focused and its visual identity stable. Reflow the segment and timecode together at the first content collision, including the opened review and handoff at 200% text in short landscape. Separate drafts from committed order, repeat Save without replacing prior state, then verify the same record, filter, handoff, reload and Undo.';
  if (/\bdraft\b/.test(text) && /\bconfirm\b/.test(text) && /\bcancel\b/.test(text) &&
      /\b(?:undo|preserv\w*|unchanged|saved)\b/.test(text))
    return 'Separate the unconfirmed draft, current committed value and prior committed value. Confirm only a changed valid draft once, discard it on Cancel or Escape, and reopen to the committed choice. Verify invoking focus, reading position, exact reload and idempotent Save/Undo.';
  if (/\b(?:tactile mechanical|mechanical tactile)\b/.test(text) && /\b(?:detents?|indexed|stops?)\b/.test(text) &&
      /\b(?:visible|contact|lift|engagement|geometry|motion)\b/.test(text))
    return 'Derive actual mechanical geometry and the visible readout from one current painted value. Tap every offered detent, measure contact or the specified physical relation at rest and during a real interruption, and keep the saved exact state separate from motion. Verify cancellation, keyboard, reduced motion and reload/reset.';
  if (/\bcontent[- ]led\b/.test(text) && /\bannotated\b/.test(text) &&
      /\b(?:diagrams?|specimens?|drawings?)\b/.test(text) && /\b(?:exact|scale|angles?|dimensions?|ratio)\b/.test(text) &&
      /\b(?:selector|comparison)\b/.test(text))
    return 'Derive the selected visible diagram from its stated measurements. Independently inspect actual mark positions, angles or scale and reconcile them with the exact readout and useful explanation at each choice. Keep the same selected detail readable during enlarged text, local asset failure and reload.';
  if (/\bcontent[- ]led\b/.test(text) && /\bannotated\b/.test(text) && /\b(?:diagrams?|sections?|specimens?)\b/.test(text) &&
      /\b(?:sequence|order) (?:of )?(?:[a-z]+ )?events?\b/.test(text) && /\b(?:selector|comparison)\b/.test(text))
    return 'Verify the full ordered sequence of events and its relationship to the actual selected diagram, including meaningful boundaries, layers and the matching caption. Check visible text order, each annotation’s rendered containment, useful explanation, enlarged text, local-font failure and exact selected reload.';
  if (/\bmulti[- ]?route\b/.test(text) && /\b(?:page|record|scan) coverage\b/.test(text) && /\b(?:missing|duplicates?)\b/.test(text) &&
      /\b(?:assign\w*|replace|correct)\b/.test(text) && /\bhandoff\b/.test(text) && /\bundo\b/.test(text))
    return 'Keep scan identity separate from its page assignment. Validate every declared position in the complete fixed range, distinguish missing, duplicate and invalid assignments, and reconcile the visible per-page counts and row-major order with the actual scans. A blank or out-of-range entry cannot show stale complete coverage or be saved. Reflow coverage marks in the opened review and handoff, preserve the selected scan’s focus through Save, reload and record-owned Undo.';
  if (/\bcontent[- ]led\b/.test(text) && /\bannotated\b/.test(text) &&
      /\b(?:diagrams?|specimens?|drawings?)\b/.test(text) && /\b(?:selector|comparison)\b/.test(text))
    return 'Inspect every selected diagram’s actual annotation bounds, leader and meaningful structure at the smallest size and enlarged text. Keep labels inside the specimen and the corresponding useful explanation in readable text. Try every choice, local-font failure and recovery, exact selection and reload.';
  if (/\bmulti[- ]?route\b/.test(text) && /\b(?:independent|multiple|both)\b.{0,30}\bthresholds?\b/.test(text) &&
      /\b(?:enter|measure|record|edit)\b/.test(text) && /\bhandoff\b/.test(text) && /\bundo\b/.test(text))
    return 'Keep each measured input in its exact declared units and precision. Distinguish a blank or invalid measurement from a genuine zero. Check each inclusive threshold independently, both passing and one failing, and show no fake mark for a missing measurement. Keep drafts separate from committed records, repeat Save, and verify exact marks, eligibility, same identity, filter, handoff, reload and prior committed Undo.';
  if (/\bcontent[- ]led\b/.test(text) && /\b(?:pathways?|request paths?|procedures?)\b/.test(text) &&
      /\b(?:comparison|selector)\b/.test(text))
    return 'Keep each selected pathway’s exact eligibility, terms and next action together. Verify the complete ordered steps and linked facts at each choice; reflow the sequence itself at enlarged text so no arrow, index or connector separates from its step. Retain selection through local font fallback and reload.';
  if (/\bshared (?:inventory|stock|resource)\b/.test(text) && /\b(?:reserve\w*|reservations?|allocate\w*)\b/.test(text) &&
      /\b(?:drafts?|handoff|undo)\b/.test(text))
    return 'Keep each draft owned by its record, and revalidate at Save against live available stock plus that record’s existing reservation and its actual demand. Reject blank, fractional and excess quantities. Reconcile other reservations, this reservation and free units in the visible marks and totals. Repeat Save and Undo, test an Undo made impossible by another reservation, and carry the exact record, filter and counts through handoff and reload.';
  if (/\bmulti[- ]?route\b/.test(text) && /\bfilter\b/.test(text) && /\b(?:rule|constraint|eligibility)\b/.test(text) &&
      /\bhandoff\b/.test(text) && /\bundo\b/.test(text) && /\b(?:select|choose|assign|edit|adjust|set|correct)\b/.test(text)) {
    const check='Check an admissible and a rejected candidate against the complete stated rule. Keep the committed record until a valid Save; reconcile the actual supporting mark, filter, same identity at handoff, repeated Save, reload and prior committed Undo.';
    return /\b(?:delayed|asynchronous|async|loading|availability check|stale response)\b/.test(text)
      ? check+' Complete two availability checks out of order, require the latest selected candidate and record, lock Save while pending and revalidate at commit.'
      : check;
  }
  if (/\b(?:modals?|dialogs?|drawers?)\b/.test(text))
    return 'Open from the actual invoker; use current-focus Tab and Shift+Tab. Check each focus step inside a modal or along a nonmodal reading order. Reverse, Escape, return to the invoker or a surviving record, and verify the saved result.';
  return '';
}

export function scopedPlan(scope, brief) {
  const plan = scopedPlans[scope];
  if (!plan) return null;
  const cue = inputCheck(brief);
  if (!cue) return plan;
  return {...plan, check:scope === 'edit' ? cue + ' ' + stable : cue};
}
