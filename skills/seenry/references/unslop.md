# Unslop: Studio Teardown & Structural Rebuild

"Unslop this", "this looks generic or AI-made", "redesign this page": polishing padding and colors on a generated skeleton **always fails**. What betrays an AI-made screen is its skeleton, timid type scale, uniform card boxing, gradient chrome and robotic copy. You must diagnose every slop layer and rebuild the architecture from real studio principles.

For a narrow bug fix inside an established system, stay on [existing project](existing-project.md).

## What stays vs what gets rebuilt

| Stays intact | Gets torn down and rebuilt |
| --- | --- |
| Every real feature, action, route, filter and data field | Page skeleton, section rhythm, grid asymmetry and reading order |
| Working behavior, API contracts and data model | Typography pairing, optical scale (`3.4×–12×` or `1.0×` monoscale) and tracking |
| Project framework, build setup and file structure | Paper/ink/accent polarity, zero-shadow hairline surfaces and negative space (~70%) |
| Approved factual proof and legal disclosures | Copy voice (cut every AI buzzword), imagery framing and purposeful motion |

## The 5-Step Before → After Teardown Protocol

1. **Lock the functional inventory.** List every real action, data point, form control, link and state on the current screen. Nothing functional gets dropped silently; dead controls and fake shortcut hints get wired or deleted.
2. **Audit the 6 slop layers (write down every hit before editing):**
   - *Skeleton slop:* centered hero → logo strip → 3 equal icon cards → alternating 50/50 splits → boxed pricing → FAQ?
   - *Type slop:* untuned `Inter` everywhere, timid `1.5×–2.0×` H1:body ratio, heavy `700–800` headings, pill eyebrows above every H2, two-tone grey/italic headline tricks?
   - *Color & surface slop:* purple/indigo gradients, radial dark-mode glows, frosted glassmorphism cards, nested card-inside-card boxes, shadows on every container, low-contrast grey body text?
   - *Imagery slop:* stock clichés, icons inside tinted circles, tilted screenshots, photos trapped inside tinted boxes, emoji/sparkle icons?
   - *Copy slop:* *Elevate, Seamless, Supercharge, Unlock, Transform, Next-gen, All-in-one, Crafted for modern teams*, or invented `99.9%` / `10x` / `50k+` proof?
   - *Motion slop:* identical scroll fade-ups on every section, `translateY(-4px)` hover lifts on cards, missing `prefers-reduced-motion`?
3. **Study 3 real studio references.** Pull two in-category leaders and one independent studio from Seenry MCP (`search_curated_references`, `get_craft_contrast`, `get_reference_context`) or [Studio DNA](studio-dna.md). Commit to **one singular creative concept** and name the cliché you are killing in `.seenry/studio-brief.md`.
4. **Rebuild the structure in the project's stack.** Delete redundant wrappers and cards first (`seenry-subtract`). Establish intentional self-hosted OFL typography (`seenry-identity`), warm archival paper or matte `#121212–#181818` darkroom ground, `0–1` razor accent, `1px` hairlines (`0` default shadows), and varied section skeletons where no two consecutive bands repeat. Keep conventional controls recognizable (*convention in controls, originality in composition*).
5. **Verify side-by-side.** Capture desktop (`1440`), laptop (`1024`) and phone (`390`) in light & dark before and after. Run `measure.mjs` / `check.mjs` + MCP `design_review`. Confirm every item in the step-1 inventory works and every step-2 slop layer is gone.

## Report

State: (1) the exact slop layers removed, (2) the 3 studio references and singular concept that replaced them, (3) every inventory item verified working, (4) quoted before/after checks at 1440 and 390, and (5) any owner decisions needed.
