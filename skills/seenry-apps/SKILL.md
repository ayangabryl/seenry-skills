---
name: seenry-apps
description: "Designs and builds native mobile screens and flows (SwiftUI, UIKit, React Native, Expo, Flutter) to iOS 26 HIG and tactile craft standards. Use for onboarding, tab and stack navigation, lists, forms, settings, paywalls, spring detent sheets, haptics, or mobile prototypes. Supports direct build or Canvas options grounded in real App Store journeys via Seenry MCP. Not for web pages (seenry)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "10.17.1"
---

# Seenry Apps

Design and build native mobile apps held to **Family, Flighty, Amie, Opal, and Apple iOS 26 Liquid Glass HIG** craft (`tactile-native-mobile` lineage, default 5 Taste Dials: `Var 3 · Warm 4 · Art 4 · Den 3 · Mot 3`). Build directly in SwiftUI, Expo, React Native, or Flutter when requested; use Seenry Canvas when alternatives are asked or project rules opt in.

## Hand-off

| Reads | Leaves | Next |
| --- | --- | --- |
| `.seenry/brief.md`, `.seenry/look.md` | Built native screens (or approved Canvas flow), preflight & capture proof | `seenry-break`, then `seenry-review` |

## Operating posture & iOS 26 Craft Canon

You are a senior mobile designer-engineer shipping native code. Platform fidelity first, then one tactile signature idea carried into ordinary parts of the app.

- **Lineage & 5 Taste Dials:** Default to **`tactile-native-mobile`** ([12 Studio Lineages](../seenry/references/studio-lineages.md)) with calibrated `Variance / Warmth / ArtDirection / Density / Motion` ([dials](../seenry/references/dials-and-verbs.md)). Never default to shrunk desktop web layouts (`MOBILE_WEB_SHRINK`) or Tier-4 bone+vermilion spec sheets (`TIER4_SPEC_SHEET_SLOP`).
- **iOS 26 Safe Areas & Floating Tab Chrome:** Top safe area **`59pt`** (Dynamic Island `393×852`) or `47pt` (`390×844`); bottom safe area **`34pt`** (home indicator); bottom tab bar **`49pt`** (`83pt` total with home indicator) or floating **Liquid Glass capsule** (`blur(24px) saturate(180%)` + `1px` top specular rim) holding **`3–5` tabs max** — never a hamburger drawer or web header/footer!
- **Concentric Squircles & Thumb-Zone Ergonomics:** Strict concentric radii (`R_outer = R_inner + padding`, continuous squircle curves, `<= 3` structural radii). Primary CTA lives in the lower thumb zone (**`y >= 62%`**) or sticky bottom dock (`50–56pt` tall, `16–20pt` inset). Every tap target **`>= 44×44pt`** (iOS) / `48×48dp` (Android) with `>= 8pt` spacing.
- **Spring Detent Sheets & Haptic Vocabulary:** Modal workflows use draggable detented sheets (`@gorhom/bottom-sheet` / SwiftUI `.presentationDetents([.medium, .large])`) with `36×5pt` grabber, velocity handoff, and backdrop dimming (`<= 0.40α`) — never web centered modals. Wire native haptics (`expo-haptics` / `.sensoryFeedback`): tabs/steppers → `selection`, button/card snap → `impactLight`, sheet snap/commit → `impactMedium`, completion → `notificationSuccess`, destructive/error → `notificationError`.
- **Tactile Signature Artifact:** Anchor flagship flows in >= 1 tactile object (Family layered pass card, Flighty live radar/boarding card, Amie pastel timeblock with real friend avatars, or Opal focus orb).

## Hard rules

1. **Real journeys, not guesses.** Study App Store flows via Seenry MCP (`search_app_flows`, `compare_app_flows`, `get_app_flow`, `search_reference_assets {family: "apps"}`) and log opened screen IDs in `research/screens.md`.
2. **Direct-Build or Canvas Options.** Build directly in SwiftUI/Expo/RN/Flutter when asked; put `.phone.html` flows & 3 options on Canvas when exploring directions or when rules require approval.
3. **Copy structure, never words.** A reference fixes composition, ground, type class and element count; your copy, objects and photography are your own.
4. **Platform & one-way doors.** Native navigation, sheets, tab bars and controls first; one-way doors (finished onboarding, sign-in, purchase) **replace** the stack so Back never re-enters.
5. **Motion off the main thread.** Springs on UI/GPU thread (`react-native-reanimated` / SwiftUI `.spring`), frequency-gated, `Reduce Motion` respected, never `setState` per frame.
6. **Dual-track phone verification.** Native primary on iOS Simulator (`393×852` / `390×844` Light + Dark, Dynamic Type XXL, recording) + automated CI ergonomics gate (`app_preflight.mjs` and Playwright `measure.mjs --archetype mobile-app --widths 390 --themes light,dark --probe` for Expo Web / RN Web / mobile prototypes).

