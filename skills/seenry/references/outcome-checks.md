# Check what actually works

For a web build, inspect desktop and phone renders, including a narrow width and supported themes. Use the project's tests or the local checker. Check a real result with safe fixture data. Open a changed record again, verify a billing choice at signup, or follow a reader's path to the right section. Try an invalid value and recovery. Never submit a real order.

## Local web checks

Run from the installed Seenry skill with Playwright available and your development site running.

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

Add `recovery` in the same format. Each group starts fresh at each width and theme. Cases within a group run in order. Check a real change to the same result property before and after. Select a dependent output separate from the control you operate. Allow asynchronous updates to settle in a project test if the fixture cannot do this. A click, animation, selected tab or unchanged assertion alone cannot establish completion. For asynchronous saves, cross-origin sign-in or server changes use your own integration tests. The local outcome probe restricts HTTP requests to same-origin reads.

## Scrollbar changes

At desktop widths of at least 1024px the local checker briefly switches the root between locked and scrollable after capture. It restores the inline style. `layout.scrollbarShiftPx` is the largest horizontal movement of a visible header or navigation control or main heading center, in CSS pixels. It contains no selectors or page content. A missing value means the case was unmeasured, for example with overlay scrollbars, an already locked or always scrolling root or no comparable anchors.

Use this as a prompt to reproduce the issue. At one fixed viewport, compare the same controls on real short and long routes and Back, including empty results. Test scroll lock and release separately. Exercise classic scrollbars and overlay scrollbars. Keep the same page inset and focus. Check nested panels directly. A single local render cannot verify navigation. [Implementation and research](ux-science.md#finding-the-same-control-again).

## Before committing to a layout

Use the longest actual label, a non-default choice and the real media dimensions in the first arrangement. Inspect the focal point at phone and desktop widths before writing secondary sections. For tools, follow a single record or measurement through a change. Keep its unit, identity and next action readable. A missing close reference is a reason to rely on project material. Use a cross-industry example only for the operation it demonstrates.

Inspect `copy.glyphIconCount` for controls that use a typed symbol or emoji as an icon. Use the project’s SVG family, match the stroke and size of adjacent actions, and give icon buttons an accessible name. Preserve meaningful operators, shortcuts, and user content.

On widths up to 480px, the local measurement also doubles the computed root font size and restores it. `layout.enlargedOverflowPx` counts additional horizontal document overflow. `layout.enlargedClippedCount` counts newly clipped controls and labels with hidden overflow. `layout.enlargedSplitCount` samples for elements that start breaking Latin words across lines. Check the screenshot for intentional breaks and give the text more space before shrinking it. Include observed counts in `design_review`. Check for intentional truncation and test the affected state with device text settings too. Root-relative sizes respond to this test. Fixed pixel text and some custom controls need separate inspection.

## Type and separators

Compare the same role across the page, menu and dialog. Inspect the narrowest layout too. Start with the project's own tokens. Where the design is new, try regular text and one emphasis weight. If labels use 540, 545 and 575 for the same job, pick one. A variable font's available range says nothing about how many weights the reader actually sees.

Include these measurements from each render in `design_review`. They prompt a visual check. They never decide whether a design is good.

| Observation | What to inspect locally |
| --- | --- |
| `typography.distinctWeightsCount` and `typography.weightsUsed` (first 16 values) | Computed CSS on visible text and populated controls. Compare the loaded face and any weight-axis override. Use `audit_page.mjs` to locate the elements. |
| `copy.subtitleDashCount` | Check short supporting lines near headings. Rewrite generated subtitles as direct sentences. Preserve exact customer copy, quotations, translations and time ranges. |
| `surfaces.textRuleCount` | Inspect short lines drawn next to labels, including generated CSS content and empty spans. Remove ornamental strokes. Inspect SVG artwork separately. |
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

For a view intended to be shareable, reload it and open its link in a fresh tab. Check the results, filter and sort order. Use only public, bounded choices in links. Keep private searches, personal details and drafts local. Use a project test for reload, browser history and persistence.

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
