# Compare a control through hover and keyboard focus

A Save button can match its neighbour until someone tabs to it. Check the same variant on each route with real input.

```sh
node scripts/component_compare.mjs settings.html --against profile.html \
  --match 'save=footer .primary' --states rest,hover,focus --widths 390,1440
```

Use a trusted local fixture. Match the actual focusable button or link. Each selected state runs for every named part, so check a noninteractive label in a separate invocation. Use short, nonsensitive names. Leave out `--states` to compare only the initial render.

- `rest` records how the page loads, including autofocus.
- `hover` moves a mouse to the visible match. Even a narrow viewport uses a mouse for this check. Test touch on its own.
- `focus` sends Tab up to 100 times in a fresh browser context. A skipped, trapped or obscured control deserves inspection. A part that cannot receive the requested input returns exit 2. Use a smaller fixture for a long tab order.

The checker waits for active transitions on the part and its ancestors. It compares the named element's computed styles, including outlines, shadows and transforms. Compare interactive states only after confirming that the controls have the same role and state. For an intentional change, follow the difference back to the shared component, token or local override.

A match proves agreement on the measured fields. Both versions can still lack a visible ring. Inspect the focus indicator on its background and check clipping, parent rings, pseudo-elements and overlays in the browser. Exercise [the actual action](stability.md) separately.

## Saved comparisons

Pass the same `--states`, widths, themes and names to `--save before.json` and `--against before.json`. Version 2 adds state and style measurements that version 1 did not record. Reopen the original build and save a new snapshot to a new filename. Keep the old file intact. If the original build is unavailable, report the missing baseline.
