# Changes inside an existing project

The owner wants a pull request they can merge, not a rebrand. A change that looks great but does not look like their app has failed. So has a timid cleanup.

Use this route when the request adds or changes something in an app with its own screens and styles ("fix the settings page", "add a pricing page", "make this modal nicer"). When the request is to unslop or redesign a screen ("unslop this", "make it not look AI-made"), the app's current look is the problem: use [unslop](unslop.md) instead.

## 1. Read the app before writing anything

- Find its styling method (Tailwind, CSS modules, plain CSS with tokens, styled-components), its component library (shadcn, Radix, its own) and its tokens.
- Render two or three neighbouring screens. The new work must look like the same team made it: same type, colors, radius, spacing, density and components.
- Bring Seenry's craft inside that system. Never import Seenry's tokens, fonts or palette over it.
- Where the app's values have drifted (a 9px padding beside its 8 and 16), the screens you touch snap to its scale. The app gets more consistent, never a second system. See [one token system](../../seenry-craft/references/system.md#one-token-system-everywhere).

### Compare shared parts

For a small edit, name the intended change. Find where its component or token is used. Before editing, save the parts that should stay the same on a neighbouring route. After editing, repeat the check against that file. For new work, compare the same variant with a working peer.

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
node scripts/component_compare.mjs settings.html --against profile.html --also billing.html \
  --match 'save=footer .primary' --states rest,hover,focus --widths 320,390,1280,1440 \
  --board .seenry/settings-check
```

The optional board saves **screenshots of visible content**, including neighbouring fields. Use synthetic data, a fresh private directory and a local page as the reference. A saved JSON file has no pictures. Leave out `--board` to compare without images. A failed capture can leave partial PNGs. Only completed runs have an index.

Open `index.html`. Inspect each viewport before the close-ups. Open a crop at full size to judge focus clearance, icon weight, label alignment and the surrounding surface. Each crop shows the visible portion with up to 16 CSS pixels around it. Rest captures can scroll a part into view. Check sticky layers and offscreen content directly. If an intentional variant differs, compare it with its own peer. Fix accidental differences in the shared implementation and repeat into a new folder.

## 2. Keep the behavior

Every action, field, setting and piece of information architecture keeps working the way it did.

- No new save models, no persistence the app did not have, no tabs that are really anchors.
- Actions keep their names: "Upgrade" stays "Upgrade". Product and plan names stay exactly as the owner wrote them.

## 3. Fix the presentation all the way

The bar: the changed screen becomes the best-looking screen in their app.

- **The app's own controls replace raw ones.** Its inputs, selects and buttons; switches for on/off preferences.
- **Groups share one anatomy.** The same container and label layout the app uses elsewhere.
- **Destructive actions sit in a calm, separate zone,** with a normal-case outlined or destructive button. "DELETE WORKSPACE" becomes "Delete workspace".
- **Unclear settings get one line of helper text.**
- **Keep the project's checkbox and radio behavior.** Prefer native semantics and `accent-color`. A check or dot shows selection even after focus moves.
- **Keep keyboard focus visible**, including when a dialog first opens. Use `:focus-visible` and one indicator on the control or its wrapper. Keep pointer entry usable and follow the browser's focus behavior for text fields.
- **Add the sections that kind of surface normally has, and nothing decorative beyond them.**

Copy is presentation too:

- Cut long paragraphs to one or two sentences.
- First-use actions say what they do: "Create your first project", not "New project".
- Where someone must decide, fold the guidance into the sentence already there instead of adding a line.

## 4. Dialogs and onboarding

- **An onboarding dialog opens with a centered welcome:** the brand's mark or one small illustration on the dialog surface or a very light tint, a friendly title, one sentence. Never a heavy saturated band.
- **The backdrop dims the page clearly,** about 40 to 50% of the ink color at every width, so nothing behind competes.
- **Choices are tiles** with a small icon from the app's set and a clear selected state (tint plus check). Multi-select questions get real multi-select controls; numbers get a stepper.
- **On phone, a short question and its stepper share one row.**
- **The footer pairs the primary action with the secondary one as a real button,** not a faint link.
- **Dialogs keep a visible close button.**

Rules for specific screens (profile, collections, settings lists, empty states, pricing) are in [surfaces](surfaces.md). Read the part for the screen you are changing.

## 5. Write in the project's idiom

- Tailwind and shadcn projects get utilities and the existing components, never a block of page rules in the global stylesheet.
- Plain-CSS projects get styles beside the component, using the existing tokens.
- Never a new hard-coded hex value.

## 6. Research only when the screen changes shape

| Change | Research |
| --- | --- |
| A new surface (pricing, onboarding, an empty state) or "this whole screen looks bad" | One `research_design_brief` (family `websites` or `apps`, an `asset_query` naming the screen, two or three structural queries), then one `compare_measurements` on the references you keep |
| A bug, one control, one state | None |

Take the parts leaders put on that screen and their measured spacing and type, in the project's own components. No options or new identity unless the owner asks for a redesign; then take the [unslop](unslop.md) route. When you propose a visible change before making it (a new surface, a different layout), show it on the `seenry-canvas` canvas: a screenshot of the current screen in `refs/` and the proposal beside it. Once it is picked, build it in the project's code; no whole-page redraw on the canvas unless the person asks for one. When the person says to just build it, skip the canvas.

## 7. Motion by default, from tokens

Unless the owner says no motion, every state change you touch transitions on the motion tokens:

| Change | Token |
| --- | --- |
| Hover and press | `--dur-1` |
| Toggles, tabs with a sliding indicator, segmented controls | `--dur-2` |
| Dialogs, sheets, menus, toasts, list changes | `--dur-3`, enter on `--ease-out`, leave faster |
| Tooltips and chart hover cards | Open on `--dur-1` with opacity and scale 0.96 from the point that touches the anchor; moving to a neighbour keeps it open and glides it (ease-in-out, about 140ms) while the values crossfade; leaving closes it in 70–80ms, opacity only, on an ease-in |
| Switching what a chart shows | The old marks sink into the baseline and the new ones rise from it, staggered; never a whole-chart crossfade |
| Loading | Skeletons that cross-fade to content |
| Numbers | Change in place |

Use the app's motion library if it has one, or the recipes in [seenry-motion](../../seenry-motion/references/recipes.md). Keep a reduced-motion version. Interface motion only: no scroll scenes in an app.

## 8. Verify the way a reviewer would

1. Build. Render the changed screen at 1440 and 390, check every state you touched, then [compare shared parts](#compare-shared-parts) on the untouched route. For a shared change, check every affected variant and its immediate neighbours.
2. Run `node scripts/audit_page.mjs <url> --widths 1440,390` and `node scripts/token_lint.mjs <changed files>`. Both are fast and use no model.
3. Clear what your change introduced. In a project with a token scale, clear every typed value in the files you changed; in a legacy stylesheet, use the values it already has and do not convert unless asked.
4. Check the change against the "Before you finish" table in `seenry-craft`, once, and stop.

## 9. Leave the repo clean

- Screenshots and notes go outside the project, for example `$TMPDIR/seenry-<project>/`.
- No `DESIGN.md` unless the project has one or the owner asks.
- The diff contains only the product change.

Report in three or four sentences: what changed, what stayed the same on purpose, and anything the owner should decide.
