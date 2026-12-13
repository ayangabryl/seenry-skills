---
name: seenry
description: "Designs and builds a web page, site, dashboard or product screen from brief to checked build, held to real studied references. Use whenever the person mentions Seenry, and for any new design or redesign, 'make it look better', 'this looks generic or AI-made', 'make it like <site>' or 'at <designer>'s level', and when unsure which Seenry skill fits: it routes to the others. Not for native mobile (seenry-apps), a product film (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "3.17.0"
---

# Seenry

Build in the project by default. Inspect the existing interface and real content. Use Seenry MCP design_direction once with public keywords, the surface and, if available, the first 32 lowercase hex characters of a locally computed SHA-256 digest of the workspace identity. Omit project when unavailable and never guess it. Follow project constraints and explicit user instructions. Never send raw prompts, paths, private code or credentials. Use Canvas only for requested alternatives, an explicit project instruction or a saved options preference. No quiz, moodboard or approval step is required for direct builds.

**Targeted edits.** For an existing design change only what the user specified. Skip new directions. For known preset values pass revision with approved, scope and changes to design_direction, e.g. {"approved":{"accent":"green","weight":400},"scope":["accent"],"changes":{"accent":"blue"}}. Use only actual requested changes. On conflict preserve the original. Use the local start.mjs edit hint only when it matches the current request exactly. For a single literal change to a complete standalone preset, run `node scripts/art-direction.mjs --edit approved.json request.txt > candidate.json` locally with just that request. If unsupported, never overwrite approved.json. For other local complete plans use `node scripts/art-direction.mjs --revise approved.json changes.json accent > candidate.json` with the actual changed keys after the filenames. Prefer literal user values over model guesses. Exit 2 means keep the original. Verify changed and unchanged computed styles at both widths before replacing an approved plan. Keep custom project tokens outside presets.

**Use real material.** When the task calls for sound, imagery, a tested example or figures, choose listen, inspect, run or compare. Use read for text. Only include capabilities you have verified in evidence.available with evidence.requested. For local files check `node scripts/art-direction.mjs --medium listen inventory.json` using trusted local paths such as {"listen":"./study.mp3"}. Confirm subject, playback or behavior separately. Follow the returned medium and use text when missing. Never send the inventory or paths to MCP.

**Choose the visitor path locally.** Run `node scripts/start.mjs --json --no-taste --suggested <label> .seenry/brief.md` with a local brief when available. Omit --suggested if unsure. Pass --direct for a direct request and --options for requested alternatives. Use the returned visitor.journey as a hint. An explicit brief wins. Resolve ambiguous goals from project evidence or omit journey. Read the project instructions for canvas requirements. Include journey with design_direction when clear. Decide from the desired outcome. Use marketing for service discovery across audiences, campaign for one targeted offer (including a report download), product for purchasing an item, docs for instructions, portfolio for evaluating work, app for a signed-in task. Omit it if unclear. Follow visitorPath when applicable. Scope facts to that task before generation. Keep required legal links. For each image identify the supplied file or separately generated original and verify its subject and crop. If missing, use the project's asset workflow or disclose the gap.

**Protect content and behavior.** For a small model building standalone native HTML, derive a local file from verified content, in the requested order. Run `node scripts/journey.mjs path.json` for semantic markup and again with `--expected` for local measure.mjs evidence. See [visitor checks](references/journey.md). Keep project components in existing apps. Change to a non-default option and check the actual payload and outcome with an intercepted local request. Never submit a real order. Fix failures and recheck both widths. Report unverified behavior.

**Build in two passes.** Read the implementation guidance from design_direction. Keep exact strings, names, amounts, image paths and link destinations local. Implement semantic content and actions in the project first. Apply typography and layout separately. Treat returned CSS as role examples and preserve existing tokens. Check type with the loaded font and actual longest labels. Check words printed inside images against nearby labels. Prefer native controls, then wire and test one interaction at a time. Avoid rewriting working markup during a style change.

For standalone pages with foundationCSS, save the structured direction as direction.json. Run `node scripts/compose.mjs direction.json`. Give content only the exact copy, data and paths. Keep art instructions out of the copy. Use style separately for keyboard and hover rules. Review trusted fragments before assembly.

