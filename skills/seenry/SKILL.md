---
name: seenry
description: "Designs and builds a web page, site, dashboard or product screen from brief to checked build, held to real studied references. Use whenever the person mentions Seenry, and for any new design or redesign, 'make it look better', 'this looks generic or AI-made', 'make it like <site>' or 'at <designer>'s level', and when unsure which Seenry skill fits: it routes to the others. Not for native mobile (seenry-apps), a product film (seenry-video) or review only (seenry-review)."
license: Apache-2.0
metadata:
  author: Seenry
  version: "3.14.0"
---

# Seenry

Takes a design task from brief to built page. The person is the judge: the idea and the image reach them first, as hero-only sketches that are cheap to reject, and only their pick is built, once, in the project's code when there is one. First sketches are on the canvas within 5 minutes; no step loops more than twice. When Seenry is mentioned ("seenry, redo my pricing page"), run the whole flow without setup questions.

Worked example: [Waterline](assets/examples/waterline/README.md). Copy its path and principles, never the page.

**First call, every task:** `node scripts/start.mjs "<the brief in a few words>"` (or `.seenry/brief.md`). It prints the [style briefs](references/styles/index.json) that fit, the [bans](references/bans.md), the mode (project found: build the pick in its framework; empty folder: full page on the canvas) and the steps. Linked to Seenry, it prints and saves the person's taste (`.seenry/taste.md`): it settles what the project and brief leave open. Its Never list adds to the bans, enforced by `check.mjs`; its Allowed list lifts them. Their lessons from earlier results follow: obey them like the Never list. Open the sites it names first; report what you took. `--style <slug>` prints one whole: an identity, never a page order. One direction may take a style; the others answer the brief their own way.

## Route

| The request | Do |
| --- | --- |
| A new page, site, screen or redesign | The nine steps below |
| A fix inside an existing app | [Existing project](references/existing-project.md) |
| "This looks generic or AI-made" | [Unslop](references/unslop.md), then steps 2 to 9 |
| "Make it like X" | [Named site](references/named-site.md), then steps 3 to 9 |
| "Design like @someone", "at this level" | [Level reference](references/level-reference.md), then steps 1 to 9 |
| "Just build it", "no options", "skip the canvas", "straight in code", or project instructions say so | No canvas: steps 1 to 4, one direction (`Canvas: skipped` in the brief), then 7 to 9 in code |

## The nine steps

`<canvas>` is `node ../seenry-canvas/scripts/canvas.mjs`, `<image>` is `node scripts/image.mjs`. In order.

| # | Do | Run | Leaves |
| --- | --- | --- | --- |
| 1 | **Brief.** A few lines: who it is for, the page's one job, the content that exists, what is fixed, whether the company is fictional | `<canvas> init` (starts the clock) | `.seenry/brief.md` |
| 2 | **References.** The person's level (`node scripts/level.mjs` saves the work their taste loves) and two of the library's best of the same kind of page, by category words ([level bar](references/level-bar.md)). For a landing page, also study three real ones screen by screen, one in the category and two of the best anywhere, and write how each is made, its signature, then this page's own signature ([page story](references/page-story.md)) | Seenry MCP `get_level_bar`, `node scripts/study.mjs <url> <url> <url>` | Three images in `.seenry/canvas/refs/`, `.seenry/study.md` |
| 3 | **Ideas.** For two or three directions, one line each: the idea that carries the whole page, and how hero image and interface meet | (write them) | Each sketch's `seenry-idea` line |
| 4 | **Images.** One hero image per direction that stops a scroller: subject close and large, light with contrast, true colour. The person's own first, else generate one batch while you write step 5 | `<image> --template`, then `<image> --batch .seenry/canvas/img/jobs.json --background` | `.seenry/canvas/img/<direction>.jpg` |
| 5 | **Sketches.** Set `tokens.css`: colour from the hero photograph, a neutral interface, fonts that fit and stay clean. Draw each direction's first screen only: one viewport, real copy, its photograph edge to edge behind the whole screen, and only a headline of a few words, one line and one control. A tool people work in (a dashboard, editor, developer or business tool) adds a product view marked `data-seenry-product`. An app people use for themselves (sleep, fitness, food, travel) shows the moment it gives them, not its screens, which come further down; a place, shop or service shows only its one real control (a booking or order bar), unmarked | `<image> --wait`, then `<canvas> verify` | `02-home.options/<direction>.html` |
| 6 | **Pick.** Show the sketches and wait. Never mark a favourite | `<canvas> open`, `<canvas> wait` (again while it says Still waiting), then `<canvas> round "<the pick and their note>"` | The picked sketch |
| 7 | **Extend.** First `.seenry/story.md` ([page story](references/page-story.md)): one row per section, its role and what it adds. Then the pick becomes the full page, written once from it: each section marked `data-seenry-part`, same tokens, one grid, a new image per image moment, never the hero photograph again, app screens rendered into the [mockup kit](assets/mockup/README.md)'s device, never drawn from divs. In the project's code when there is one; on the canvas for an empty folder or when asked to see it first (then drop its `seenry-fidelity` line) | `<canvas> verify` (canvas only), then `node scripts/page_check.mjs <page>` | `.seenry/story.md`, the full page |
| 8 | **Build.** The `Stack:` line in `DESIGN.md`: the project's own, else a [stack](references/stack.md) (never plain HTML by default) the canvas page moves into. Show the build beside the pick. Write `MOTION.md` (`seenry-motion`) | `<canvas> compare <sketch> <url>` | The page, `MOTION.md` |
| 9 | **Check.** Once, at the end: the five worst blockers, ranked (`--all` for every check). Fix them, run it once more, report | `node scripts/check.mjs <page> --brief .seenry/brief.md` | Its result line |

