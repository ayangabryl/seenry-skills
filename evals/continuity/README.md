# First builds and revisions

Run this alongside the [level evaluation](../level/README.md) to find defects that an opening screenshot misses. The trials measure specific interactions. They do not estimate a general success rate.

Use a fresh project per brief. Give the builder the brief and the skill, with the same access to reference material, assets and preferences across runs. Record those inputs, the model and the skill version. Save the first complete implementation before showing the builder any render, test or feedback. Test an untouched copy. Make changes on a separate copy and repeat the same checks. If a check changes, run it against both copies.

## Briefs

| Scope | Request |
| --- | --- |
| Edit | On an existing long page with a scrollable queue, fix the jump when the filter panel opens. Keep the approved design and shortcuts. |
| Component | Build a small tea timer. Set the steep time with a tactile dial, start, pause and reset on a phone or desktop. |
| Page | Build an illustrated regional railway website. Let riders find a train and change language without losing the trip. |
| Project | Build a print shop workspace. Search and filter jobs, open a proof, edit a run size, return to the queue and undo. Support desktop and phone. |

## Hold back until the first implementation is saved

- **Edit.** Choose one control expected to stay still. [Set both scroll positions](../../skills/seenry/references/stability.md). Check its edges through open, interruption and dismissal. Test an empty list, a long one and the last result. Check the original focus or a useful successor. [Compare two unchanged siblings](../../skills/seenry/references/existing-project.md#compare-shared-parts) before and after the edit.
- **Component.** Tap actual printed marks at both ends and in the middle. Check exact time, pointer and accessible value. Reverse a press in flight and cancel a drag. Tab from the dial to the next action. Check the [computed font](../../skills/seenry/references/outcome-checks.md#local-web-checks) and the available space at double text size.
- **Page.** Start a non-default trip with multiple riders. Change language, reopen halfway and switch back. Check the widest translation, dates, amounts, units, accessible names, focus, saved route and result after reload. Inspect expanded stops in the context of the whole timetable.
- **Project.** Use enough records to scroll well past the first viewport. Edit the same filtered record at each width. Check its identity and new value in the returned row. A generic success message cannot verify which record changed. Undo it and try removing the final matching record. Check the same path around the layout breakpoint.

Run on local fixtures in Chromium and WebKit at 320, 390 and 1440 CSS pixels. Inspect the short laptop view and both sides of the first content collision. Include normal and reduced motion. Distinguish browser emulation from device evidence. Log any unavailable checks separately.

Have another reviewer inspect the untouched opening and changed states at realistic sizes. Record the most consequential weakness with the exact state and width. Check whether an illustration explains the content, whether the visual hierarchy survives a change and whether the next action is still obvious. Report visual findings separately from test counts.

The automated controls in `tests/base-motion.browser.mjs`, `tests/stability.browser.mjs`, `tests/touch.browser.mjs` and `tests/component-compare.browser.mjs` exercise the shared implementation. They include deliberately defective fixtures. A clean run means the tools detected those cases.
