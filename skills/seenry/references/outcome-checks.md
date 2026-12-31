# Check what actually works

For a web build, inspect desktop and phone renders, including a narrow width and supported themes. Use the project's tests or the local checker. Check a real result with safe fixture data. Open a changed record again, verify a billing choice at signup, or follow a reader's path to the right section. Try an invalid value and recovery. Never submit a real order.

## Before styling

Use one real item, the longest value and the state after the action. Decide which two details must remain comparable. Sketch the narrow state with those details present. Let tracks shrink with `minmax(0, 1fr)` or `min-inline-size: 0` where needed. Let labels wrap, stack controls before the text collides and keep the action reachable. Measure the inside of the sheet separately. Use a content-sized height capped by the dynamic viewport with a scrollable body and room for safe areas. Hiding horizontal overflow can hide the problem.

Keep the trigger and its anchored control in the same coordinate system. With classic scrollbars and scroll lock, the viewport and the rendered root can differ by one gutter. Measure the trigger and containing block after lock and again on resize. Compare both edges across short and long states.

For separate brands, cover the name. Compare the opening shapes, marks, type rhythm and interaction sequence. Keep a family resemblance within one product. Across unrelated briefs, replace repeated decoration with a decision drawn from the content. A brief confirmation rarely needs the space of a multi-item bag.

## Local files

Open a portable deliverable directly from disk as well as through its server when both are supported. Font preloads that work over HTTP can fail from a file URL. Check the actual typeface, including bold and italic. Prefer a relative local face to a failing preload. Keep valid production preloads.

```sh
node scripts/audit_page.mjs index.html --json chromium.json
node scripts/audit_page.mjs index.html --browser webkit --json webkit.json
```

The audit checks 320, 390 and 1440 px by default. Read its answer from the top:

1. **Fix.** Something is broken: overflow, clipped text, contrast, a missing font, a small target.
2. **One scale.** A size, radius, control height or gap that left the system, with the value it should join. Move it there. This is what makes a first draft look finished, so clear the list before you add anything.
3. **Look closely.** Measurements that can be right or wrong. Zoom in and decide.

`--grid 4` sets the spacing step, `--all` prints every line and `--json` keeps them as `findings`. The checks need Playwright: `npm i -D playwright` in the project, or `--playwright <folder>` for a copy that is somewhere else. They use the Chrome on this computer when Playwright has none of its own. WebKit needs `npx playwright install webkit`; report it when it is missing. Each width includes `missingFonts`, `layout` for double root text and local text intersection candidates at both sizes. Use `--widths 740 --height 320 --shots checks` for a short landscape and inspect both captures. The geometric collision check follows computed paint visibility, including CSS that overrides a hidden attribute and fully faded ancestor marks. A zero error count cannot prove the intended typeface was declared or used, and a clean list does not mean the design is good. Keep the report local. It contains paths and element details.

For two-sided printable work, run `node scripts/audit_page.mjs index.html --browser webkit --print --shots print-checks`. Flatten interactive flips and transforms in print CSS, with both faces visible and upright. Inspect the reverse text and physical page breaks in print preview. The local orientation probe flags projected mirrors; print-media screenshots do not establish physical pagination.

## Local web checks

Run from the installed Seenry skill. Give it a running development site or an HTML file.

```sh
node scripts/measure.mjs http://localhost:3000 --widths 320,390,1440 --outcomes checks.json --json
```

The optional `checks.json` is authored by the project. Use trusted selectors and a local fixture. This example changes billing and checks the next destination. Replace all selectors and expected values with the project's actual contract.

```json
{
  "task": {
    "controls": ["billing"],
    "cases": [{
      "id": "monthly-plan",
      "control": "billing",
      "before": [{"selector": "#continue", "property": "attribute", "name": "href", "expected": "/signup?plan=creator&interval=year"}],
      "actions": [{"type": "click", "selector": "#monthly"}],
      "after": [{"selector": "#continue", "property": "attribute", "name": "href", "expected": "/signup?plan=creator&interval=month"}]
    }]
  }
}
```

