# Check what actually works

For a web build, inspect desktop and phone renders, including a narrow width and supported themes. Use the project's tests or the local checker. Check a real result with safe fixture data. Open a changed record again, verify a billing choice at signup, or follow a reader's path to the right section. Try an invalid value and recovery. Never submit a real order.

## Local web checks

Run from the installed Seenry skill with Playwright available and your development site running.

```sh
node scripts/measure.mjs http://localhost:3000 --widths 390,1440 --outcomes checks.json --json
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

## Report

Use `design_review` with measured counts and `task`, `recovery` and `media` for each width. Use `pass` or `fail` only for observed results. Leave missing tests `unchecked`. Use `not_applicable` when a check has no role. Unresolved fragments can be handled by scripts, so follow them before reporting a fault. Verify media crops, videos and background images yourself. Keep the brief, URLs, selectors, fixture values and raw traces local. Share only check results.
