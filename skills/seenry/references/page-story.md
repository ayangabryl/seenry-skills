# Page story

Write `.seenry/study.md`, then `.seenry/story.md`, before the full page (step 7). A page planned from a list of roles came out as the same essay every time: a sky photograph, a problem in three paragraphs, four steps, a big number, a FAQ, a price. It passed every check and read as AI-made. The pages people admire are carried by how they are made: a bento of tiles each holding its own small graphic, the app screen huge and cropped, a phone in a hand with real notifications around it, one move nobody else uses. Study how they did it, never which sections they have: copying their sections gives the same essay in their order.

## 1. Study how three of the best are made

```bash
node scripts/study.mjs <url> <url> <url>
```

Pick one product in the same category and two of the best products anywhere: the person's own loved sites first (their taste), then the library's best (`search_curated_references`, `get_level_bar`), then products the brief names. Never the same three for every task. To find them in the library, search with one category word (`search_references` q `sleep`, `banking`, `hotel`): every word in a query must match, so "sleep meditation app" with a page type finds nothing while `sleep` alone finds the category. A product you already know is checked by its domain (`search_references` with `site`). Prefer a site the library has: if the live site blocks scripts, its capture (`get_screenshot`, saved, then `study.mjs --capture`) still works. The script saves each page screen by screen at 1440×900 (`.seenry/study/<site>/01.jpg …`), one contact sheet per site, and a table in `study.md` with the largest line, the words and the share of picture on every screen. A site that blocks scripts: save its library capture (Seenry MCP `get_screenshot`) and run `study.mjs --capture <file> --name "<site>"`.

Then read each contact sheet and fill in what the script leaves, 12 words or fewer per cell. Open at full size the screens worth learning from; footer and legal screens can say just that ("footer, plain links").

| Field | Write |
| --- | --- |
| Shows | What a visitor sees first on that screen: "the app's task list, huge, cropped off the right edge" |
| How it is made | The craft move: how the product is drawn, the layout, the graphic or photograph, the type. "Bento of 5 tiles, each a tiny working miniature; title and one grey line under each" |
| Signature (one per site) | The move that is only theirs, that you would recognise without the logo: "every card lit in its own colour of travel light" |
| The flow in one line | The page as a sequence: "headline + button → the product itself → one-line problem + the product solving it → logos → one quote → button" |
| Our page: Signature | This page's own move, decided now. Never a studied site's signature: learn the kind of move (one idea carried by every section), then make one from this product and its world |
| Our page: Product shown as | The technique for the product, from the moves you saw, and why it fits: "the app screen rendered at 3× in a real device, in a photograph of the bedside at night" |

What admired pages share is the plan, not a look. Measured on four of them (two best-in-class products, two in health and sleep) in December 2026, to check your own reading against:

- **The product is on screen one or two**, large and real: a demo to try, the library itself, the app's screens. Never three screens of words first.
- **One line per screen, then the thing.** A short headline, one grey sentence at most, then the picture or the product filling the screen.
- **The problem is one line**, set against the product in the same screen ("It took hours. Now it is one search."), never an essay section of its own.
- **Proof is early and visual**: customer logos or press on screen two, one quote with a face, one big number. Not a table of invented people.
- **Words vary with the job.** The studied pages run 25 to 105 words a screen; the count is not the problem, a screen of words with nothing to see is.

`check.mjs` blocks a landing page whose study has fewer than two filled sites or no Our page. When a story row names the studied screen it learned from, the check shoots that section beside it (`.seenry/review/follow.jpg`) and advises where it has far less to see or far more words. Look at it to compare craft, not to match the layout.

## How the best show a product

- **Real screens in a real device.** Design the app screen as its own page and render it with the mockup kit (`assets/mockup/README.md`: `mockup_screen.mjs` at 3×, framed with `device.css`). Never draw a phone from divs: the frame, the screen's type and its density all read as fake.
- **One idea per screen.** A phone screen shows one state at a glance (tonight's plan, this morning's answer), body 17px, readable at the size it appears.
- **Bento for several features.** Large tiles (about 640px tall at 1440), each a lit moment: a generated photograph of the room or object at that step, running off the tile's edges and fading into it at the top, with one real piece of the product lifted over it (the notification it sends, the control it moves, the player it shows). A bold lead phrase and one grey sentence at the top. Never an icon, never a small centred graphic, never placeholder content (a gradient block where a picture belongs, a fake screen of grey lines): the person rejects it on sight. Tiles differ in size, one dark among light, images bleeding to the edges, never three equal cards of icon and text.
- **A signature from the product's own idea.** One visible rule that only this product would have, carried through the page: an app that dims the evening darkens each tile a step, in the order of its evening.
- **Composed, never floating.** A device stands in a photograph of the moment it serves, over a row of image tiles, or crosses the edge of a picture; a UI card lifts out of the screen at most once.

## 2. Write the story from the study

```markdown
# Story

Reader: <who arrives, and what they are stuck with, in their words>
Promise: <the one line the page proves>

| Section | Role | Learned from | What it adds |
| --- | --- | --- | --- |
| Hero | hook | <site A> 1 | The promise in a few words, the one action, and the page's signature already visible |
| <name> | how | <site B> 3 | The product itself, large, in the way chosen under Our page |
| <name> | problem | <site A> 3 | The pain in one line, answered by the product in the same screen |
| <name> | proof | <site B> 2 | Who uses it, as logos or one quote with a face |
| <name> | close | <site A> 9 | The line and the button again |
```

- **Learned from** (optional) names the studied screen whose move the section uses, so it can be compared. A move is how a thing is made (a bento of miniatures, a device in a photograph), never their section, colours, type or images. The page's signature runs through every section.
- The Section names match each section's `data-seenry-part` on the page. Mark every section.
- **Role** labels the job: hook, problem, how, proof, objections, offer, close; work, about, place, contact for a portfolio, studio, venue or shop. Each role once, as a rule; a second section with the same role needs a reason in "What it adds". The order comes from the study, not from this list.

## Rules

- **Fewer, fuller sections.** Five to eight, each a screen with one thing to see. A section that is only text (a paragraph, a list of steps, a table, a FAQ) needs a studied page that does the same.
- **Each heading says what the section adds.** A heading whose words are already in the hero's line is blocked.
- **One image per place.** The hero photograph appears once. Its world returns as a new photograph or a close detail of another part of it, marked `data-seenry-motif`. The same view twice is blocked.
- **Proof is real.** A fictional company's quotes and figures are invented: lead with proof from the product itself (a real screen, what happens tonight, the trial terms) and list anything invented under Assumed.