**Real input.** For a touch case use `{"type":"tap","selector":"#save"}`. For a scale such as a chart or dial, use `{"type":"tap","selector":"#seek","at":"#four-am"}`. The centre of that unique, stationary mark must hit the stated control or its descendant. The probe permits ordinary scrollable travel to the mark, but rejects automatic panning of an overflow-hidden or clipped ancestor. A reported `blockingClip` records axis and automatic travel without treating an inaccessible endpoint as a real tap. Check the exact saved time, including after reload. Try first, interior and last choices and the equivalent keyboard action. Map the printed marks and hit coordinates to the same discrete value; clamp both endpoints and quantize each increment. Keep a preview separate from the committed value until pointer release. On cancellation, restore the last committed value and its displayed pointer. The group runs with touch enabled in a local browser. For small overlapping controls, inspect explicit `--touch-role "#next"` in audit_page or scenario `touchRoles` in browser_evidence, then tap the center and the neighboring edge. Sampled center-axis hit spans below 44px prompt repair; an off-screen/zoomed role is unchecked. Browser touch correction can retarget a near miss; still confirm the observed hit geometry and actual result. The automatic mobile scanner also checks visible CSS halo extensions and reports `mobile.touchTargetHitFailures` and `mobile.touchTargetReachUnchecked` as additive local observations. The proposed local `{"type":"cancelTap","selector":"#seek","at":"#four-am"}` action sends touch start then touch cancel at a visible mark in Chromium. It is unchecked where that input protocol is unavailable. Assert a cancellation result (such as preview dismissal), retain the previous exact value with `keep`, and verify it after reload. Test on a device for physical reach, momentum or gesture conflicts.

**Focus continuity.** Use `{"type":"key","key":"Tab","check":[{"selector":"#panel","property":"focusWithin","expected":true}]}` after opening a modal. This key goes to the actual current focus. Unlike a selector-based press, it does not focus a replacement target. Check the exact next control and containing panel after each Tab and Shift+Tab, then Escape and return to the invoker or useful successor. Optional action `check` assertions are recorded after that input, including failures before a later recovery. `focusSequenceFailures` counts failed explicit intermediate focus assertions. These are proposed additive local probe fields; coordinate a remote consumer before adoption. A focus-only outcome is not business completion.

**Type.** Add `{"selector":"#save","property":"fontFamily","expected":"DM Sans"}` to `keep` or `after`. Check the first computed CSS family, with its exact name and no surrounding quotes. A loaded file can go unused when a shorthand is invalid or a control inherits a browser default. Check the file and rendered glyphs separately. For decisive roles use `audit_page.mjs <file> --font-role "#heading" --font-role "#save"` or scenario `fontRoles` in browser_evidence. Compare declared family and loaded face status with Chromium’s actual platform font and glyph counts. WebKit reports declarations and face status with glyph evidence unavailable. Family alone cannot establish a task result.

**Control contrast.** Select decisive labels or keys with `--contrast-role "#reset"` in audit_page or scenario `contrastRoles` in browser_evidence. The same scanner records the sampled ratio without rounding a value up to its threshold and the method for solid or simple painted-sibling backgrounds and conservative gradient stops. It includes single visible actionable glyphs. Disabled, hidden, offscreen, image-backed (including SVG backgrounds) and filter/blend roles remain unchecked without separate pixel evidence. This is proposed additive local evidence for normal and visited states.

**Position.** [Check scroll return and moving neighbours](stability.md) through the whole change. Intentional movement belongs in the result assertions.

Add `recovery` in the same format. Each group starts fresh at each width and theme. Cases within a group run in order. Check a real change to the same result property before and after. Select a dependent output separate from the control you operate. For asynchronous local results, declare `settle: {timeoutMs: 1000, holdMs: 400}` on a case. The after/keep assertions must become true within the timeout, then remain true through the hold window. Reverse two real inputs and choose a hold long enough to catch the earlier completion. Use the project runner for deeper network behavior. A click, animation, selected tab or unchanged assertion alone cannot establish completion. For asynchronous saves, cross-origin sign-in or server changes use your own integration tests. The local outcome probe restricts HTTP requests to same-origin reads.

For durable evidence, run `node scripts/browser_evidence.mjs --url http://localhost:3000 --scenario checks.json --out .seenry/evidence/new`. Its optional scenario `viewports` list uses `{name, width, height, reduced}`; for example `{name:"landscape", width:740, height:320, reduced:true}`. Use `enlargedText:true` for a separate doubled-text capture, `probe` for the interaction spec, and `--browser webkit` for the second engine. Add `enlargedProbe:true` to replay that probe in a fresh local read-only browser context at the same named viewport, with independent storage and enlargement reapplied on actual document reload. Put every required setup action in the probe itself. For an asynchronously opened route, assert its identity and overflow together in the after list with a bounded settle window; otherwise a check can sample the previous view. Its separate `enlargedInteractionProbe` records scale, opening and case geometry, outcomes and screenshots in `enlarged-probe/`; scale loss is explicitly unchecked. This is proposed additive local scenario/report evidence. An explicit afterReload case reopens a same-origin local read fixture. Keep evidence folders distinct. The proposed local contract supports these scenario fields and the browser flag. Unsupported native cancellation or an unavailable authorized reopen is explicitly unverified in the raw report; coordinate any remote consumer separately.