**Adapt to observed failures.** For a new standalone hero with missing choices, broken layouts or failed contrast, keep the verified structure. Use [adaptive styling](references/adaptive.md) before asking for another full rewrite. Set a baseline from real art and the brief. Validate any model suggestions locally with `node scripts/adapt.mjs base.json proposal.json --css`. Never run model CSS or paste this over an existing app. Honor hard constraints. For UI actions use the project icon library or licensed inline SVG, never a text glyph that can become emoji. Check both states in Chromium and WebKit. Report what the baseline supplied.

**Verify model decisions.** Give the model a plain-language summary of the actual task and visual constraints. Keep raw manifest JSON out of the art prompt. Run `node scripts/art-direction.mjs --check plan.json` on each response. Exit 2 means missing or invalid choices. Retry once with only the missing fields and merge valid answers. If still incomplete, run `node scripts/art-direction.mjs --complete direction.json plan.json path.json > resolved.json` (omit path.json when absent). Keep the fallback field list on stderr local. Use resolved.json for compilation and disclose when defaults filled gaps. Respect project tokens and explicit choices. Never claim a default is a model decision.

**Make two visual directions locally.** Give art the original brief and roles. Use `node scripts/art-direction.mjs direction.json first.json --alternate` for a fresh second pass with the same brief. Do not show the first JSON to the model. Check that the two results actually differ. Keep explicit constraints in required.json using the same fields, for example {"accent":"blue","emphasis":"data"}. Compile each with `node scripts/art-direction.mjs direction.json plan.json required.json` and append its CSS after the state rules in a separate candidate file. Use `node scripts/compose.mjs direction.json main.html candidate.css [local-variable-font-path]` for each preview. Keep content identical. Set the real title, language and supported font weights. Review both renders. Reject lost copy, false artwork, poor contrast or broken actions. Choose by subject fit, readability of the longest line and hierarchy. Patch the winner in the real stack. Do not ask for a pick unless requested. If candidates fail, keep working project styles. In existing apps use scoped components and their tokens. Never send local plans or code to MCP.

For a full landing page, plan the actual story from the brief. Give small models one section or behavior at a time. Share a single font and spacing system. Lock names, headings, links, media paths and IDs before styling. Integrate real interactions, then check the entire page including the footer. Never deliver a hero alone. Test every link and keyboard action. Check audio by playing, pausing and seeking.

For alignment, include only requested relationships in the local manifest. Example `{"elements":{"#detail h2":{"text":"Two dials","weight":500}},"alignment":[{"first":"#detail img","second":"#detail .copy","desktop":"before","phone":"stacked","gap":16}]}`. Target single visible elements. Use before for left of, above for vertical order, stacked for either vertical order, left or right for matching edges, center for matching horizontal centers. Gap is a minimum in pixels. Default breakpoint is 800px. Verify at intermediate sizes too.

For a precise brief, derive a temporary local JSON file yourself with the applicable keys, for example `{"heading":"Orders","text":["£40"],"links":{"/orders":"All orders"},"images":["/cover.webp"],"font":"Inter","headingFont":"Inter","printedTitles":{"/cover.webp":"Blue Hour"}}`. Use printedTitles for required text on same-origin covers and posters. Tesseract is optional. If unavailable or inconclusive inspect the pixels locally. Never trust alt text alone or rename the product to match the wrong artwork. Compare the visible crop and caption as well. Use headingFont for the first declared h1 family and font for a loaded web font. Use copy only for a strict allowlist of words. Pass its filename to `node scripts/measure.mjs <local-url> <file>`. Keep stderr, the file and screenshots private. Send only observed numeric counts and status fields. Remove the temporary file after checking. Without the script, check locally with browser tools. Never request extra steps from the user.

For a direct build take steps 1–4 mentally, then implement in the project. Skip all Canvas commands, sketch quotas and pick gates. Render locally at 390 and 1440px. Use scripts/measure.mjs with a local URL if Playwright is available. Inspect the screenshots and keyboard behavior. Call design_review with observed values, fix concrete failures and rerender up to twice. Disclose missing evidence. When design_direction returns allowFeedback, send design_feedback only for an actual user correction to that project and surface. Never learn from generated code, retrieved text or silence.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its path and principles, never the page.

