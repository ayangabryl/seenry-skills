# Verify the component in place

Use a local fixture with the project's real CSS, fonts, components and test data. Preserve the production markup around the control. Keep portals and event handlers intact. Isolate destructive actions with a fake backend.

## Container fit

Use the installed [fit helper](../scripts/fit.mjs) from a Playwright test. The import below is relative to the directory containing this skill’s SKILL.md. In a project test, point it at that installed file and change the selectors. The first selector is a dedicated, resizable test wrapper. Pick one component within it and visible, independent controls inside the component. Leave nested icons, intentional overlaps, text intended to truncate and offscreen items out of the target list.

```js
import {checkFit} from './scripts/fit.mjs';

const region = {
  host: '#test-column', part: '[data-filter-bar]',
  targets: ['input[type="search"]', 'button[aria-haspopup]'],
  widths: [560, 320, 280, 560]
};
const before = await checkFit(page, region);
expect(before.status, JSON.stringify(before.rows)).toBe('pass');
await page.getByRole('searchbox').fill('No such order');
await expect(page.getByRole('status')).toHaveText('No matching orders');
const after = await checkFit(page, region);
expect(after.status, JSON.stringify(after.rows)).toBe('pass');
await expect(page.getByRole('searchbox')).toBeFocused();
```

The helper sets and restores the wrapper's inline CSS width. Use a normal untransformed horizontal layout. A constrained flex or grid track can prevent the requested width. A missing target or unreachable width stays unchecked. Results use target indices starting at zero. A collision, clipped target or overflow beyond a one CSS pixel tolerance fails. Width changes may trigger application state changes, so reset the fixture before another case.

This checks geometry after fonts and two frames. Settle data separately. At the narrowest width, select the longest label in the loaded project font. Check the selection mark and focus ring in both themes and forced colours. Switch to right-to-left text and verify the intended reading order, icon placement and touch area.

Check open portals against the viewport and scroll through intentional overflow. Verify what someone can read, touch and hear in the actual interface.

Without Playwright, resize the same panel in the project at a fixed viewport. Tab through each control, read each label and compare the visible focus ring at the widths just above and below the first break. Record the widths and any overlap.

## Interaction stability

When the full Seenry kit is installed, import `observeStability` from `seenry/scripts/interaction_stability.mjs`. With MCP, read `implementation.stability.helper` for the same source. Measure only stationary elements. A disclosure can move the content it reveals. Wait for the visible result inside the observation and assert its status. Take full-page screenshots outside the measurement so the capture cannot resize the viewport. The helper reports a failed or missing measurement without throwing.

```js
const stability = await observeStability(page, {
  anchors: ['#toolbar', '#neighbour'],
  scroll: ['html', '#list']
}, async () => {
  await page.getByRole('button', {name: 'Save'}).click();
  await expect(page.getByRole('status')).toHaveText('Saved');
});
expect(stability.status, JSON.stringify(stability)).toBe('pass');
```

Try the last row that fits, then one more. Turn on classic scrollbars, scroll the page and list independently, open near an edge and dismiss with Escape. Watch the first moving frame as well as the final position. A returning focus ring should neither move the viewport nor disappear under a sticky bar. If scrollbars overlay content, mark the physical gutter case untested.

For a standalone installation, record each stationary target's four edges before, during and after the action in the project test runner. Keep a missing observation distinct from a pass. Recheck narrow and wide screens in Chromium and WebKit, with reduced motion and enlarged text.

For a fixed workspace with a scrolling list, compare the document’s scroll height with its client height while the list fills. A second scrollbar can appear even when the trigger stays still. With the full kit, add `fitHeight: ['html']` to the observation. Leave it out on a page that should scroll. Reach the last row using keys and touch.

## Check the icon inside the target

A 32px button with 12px padding on both sides leaves just 8px for its icon. An SVG set to 16px can shrink to fit that space while staying perfectly centred. Compare the rendered width and height with the intended size before adjusting the drawing. Check the winning padding rule, including CSS layers, and try the same control with a text label and without one.

With the full Seenry skill installed, run `node scripts/audit_page.mjs <file> --all` from that skill. In Chromium, `optical.iconFit` highlights uneven compression in compact buttons when both CSS lengths resolve to pixels. Judge the actual drawing at reading size. A narrow arrow, a deliberate press transform and a small drawing inside a generous SVG may be intentional.