## Preserving a choice

When an action changes a record inside a filtered view, run the case with the final matching record. Use `keep` to check the same value before and after the action. For a saved view only, add `afterReload` to repeat the retained checks and verify the saved result on a fresh read. Assert the visible filter or resulting view. A closed checkbox can hold a stale value.

```json
{
  "task": {
    "controls": ["resolve"],
    "cases": [{
      "id": "last-conflict",
      "control": "resolve",
      "before": [{"selector":"#total","property":"text","expected":"1 conflict"}],
      "actions": [{"type":"click","selector":"#resolve"}],
      "after": [{"selector":"#total","property":"text","expected":"No conflicts"}],
      "keep": [{"selector":"#filter","property":"text","expected":"Conflicts only"}],
      "afterReload": [{"selector":"#total","property":"text","expected":"No conflicts"}]
    }]
  }
}
```

The local measurement tool replays successful task and recovery fixtures in fresh browser contexts at double root text on phone widths. Use read-only fixtures that can be repeated. `interactivity.enlargedTask` and `interactivity.enlargedRecovery` report pass, fail or unchecked. `interactivity.panelOverflowPx` and `interactivity.enlargedPanelOverflowPx` report observed horizontal spill over one pixel in open modal roots after actions. For an explicit opened-panel check, include `{"selector":"#panel","property":"overflowX","expected":0}` in the opening action check. This measures the selected visible box’s scroll width beyond its client width in CSS pixels, even with stable document width. Assert the intended panel boundary and separately inspect deliberately scrolling content; hidden or collapsed boxes cannot pass. For actual text-to-text crowding inside the selected rendered panel, use `{"selector":"#panel","property":"textCollisions","expected":0}` on the opened state. This counts geometric text intersections within that panel, excluding intentional overlap with background content. Hidden, ambiguous or truncated scans cannot pass. The whole-document collision scan also omits cross-layer pairs only when their entire intersection is inside one rendered, solid, opaque, rectangular native modal or popover. Same-layer intersections, uncovered portions and ambiguous, translucent or multiple layers remain review candidates. These are additive proposed local assertion properties, not task-completion evidence by themselves. Missing values do not certify unvisited panels. Inspect intentionally scrolling content separately. Confirm focus after closing a panel, including when the triggering record disappears. Test undo and retry where offered.

Check short numbers, time labels and navigation pairs as groups. A two-digit hour can split into a vertical stack inside a zero-width tick, even with no page overflow. Scope aggressive wrapping to long content. Give labels space or reduce tick density at narrow widths. `layout.splitNumberCount` and `layout.pairedControlWrapCount` prompt inspection of baseline digit runs and wrapping horizontal previous/next controls. The second check recognizes English labels and link relations. Skip deliberate vertical groups.

## Scrollbar changes

At desktop widths of at least 1024px the local checker briefly switches the root between locked and scrollable after capture. It restores the inline style. `layout.scrollbarShiftPx` is the largest horizontal movement of a visible header or navigation control or main heading center, in CSS pixels. It contains no selectors or page content. A missing value means the case was unmeasured, for example with overlay scrollbars, an already locked or always scrolling root or no comparable anchors.