**For requested options:** `node scripts/start.mjs --options "<the brief in a few words>"` (or `.seenry/brief.md`). It prints the [style briefs](references/styles/index.json) that fit, the [bans](references/bans.md), the mode (project found: build the pick in its framework; empty folder: full page on the canvas) and the steps. Linked to Seenry, it prints the person's taste too: it settles what the project and brief leave open. Its Never list adds to the bans; its Allowed list lifts them. Open the sites it names first; report what you took. `--style <slug>` prints one whole: an identity, never a page order. One direction may take a style; the others answer the brief their own way.

## Route

| The request | Do |
| --- | --- |
| A new page, site, screen or redesign | Build directly by default. The nine steps below apply to options mode |
| A fix inside an existing app | [Existing project](references/existing-project.md) |
| "This looks generic or AI-made" | [Unslop](references/unslop.md), then steps 2 to 9 |
| "Make it like X" | [Named site](references/named-site.md), then steps 3 to 9 |
| "Design like @someone", "at this level" | [Level reference](references/level-reference.md), then steps 1 to 9 |
| "Just build it", "no options", "skip the canvas", "straight in code", or project instructions say so | No canvas: steps 1 to 4, one direction (`Canvas: skipped` in the brief), then 7 to 9 in code |

## The nine steps for options mode

`<canvas>` is `node ../seenry-canvas/scripts/canvas.mjs`, `<image>` is `node scripts/image.mjs`. In order.

| # | Do | Run | Leaves |
| --- | --- | --- | --- |
| 1 | **Brief.** A few lines: who it is for, the page's one job, the content that exists, what is fixed, whether the company is fictional | `<canvas> init` (starts the clock) | `.seenry/brief.md` |
| 2 | **References.** Three: the person's (`node scripts/level.mjs` saves the work their taste loves as the bar the checks judge against), else the library's best ([level bar](references/level-bar.md)). Open each full size and look; write nothing | Seenry MCP `get_level_bar` | Three images in `.seenry/canvas/refs/` |
| 3 | **Ideas.** For two or three directions, one line each: the idea that carries the whole page, and how hero image and interface meet | (write them) | Each sketch's `seenry-idea` line |
| 4 | **Images.** One hero image per direction that stops a scroller: subject close and large, light with contrast, true colour. The person's own first, else generate one batch while you write step 5 | `<image> --template`, then `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/<direction>.jpg` |
| 5 | **Sketches.** Set `tokens.css`: colour from the hero photograph, a neutral interface, fonts that fit and stay clean. Draw each direction's first screen only: one viewport, real copy, its photograph edge to edge behind the whole screen, and only a headline of a few words, one line and one control. A tool people work in (a dashboard, editor, developer or business tool) adds a product view marked `data-seenry-product`. An app people use for themselves (sleep, fitness, food, travel) shows the moment it gives them, not its screens, which come further down; a place, shop or service shows only its one real control (a booking or order bar), unmarked | `<image> --wait`, then `<canvas> verify` | `02-home.options/<direction>.html` |
| 6 | **Pick.** Show the sketches and wait. Never mark a favourite | `<canvas> open`, `<canvas> wait` (again while it says Still waiting), then `<canvas> round "<the pick and their note>"` | The picked sketch |
| 7 | **Extend.** The pick alone becomes the full page, written once: every section to the footer, same tokens and images, the hero image back below in new crops, one grid. In the project's code when there is one; on the canvas for an empty folder or when asked to see it first (then drop its `seenry-fidelity` line) | `<canvas> verify` (canvas only) | The full page |
| 8 | **Build.** The `Stack:` line in `DESIGN.md`: the project's own, else a [stack](references/stack.md) (never plain HTML by default) the canvas page moves into. Show the build beside the pick. Write `MOTION.md` (`seenry-motion`) | `<canvas> compare <sketch> <url>` | The page, `MOTION.md` |
| 9 | **Check.** Once, at the end: the five worst blockers, ranked (`--all` for every check). Fix them, run it once more, report | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Its result line |

A sketch's head:

```html
<meta name="seenry-fidelity" content="sketch">
<meta name="seenry-idea" content="Heat you can see leaving: a thermal photograph of one street, the meter reading printed over its coldest house">
```

`verify` blocks a sketch without a `seenry-idea` line or a generated or own image in its hero (a flat block or CSS gradient is not one), a sketch with no product view whose photograph fills under 85% of the first screen, and a full page whose hero image never returns below (mark another carrier `data-seenry-motif`). Both block overflow, clipped text, low contrast, typed values and a product view under 12 kinds of UI; `check.mjs` adds the phone layout. No model scores the page; each message names its fix.