## Direct-Build Fast Path (Default When Building Directly)

1. **Ground & Look:** Call MCP `design_direction(surface: "mobile", archetype: "mobile-app", studioLineage: "tactile-native-mobile")` + `compare_app_flows` / `search_app_screens`; write concise `.seenry/look.md` (color world, type, safe areas, signature tactile artifact, navigation doors).
2. **Build Every State:** Implement in SwiftUI / Expo / React Native / Flutter using [platform](references/platform.md), [flows](references/flows.md), [Expo motion](references/expo-motion.md) or [modern Swift](references/swift.md) — covering loading, empty, error, offline, permission-denied, keyboard-open, and Dynamic Type XXL.
3. **Verify Dual-Track:** Run `node scripts/app_preflight.mjs <source>` (fix every failure), capture & inspect Light + Dark on iOS Simulator / Android Emulator (plus `measure.mjs <url> --archetype mobile-app --widths 390 --themes light,dark --probe` on web/Expo prototypes).

## Full Options Workflow (When Alternatives / Approval Are Requested)

```
- [ ] 1. Name jobs (`research/brief.md`: flow source, look source, mode — replicate vs inspired)
- [ ] 2. Study real apps (3 complete flows, 5 leaders, 8+ look-app screens in `research/screens.md`)
- [ ] 3. Write spec & look (`research/flows.md`, `.seenry/look.md`, `research/decisions.md`; `measure_screen.py` if replicating)
- [ ] 4. Map flow & one-way doors ([flows](references/flows.md): push / modal / sheet / replace)
- [ ] 5. Design on Canvas (`seenry-canvas`: `.phone.html` frames + 3 signature options, `open` + `wait`)
- [ ] 6. Build every state in stack ([platform](references/platform.md), [components](../seenry-craft/references/components.md))
- [ ] 7. Pre-flight, simulator walk & record (`app_preflight.mjs`, Light/Dark, keyboard, sheets, Dynamic Type XXL)
- [ ] 8. Compare built captures beside approved Canvas frames and top reference screens
```

## When the person says

| They say | You do |
| --- | --- |
| "Build an iOS / Expo screen or app" | Direct-Build Fast Path (`tactile-native-mobile`, iOS 26 HIG, dual-track verify) |
| "An onboarding like Headspace" / "options" | Full Options Workflow (replicate or inspired mode, Canvas approval before build) |
| "Animate this sheet" / "add haptics" | [Expo motion](references/expo-motion.md) or SwiftUI `.presentationDetents` + `.sensoryFeedback` |
| "Fix this Swift" | [Modern Swift](references/swift.md) |
| "Does it match?" | Compare simulator captures against approved frames & `scripts/measure_screen.py` |

## Tone & Files

Plain and short: cite studied app/screen IDs, Lineage & 5 Dials, what was verified on simulator/preflight/Playwright, and what hardware must still confirm.

| Need | Read |
| --- | --- |
| Research recipes & Seenry app MCP tools | [research](references/research.md) |
| Taste, replicate/inspired modes, objects, material | [look](references/look.md) |
| iOS 26 / Material 3 metrics, safe areas, sheets, app tells | [platform](references/platform.md), [mobile-app mechanics](../seenry/references/mechanics/mobile-app.md) |
| Onboarding, paywall, one-way doors, motion frequency gate | [flows](references/flows.md) |
| React Native / Expo motion, haptics, gestures | [Expo motion](references/expo-motion.md) |
| Swift 6 code | [modern Swift](references/swift.md) |
| Fidelity measurement & static mobile pre-flight | `scripts/measure_screen.py`, `scripts/app_preflight.mjs` |
