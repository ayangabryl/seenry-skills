---
name: seenry-motion
description: "Builds and fixes interface animation, and decides when nothing should move: press feedback, menus, dialogs, sheets, toasts, tabs, page transitions, scroll effects, gestures, number changes and groups that move together. Use when adding, choreographing or debugging animation, fixing dropped frames, or naming an effect from a loose description. Writes MOTION.md with a reason per animation and scores the result with a script. Not for removing motion (seenry-subtract) or auditing a whole app (seenry-audit)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.19.1"
---

# Seenry Motion

Choose the [moment](../seenry/references/moments.md) people cause and follow. A press confirms input, a menu shows origin, a changed value explains state. Keep its surroundings still.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| The built screen and `HANDOFF.md` if present | Motion in code, `MOTION.md`, passing `motion_score.mjs` run | `seenry-review` (motion review) |

## 1. Should it move at all?

| How often a person triggers it | Decision |
| --- | --- |
| Keyboard shortcut, command menu, typing, 100+ times/day | No motion. Instant change. |
| Tens of times/day (hover, list navigation, tabs) | 120ms tint or indicator only, or nothing |
| Occasionally (menu, dialog, sheet, toast, accordion) | Measured values below |
| The result of the main task (assign, place, choose, finish) | The object travels or the control changes shape, short enough to repeat |
| Rarely or once (onboarding, success, studio landing) | Room for one signature moment that belongs to the subject |

Name what the motion explains in one word: **feedback, origin, state, continuity**. If none fits, it stays still. Data people read never moves for style. The saved **`MOTION` dial (`0–4`)** sets how far things travel, never whether the interface responds.

## 2. Exact values

Reuse project tokens holding these curves; never invent one.

| Element | Enter | Exit | Curve | Starts from |
| --- | --- | --- | --- | --- |
| Press | 80ms | 120ms | out | `scale: 0.97` |
| Hover tint, colour | 120ms | 120ms | fade | colour only; zero hover lift, shadow or scale unless requested |
| Tooltip | 120ms after 400ms dwell | 80ms | out | `opacity: 0; scale: 0.97`, trigger side |
| Menu, dropdown, popover | 180ms | 100ms | out | `opacity: 0; scale: 0.96; translate: 0 -4px`, trigger corner |
| Dialog | 240ms | 140ms | out | `opacity: 0; scale: 0.96`, centre |
| Sheet, drawer | 280ms | 180ms | out | `translate: 0 100%`, its own edge |
| Toast | 240ms | 140ms | out | `opacity: 0; translate: 0 16px` |
| Tab indicator | 180ms | n/a | move | `clip-path` to new tab |
| Tab or view content | 120ms | 0ms | fade | `opacity: 0`, no travel |
| Accordion | 240ms | 180ms | move | height 0 |
| Icon swap, checkbox, toggle | 120–160ms | 80ms | out | `opacity: 0; scale: 0.9` |
| Number | 160ms (400ms rolling digits) | n/a | out | 60% of a glyph, `tabular-nums` |
| List insert, reorder | 180ms | 80ms | move | `opacity: 0; translate: 0 4px` |
| Page, shared element | 280ms | 240ms | move | source rectangle or View Transitions API |
| Staggered group | 300ms each | together | out | delays 0, 40, 70, 90ms; `translate: 0 8px` |
| Object to its new place | 340–760ms by distance, up to 950ms with a spin | same path back | move | the object itself, lifted |
| List folds into the choice | 170–190ms | n/a | move | the chosen row, which becomes the button |
| Button opens into its choices | 330ms | 200ms | out | the button's edges, nearest choice first |
| Letters change | 280ms, 18ms apart at most | 180ms | out | `opacity: 0; translate: 0 0.35em`, soft blur |
| Scroll reveal, hero | 450–600ms | n/a | out | `opacity: 0; translate: 0 12px` or `blur(4px)` → sharp, once |

```css
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);   /* out: enter, exit, press */
--ease-move: cubic-bezier(0.4, 0, 0.2, 1);   /* move: travel or resize, both ends on screen */
--ease-fade: cubic-bezier(0.2, 0, 0.2, 1);   /* fade: opacity and colour alone */
```

