# iOS 26 Native Mobile App, Onboarding & Paywall Mechanics (`mobile-app`)

> **Primary [Studio Lineages](../studio-lineages.md):** `tactile-native-mobile` (Family × Flighty × Amie × Opal × Arc Search iOS 26 HIG — default) · `spatial-craft-product` (fintech/utility mobile). For full SwiftUI, UIKit, React Native, Expo, or Flutter implementation and Simulator capture workflows, hand off to [seenry-apps](../../../seenry-apps/SKILL.md).

## 1. Job & Mental Model
Deliver a **physically spring-weighted, optically alive native mobile experience sculpted for one-handed thumb ergonomics** — obeying strict iOS 26 Liquid Glass geometry, Dynamic Island (`59pt`) & Home Indicator (`34pt`) safe areas, floating capsule bottom tab bars (`49pt`, `3–5` tabs), detented spring sheets, and tactile haptics. **NEVER** shrink a desktop web page (top nav links, multi-column footer, hamburger menu, centered web modal) into `390px` (`MOBILE_WEB_SHRINK`).

## 2. Taste Dial Calibration (`Var 3 · Warm 4 · Art 4 · Den 3 · Mot 3`)

| Dial Band | Visual Character | Flow & Interaction Craft | Live Seenry Benchmark |
| --- | --- | --- | --- |
| **`Warm 2–3` Crisp System Native** | iOS Porcelain `#F7F7F5`/`#FFFFFF` or OLED `#0B0C0E`, crisp SF Pro / Inter `tabular-nums`, quiet semantic surfaces | Frictionless composer, interactive category budgets, native tab bar & inline search | Copilot (`design:633696e9412f692fa40f7297e1c05881`), Atoms. (`design:26d99337e4f60e77c3586ea8339a0836`), ChatGPT (`design:08673395e0d8ec34849ec4a8f16b720b`) |
| **`Warm 4` Tactile iOS 26 Liquid Glass** *(Default)* | Concentric squircles (`R_outer = R_inner + pad`), Liquid Glass floating capsule bar (`blur(24px) saturate(180%)`, `1px` specular rim), tactile physical object cards | Depth-receding stacked spring sheets (`scale(0.94)` behind), Flighty-style live activity telemetry, Amie pastel timeblocks with real portraits | Amie (`design:06f71ddbca094296de02253bb17662a4`), Wise (`design:a7f7452008a5584e72d421a155dfd011`), Family / Flighty |
| **`Art 5` Expressive High-Converting** | Dramatic OLED dark paywalls, atmospheric focus orbs, warm editorial photography & spring map/sheet handoffs | Try-before-signup onboarding, contextual permission priming, transparent visual trial-timeline paywalls | Opal (`design:78de10da3c5768f9ae8a9b6fb4e1016f`), Airbnb (`design:2c0a67a4f0d950e40fa7cb62bc244acc`), Duolingo (`design:9ce04fee21a9629eb401302a56797a06`) |

