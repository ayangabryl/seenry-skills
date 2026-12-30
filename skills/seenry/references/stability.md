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
      "stability": {"anchors":["#toolbar","#row-name"],"scroll":["html","#list"]},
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
- **Anchors.** Pick up to eight unique, visible elements that should keep all four edges in place. For a button with a press animation, measure its stationary wrapper. Use another element if the label should grow. The check samples viewport edges on animation frames through the actions and for 400 ms afterwards. More than 1 CSS pixel of movement fails even if the last frame looks right.
- **Scroll.** Name up to eight scroll owners whose horizontal and vertical offsets should return within 1 CSS pixel. A fixed body can temporarily reset the page offset while the same row stays in view. Include that row as an anchor to catch a visible jump. Omit either list when only one applies.
- **Intent.** For instant anchor navigation, a new route, a deliberate reveal or a reordered result, assert the destination and expected focus. Only measure elements that should stay put. A new document, replaced node or missing match leaves stability unchecked. Test cross-page restoration and longer asynchronous updates in the project runner.

Read `interactivity.anchorShiftPx` for the largest sampled edge change and `scrollDriftPx` for the largest final offset difference. `gutterChangePx` reports a change in the space occupied by a scrollbar on the page or a named scroller. A gutter change alone is fine when the layout holds. Overlay bars may leave this value absent. `stabilityUnchecked` counts cases without a complete observation. Inspect the local case report for peak and final differences in selector order. Keep selectors, values and reports local.

For an existing Playwright test, import `observeStability` from `scripts/interaction_stability.mjs` and pass `(page, {anchors, scroll}, async () => { /* existing actions */ })`. It returns `status` as `pass`, `fail` or `unchecked`. Verify the task result separately. Finite frame samples can miss brief changes between frames.
