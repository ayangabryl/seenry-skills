# Page story

Write `.seenry/study.md`, then `.seenry/story.md`, before the full page (step 7). A page planned from a list of roles came out as the same essay every time: a sky photograph, a problem in three paragraphs, four steps, a big number, a FAQ, a price. It passed every check and read as AI-made. The pages people admire are carried by what they show, screen by screen, and the only way to plan like them is to look at them first.

## 1. Study three real landing pages

```bash
node scripts/study.mjs <url> <url> <url>
```

Pick one product in the same category and two of the best products anywhere: the person's own loved sites first (their taste), then the library's best (`search_curated_references`, `get_level_bar`), then products the brief names. Never the same three for every task. To find them in the library, search with one category word (`search_references` q `sleep`, `banking`, `hotel`): every word in a query must match, so "sleep meditation app" with a page type finds nothing while `sleep` alone finds the category. A product you already know is checked by its domain (`search_references` with `site`). Prefer a site the library has: if the live site blocks scripts, its capture (`get_screenshot`, saved, then `study.mjs --capture`) still works. The script saves each page screen by screen at 1440×900 (`.seenry/study/<site>/01.jpg …`), one contact sheet per site, and a table in `study.md` with the largest line, the words and the share of picture on every screen. A site that blocks scripts: save its library capture (Seenry MCP `get_screenshot`) and run `study.mjs --capture <file> --name "<site>"`.

Then read each contact sheet and fill in the two columns the script leaves, and the flow line, in 12 words or fewer per cell. Open a screen at full size only when its detail matters: the ones your sections will follow. Footer and legal screens can say just that ("footer, plain links, nothing to learn").

| Column | Write |
| --- | --- |
| Shows | What a visitor sees first on that screen, in plain words: "the product's own grid of real items, three rows", not "a section about features" |
| Why it works | The job it does for the visitor and how little it needs: "one line names the pain, the product answers it in the same screen" |
| The flow in one line | The whole page as a sequence: "headline + button → the product itself → one-line problem + the product solving it → logos → one quote → button" |

What admired pages share is the plan, not a look. Measured on four of them (two best-in-class products, two in health and sleep) in December 2026, to check your own reading against:

- **The product is on screen one or two**, large and real: a demo to try, the library itself, the app's screens. Never three screens of words first.
- **One line per screen, then the thing.** A short headline, one grey sentence at most, then the picture or the product filling the screen.
- **The problem is one line**, set against the product in the same screen ("It took hours. Now it is one search."), never an essay section of its own.
- **Proof is early and visual**: customer logos or press on screen two, one quote with a face, one big number. Not a table of invented people.
- **Words vary with the job.** The studied pages run 25 to 105 words a screen; the count is not the problem, a screen of words with nothing to see is.

`check.mjs` then shoots each section's first screen beside the screen it follows (`.seenry/review/follow.jpg`) and blocks a section with far less to see (30 points less picture than a screen that is 40% or more picture) or far more words (over 1.6 times, and 40 more). Look at that sheet every round: a section that names a screen but does not do its job at its proportions is copied in name only.

## 2. Write the story from the study

```markdown
# Story

Reader: <who arrives, and what they are stuck with, in their words>
Promise: <the one line the page proves>

| Section | Role | Follows | What it adds |
| --- | --- | --- | --- |
| Hero | hook | <site A> 1 | The promise in a few words, the one action, and the product right under it |
| <name> | how | <site B> 3 | The product itself at full width, one line above it |
| <name> | problem | <site A> 3 | The pain in one line, answered by the product in the same screen |
| <name> | proof | <site B> 2 | Who uses it, as logos or one quote with a face |
| <name> | close | <site A> 9 | The line and the button again |
```

- **Follows** names the studied site and screen the section is modelled on. `check.mjs` blocks a landing page whose study has fewer than two filled sites, and any section that names nothing studied. Following a screen means its job and its proportions (one line, then the product at full width), never its colours, type or images.
- The Section names match each section's `data-seenry-part` on the page. Mark every section.
- **Role** labels the job: hook, problem, how, proof, objections, offer, close; work, about, place, contact for a portfolio, studio, venue or shop. Each role once, as a rule; a second section with the same role needs a reason in "What it adds". The order comes from the study, not from this list.

## Rules

- **Fewer, fuller sections.** Five to eight, each a screen with one thing to see. A section that is only text (a paragraph, a list of steps, a table, a FAQ) needs a studied page that does the same.
- **Each heading says what the section adds.** A heading whose words are already in the hero's line is blocked.
- **One image per place.** The hero photograph appears once. Its world returns as a new photograph or a close detail of another part of it, marked `data-seenry-motif`. The same view twice is blocked.
- **Proof is real.** A fictional company's quotes and figures are invented: lead with proof from the product itself (a real screen, what happens tonight, the trial terms) and list anything invented under Assumed.