## 3. Required iOS 26 & Native Mobile Mechanics
1. **Dynamic Island & Safe-Area Ergonomics:** Honor top safe area (`59pt` Dynamic Island at `393×852`, `47pt` notch at `390×844`) and bottom safe area (`34pt` home indicator). Primary bottom tab bar is `49pt` (`83pt` total with home indicator) with **`3–5` tabs max** (or floating Liquid Glass capsule `16–20pt` above bottom edge) — **never** a hamburger drawer for primary navigation or a web top header/footer.
2. **Concentric Squircle Geometry & Liquid Glass:** Every outer bezel, inner card, glass capsule, and button obeys `R_outer = R_inner + padding` using continuous corner curves (`.continuous` squircle). Translucent Liquid Glass bars use `backdrop-filter: blur(24px) saturate(180%)` + `1px` top specular rim (`rgba(255,255,255,0.55)`) over rich photography or maps — never muddy blur cards over neon gradients.
3. **Thumb-Zone Primary Action & Hit Targets:** Place the primary CTA inside the lower thumb arc (**`y >= 62%`** of viewport height) or pinned sticky bottom dock (`50–56pt` tall, `16–20pt` side inset). Every interactive target MUST be **`>= 44×44pt`** (iOS) / `48×48dp` (Android) with `>= 8pt` inter-target spacing.
4. **Spring Detented Sheets & Tactile Haptics:** Use draggable detented bottom sheets (`@gorhom/bottom-sheet` / SwiftUI `.presentationDetents([.medium, .large])`) with a `36×5pt` grabber pill, interactive drag-to-dismiss velocity handoff, and backdrop dimming (`<= 0.40α`) — never centered web modal dialogs. Map native haptics (`expo-haptics` / `.sensoryFeedback`): tab/stepper → `selection`, button/card snap → `impactLight`, sheet snap/commit → `impactMedium`, completion → `notificationSuccess`, error → `notificationError`.
5. **One-Way Navigation Doors, Value-First Onboarding & Transparent Paywall:** Mark every transition (`push`, `modal`, `sheet`, `replace`); one-way doors (completed onboarding, sign-in, purchase) **replace** the stack so Back never re-enters. Onboarding delivers a personalized payoff before permissions or paywalls. Paywalls show exact Annual vs Monthly per-month math (`tabular-nums`), plain-English trial timeline, visible **Restore Purchases**, and accessible **Close**.
6. **Tactile Signature Artifact & Complete States:** Include >= 1 tactile native object (Family-style layered pass card, Flighty live flight radar card, Amie pastel timeblock with real friend avatars, or Opal focus orb) plus loading, empty, error, offline, keyboard-open, and Dynamic Type XXL states.

## 4. Numeric Ergonomic Floors
- **Viewports:** Verified at **`393×852`** (iPhone 15/16 Pro) and **`390×844`** (iPhone 14) in **both Light and Dark Mode**, `0px` horizontal overflow (`hasHorizontalOverflow390 === false`).
- **Display & Body:** `28–34pt` Large Title (`1.8×–2.5×` over `16–17pt` body), `tabular-nums` for timers/gates/prices, `44–56pt` touch targets (`touchTargetFailures === 0`).

## 5. Domain Anti-Slop Blocker — `MOBILE_WEB_SHRINK` (Hard Cap <= 72 / C)
Blocked in `detect.mjs`, `app_preflight.mjs`, `measure.mjs`, `review_board.mjs`, and MCP `design_review` whenever:
- Desktop web leakage appears (`desktopWebLeakageCount >= 1`: multi-column web footer, `> 3` desktop top nav links, hamburger replacing primary bottom tabs, centered web modal).
- `>= 3` interactive controls are `< 44×44px` (`touchTargetFailures >= 3`), `safeAreaRespected === false`, or horizontal overflow exceeds `1px` at `390px`.
- Bone+vermilion spec-sheet cosplay (`TIER4_SPEC_SHEET_SLOP`) or fake countdown timers appear on mobile screens/paywalls.

## 6. Verified Live Seenry Reference Anchors (1,264 iOS Apps / 102,539 Screens)
- **Tactile Native Craft:** Amie `design:06f71ddbca094296de02253bb17662a4` · Opal `design:78de10da3c5768f9ae8a9b6fb4e1016f` · Copilot `design:633696e9412f692fa40f7297e1c05881` · Wise `design:a7f7452008a5584e72d421a155dfd011`.
- **Onboarding & Paywalls:** Airbnb `design:2c0a67a4f0d950e40fa7cb62bc244acc` · Duolingo `design:9ce04fee21a9629eb401302a56797a06` (`design:5f6050825731d042ca252f716234bfcf`) · Headspace `design:2656cbf3527f88f5e0a9669650918068` · Atoms. `design:26d99337e4f60e77c3586ea8339a0836`.
- **Dual-Track Verify:** Native primary on iOS Simulator (`xcrun simctl io booted screenshot`) / Android Emulator + `node ../seenry-apps/scripts/app_preflight.mjs <src>` + Playwright CI ergonomics gate `node scripts/measure.mjs <url> --archetype mobile-app --widths 390 --themes light,dark --probe`.
