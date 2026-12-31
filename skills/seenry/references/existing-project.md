# Changes inside an existing project

**For a repair, reproduce the problem first.** Name the expected result and what must stay the same. If a filter drawer makes the toolbar jump, check whether a scroller loses its gutter. Keep the drawer layout, filter choices, labels and timing intact. Verify that the toolbar stays still and the same row is visible when the drawer closes.

For a new component or page, build the requested task with the app's existing parts. For a request to redesign a generic screen, see [unslop](unslop.md). Keep the scope the person named. “Make this modal nicer” still leaves the rest of the screen alone.

## 1. Read the app before writing anything

- Find its styling method (Tailwind, CSS modules, plain CSS with tokens, styled-components), its component library (shadcn, Radix, its own) and its tokens.
- Render the affected state beside its nearest working peer. Match its type, colors, radius, spacing, density and interactions. Never import Seenry's tokens, fonts or palette over the app's.
- Trace the difference to the smallest place that owns it. If one route overrides a shared button's padding, fix the override. If the shared button clips long labels everywhere, fix the component and check its variants. Leave unrelated values alone. See [one token system](../../seenry-craft/references/system.md#one-token-system-everywhere).

### Compare shared parts

Find where the component or token is used. Before editing, save the parts that should stay the same on this screen or a neighbouring route. After editing, repeat the check against that file. For new work, compare the same variant with a working peer.

```sh
before="$(mktemp -d)/before.json"
node scripts/component_compare.mjs profile.html --save "$before" --match 'title=main h1' --match 'save=footer .primary'
# After the edit
node scripts/component_compare.mjs profile.html --against "$before" --match 'title=main h1' --match 'save=footer .primary'
node scripts/component_compare.mjs settings.html --against profile.html --match 'save=footer .primary'
```

Use trusted, self-contained local HTML or a local development URL with same-origin assets. Give each part a short, non-sensitive name and a selector for one visible element. Match a nested label separately when it owns the type. Target the same state, size and intent. Keep compact, destructive, selected and disabled variants separate. The defaults are `--widths 390,1440 --themes light`. Add `--widths 320,390,1440 --themes light,dark` for projects supporting both themes.

The local command stores names, viewports, theme, computed styling and control state. It omits selectors, text, field values, URLs and screenshots. Exit 0 means saved or matched. Exit 1 lists measured differences from reference to target. Check state differences first, then compare styles again. Exit 2 means unverified, including missing or ambiguous parts and incompatible snapshots. Keep the same names, widths and themes on both runs.

Check the surrounding layout and [exercise the real action](stability.md) too. By default the comparison samples the named elements at rest, including CSS timing. Add [hover and focus](component-states.md) for interactive controls. It cannot prove focus behavior, motion quality, task completion or the absence of changes elsewhere. If running the broader model-assisted `existing_check.mjs` review, pass the same `--against` and `--match` arguments, including `--states` if used, to check shared parts first.

### Side by side

For more than two views, pick a reference where the control works well. Pass the next view as the target and repeat `--also` for every other place that uses it. The CLI reports View 1, View 2 and so on, in that order. Each comparison uses the same reference.

```sh
board="$(mktemp -d)/settings-check"
node scripts/component_compare.mjs settings.html --against profile.html --also billing.html \
  --match 'save=footer .primary' --states rest,hover,focus --widths 320,390,1280,1440 \
  --board "$board"
```

The optional board saves **screenshots of visible content**, including neighbouring fields. Use synthetic data, a fresh private directory and a local page as the reference. A saved JSON file has no pictures. Leave out `--board` to compare without images. A failed capture can leave partial PNGs. Only completed runs have an index.

Open `$board/index.html`. Inspect each viewport before the close-ups. Open a crop at full size to judge focus clearance, icon weight, label alignment and the surrounding surface. Each crop shows the visible portion with up to 16 CSS pixels around it. Rest captures can scroll a part into view. Check sticky layers and offscreen content directly. If an intentional variant differs, compare it with its own peer. Fix regressions at their source and repeat into a new folder.

## 2. Keep the behavior

Preserve actions, fields, navigation, validation, saved values and drafts outside the requested change. Test with reversible local data.

- Keep the project's save and persistence model. Use links for navigation and tabs for switching panels.
- Keep supplied copy, product and plan names. “Upgrade” stays “Upgrade” in a layout repair.

## 3. Match the affected controls

- Reuse the app's controls, grouping and label layout. Preserve the distinction between routine and destructive actions, including any confirmation and recovery.
- **Keep the project's checkbox and radio behavior.** Prefer native semantics and `accent-color`. A check or dot shows selection even after focus moves.
- **Keep keyboard focus visible**, including when a dialog first opens. Use `:focus-visible` and one indicator on the control or its wrapper. Keep pointer entry usable and follow the browser's focus behavior for text fields.
- When writing copy is part of the request, say what the action does (“Create your first project”). Put the consequence beside the choice. Leave unrelated text and sections intact.

## 4. Dialogs and onboarding

- Use the project's dialog and backdrop. Check the accessible name, initial focus and visible dismissal control. Keep focus inside a modal while the background is inert. Test Escape, cancellation and return to the trigger or a useful successor.
- For new onboarding, start with the first decision the person needs to make. Keep a welcome step or illustration only when it explains the task. Use labelled checkboxes for independent choices and radio buttons for a single choice. Show selection without relying on color.
- Try the longest question with enlarged text and the phone keyboard open. A short question and a stepper can share a row when both fit. Allow wrapping and keep the actions reachable.

See [screen examples](surfaces.md) for checks that fit the requested change.

## 5. Write in the project's idiom

- Follow the nearest working implementation. In Tailwind and shadcn projects, use the existing components and utilities. In plain CSS, keep styles with the component where the project does.
- Reuse existing color roles and spacing tokens. Keep page-specific fixes out of global styles.

## 6. Research only when the screen changes shape

For a bug, one control or one state, use the working peer in the app. Skip external research. For a new page or redesign, [study relevant examples](mcp-routing.md) using public terms. Keep private content and code local. Adopt a pattern only if it helps with the requested task and works with the project's components and data.

Use Canvas only when the person asks for alternatives. Compare versions in the same surrounding layout and state with synthetic data. Build the chosen version in the project's code.

## 7. Preserve the project's motion

Leave existing timing and still states intact during an unrelated repair. If motion is part of the task, use the project's library and tokens. Respect a request for no motion.

For a sliding tab indicator, switch tabs again halfway through. Check that the selected tab, visible panel and indicator agree. A chart tooltip moving between points should stay open and show the value of the current point. With reduced motion, reach the same result immediately. See [motion recipes](../../seenry-motion/references/recipes.md) for implementation details.

## 8. Verify the way a reviewer would

1. Build and repeat the original task. Check keyboard and touch, longest labels and both sides of the affected breakpoint. Render at 320, 390 and 1440px in each supported theme. [Compare shared parts](#compare-shared-parts) and check affected variants and neighbours.
2. Run `node scripts/audit_page.mjs <url> --widths 320,390,1440` and `node scripts/token_lint.mjs <changed files>`. Both run locally without a model.
3. Fix regressions introduced by the change. Report unrelated pre-existing failures separately. Leave legacy styles in place unless the request includes conversion.
4. Check the affected parts against the “Before you finish” table in `seenry-craft`.

## 9. Leave the repo clean

- Screenshots and notes go outside the project, for example `$TMPDIR/seenry-<project>/`.
- No `DESIGN.md` unless the project has one or the owner asks.
- The diff contains only the product change.

Report what changed, what stayed intact, what you verified and what remains unchecked.
