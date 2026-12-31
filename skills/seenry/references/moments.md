# Moments

What people remember about a good interface is usually one change they caused and could follow with their eyes. Decide it before the layout. It is a user experience decision first and an animation second.

## Find it

Write four lines for the main task.

1. **What the person changes.** Seats a guest, picks a language, moves a lunch break.
2. **Where it matters next.** The table, the greeting, the 12:00 slot.
3. **What they do straight after.** Tell the server, show a friend, fill the gap.
4. **How they take it back.**

The moment connects 1 to 2 on screen, offers 3 in the same place, and keeps 4 one press away. If the change and its effect are on different screens, bring the effect closer before you animate anything.

## Patterns

| Pattern | Use it when | What happens | With the base |
| --- | --- | --- | --- |
| **The object travels** | Something moves from a list to a place, or from offered to owned | The thing itself lifts, flies and lands. Its old place closes. Its new place reacts. | `hold`, `reflow`, `travel` |
| **The choice becomes the control** | Picking one of several | The list folds around the chosen row until that row is the button | `data-pick` |
| **The button opens into its next step** | An action has an obvious second question | "Tell a server" becomes a row of faces. "Snooze" becomes three times. No dialog. | `data-unfold` |
| **Change spreads from the touch** | One choice affects many things | What sits closest changes first and the rest follows outward | `radiate` with `swap` or `count` |
| **The page is the stage** | A place, mood or result needs showing | Something already drawn takes a new part: a divider becomes a horizon, a table edge becomes a runway | Your own piece |
| **The number follows the hand** | A trade-off can be tried | Drag or scrub, and the consequence updates while the hand still moves | Pointer events, then `chart` or `count` |
| **One identity everywhere** | The same person, order or badge appears in several views | It looks identical in the list, on the map and in the message. Change it once and it changes in all of them. | One source, `data-person`, `data-mark` |
| **Not yet, and how** | Locked, empty or failed | Grey it, show the progress, and offer the action that moves it on: "Find someone", not "Unavailable" | `.empty`, `.steps`, `.notice` |

Pick one as the moment. Use at most one more to support it.

## Timing

| Part | Time |
| --- | --- |
| The press answers | under 100ms |
| A list opens, a highlight slides | 200ms, 120ms |
| A list folds into its choice | 170–190ms |
| A button opens into its choices | 330ms, starting under the finger |
| An object travels | 340–760ms by distance, up to 950ms with a spin |
| Letters change | 180ms out, 280ms in, up to 18ms apart |
| Change spreads outward | 400ms from first to last |
| A scene builds | main shape 130–500ms, details 350–750ms |
| Everything is still again | by 1.2s, or 4s for a scene that plays once |

- The state changes at once. The animation only explains it, so a second press never waits.
- Something done all day gets the short version: no spin, no arc, 340ms at most. Save the full version for the first time or the rare one.
- Undo runs the same path backwards.
- A key press gets its result immediately. Reduced motion gets a fade and the same words.
- Nothing loops once the change is understood.

## Finish the experience around it

- Say what will happen on the button: "Seat at 12", not "Confirm".
- After the action, show the result, the next step and Undo in one place.
- Keep the person's position: same scroll, same selection, focus back where they were.
- Show the conflict before they commit. If a choice breaks something, name what, and offer the nearest choice that does not.
- Let them act where they look. Edit in the row, answer in the thread, drop on the plan.
- Every other link and control works too. One polished moment beside dead buttons reads as a mockup.
- Where a wrong number can hurt someone, such as a tide, a dose or a balance, show its source and observation time when known. Label illustrative values next to the figures and identify them in your report.

## Check it

Film it slowly (DevTools, Animations, 10%) and look at three frames: the start, the middle and the landing. With the words covered, can someone say what moved and where it went? Then do it twice quickly, by keyboard, at 390px, and undo it. If it only looks good once, it is decoration.

These timings start from two public interaction studies measured frame by frame: a language menu by [Ozkan Hancioglu](https://x.com/ozkanhancioglu/status/2135008599252582621) and a badge flow by [Elo](https://x.com/designer_elo/status/2134952866984894897). Learn how the change travels. Never copy the scene.
