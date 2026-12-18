# Waterline: studio-grade worked example

Copy the studio discipline and principles, never the page.

## 1. The references ([teardown.md](teardown.md))

Three references studied at full size (written down under `--studio`):

```
- UI elements: 19 kinds in the product view: side navigation, search with a ⌘K hint, breadcrumb, …
- Visualisation types: 5 kinds: sparkline, tick scale, week blocks, stacked bar, mirrored sticks
- Image and UI interlock: foreground terrain rises in front of the app's lower third
```

## 2. The composition ([compose.md](compose.md))

One singular idea (cash under the waterline, so the forecast sinks into the wave) paired with strict zero-slop studio craft: **zero pill eyebrows**, **zero repeated icon badges**, **zero drop-shadow card soup**, **zero glassmorphism blur cards**, **zero empty circle avatars**, and **distinct section skeletons** down the page:

| From | Principle | Here |
| --- | --- | --- |
| reference-a | Image interlocking the lower third of the app | `sea.jpg` renders behind the app and masked in front along the wave edge |
| reference-b | Working app with distinct mini visuals & tabular figures | Flat `1px`-rimmed app stage with 4 mini visuals, cash curve and mirrored in/out sticks |
| reference-c | Warm archival paper, `1px` hairlines, zero shadows, varied rhythm | Asymmetric hero → stacked left Moves → right-offset hairline Sources → abyss Proof → centered Pricing ledger |

## 3. The page ([screen.html](screen.html), [tokens.css](tokens.css), [screenshot](waterline-example.jpg))

Every section earns its own composition — no two consecutive sections share the same header or grid:

| Section | Studio move |
| --- | --- |
| Hero | `1px` hairline top bar, asymmetric 2-column serif display + aside, flat app sinking into the sea |
| Moves | Stacked left statement, asymmetric `4px`-radius plates with 3 distinct sea crops, 4 unboxed figures under `1px` top rules |
| Sources | Indented right-column manifesto above one unified `1px`-divided horizontal pipeline (zero floating cards) |
| Proof | Deep abyss band with typographic attribution (no fake avatar circle) and opaque `1px` before/after comparison |
| Pricing | Centered heading over one sharp `1px`-ruled architectural ledger, subtle tonal highlight on Scale, no promo pill |
| Closing | Full-bleed horizon return anchored by a minimal `1px`-ruled footer |

One grid (`1280px` frame); only full-bleed imagery breaks it. One concept-native movement carries the idea — the app rising out of the water ([MOTION.md](MOTION.md)) — while the headline and every word of copy sit legible at first paint.

## Take the principles, never the arrangement

| Principle | Choose your own form |
| --- | --- |
| Image and interface meet cleanly | Masked foreground interlock, flat stage on monochrome architecture, full-bleed editorial plate or pure typographic spine |
| Varied section skeletons | Alternate alignment, width and rhythm between neighboring sections; never repeat a header or card grid |
| Surface restraint | Warm paper or matte darkroom, `1px` hairlines, `<= 2` radii, `0` default card drop shadows |

## The layered image

One image drawn twice, the top copy masked along the wave's real edge:

```css
.hero { position: relative; overflow: hidden; }
.sea { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center bottom; }
.app { position: relative; z-index: 2; }
.sea.front { z-index: 3; pointer-events: none; mask: url("data:image/svg+xml,…blurred wave path…") center / 100% 100% no-repeat; }
```

`sea.jpg` came from [image-job.json](image-job.json). Every interactive switch works and `screen.html` passes `review_board.mjs --studio --software` with **0 blockers**.