- **Spring** only for dragged/released gestures: Motion `{ type: "spring", stiffness: 500, damping: 42 }`, or `--spring-snappy` at 400ms in CSS. `linear` only for progress, loops and scroll-linked scrub.
- **Exit is faster than enter** (~60%) and never staggered.
- **Composite-only properties:** `translate`, `scale`, `rotate`, `opacity`, `clip-path`, `filter` (`blur <= 4px`). Never animate `width`, `height`, `top`, `left`, `margin`, `padding` (accordion exception), `transition: all`, `ease-in`, or `scale(0)`.
- **Origin.** [Choose the surface](../seenry-craft/references/components.md#choose-the-surface) before animating it. Follow the trigger corner when a menu flips. Bring a sheet from its edge and a dialog from its centre. Try reversing each transition halfway through.
- **Studio signatures:** mask reveals, preview plates, scroll ink and View Transitions are in [choreography](references/choreography.md#studio-motion-signatures). One per site.
- **Surfaces and states in a product stay <= 300ms.** An object that travels may take longer. Change the real state first, keep input live and give the reason in `MOTION.md`.
- **Already built.** [The base](../seenry/references/base.md#5-moves) has `travel`, `reflow`, `swap`, `count`, `radiate`, a folding picker, an unfolding button and drag with keyboard. Use them before writing your own.

## 3. Build steps

1. **Gate it** with section 1: write frequency and one-word reason.
2. **Pick the recipe:** [recipes](references/recipes.md) (surfaces/nav) and [recipes-state](references/recipes-state.md) (feedback, numbers, lists, loading, AI text, stagger, scroll).
3. **Pick the tool:** Framework projects use maintained libraries via `seenry-libraries` (Base UI, Sonner, Vaul, NumberFlow, Motion); zero-build pages use recipe CSS. Never install a second animation library.
4. **Coordinate groups.** [Write the timeline first](references/choreography.md#choreograph-a-decision). Keep actions reachable. One entrance per container. Attached content rides with its panel.
5. **Make it reversible.** Retarget transitions or springs from the current frame. Cancel stale work. Keep the [page and trigger still](references/recipes.md#keep-the-page-still).
6. **Ship keyboard & reduced motion:** Apply [setup block](references/recipes.md#setup-tokens-keyboard-reduced-motion): key presses resolve in 0ms, `prefers-reduced-motion` drops travel/blur to a 100ms fade, hover motion sits inside `@media (hover: hover) and (pointer: fine)`, at most one idle loop (stopped when work stops).
7. **Write `MOTION.md`, then pass the stop gate.**

## 4. Output: `MOTION.md`

Beside the page: one line naming the signature moment (`none` for a small component) and one row per moving element.

```markdown
Signature moment: the menu grows out of the Account button.

| Moves | Trigger | What moves | Duration | Easing | Explains | Reduced motion |
| --- | --- | --- | --- | --- | --- | --- |
| Account menu | Click | opacity, scale 0.96 to 1 from top left | 180ms in, 100ms out | ease-out | Origin: it belongs to that button | 100ms fade |
| Menu rows | n/a | Nothing | 0ms | n/a | Attached to the panel | Same |
```

Delete any row with no "Explains". Write reduced motion in words (`Same`, `100ms fade`), never `-` or `none`. Note what stayed still deliberately.

## 5. Stop gate

```
- [ ] node scripts/motion_score.mjs <page or src dir>   → 0 errors, score >= 80
- [ ] MOTION.md covers every moving element with reason + reduced-motion state
- [ ] Rapid repeat (<150ms): reverse & re-trigger cleanly without flash, stack or stick
- [ ] [Scroll and reverse](references/verification.md#check-the-anchor) with real content. No drift or focus theft.
- [ ] Keyboard: 0ms on keypress, Escape closes and returns focus to trigger
- [ ] prefers-reduced-motion: zero travel/scale/blur, every state clear
- [ ] Verified at 10% speed (DevTools → Animations) and on mobile viewport
```

`motion_score.mjs` catches `ease-in`, over-budget durations, `transition: all`, `scale(0)`, layout properties, ungated hover motion, multiple loops and missing reduced motion (`--browser --playwright <path>` tests keyboard triggers). Report anything unchecked honestly.

## When the person says

| They say | You do | Read |
| --- | --- | --- |
| "Animate this", "add a transition" | Sections 1–5 | [recipes](references/recipes.md), [recipes-state](references/recipes-state.md) |
| "What could animate here?", "make it feel alive" | Hunt, gate, propose 5–7 max with rejections | [gate](references/gate.md#finding-motion-to-add) |
| "Too much animation", "feels slow" | `seenry-subtract` | [gate](references/gate.md#removing-motion) |
| Stagger, sequence, hero reveal, studio motion | Cast, relate, write timeline | [choreography](references/choreography.md) |
| Drag, swipe, sheet, carousel | Track 1:1, spring on release | [fluid](references/fluid.md) |
| "It's janky", "drops frames" | Diagnose cause, fix | [performance](references/performance.md) |
| "What's it called when…" | Exact term + alternates | [vocabulary](references/vocabulary.md) |
| Scroll scene, AI/material signature moment | Score scene, choose effect | [expressive](references/expressive.md) |
| "Make it like this video" | Study playback frames first | [replication](references/replication.md) |
| "Review this motion", "audit animations" | `seenry-review`, `seenry-audit` | [motion standards](../seenry-review/references/motion-standards.md) |

## More files

| Read when | File |
| --- | --- |
| Manual verification & model judge | [verification](references/verification.md) |
| Bespoke controls no library owns | [interaction craft](references/interaction-craft.md) |
| Measured values from shipped products | [production motion](references/production-motion.md) |
| React Native or Expo | [Expo motion](../seenry-apps/references/expo-motion.md) |
| Companion motion skills installed | [companions](../seenry/references/companions.md) |
