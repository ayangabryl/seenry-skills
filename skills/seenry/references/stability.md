# Keep the reader’s place

Pick one visible control that should stay still and one real result that should change. On the local fixture, scroll the page and the list far enough to reveal a lost position. Open the editor, apply a change and close it. Check the row, focus and result. Use the same check on a short and long list and with a classic scrollbar.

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

- **Setup.** `scroll` is a setup action only. Set `top`, `left` or both in CSS pixels. `html` selects the page scroller. An unreachable offset leaves the outcome unchecked. For a target at different positions across widths, use setup-only `{"type":"reveal","selector":"#edit"}` to deliberately bring the real trigger into view before sampling. It waits a bounded interval for one visible target after a setup navigation, verifies the stationary hit center, records actual root/inner axis travel in `setup[].reveal`, and rejects hidden/clip auto-panning with restored owners. Keep the actual click or tap in the exercised actions. Check wheel, keyboard and touch access separately. This is a proposed additive local action/report contract.
- **Anchors.** Pick up to eight unique, visible elements that should keep all four edges in place. For a button with a press animation, measure its stationary wrapper. Use another element if the label should grow. The check samples viewport edges on animation frames through the actions and for 400 ms afterwards. More than 1 CSS pixel of movement fails even if the last frame looks right.
- **Scroll.** Name up to eight scroll owners whose horizontal and vertical offsets should hold within 1 CSS pixel on every sampled frame. A fixed body can temporarily reset the page offset while the same row stays in view. When intentionally using that lock, set `"scrollMode":"return"` and include that row as an anchor to catch a visible jump. For an intentional trip into an editor and back, declare `scrollMode:"return"` for the owners that must restore their final offset; omit peak anchors that deliberately travel offscreen, and assert the same record and invoking focus. Keep peak checks for stationary actions. Omit either list when only one applies.
- **Visual viewport.** Set `"viewport":true` when zoom, keyboard resize or visual viewport panning should stay fixed. Exercise real touch and focus while both scroll owners are displaced. Check the shell’s own horizontal overflow as well as the document.
- **Focus recovery.** Close a native dialog and immediately use the next real field. Restore the invoker synchronously for an explicit close or Escape, and guard delayed close callbacks so they cannot reclaim focus after a subsequent input. Assert the next field's focus and dependent result with a bounded settle hold to catch a late restoration even when the result text appears correct.
- **Intent.** For instant anchor navigation, a new route, a deliberate reveal or a reordered result, assert the destination and expected focus. Only measure elements that should stay put. A new document, replaced node or missing match leaves stability unchecked. Test cross-page restoration and longer asynchronous updates in the project runner.

Read `interactivity.anchorShiftPx` for the largest sampled edge change and `scrollDriftPx` for the largest final offset difference. `scrollPeakPx` reports the largest sampled offset difference. `visualViewportShiftPx` reports the largest sampled change in visual viewport dimensions or offsets. `visualViewportScaleShift` reports the largest change in zoom scale. Differences above 1 CSS pixel or .001 scale fail. `gutterChangePx` reports a change in the space occupied by a scrollbar on the page or a named scroller. A gutter change alone is fine when the layout holds. Overlay bars may leave this value absent. `stabilityUnchecked` counts cases without a complete observation. Inspect the local case report for peak and final differences in selector order. Keep selectors, values and reports local.

For an existing Playwright test, import `observeStability` from `scripts/interaction_stability.mjs` and pass `(page, {anchors, scroll}, async () => { /* existing actions */ })`. It returns `status` as `pass`, `fail` or `unchecked`. Verify the task result separately. Finite frame samples can miss brief changes between frames.

## Proposed local verification contract

The next scanner uses peak scroll drift by default. Existing final-only scenarios involving intentional fixed-body scroll locking can explicitly declare `scrollMode: "return"`. The existing `scrollDriftPx` final-offset metric retains its meaning; `scrollPeakPx` is additive. The optional `viewport: true` promise adds visual-viewport sampling and `visualViewportShiftPx` and `visualViewportScaleShift`. A missing visual viewport yields unchecked evidence. These are local scenario and report fields, with no change to the connected API. Coordinate any adoption by a remote consumer before publishing its contract.
