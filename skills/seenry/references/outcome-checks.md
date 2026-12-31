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

The audit checks 320, 390, 1280 and 1440 px by default. Inspect [clipped text](clipping.md) at normal size too, even when the whole page fits. Read its answer from the top:

1. **Fix.** Something is broken: overflow, clipped text, contrast, a missing font, a small target.
2. **One scale.** Compare near matches against the project’s existing scale. Text suggestions compare declared families and semantic roles. Confirm the role visually before merging. A compact row action and a primary submit can have different heights. A fluid headline and an issue label can briefly land at similar sizes. Check the neighbouring widths and preserve the hierarchy.
3. **Look closely.** Check a repeated gap against its source token. Fractional values can come from fluid type or em spacing. Zoom in and confirm which items actually need alignment.

`--grid 4` sets the spacing step, `--all` prints every line and `--json` keeps them as `findings`. The checks need Playwright: `npm i -D playwright` in the project, or `--playwright <folder>` for a copy that is somewhere else. They use the Chrome on this computer when Playwright has none of its own. WebKit needs `npx playwright install webkit`; report it when it is missing. Each width includes `missingFonts` and `layout` for double root text. A zero error count cannot prove the intended typeface was declared or used, and a clean list does not mean the design is good. Keep the report local. It contains paths and element details.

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

**Real input.** For a touch case use `{"type":"tap","selector":"#save"}`. For a scale such as a chart or dial, use `{"type":"tap","selector":"#seek","at":"#four-am"}`. The centre of that unique, stationary mark must hit the stated control or its descendant. Check the exact saved time, including after reload. Try first, interior and last choices and the equivalent keyboard action. The group runs with touch enabled in a local browser. Test on a device for physical reach, momentum or gesture conflicts.

**Type.** Add `{"selector":"#save","property":"fontFamily","expected":"DM Sans"}` to `keep` or `after`. Check the first computed CSS family, with its exact name and no surrounding quotes. A loaded file can go unused when a shorthand is invalid or a control inherits a browser default. Check the file and rendered glyphs separately. Family alone cannot establish a task result.

**Position.** [Check scroll return and moving neighbours](stability.md) through the whole change. Intentional movement belongs in the result assertions.

Add `recovery` in the same format. Each group starts fresh at each width and theme. Cases within a group run in order. Check a real change to the same result property before and after. Select a dependent output separate from the control you operate. Allow asynchronous updates to settle in a project test if the fixture cannot do this. A click, animation, selected tab or unchanged assertion alone cannot establish completion. For asynchronous saves, cross-origin sign-in or server changes use your own integration tests. The local outcome probe restricts HTTP requests to same-origin reads.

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

The local measurement tool replays successful task and recovery fixtures in fresh browser contexts at double root text on phone widths. Use read-only fixtures that can be repeated. `interactivity.enlargedTask` and `interactivity.enlargedRecovery` report pass, fail or unchecked. `interactivity.panelOverflowPx` and `interactivity.enlargedPanelOverflowPx` report observed horizontal spill over one pixel in open modal roots after actions. Missing values do not certify unvisited panels. Inspect intentionally scrolling content separately. Confirm focus after closing a panel, including when the triggering record disappears. Test undo and retry where offered.

Check short numbers, time labels and navigation pairs as groups. A two-digit hour can split into a vertical stack inside a zero-width tick, even with no page overflow. Scope aggressive wrapping to long content. Give labels space or reduce tick density at narrow widths. `layout.splitNumberCount` and `layout.pairedControlWrapCount` prompt inspection of baseline digit runs, compact signed or unit-bearing numeric labels and wrapping horizontal previous/next controls. The second check recognizes English labels and link relations. Skip deliberate vertical groups.

## Scrollbar changes

At desktop widths of at least 1024px the local checker briefly switches the root between locked and scrollable after capture. It restores the inline style. `layout.scrollbarShiftPx` is the largest horizontal movement of a visible header or navigation control or main heading center, in CSS pixels. It contains no selectors or page content. A missing value means the case was unmeasured, for example with overlay scrollbars, an already locked or always scrolling root or no comparable anchors.

