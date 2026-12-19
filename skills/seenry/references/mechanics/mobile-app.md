# Mobile App, Onboarding & Paywall Mechanics (`mobile-app`)

> For native SwiftUI, UIKit, React Native, Expo, or Flutter implementation details and simulator verification, hand off to `seenry-apps` (`skills/seenry-apps/SKILL.md`). Use this playbook for mobile UX mechanics, onboarding/paywall architecture, and responsive mobile web apps.

## 1. Job & Mental Model
Guide a person thumb-first through native mobile tasks, value-before-signup onboarding, and transparent paywalls with platform-faithful navigation semantics, safe areas, gestures, and haptics — never a shrunken desktop layout forced into `390px`.

## 2. Simplicity ↔ Richness Dial Calibration

| Dial Band | Visual Character | Flow & Interaction Style | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`R1–2` Calm Minimal Native** | Pure semantic iOS/Material surfaces, crisp typography, quiet monochrome chrome | Zero-friction composer, calm habit streaks, uncluttered single-focus screens | Atoms. (`design:26d99337e4f60e77c3586ea8339a0836`), ChatGPT (`design:08673395e0d8ec34849ec4a8f16b720b`), Dot (`design:b4f80fe6b6f311115f8b700fe19eb1b1`) |
| **`R3` Precision Utility Native** *(Default)* | Native charts, crisp bottom sheets, subtle haptics, verified light + dark parity | Clear multi-step KYC/transfers, interactive category budgets, native tab bars | Copilot (`design:633696e9412f692fa40f7297e1c05881`), Wise (`design:a7f7452008a5584e72d421a155dfd011`), Amie (`design:06f71ddbca094296de02253bb17662a4`) |
| **`R4–5` Expressive Tactile / High-Converting** | Dramatic dark paywalls, warm illustration, spring-driven map/sheet handoffs | Try-before-signup onboarding, permission priming, visual trial-timeline paywalls | Airbnb (`design:2c0a67a4f0d950e40fa7cb62bc244acc`), Duolingo (`design:9ce04fee21a9629eb401302a56797a06`), Opal (`design:78de10da3c5768f9ae8a9b6fb4e1016f`), Spotify (`design:a007e8e4bf952ffd5e185ec1dcb76056`) |

## 3. Required Structural & Conversion Mechanics
1. **Platform-Native Navigation & One-Way Doors:** Map every transition explicitly (`push`, `modal`, `sheet`, `replace`). One-way doors (finished onboarding, sign-in, completed purchase) **replace** the stack so Back never re-enters them. Honor safe-area insets and keep primary actions in the bottom thumb zone (`>= 44×44pt` hit areas).
2. **Value-First Progressive Onboarding:** One focused prompt or interactive choice per screen with a subtle top progress indicator, delivering a **personalized payoff screen** *before* requesting permissions or presenting a paywall.
3. **Contextual Permission Priming:** Show a crisp pre-prompt explaining the concrete benefit of Notifications, Location, or Screen Time right before invoking the OS dialog — never fire 3 OS alerts on first launch.
4. **Studio-Grade Paywall Conversion Architecture:** Personalized outcome headline, visual **trial timeline** (`Day 1: Full access · Day 5: Reminder · Day 7: Billed`), clear Annual vs Monthly selector showing exact per-month math (`tabular-nums`), plain-English auto-renewal notice, and visible **Restore Purchases** + accessible **Dismiss/Close** control.
5. **Core Task Loop & Sheet Ergonomics:** Native bottom tab bar (`3–5` tabs max), draggable bottom sheets with velocity handoff + backdrop scrim, keyboard-avoiding composers, and light haptic confirmation.
6. **Complete Mobile States:** Offline indicator, permission-denied recovery CTA, Dynamic Type / large-text reflow without clipping, geometry-matched loading skeletons, and starter empty state.

## 4. Numeric Ergonomic Floors
- **Whitespace:** `44–62%` (`D3`). **Display:Body:** `1.6×–3.0×` (`28–40px` screen title over `15–17px` body).
- **Touch targets:** Strictly `>= 44×44pt` (`>= 48px` primary CTA). **Motion:** Spring physics on UI/GPU thread (`M3`), `prefers-reduced-motion` respected, `0px` horizontal overflow at `390px` and `320px`.

## 5. Domain Anti-Slop Traps to Kill
- Shrunken desktop layouts crammed into `390px`, 8-field signup forms on Screen 1, hidden/low-contrast paywall dismiss `×`, fake countdown timers on mobile paywalls, or custom back arrows fighting native swipe-back gestures.

## 6. Verified Live Seenry Reference Anchors (1,264 iOS Apps / 102,539 Screens)
- **Onboarding & Paywalls:** Airbnb `design:2c0a67a4f0d950e40fa7cb62bc244acc` · Duolingo `design:9ce04fee21a9629eb401302a56797a06` (paywall `design:5f6050825731d042ca252f716234bfcf`) · Opal `design:78de10da3c5768f9ae8a9b6fb4e1016f` · Headspace `design:2656cbf3527f88f5e0a9669650918068`.
- **Fintech, AI & Craft Native:** Copilot `design:633696e9412f692fa40f7297e1c05881` · Wise `design:a7f7452008a5584e72d421a155dfd011` · Amie `design:06f71ddbca094296de02253bb17662a4` · Atoms. `design:26d99337e4f60e77c3586ea8339a0836` · Dot `design:b4f80fe6b6f311115f8b700fe19eb1b1` · ChatGPT `design:08673395e0d8ec34849ec4a8f16b720b` · Spotify `design:a007e8e4bf952ffd5e185ec1dcb76056` · Athlytic / Zero `design:e9bc6c8fe97c726b9445a808ce0a4cd` · `design:61547b9c224a7a3a619e5311450b592f`.
- **MCP check:** `search_app_flows` + `compare_app_flows` + `get_app_flow`; verify responsive web prototypes with `node scripts/measure.mjs <url> --archetype mobile-app --widths 390 --probe`.
