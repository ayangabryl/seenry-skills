# Page story

Write `.seenry/story.md` before the full page (step 7). A page is an argument a visitor reads top to bottom, and every section has to move them one step nearer to acting. Pages that passed every visual check still failed on this: two sections explaining the product, a heading repeating the hero, proof after the price, the hero photograph shown three times. `check.mjs` reads this file and blocks those.

## Format

```markdown
# Story

Reader: <who arrives, and what they are stuck with, in their words>
Promise: <the one line the page proves>

| Section | Role | What it adds |
| --- | --- | --- |
| Hero | hook | The promise over the photograph, and the one action |
| <name> | problem | What they are stuck with now, and what it costs them |
| <name> | how | How the product solves it, shown once, at real size |
| <name> | proof | Why to believe it, before any price |
| <name> | objections | The doubts that stop the action, answered |
| <name> | close | The offer, one reason to act now, and the action |
```

The Section names match each section's `data-seenry-part` on the page. Mark every section.

## Roles

Each role once. A second section with the same role is padding: merge them, or give one a different job.

| Role | Its job |
| --- | --- |
| hook | The first screen: the promise, the subject, one action (a button under the line converts better than one in the navigation) |
| problem | What the visitor is stuck with now, said the way they would say it. Before the product |
| how | How the product solves it, shown once, at real size |
| proof | Why to believe it: the product's own results, a measured number, a real customer the brief gives. Before the offer |
| objections | The doubts that stop the action, answered plainly |
| offer | The price or the plan, and what is included |
| close | One last reason to act now and the action itself; the offer can live here |
| work, about, place, contact | For a portfolio, studio, venue or shop: the work itself, who is behind it, the place, how to reach or book |

## Rules

- **Problem before product, proof before offer.** `check.mjs` blocks the reverse order.
- **Six to eight sections.** Fewer for a simple product; more needs a reason in "What it adds".
- **Each heading says what the section adds.** A heading whose words are already in the hero's line is blocked.
- **One image per place.** The hero photograph appears once. Its world returns as a new photograph (another moment, another subject) or a close detail of another part of it, marked `data-seenry-motif`. The same view twice is blocked.
- **Proof is real.** A fictional company's quotes are invented, so lead with proof from the product itself: a real screen, what happens tonight, the trial terms. List invented quotes and figures under Assumed.
