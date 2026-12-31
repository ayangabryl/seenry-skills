# Component pass

Use this while the shape of the page can still change. Stay in the project's code and use the final components. Buttons, fields, menus, tables and ordinary charts come finished from the project or from [the base](base.md). Spend this pass on the one to three pieces neither can give you, and on [the moment](moments.md) they serve.

[Try a working component](component-studies.md) if it shares your interaction. Adapt how it handles state, interruption and recovery to the surrounding project.

## Before layout

- Write the question the person must answer. Pick the few components that carry the decision. Map the essential facts, source, action, resulting state and recovery for each. Build the hardest custom one first, with the base's tokens, so it belongs to the parts around it. Include a real long label, a missing value and a changed state.
- Try two arrangements with identical content. Check which one makes the decision possible at reading size. Preserve the approved structure on edits.
- Give the job a visual explanation that could only come from this material. A relationship between values, a meaningful crop, an editable proof, a path through a workflow or a type treatment informed by the content can do the work. If hiding the product name leaves nothing specific, revisit the content before adding decoration. For utility screens, a precise behavior can carry the idea.
- Before adding another typeface, set two candidates separately on the same content. Compare the longest headline, a small label, numerals and one error at reading size. Check the actual files, scripts, weight range and license. Test one family at two weights. Use tabular figures in the same family. A distinct display voice, required script or real code can justify another. Inspect fallback while loading. Share the chosen roles across views and states.
- Compare the real material on a neutral ground with the accent at full and reduced strength. If three controls look primary, quiet the extra fills. Give selection a restrained tint and a non-color cue. Check both the words on a solid fill and the words on a tinted surface. Keep close tones distinguishable and preserve the meanings of data, focus and errors. Never mute all the text to soften a page.
- Make related views share one source. Trace a selected item from overview to detail and back. Identity, quantities, labels, units, dates, status and any mark representing them must agree. Distinguish zero, missing and filtered out. Reconcile totals before and after the action. Use stable identifiers and a second cue beside color.

## Close up, then step back

Compare the working piece and a relevant reference at a matching reading size. Examine crops at 2× or 3×, including one open or selected state. If the reference shows only a still, treat its motion and recovery as unknown. If it only matches the mood, compare your two arrangements instead.

| Inspect | Try |
| --- | --- |
| Hierarchy | Read at a glance. Keep the key fact, exception and action distinct. Compare siblings with unequal content. |
| Type | Choose two reusable text weights before composing. Try removing any extra weight at reading size. Keep it only for a distinct job. Compare `weightChecks` by family and role, including variable font overrides. |
| Fit | Align visible ink, icon centers, numeric baselines and units. Trace the actual insets around the child, including borders. Check nested corners and hover fills against the parent. |
| Depth and color | Give each visible plane a purpose. Compare adjacent tones in the real theme. Keep identities stable. Reserve strong contrast for the decision. |
| Interaction | Try press, focus, selection, keyboard and interruption. Check one focus indicator, target size, stable neighbors, reduced motion and return focus. Prefer the visible label as the accessible name. On complex rows, keep the action name in the visible word order and move extra context into a description. |
| Stress | Double text at 320px inside an open control. Inspect the longest name, largest amount, empty result and recovery. |

Use [Seenry Craft](../../seenry-craft/SKILL.md) for values. Save the first version. List up to three observable gaps with the state and next change. Patch the underlying token, component or data source. Repeat only while the comparison shows a gain, up to three passes. Never chase a score.

## Capture local evidence

For a trusted, self-contained test fixture, capture the same parts before and after one safe local action. Choose unique CSS selectors. Include the wrapper when the outside focus ring matters.

```sh
node scripts/audit_page.mjs demo.html --shots evidence --json evidence/report.json \
  --crop '#summary' --crop '#record' --activate '#inspect' \
  --after '#summary' --after '#detail'
```

Playwright saves 2× PNGs at each width. The report links the files in selector order. Omit `--after` to reuse the original selectors. `--activate` only works with offline local files. With a real application, use `--crop` alone or capture staged interactions in the project's test runner. A missing or ambiguous selector fails the command. The layout audit describes the initial state. For both states `labelChecks` flags possible `aria-label` overrides that lose the visible words. Confirm these in the accessibility tree. Inspect the crops yourself.

## Assembly

Check the whole page at actual size. Look at the first screen, the next decision and the end, on desktop and phone. For a landing page, demonstrate the promised change using one real example, expose the evidence behind it, then connect it to the action. Give each section a new question. For a dashboard, verify the summary against the source records, then the empty and recovery states. Check one unfamiliar brief with the branding hidden before reusing a layout across projects.

For a new page, if no product-specific decision can be demonstrated, mark the visual work unfinished and revisit the weakest part. For small edits compare only affected states. Record the strongest detail, the comparison that changed it and any uncertainty. A clean browser test cannot establish originality or conversion.