Use this as a prompt to reproduce the issue. At one fixed viewport, compare the same controls on real short and long routes and Back, including empty results. Test scroll lock and release separately. Exercise classic scrollbars and overlay scrollbars. Keep the same page inset and focus. Check nested panels directly. A single local render cannot verify navigation. [Implementation and research](ux-science.md#finding-the-same-control-again).

## Before committing to a layout

Use the longest actual label, a non-default choice and the real media dimensions in the first arrangement. Inspect the focal point at phone and desktop widths before writing secondary sections. For tools, follow a single record or measurement through a change. Keep its unit, identity and next action readable. A missing close reference is a reason to rely on project material. Use a cross-industry example only for the operation it demonstrates.

Inspect `copy.glyphIconCount` for controls that use a typed symbol or emoji as an icon. Use the project’s SVG family, match the stroke and size of adjacent actions, and give icon buttons an accessible name. Preserve meaningful operators, shortcuts, and user content.

At every measured width, the local check doubles the computed root font size and restores it. For a visible dialog, `layout.panelOverflowPx` and `layout.enlargedPanelOverflowPx` report the largest horizontal spill at the original and doubled sizes. These measurements are absent when there is no visible dialog. `layout.enlargedOverflowPx` counts additional horizontal document overflow. `layout.enlargedClippedCount` counts newly clipped controls and labels with hidden overflow. `layout.enlargedSplitCount` samples for elements that start breaking Latin words across lines. Check the screenshot for intentional breaks and give the text more space before shrinking it. Include observed counts in `design_review`. Check for intentional truncation and test the affected state with device text settings too. Root-relative sizes respond to this test. Fixed pixel text and some custom controls need separate inspection.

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
| `layout.repeatedRuleGroupCount` | Sibling sections or rows repeat a boundary. Run `audit_page.mjs` with `--shots DIR` and compare the original with `page-WIDTH-without-rules.png`. Check the label and value farthest apart. Keep a line where losing it makes the wrong pairing plausible. The preview hides up to 300 detected edges and leaves their space intact. Check tables, artwork, pseudo-elements and gradients separately. |
| `layout.smallFigureCount` | Compare a lone, large source image with its rendered figure. If it shrinks to icon size, inspect inherited thumbnail or tile styles. Keep intentional miniatures. |
| `sections.maxRepeatedSkeletonCount`, `sections.consecutiveClonedSections`, `sections.list` | Inspect repeated public page sections together. Include the measured layout details to distinguish explanatory sections from tables and grids. Keep deliberate series. |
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

### Verify the destination before returning

In a read-only view, opening the wrong record and then pressing Back can leave a perfect starting screen. Attach `expect` to the action that opens the record. If the declared result does not match, the probe stops before any further actions or case setup can run on the wrong screen. This example fits a synchronous local fixture with one heading at a time.

```json
{
  "task": {
    "controls": ["region"],
    "cases": [{
      "id": "inspect region and return",
      "control": "region",
      "before": [{"selector":"h1","property":"text","expected":"Regions"}],
      "actions": [
        {"type":"click","selector":"#coast","expect":[{"selector":"h1","property":"text","expected":"Coast"}]},
        {"type":"back"}
      ],
      "after": [
        {"selector":"h1","property":"text","expected":"Regions"},
        {"selector":"#coast","property":"focused","expected":true}
      ]
    }]
  }
}
```

For a round trip, assert the same dependent property before, at the destination and after Back. Place the destination expectation on the action immediately before Back to the original URL. Use explicit before and after assertions. A property in `keep` can only verify preservation. A changed title alone cannot validate a price, owner or count. Add those values where they matter. For delayed responses use the application’s own completion signal and test runner.

**Photo contrast.** Plain CSS colors cannot resolve every image. Inspect `color.photoTextCandidates` when present. Provide up to eight unique selectors for visible, stationary, opaque text with a single color and no nested elements other than line breaks. The checker temporarily changes glyph fill, samples the background under the lettering and restores inline styling. It uses [4.5 to 1 for normal text or 3 to 1 for large text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). Check each actual crop and theme. `color.photoTextFailures` counts targets with sampled low contrast. `color.photoTextUnchecked` counts unavailable or unstable samples. Inspect those manually, including text on video. A passing sample covers only those selectors in the measured state.

Send only numeric counts, booleans and status values to `design_review`. Keep the local file, selectors, private values, pixels and failure details local.
