---
name: seenry-components
description: "Design, implement and verify a web UI component in its real parent. Use for a new control, an affectUI-quality interaction, a reusable pattern or a repair to focus, loading, scrolling or layout shift. Covers small actions through compound components inside larger projects. Reuse existing parts before adding code. Not for planning an entire page or reviewing a finished design (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.20.1"
---

# Seenry Components

Build the requested part in the project. Keep a one-control request that size. On a larger build, apply this pass to the action people rely on most and its tightest placement. Without a host, put it on a plain surface. Remove invented navigation, repeated titles and empty space left by shorter states. Only make a showcase if requested.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| Calling view, existing controls, tokens and data contract | Working component in context and evidence from the states tested | `seenry-review` for a wider review |

## Find the part

1. Follow a real use from the calling view to its state owner. Find another instance and its tests. Read nearby imports, shared components, tokens and installed primitives. Reuse the existing public API. For a repair, reproduce the failure before changing code.
   For a repair, keep the surrounding design. Change the smallest shared cause, run the [relevant checks](references/checks.md) and compare an unaffected sibling. Skip reference research unless the issue needs it.
2. Prefer an existing part, then a platform control that does the job. Check a maintained primitive for complex keyboard, focus or positioning work. Add only the missing behaviour. Keep one implementation across views.
3. When the brief names affectUI, or when a React 19 project lacks the requested interaction, consult [reuse and references](references/reuse.md). Pick one applicable example. Check its source, licence, failure handling and fit before adopting it. A quality reference does not require a new dependency.
4. If connected, use Seenry MCP to inspect the closest real state in context. Compare the same action at the same density. A screenshot can establish proportions. It cannot establish keyboard behaviour, timing or correctness.

Keep one comparison in the real parent. If the person supplied a reference, inspect that state first. Otherwise use an approved sibling or a local variant. For a menu, compare how the trigger, chosen label and neighbouring actions line up before opening and after selecting the longest value. Recheck the same relationship on the narrowest view. Report any loss at the affected width.

## Make the decision visible

**Display only?** For an avatar, status label or other [visual part](references/interactions.md#visual-part), start with the meaning it adds beside its neighbour. Check the fallback, longest text, contrast and fit in context. Skip the action steps. Avoid implying that a passive element opens or changes anything.

Put the real object, present value and next action together. Identify the information that would change someone's mind before they act. Leave it visible. A file retry needs the filename and failed step. A merge needs both values. A filter needs the active criteria and the result count.

Build the hardest state beside a normal one using realistic data. At reading size, check which word or figure leads, where its unit sits and how far the eye must travel to the action. Align icons by visible weight and text by baseline. Group by spacing first. Hide decorative layers. Restore a layer only if it clarifies grouping, priority, material or response.

Choose one [interaction review](references/interactions.md) that fits. Use the app's type, contrast, corner relationships, motion and focus treatment. Match the emphasis of a neighbouring action with the same consequence. A retry inside one row should rarely compete with the page’s Save button.

## Implement the whole action

- Decide which value is committed, which is a draft and who owns each. Derive visible state, accessible names and submitted data from the same record. Keep identity through sort, filtering and resize.
- Use semantic controls. Supply labels, keyboard and touch paths and a visible focus indicator. When a control disappears, move focus to the next useful place. An icon's drawing and hit area can have different sizes.
- Reflect input immediately. Confirm only after the operation succeeds. Cancel or ignore stale responses. Prevent duplicate commits, preserve work on failure and retry only the failed step. Leave other failures intact.
- Keep stationary controls still. Size for the widest actual state in the current font. Reserve space on the element that scrolls before a classic scrollbar appears. Measure both page and panel. Reflow around content at the first collision in the parent, even on a wide monitor.
- Animate a change only when it explains cause or destination. Reverse from the current position. A second press during motion must work. Repeat with reduced motion and with no hover.

## Test the result

Work in the real screen or its existing test harness with local data. Use [the fit check](references/checks.md) at two parent widths inside the same viewport. Follow the result after the action. Test the busiest view, then one item, then none. Try slow success, rejection and recovery where applicable. Exercise keyboard, touch, zoom and the longest supported copy. Check both themes when supported.

Review the actual render at rest, during the change and after return. Watch a stationary neighbour frame by frame, including when the scrollbar changes. If a defect appears, fix it at the shared owner and rerun the failing case and its nearest sibling. Report what was reused, what visibly changed, what passed and what remains untested. Never certify design quality from a score or a still image.