A sketch's head:

```html
<meta name="seenry-fidelity" content="sketch">
<meta name="seenry-idea" content="Heat you can see leaving: a thermal photograph of one street, the meter reading printed over its coldest house">
```

`verify` blocks a sketch without a `seenry-idea` line or a generated or own image in its hero (a flat block or CSS gradient is not one), a sketch with no product view whose photograph fills under 85% of the first screen, and a full page whose hero's world never returns below (a new photograph of it or a close detail, marked `data-seenry-motif`). Both block overflow, clipped text, low contrast, typed values and a product view under 12 kinds of UI; `check.mjs` adds the phone layout, the story, a photograph shown twice and the person's Never list. No model scores the page; each message names its fix.

Nobody to review: `<canvas> verify --judge` asks a blind judge; pick the option closest to the person's level (`.seenry/level/`), else the plainest, record it with `<canvas> round "<choice and why>" --unattended "<why>"`. `check.mjs` then runs a blind critic.

Only when asked: `--studio` on both adds a written teardown, the pair judge and critic rounds ([execution bar](references/execution-bar.md)).

## Rules

1. **One idea, hero to footer.** It returns below as new images of the same world, never the same photograph again.
2. **References give principles; the product gives the design.** Layout, palette and image subject never all come from one reference, unless asked to replicate it.
3. **Real material at real size.** A work tool is a whole app, real data and charts in the page's one hue; a studio, shop or portfolio shows the work itself, large. Image and layout meet in depth.
4. **Proof is real.** No invented customers, quotes, logos or figures, unless the brief says the company is fictional: then list them under "Assumed", and lead with proof from the product itself.
5. **Everything works.** A control or shortcut hint with nothing behind it is wired up or removed.
6. **Twice, then show.** After two rounds on a step, show it and name what is left. Quote the checks; never give your own score.
7. **Patch, never regenerate.** Fix the part that is wrong with a targeted edit, never by rewriting the file: a rewrite loses what was approved and hides what changed.
8. **Never the [bans](references/bans.md).** The habits that make a page read as generated, in one list.
9. **Never block on the canvas.** If it cannot open or the person says skip it, go to code; brief, references, taste, bans, `MOTION.md` and `check.mjs` still run.
10. **Less, done well.** A real agency's first screen is a picture, a few words and one control. A clever concept, an extra panel, a caption or a price on it is a fault, not craft.
11. **Learn from every complaint.** When the person calls a result bad, in any words, first run `node scripts/learn.mjs add "<their words>" --lesson "<the rule>"`, then fix. At the end, ask once whether to keep each new lesson (`learn.mjs keep <n>`).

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
