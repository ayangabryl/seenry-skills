# Keep the reader’s place

Pick one visible control that should stay still and one real result that should change. On the local fixture, scroll the page and the list far enough to reveal a lost position. Open the editor, apply a change and close it. Check the row, focus and result. Use the same check on a short and long list and with a classic scrollbar.

For a calculator or a live result, keep the adjustment controls within reach. Change a one-digit result to three digits. Cross the boundary and try an invalid value. Watch the controls while the result wraps, disappears or changes type size. A clean initial screenshot misses this. Let the longest real message determine the space it needs. Check at 320px with a classic scrollbar and enlarged type. Keep all text readable.

Add `stability` to a [task or recovery case](outcome-checks.md#local-web-checks). Put the whole round trip in one case. Use the project's real CSS selectors and a reversible change with local data.

```json
{
  "task": {
    "controls": ["edit"],
    "cases": [{
      "id": "save-in-list",
      "control": "edit",
      "setup": [
        {"type":"scroll","selector":"html","top":420},
        {"type":"scroll","selector":"#list","top":140,"left":96}
      ],
      "before": [{"selector":"#status","property":"text","expected":"Draft"}],
      "stability": {"anchors":["#toolbar","#row-name"],"scroll":["html","#list"],"viewport":true},
      "actions": [
        {"type":"click","selector":"#edit"},
        {"type":"click","selector":"#apply"}
      ],
      "after": [
        {"selector":"#status","property":"text","expected":"Saved"},
        {"selector":"#edit","property":"focused","expected":true}
      ]
    }]
  }
}
```

```sh
node scripts/measure.mjs http://localhost:3000 --widths 320,390,1440 --outcomes checks.json --json
```

- **Setup.** `scroll` is a setup action only. Set `top`, `left` or both in CSS pixels. `html` selects the page scroller. An unreachable offset leaves the outcome unchecked. Keep the trigger in view so automation has no reason to scroll to it. Check wheel, keyboard and touch access separately.
- **Anchors.** Pick up to eight unique, visible elements that should keep all four edges in place. For a button with a press animation, measure its stationary wrapper. Use another element if the label should grow. The check samples viewport edges on animation frames through the actions and for at least 400 ms afterwards. A slow frame can extend the wait to 1.2 seconds. Fewer than two frames after the action leaves the check incomplete. More than 1 CSS pixel of movement fails even if the last frame looks right.
- **Scroll.** Name up to eight scroll owners whose horizontal and vertical offsets should hold within 1 CSS pixel on every sampled frame. A fixed body can temporarily reset the page offset while the same row stays in view. When intentionally using that lock, set `"scrollMode":"return"` and include that row as an anchor to catch a visible jump. Omit either list when only one applies.
- **Visual viewport.** Set `"viewport":true` when zoom, keyboard resize or visual viewport panning should stay fixed. Exercise real touch and focus while both scroll owners are displaced. Check the shell’s own horizontal overflow as well as the document.
- **Intent.** For instant anchor navigation, a new route, a deliberate reveal or a reordered result, assert the destination and expected focus. Only measure elements that should stay put. A new document, replaced node or missing match leaves stability unchecked. Test cross-page restoration and longer asynchronous updates in the project runner.

Read `interactivity.anchorShiftPx` for the largest sampled edge change and `scrollDriftPx` for the largest final offset difference. `scrollPeakPx` reports the largest sampled offset difference. `visualViewportShiftPx` reports the largest sampled change in visual viewport dimensions or offsets. `visualViewportScaleShift` reports the largest change in zoom scale. Differences above 1 CSS pixel or .001 scale fail. `gutterChangePx` reports a change in the space occupied by a scrollbar on the page or a named scroller. A gutter change alone is fine when the layout holds. Overlay bars may leave this value absent. `stabilityUnchecked` counts cases without a complete observation. Inspect the local case report for peak and final differences in selector order. Keep selectors, values and reports local.

For an existing Playwright test, import `observeStability` from `scripts/interaction_stability.mjs` and pass `(page, {anchors, scroll}, async () => { /* existing actions */ })`. It returns `status` as `pass`, `fail` or `unchecked`. Verify the task result separately. Finite frame samples can miss brief changes between frames.

When a task or recovery includes a stability check, `measure.mjs` repeats the sequence with normal and reduced motion in separate browser contexts. A pass requires both. The report keeps the larger movement. The local failure log identifies the motion setting. A direct call to `observeStability` uses the context you give it.

## When scrollbars change

Reserve space from the first paint on the element that actually scrolls. For a full page that is usually `html`. A list inside an overlay may own a separate scrollbar. Keep `scrollbar-gutter: stable` on the relevant scroller before a dialog mounts and after it leaves. Avoid adding a second padding adjustment where the gutter is already reserved. Measure with a classic scrollbar visible. Overlay bars alone cannot exercise the width change.

Try the last item that fits and then add one more. Toggle between empty and full, open the panel at a nonzero scroll offset and reverse during entry. Track a centered column and a fixed action as well as the trigger. Allow the intended content to expand. Use stable wrappers for the targets. Check the first moving frame and the return after focus changes. A final screenshot can miss a jump.

## Check for a second scrollbar

A fixed workspace can keep its header perfectly still while a long list makes the document scroll. Add a fit check only for an axis that must stay inside its box. For a full-height workspace whose list scrolls vertically, try this stability block.

```json
{"anchors":["#toolbar"],"fitWidth":["html","#list"],"fitHeight":["html"]}
```

At each sampled frame, including the initial state, compare the scrollable size with the available size. The list may scroll down. Its contents must fit across. The page must fit both ways. Use up to eight unique selectors per axis. Extra space above one CSS pixel fails. A missing, replaced or unmeasurable box leaves the observation unchecked.

If only the page grows, inspect where absolutely positioned children take their coordinates. A visually hidden label inside a long list can still extend the document. Give the right container a positioning context and verify both the label and the last item. Keep scrolling available where people need it.

`interactivity.fitWidthOverflowPx` and `fitHeightOverflowPx` give the largest excess on each declared axis. Omit the height check for a naturally scrolling page. A stable offset alone cannot rule out an unwanted scrollbar.

## Connected review

Send numeric observations in `renders[].interactivity` for the matching width and theme. `heldScrollPeakPx` covers only cases where scroll positions should hold throughout. It excludes return-only locks. `scrollPeakPx` remains a local diagnostic across all cases. Keep the final drift measurement for both. Report viewport observations only when the task promises a steady viewport. A missing measurement stays unknown. Never send selectors, private field values or screenshots as metrics.