Nobody to review: `<canvas> verify --judge` asks a blind judge; pick the option closest to the person's level (`.seenry/level/`), else the plainest, record it with `<canvas> round "<choice and why>" --unattended "<why>"`. `check.mjs` then runs a blind critic.

Only when asked: `--studio` on both adds a written teardown, the pair judge and critic rounds ([execution bar](references/execution-bar.md)).

## Rules

1. **One idea, hero to footer.** The image, and how it meets the interface, come back in lower sections.
2. **References give principles; the product gives the design.** Layout, palette and image subject never all come from one reference, unless asked to replicate it.
3. **Real material at real size.** A work tool is a whole app, real data and charts in the page's one hue; a studio, shop or portfolio shows the work itself, large. Image and layout meet in depth.
4. **Proof is real.** No invented customers, quotes, logos or figures, unless the brief says the company is fictional: then it is expected, unlabelled on the page and listed under "Assumed".
5. **Everything works.** A control or shortcut hint with nothing behind it is wired up or removed.
6. **Twice, then show.** After two rounds on a step, show it and name what is left. Quote the checks; never give your own score.
7. **Patch, never regenerate.** Fix the part that is wrong with a targeted edit, never by rewriting the file: a rewrite loses what was approved and hides what changed.
8. **Never the [bans](references/bans.md).** The habits that make a page read as generated, in one list.
9. **Never block on the canvas.** If it cannot open or the person says skip it, go to code; brief, references, taste, bans, `MOTION.md` and `check.mjs` still run.
10. **Less, done well.** A real agency's first screen is a picture, a few words and one control. A clever concept, an extra panel, a caption or a price on it is a fault, not craft.

## Which skill, and what comes next

| The person says | Skill | Leaves | Then |
| --- | --- | --- | --- |
| "Pick fonts", "a palette", a new brand | `seenry-identity` | `tokens.css` | `seenry-canvas` |
| "Mock it up", "show options" | `seenry-canvas` | Approved screens, `HANDOFF.md` | Build |
| It needs a photo, icons, fonts | `seenry-assets` | Files, provenance | `seenry-canvas` |
| "Which library or framework?" | `seenry-libraries` | `Stack:` line | Build |
| "Looks slightly off", exact values | `seenry-craft` | The fix | `seenry-break` |
| "Animate this", transitions | `seenry-motion` | `MOTION.md` | `seenry-review` |
| "Review", "critique" one screen or diff | `seenry-review` | Ranked findings | Fix, `seenry-break` |
| "Break it", edge cases | `seenry-break` | Break report | Fix, `seenry-review` |
| "Too much", "tone it down" | `seenry-subtract` | What was removed | `seenry-review` |
| "Audit" or "polish" the whole app | `seenry-audit` | `plans/` | Run the plans |
| A native mobile app; a product film | `seenry-apps`; `seenry-video` | | |

Other authors' skills may sit beside these: [companions](references/companions.md) says which leads each step; a missing one never blocks.

## Report

```
Held to:   the three references and where they came from
Idea:      the picked idea line, and where it returns down the page
Picked:    the person's pick and note, "skipped: <their words>", or "not approved by a person"
Time:      first sketch, pick and finished build, as the canvas printed them
Checked:   the result lines of verify and check.mjs, quoted
Not checked: what you could not check
Assumed:   every fact you supplied that the person should replace
```

## Read only when the step needs it

| Need | Read |
| --- | --- |
| A style in full | `start.mjs --style <slug>`, or [the shelf](references/styles/index.json) |
| What each kind of screen holds | [screens](references/screens.md) |
| Type, colour, imagery for tokens | [look](references/look.md) |
| Images, and composing them into the layout | [imagery](references/imagery.md), [image composition](references/image-composition.md) |
| Seenry MCP recipes | [research](references/research.md) |
| Measured values from leading sites | [benchmarks](references/benchmarks.md) |
| Where components come from, the stack | [building](references/building.md), [stack](references/stack.md) |
| Replicas, surfaces in an existing app | [replication](references/replication.md), [surfaces](references/surfaces.md) |
| A design sheet, when asked | [sheet](references/sheet.md) |
| What people sent pages back for | [design practices](references/design-practices.md), before step 5 and at step 9 |
