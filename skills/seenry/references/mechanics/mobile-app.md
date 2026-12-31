# Phone apps (`mobile-app`)

One hand, a minute, often outdoors. No stack named? Build it for the web at phone size with `node scripts/base.mjs --mode phone`, which [the base](../base.md#3-frame) explains. For SwiftUI, UIKit, React Native, Expo or Flutter, and for captures from a simulator, hand off to [seenry-apps](../../../seenry-apps/SKILL.md).

## 1. Start with the decision

What does somebody do here with one thumb before putting the phone away? Put that within reach and let the rest wait. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): the thing they own grows from its row, a sheet follows the finger to half or full height, or a finished step lands in today's total.

## 2. What finished apps share

| Look at | In finished apps | In first drafts |
| --- | --- | --- |
| **First screen** | Today's state and one action in thumb reach | A greeting and a menu |
| **Navigation** | Three to five tabs at the bottom, each keeping its place. An app for one task has a tray with the total and the next step instead | A website shrunk to fit, with a hamburger (`MOBILE_WEB_SHRINK`) |
| **Subject** | One object with presence: the pass, the route, the timer, the photograph | A list of grey cards |
| **Sheets** | Rise from the bottom, follow the finger, keep what is behind in view | A web dialog in the middle |
| **Touch** | An answer in the first frame, a light tap from the phone when something is done | Hover states |
| **Type** | The phone kit uses 22px for a compact title, 17px for body text, 15px for labels and 13px for metadata | Trial terms squeezed into a caption |
| **First run** | Something useful before the account, permissions asked when needed | Five welcome slides |
| **Paying** | The selected plan, amount due and first charge date beside the action | A monthly equivalent that hides the annual bill |

## 3. Choose the shape

| Shape | Use it for | How |
| --- | --- | --- |
| **Today** | Daily use | The date, the main object, what is next |
| **List and detail** | Messages, records, places | A face or picture leads each row, and the detail grows out of it |
| **Map and sheet** | Rides, places, delivery | The map fills the screen, the sheet carries the choice |
| **One step at a time** | Setup, ordering, paying | One question, large answers, the button by the thumb, Back always works |
| **Live** | Timers, trips, training | A figure readable at arm's length and controls nobody presses by accident |

## 4. Floors

- On the web check 320, 390 and 1440 wide, light and dark. On the smallest and largest supported phones use the device's safe area insets. Check that the last row scrolls clear of the bottom bar and keyboard.
- Aim for separate 44×44px targets on the web, 44×44pt on iOS and 48×48dp on Android. Keep the frequent action within thumb reach.
- A count badge belongs to the whole tab. Announce “Inbox, 3 unread” once and clear the badge at zero. Try 9, 10 and 99+ with enlarged text. Let the badge widen without covering the icon or label.
- Use Dynamic Type on iOS and scalable `sp` on Android. At the largest sizes let a long status move below the name so the price and action stay readable.
- Nested corners share a centre: the outer radius is the inner one plus the gap.
- Finished setup, sign-in and payment replace the screen, so Back never repeats them.
- Show loading, empty, offline, no permission and keyboard open.
- Blur belongs behind bars that float over content. Text on it still passes contrast.

## 5. Walk through a paywall or upgrade

1. **Switch plans.** Show what changes, when it takes effect and any charge today. Keep the full renewal price and billing interval beside the button. For eligible accounts, include the trial duration and first charge date. Update the terms and action together from the actual offer. If pricing fails to load, replace the purchase action with Retry.
2. **Leave.** Keep Close visible from the start. Close and Back return to the same place with work intact. Cancelling the payment sheet leaves the selected plan available. Keep Restore Purchases reachable where supported.
3. **Interrupt payment.** Try a double tap and a lost connection. Block repeat submissions while pending. Check the purchase status before offering another attempt. On confirmed failure, explain how to retry. On verified success, return to the originating task with access updated.

## 6. Real apps to open

- **Objects and touch:** Amie `design:06f71ddbca094296de02253bb17662a4` · Opal `design:78de10da3c5768f9ae8a9b6fb4e1016f` · Wise `design:a7f7452008a5584e72d421a155dfd011`
- **Calm and exact:** Copilot `design:633696e9412f692fa40f7297e1c05881` · Atoms `design:26d99337e4f60e77c3586ea8339a0836`
- **First run and paying:** Airbnb `design:2c0a67a4f0d950e40fa7cb62bc244acc` · Duolingo `design:9ce04fee21a9629eb401302a56797a06` · Headspace `design:2656cbf3527f88f5e0a9669650918068`
- **Check:** `node ../seenry-apps/scripts/app_preflight.mjs <src>` for native code, `node scripts/measure.mjs <url> --archetype mobile-app --widths 320,390 --themes light,dark --probe` for a web build