Use this as a prompt to reproduce the issue. At one fixed viewport, compare the same controls on real short and long routes and Back, including empty results. Test scroll lock and release separately. Exercise classic scrollbars and overlay scrollbars. Keep the same page inset and focus. Check nested panels directly. A single local render cannot verify navigation. [Implementation and research](ux-science.md#finding-the-same-control-again).

## Before committing to a layout

Use the longest actual label, a non-default choice and the real media dimensions in the first arrangement. Inspect the focal point at phone and desktop widths before writing secondary sections. For tools, follow a single record or measurement through a change. Keep its unit, identity and next action readable. A missing close reference is a reason to rely on project material. Use a cross-industry example only for the operation it demonstrates.

Inspect `copy.glyphIconCount` for controls that use a typed symbol or emoji as an icon. Use the project’s SVG family, match the stroke and size of adjacent actions, and give icon buttons an accessible name. Preserve meaningful operators, shortcuts, and user content.

On widths up to 480px, the local measurement also doubles the computed root font size and restores it. `layout.enlargedOverflowPx` counts additional horizontal document overflow. `layout.enlargedClippedCount` counts newly clipped controls and labels with hidden overflow. `layout.enlargedSplitCount` samples for elements that start breaking Latin words across lines. Check the screenshot for intentional breaks and give the text more space before shrinking it. Include observed counts in `design_review`. Check for intentional truncation and test the affected state with device text settings too. Root-relative sizes respond to this test. Fixed pixel text and some custom controls need separate inspection.

## Second pass

Before delivery, compare the full scroll and the first screen on a phone and a short laptop (1280×720). Use the same content, then try the longest label and a changed selection. What can the person decide at a glance? Point to the answer and what they can do next. For a targeted edit, limit the check to the requested change.

1. Set reading text and dense labels at actual size first. Compare a quieter heading and less space above the work. Which version shows useful options together? Preserve a large specimen, artwork or editorial title when it carries meaning. Check later headings, paragraphs, captions, prices and footer at the same zoom.
2. Try a label-width button with padding, or a plain secondary action. A quiet fill can sit inside a generous focusable hit area. Keep a full-width next step where it helps reach or alignment. Check touch, keyboard focus, disabled and pending states. Never shrink the target just to lighten the paint.
3. Hide the rules together. Restore a boundary only where adjacent groups become ambiguous or a reader loses a row. Preserve selection, focus and input affordances.
4. Cover each graph. Say which choice changes when it returns. If the job is lookup, a direct answer or ordered list may finish it. If shape, timing or uncertainty matters, show the conclusion outside the graph, name units, range and baseline, and make exact values available without hover. Check the arithmetic on a changed input. A total climb and the sharpest short climb can rank the same walks differently.

Run `node scripts/audit_page.mjs <file> --widths 1440,1280,390,320`. The layout observations count a tall title before offscreen choices, large fills around short labels and marked charts without visible values or captions. They cannot tell whether the content is useful. Compare the changed render, keep the better version and report a concrete difference.

## Type and separators

Compare the same role across the page, menu and dialog. Inspect the narrowest layout too. Start with the project's own tokens. Where the design is new, try regular text and one emphasis weight. If labels use 540, 545 and 575 for the same job, pick one. A variable font's available range says nothing about how many weights the reader actually sees.

Include these measurements from each render in `design_review`. They prompt a visual check. They never decide whether a design is good.

| Observation | What to inspect locally |
| --- | --- |
| `typography.interfaceFamilyCount` and `typography.smallTextCount` | Count first declared families and visible text elements under 12 CSS px. Exclude code and fallback stacks. Check actual loaded faces, optical sizes, tiny labels and required scripts before consolidating. |
| `color.distinctSaturatedHues` | Inspect the roles behind a high count. Retain meaningful data and status. Try calmer chrome before reducing contrast. |
| `typography.distinctSizesCount` | The page and a product shown inside it each count their own sizes. The larger number is reported. Above eight, name the roles and merge sizes a reader cannot tell apart. `audit_page.mjs` says which. |
| `typography.distinctWeightsCount` and `typography.weightsUsed` (first 16 values) | Computed CSS on visible text and populated controls. Compare the loaded face and any weight-axis override. Use `audit_page.mjs` to locate the elements. |
| `copy.subtitleDashCount` | Check short supporting lines near headings. Rewrite generated subtitles as direct sentences. Preserve exact customer copy, quotations, translations and time ranges. |
| `surfaces.textRuleCount` | Inspect short lines drawn next to labels, including generated CSS content and empty spans. Remove ornamental strokes. Inspect SVG artwork separately. |
| `layout.displacedChoiceCount` | Compare the first usable choice and heading at the same height. A large title alone is no finding. |
| `layout.broadActionCount` | Compare the short label with its visible fill. Preserve touch targets when trying less paint. |
| `layout.pairedRuleCount` | Two adjacent sections have lines on both sides of one gap. Try removing them together. |
| `layout.unlabelledChartCount` | Inspect marked plots and figures. Check the answer, units and range even when a caption is present. |
| `surfaces.sectionRuleCount` | Hide separators at the section level. If spacing already groups the content, leave them out. Preserve useful table structure, selection, focus, progress and field boundaries. |

These are samples of the rendered DOM. Check any additional states, images, canvases and embedded content directly. A missing count is unknown. Recheck after changes.

## Changes between states

The keyboard pass samples fields reached by Tab. Use `--outcomes` to exercise the same choices at each width. The optional `--probe` also observes the clicks it already makes. These checks add no clicks. Include these counts in `design_review` when available. Keep selectors and values local.

| Observation | What to inspect |
| --- | --- |
| `interactivity.selectionShiftCount` | Number of observed selection changes where a tab, radio or pressed button in the group moved or resized. Try a fixed type role and reserve room for a count or checkmark. Keep a clear selected state. |
| `interactivity.maxOpenDialogs` | Most simultaneous visible modal dialogs sampled before or after an action. Check for a sheet or editor covering another dialog. |
| `interactivity.dialogStepCount` | An action inside a modal led directly to another modal or replaced the visible step and its heading. Try editing in context. For necessary steps check Back, retained input and focus. A single open dialog can still contain several steps. |
| `interactivity.layeredFocusCount` | Focus samples with multiple strokes around a field or its immediate wrapper. Repeated visits can count again. Inspect the normal, focused and invalid states. Give one element the indicator. Tab to any embedded action and check its own focus. Keep deliberate contrast treatments. |

These observations sample layout after input. They miss replaced controls, later asynchronous changes and some custom widgets. The focus check looks for spaced outlines, borders and sharp shadows. It skips forced colors. A missing count means there was no usable observation. Check the actual transition before changing it.

For a view intended to be shareable, reload it and open its link in a fresh tab. Check the results, filter and sort order. Use only public, bounded choices in links. Keep private searches, personal details and drafts local. Use a project test for cross-tab behavior, browser history and server persistence.

## Report

Use `design_review` with measured counts and `task`, `recovery` and `media` for each width. Use `pass` or `fail` only for observed results. Leave missing tests `unchecked`. Use `not_applicable` when a check has no role. Unresolved fragments can be handled by scripts, so follow them before reporting a fault. Verify media crops, videos and background images yourself. Keep the brief, URLs, selectors, fixture values and raw traces local. Share only check results.

## Before the first implementation

Choose the expected destination and what must survive Back. Plan for the photographed subject, the longest complete word, a real selection and a failed request. Place manual line-break opportunities in machine paths at separators, for example `/hooks/<wbr>warehouse`. Keep visible words in a control's [accessible name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html). Give keyboard focus one clear indicator including after an arrow changes a radio option. A wrapper using `:focus-within` can own it. Verify in WebKit as well as Chromium. Preserve a visible indicator in forced colors.

Compare actual pointer targets and spacing. [WCAG 2.2 target size minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) uses 24 CSS pixels with exceptions, including spacing. The [enhanced target](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) uses 44 CSS pixels with its own exceptions. Prefer generous hit areas for touch.

## Optional checks on a local fixture

Add these groups alongside `task` and `recovery` in the local `--outcomes` file. Omit groups that do not apply. The following example assumes a reversible details toggle inside a persistent container, and a static headline over a photograph.

```json
{
  "photoText": ["#cover h1"],
  "motion": {
    "trigger": "#details",
    "scope": "#offer",
    "reverse": "repeat",
    "before": [{"selector":"#details","property":"attribute","name":"aria-expanded","expected":"false"}],
    "after": [{"selector":"#details","property":"attribute","name":"aria-expanded","expected":"true"}],
    "restored": [{"selector":"#details","property":"attribute","name":"aria-expanded","expected":"false"}]
  }
}
```

**Motion.** Choose a safe reversible control. Never point a repeat at payment, submission or deletion. Use `Escape` instead of `repeat` for a dismissible surface. Assert one property that changes and returns. Include dependent content and expected focus as needed. The probe checks the opening state after a frame, reverses without waiting for the animation and checks the return after finite animations settle. It runs on fresh local pages with normal and reduced motion. Scope the animation to one persistent container. Avoid unrelated loops and transitions.

`motion.reversal` and `motion.reducedReversal` are pass, fail or unchecked. `motion.reversedWhileMoving` reports whether a finite transition was active at the reversing input. False can be appropriate for an instant control. A pass without motion does not demonstrate interruption. `motion.reducedTravel` flags sampled transform or filter changes for inspection. These checks cannot cover canvas motion, all races or every custom gesture. Try multiple speeds and keyboard input. Confirm the task independently.

**Back.** In the actions of a task or recovery case, follow a URL-changing local navigation with `{"type":"back"}`. In its after list add `{"selector":"#add","property":"focused","expected":true}` alongside the expected changed result. Check a single invoking control or useful successor. `interactivity.focusReturnFailures` counts missed affirmative focus assertions. Focus alone cannot prove the business result.

**Photo contrast.** Plain CSS colors cannot resolve every image. Inspect `color.photoTextCandidates` when present. Provide up to eight unique selectors for visible, stationary, opaque text with a single color and no nested elements other than line breaks. The checker temporarily changes glyph fill, samples the background under the lettering and restores inline styling. It uses [4.5 to 1 for normal text or 3 to 1 for large text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Check each actual crop and theme. `color.photoTextFailures` counts targets with sampled low contrast. `color.photoTextUnchecked` counts unavailable or unstable samples. Inspect those manually, including text on video. A passing sample covers only those selectors in the measured state.

Send only numeric counts, booleans and status values to `design_review`. Keep the local file, selectors, private values, pixels and failure details local.

**Graphic mark contrast.** For an important non-text SVG mark on an explicitly declared opaque SVG viewport background, use `"graphicContrastRoles":[{"selector":"#selected-mark","paint":"stroke","backing":".map"}]` in durable evidence, or `--graphic-contrast-role '{"selector":"#selected-mark","paint":"stroke","backing":".map"}'` in `audit_page`. The local scanner compares the computed solid stroke/fill, including paint alpha, against that declared backing at 3:1. It reports the role in opening and visited states. Missing/hidden/offscreen marks, gradients, transparent backing, masks, filters, composited ancestors and unrelated backgrounds are unchecked. The comparison does not sample raster antialiasing, neighboring SVG fills or arbitrary occlusion; inspect the actual marked graphic. These are proposed additive local fields; coordinate any remote consumer before adoption.

**Local exported files.** Proposed additive local probe contract: a real `click` or `tap` can include `"download":{"filename":"fixture.csv","text":"name,count\r\nSample,8\r\n"}`. In a guarded loopback fixture this compares the suggested filename and exact UTF-8 bytes (up to 64 KiB), including line endings. Evidence records status, byte count and match booleans without copying the file or its text. A wrong file fails even when the on-screen result is unchanged. For variable timestamps, binary data, larger files or semantic formats, use a specific local application test. Coordinate the field with any remote consumer before adoption.

**Local asset failure and retry.** Proposed additive durable scenario field `"assetFailureProbe":{"path":"/fonts/example.woff2","enlarged":true}` replays an explicit probe in a fresh guarded loopback context at every named viewport, preferably with the actual saved-state check in `afterReload`. It aborts GET subresource requests for that exact pathname until the first declared reload, then allows retry. `assetFailureInteractionProbe` retains opening and before-reload geometry, screenshots, declared font roles, actual task outcomes, and blocked/retry response counts. A never-requested resource or missing retry is unverified; a failed retry or failed task is a failure. HTTP success alone does not prove the intended font rendered. For Chromium inspect glyph evidence, and in other engines report the available font declarations and visual review. Coordinate the new local scenario field with any remote consumer before adoption.

**Intact text roles.** When a decisive word, measurement or short label must stay on one line, declare `"textIntegrityRoles":[{"selector":"#ingredient-title","token":"Ingredients"}]` in durable evidence or pass `--text-integrity-role '{"selector":"#ingredient-title","token":"Ingredients"}'` to `audit_page`. The proposed additive local observation checks the exact token in one rendered text node using its actual range fragments, in normal and enlarged opening states and visited task states. Distinct lines fail even if root overflow and text intersections are zero. Ambiguous, missing, clipped, transformed or non-horizontal text is unchecked. Select only a label whose integrity matters, and allow ordinary prose wrapping. Inspect the screenshot for truncation, occlusion and typography; coordinate any remote consumer before adoption. For a simple mixed-direction accession, optional `{"selector":"#accession","token":"MI-042","visualOrder":"ltr"}` also checks the actual horizontal centres of each character range in the same line. Declare `"rtl"` only when that visible order is intended. Reversed or mixed measured order fails even if the DOM token, direction attribute and line count match. This local extension accepts letters, digits and common ASCII identifier punctuation in a 2–120-character token. Complex scripts, ambiguous/indistinguishable character centres, unavailable ranges, clipping and transformed text are unchecked; it does not certify glyph shaping or bidi semantics of ordinary prose. Omit the field for the previous intact-line behavior.

**Directional rotation.** A rotating control can retain its center and return to the right endpoint while taking the wrong direction. In a local durable `transition` action, explicitly sample the rotating target's computed `transform` and the state attribute defining each distinct phase. A proposed additive `rotationContracts` entry is `{"id":"forward","target":"dial","phase":{"target":"dial","attribute":"data-turn","value":"forward"},"direction":"clockwise","minDegrees":15,"maxOppositeDegrees":1,"interruptedBefore":{"angleDegrees":270,"minRemainingDegrees":20}}`. Declare a second phase for reverse and use actual `{"type":"tap","selector":"#reverse","atMs":280}` nested transition input where appropriate. Each check compares signed shortest-arc deltas across actual planar matrix samples, requires at least two moving intervals, and checks observed remaining angle before the phase ends when a distinct interruption target is declared. A missing, repeated, reflected, skewed, 3D or undersampled phase is unverified. Very fast turns between frames and parent transforms need separate evidence. Keep the product outcome and reduced-motion endpoint checks independent. Coordinate any remote consumer before adopting these local fields.

For a nested SVG rotating group or mark, computed CSS `transform` can omit its rendered presentation transform, particularly in WebKit. Opt in with `svgLocalMatrix:true` on that captured target and `matrixSource:"svg-local"` on its rotation contract. The local observation removes the SVG parent's actual screen matrix from the child's actual screen matrix, then checks the same planar angle rules. A root SVG without an SVG parent, hidden or fully faded mark, absent/singular matrix, 3D or unsupported geometry is unverified. CSS-only targets retain the ordinary contract. This proposed local field measures relative rendered geometry, not physical orientation or a nominal transform attribute string.

**Ordered physical slots.** A task may retain every identity and count but place them in the wrong visual order. For an explicitly selected rendered group, the proposed local probe assertion `{"selector":"#bars","property":"attributeSequence","children":":scope > [data-bar-id]","name":"data-bar-id","order":"row-major","expected":["B-01","B-02","B-03"]}` reads exact attribute values in left-to-right, top-to-bottom layout order from actual descendant boxes. Use `"order":"dom"` for intentional DOM-order evidence. The same assertion works before, after, as a retained invariant and after reload. Repeated values or an intentionally empty rendered list can be verified. Hidden, locked-clipped, overlapping, staggered or ambiguous marks and oversized samples are unchecked. Row-major order assumes simple aligned rows, and does not certify occlusion, physical reach or accessible reading order. A constant sequence cannot prove a changed outcome, even if its values are returned in a new array. Coordinate remote consumers before adopting this local field.

**Mechanical polygon geometry.** A correct numeric readout and unchanged bounding box can conceal a wrong opening. The proposed local assertion `{"selector":"#opening","property":"svgPolygonArea","expected":3200}` measures a single rendered, filled, simple SVG polygon (convex or concave, 3–64 vertices) from live vertices verified against its geometry path and actual transform relative to its nearest SVG viewport. The result is rounded to the nearest positive integer square user unit. Use it before, after and after reload, paired with the exact accessible value and each physical stop. Hidden, clipped, masked, nonplanar, oversized and geometrically ambiguous polygons are unchecked, including repeated vertices, degenerate or collinear consecutive turns, and non-adjacent edges that cross, touch or overlap. For conserved fluid, verify each actual piston rectangle and exact displacement alongside the same filled polygon area at all stops. This is geometry evidence; transparent paint, raster occlusion, stroke area and optical calibration require separate checks. Coordinate remote consumers before adopting the local field.

**Proportional rectangle bounds.** An exact address label and SVG attribute can coexist with a shifted or clipped rendered span. The proposed local assertion `{"selector":"#detail-mark","property":"svgRectBounds","expected":{"x":8,"y":1,"width":24,"height":4,"withinViewport":true}}` compares a filled, axis-aligned SVG rectangle's actual local bounds, rounded to three decimal user units, relative to the nearest explicit viewBox. It also verifies containment in the declared viewBox and physical SVG viewport, including aspect-ratio slicing. Pair it with exact identifiers and range text before, after and after reload. A known outside-viewport result is a measured boolean mismatch when containment is expected. Hidden, masked, explicitly clipped ancestors, unsupported rotated or nonplanar geometry and inconsistent browser bounds are unchecked. For a stroke-only outline, add `"paint":"stroke"` to the same assertion. Verify a rendered nonempty solid-color stroke with positive width and opacity and measure the rectangle centreline geometry, including its local bounds and viewport containment. This does not include stroke expansion, stroke dash coverage or raster ink. Omit the field or declare `"paint":"fill"` for the previous filled-rectangle behavior. The normalized paint choice is part of changed-outcome identity. Occlusion, raster appearance and real physical calibration remain separate. Coordinate remote consumers before adopting these local fields.

**Directed SVG line geometry.** The proposed local assertion `{"selector":"#ray","property":"svgLineDirection","expected":{"degrees":61.874,"withinViewport":true}}` measures one rendered SVG line with visible solid-color stroke in its nearest explicit viewport. Its angle is clockwise from positive local X, from the live path start to end, normalized to [0,360) with three-decimal precision and a cyclic 0.001-degree comparison tolerance. Verify actual path endpoints and their local and screen transforms, including local planar rotation or reflection, and centreline containment. Require a nonempty, distinguishable visible segment; unsupported hidden, clipped/masked, nonplanar or ambiguous viewport geometry is unchecked. Centreline geometry does not include stroke expansion or raster ink. Pair it with the exact displayed measurement, unchanged related marks and actual choice/reload. Coordinate remote consumers before adopting this local field.

**Rendered track mark position.** The proposed local assertion `{"selector":"#lower","property":"trackMarkPosition","against":".rail","axis":"x","expected":{"fraction":0.571429}}` checks one rendered HTML mark box centre against the physical left-to-right (`x`) or top-to-bottom (`y`) border-box span of one distinct rendered track. Declare a fraction from 0 to 1 with up to six decimals. Evidence includes the actual fraction, track span in CSS pixels and whether the centre is on that axis within 0.5 CSS px. An assertion compares the exact declared fraction using that half-pixel tolerance; changed-outcome comparison uses the combined half-pixel uncertainty of both observations and requires the same track and axis. A track resize alone cannot prove a changed result. Cross-axis stagger and visible endpoint overhang are supported. The boxes need visible solid backgrounds or borders, a track span of at least 8 CSS px, positive axis-aligned planar coordinates and no clipping, masking, filtering or ambiguous fragmented geometry. Unsupported geometry is unchecked. Pair the observed marks with exact input/readout, dependent output, actual hit reach, meaningful changed result and reload. This checks physical box geometry, not paint extent, occlusion, or touch affordance. Coordinate remote consumers before adopting this local field.

**Rendered raster color samples.** The proposed local assertion `{"selector":"#weave","property":"rasterColorSamples","points":[{"x":0.5,"y":0.5}],"expected":["#d9a254"]}` samples actual rendered opaque RGB at 1–64 unique interior normalized physical x/y points on one HTML or outer SVG border box. Coordinates use up to six decimals in (0,1); expected colors are six-digit sRGB hex strings in the same order. Capture two bounded current viewport screenshots at CSS scale without scrolling, changing paint or fast-forwarding motion. Require stable role geometry, viewport, scroll and focus, positive axis-aligned coordinates and distinct non-overlapping visible 3×3 CSS pixel patches. Decode only in a separate empty local reader. A patch is solid and stable when all sampled channels across both captures vary by at most three; evidence contains median colors and patch spreads, no screenshot data. Compare each declared color within three per channel, and compare two actual observations within combined tolerance six at identical sample coordinates. Mixed, unstable, clipped/masked, ambiguous, inaccessible or out-of-view patches are unchecked, including a clipped point whose backing happens to match the expected color. Use only meaningful solid interior points and pair with exact identity, actual action, reload and visual inspection; this does not certify the entire image, perceived contrast or every pixel. Coordinate remote consumers before adoption.

**Regular SVG circle grids.** A dot plate can preserve its caption and every nominal mark while one centre shifts. The proposed local assertion `{"selector":"#plate","property":"svgCircleGrid","children":"#dots > circle","expected":{"rows":12,"columns":16,"pitchX":12,"pitchY":12,"withinViewport":true}}` measures filled SVG circles in the selected explicit viewport. Declare at least two rows and columns, at most 512 circles, finite positive pitches of at least 0.01 user units with up to three decimal places, and the intended containment. Compare the actual centres, independent of DOM order, using live rendered geometry and local matrices. Every row and column must be evenly spaced with one mark per intersection. Evidence includes observed count, rows, columns, pitches, regularity and containment. Missing, duplicate, displaced, unevenly spaced or outside marks fail their declared outcome. Hidden, clipped or masked ancestors, unsupported nonplanar or non-axis-aligned transforms, nested viewport mismatch and unavailable bounds are unchecked. This is grid geometry evidence, not ink coverage, stroke shape, graphic contrast or occlusion verification. Pair it with the selected caption and verify after reload. Coordinate remote consumers before adopting this local field.

**Explicit label-to-mark clearance.** The proposed local assertion `{"selector":"#cell-17 span","property":"labelMarkSeparated","against":"#cell-17 svg path","minGapPx":2,"expected":true}` compares all rendered text-fragment rectangles of one leaf HTML text label with one rendered SVG geometry shape's axis-aligned rectangle. `against` is a unique CSS selector and `minGapPx` is a finite threshold from 0.5–64 CSS pixels; the boolean result and measured `gapPx` (minimum Euclidean rectangle separation, rounded to 0.001px, zero for overlap or contact) appear in evidence. Declare only meaningful label/mark pairs, including enlarged text and opened/reloaded views. Hidden, ambiguous, clipped/masked, nonplanar or unavailable geometry is unchecked. This is conservative box geometry, not a raster ink, stroke extent or occlusion check; deliberately overlapping background illustrations need no declaration. A clearance assertion alone cannot prove a changed task outcome. Coordinate remote consumers before adopting the local field.
