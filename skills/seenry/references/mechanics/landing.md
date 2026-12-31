# Product and service pages (`landing`)

Pure brand campaigns, launches of physical things and emotional stories use [marketing.md](marketing.md).

## 1. Start with the decision

What did visitors come to resolve? Use their entry point to choose a specific claim, the material that supports it and a next action with an accurate label. Keep the action usable on first paint. Compare the real phone crop, the no-image state and the destination. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

When visitors actually have something to try, choose [the moment](../moments.md) that makes the result clear. A schedule, portrait or essay can answer the question on its own.

## 2. What finished pages share

Open two or three real ones at full size. Then hold yours against this list.

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **First screen** | A claim only this company could make, one action and the thing itself | A general promise on a gradient |
| **Product** | For software, a real operation with a readable input and result | A drawn box with fake bars |
| **Subject** | Photography or drawing made for this place or object, cropped on purpose | Stock people and laptops |
| **Type** | One family: a large quiet headline, copy at 16–18px, few sizes between | Several faces, an italic accent word, small capitals over every title |
| **Pace** | Sections change because the content does: a statement, a close-up, a comparison, a story | A heading on the left and a paragraph on the right, four times. Three small columns under coloured labels |
| **Proof** | A number with its source, a customer who agreed, the terms | Logos and quotes nobody gave |
| **Colour** | The brand colour where it decides something | A tint behind every section |
| **Action** | The main button does the real thing: get the app, start, book. The demonstration stands beside it | A button that only scrolls to the demonstration |
| **Ending** | The next step, what it costs and what happens after | The first screen again, louder |

## 3. Openings

| Opening | Use it for | How |
| --- | --- | --- |
| **The product, working** | Software with a screen worth showing | Use the part that explains the product at reading size. Frame the whole interface when its surroundings explain how to use it. [The base](../base.md) supplies the controls. |
| **The set** | Comparing work, variants or editions | Keep the differences visible at a common scale. Let one item take over for inspection and return to its place. |
| **The sequence** | A schedule, journey or changing condition | Use the order people follow. Anchor the choice in its surroundings, then reveal what changes there. |
| **The question, answered** | A calculator, finder, checker or planner | The input is the first screen and the answer is the pitch |
| **The place or the object** | Hotels, food, goods, venues | One large photograph that belongs to it, beside the choice that matters |
| **The copyable start** | APIs, command lines, packages | The install line, a real request and its real reply |
| **Words alone** | A strong position and nothing to show yet | One sentence set very well. No filler art (`SYNTHETIC_CANVAS_CRUTCH`). |

When a phone frame helps explain the product, show it at real size. Drop the frame on a visitor's phone.

## 4. The picture, then the order

**Try two reading orders before styling.** Sketch the first decision and the one after it. Try a wide view that leads to a detail, then the detail that explains the whole. Which one lets a visitor understand and act sooner with the actual content? Build that one. Follow an explicit composition or an existing design system first.

**Check for repetition.** At phone and desktop size, replace images, text and controls with plain shapes in place. Compare with a recent page or the other sketch. If the same large rectangle leads to the same smaller ones, ask what the task needs. A price change may belong in a single line of an invoice. A tide window needs the length of the day. Change the dominant shape and what follows it when this makes the decision clearer. Keep a repeated pattern that earns its place.

For a local build, run `node scripts/silhouette.mjs index.html --out review/current` and repeat with the comparison page and a different output folder. Open the two PNGs at each width side by side. They show the first two viewports at 390px and 1440px. Dark bars mark text and controls, grey rectangles mark media and filled areas. This is a rough guide to order and scale. It cannot see inside a canvas or judge quality.

Choose the strongest material available.

1. A photograph the person supplied, or their product at large size.
2. A drawing whose lines come from real numbers, such as a firing curve or a route. Change the value and check that the drawing explains the result more clearly than the number alone.
3. Your host's image tool, [art-directed](../imagery.md), or `python3 ../seenry-assets/scripts/assets.py images "harbor fog"` for licensed photographs.
4. The product alone, as close-ups on a coloured ground. This is an honest choice, and better than a weak image.

**Then write the sections as a list, one line each: what it proves and how it is arranged.** The [kit has the arrangements](../base.md#3-frame).

| Page | The order it uses |
| --- | --- |
| Linear | Claim and working product · one statement in two tones · three chapters with the same heading, each with a very different close-up |
| Granola | Claim beside the product on photographs · one line across the page · chapters whose index follows the reading · one full colour section |
| Stripe | Claim over a drawing · statement · uneven tiles, each a piece of the product · figures on the one dark section · a customer's photograph |
| Polestar | The object edge to edge · four objects at one scale · three links as large as headlines |

- Neighbours differ, unless they are equal chapters of one story. Then the pictures differ.
- Change the background when it helps a visitor see a new context. A quiet page can stay on one ground throughout.
- Use equal columns for things a visitor compares on equal terms.
- Headings get smaller inside a section: a statement at 32–52px, a chapter at 20–24px.

## 5. Floors

- For a copy-led opening, try 12–55 words with 4–12 in the headline. When people can already see or use the product, a clear name and action may be enough.
- Size a heading beside the work. Compare the first useful choice on a phone and a short laptop. A headline that is the artwork can stay large.
- On a phone show the subject in the opening, leave a comfortable 44px touch target and prevent horizontal overflow. A compact label can sit inside that target.
- Prices as plain values. Show what changes between plans and what is not included. No `Most popular` ribbon.
- Copy says what happens to whom, in the customer's words. Every fact is true or listed as assumed in your report.
- Check the [habits to avoid](../bans.md), above all announcement pills, fake window dots, badge rows, decorative icon tiles and invented names.

## 6. Real pages to open

Choose the closest comparison for the material. For a photograph beside a product try Granola `s3fa05ed3`. For type crossing an illustration try Stripe `sd28e9cb9`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Product led:** Stripe `page:edbb225b221e486abb324e54280b4933` · Granola `page:163318f1eaf84d0a8218e1ddd3d4e9ca` · Clerk `page:41a7a1ff195a4bdfa6f12bf5ebf4298b`
- **Tools for makers:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Vercel `page:157690cfadcb49e5be01e6b2e5402966` · Raycast `page:f303204a97564b5ebacbb6c483693be8`
- **Expressive:** Figma `page:c7a3888c937e4ffba1b5f24aa4f79c9d` · Teenage Engineering `design:f1653f1f993fee5cf0dbdab7d32f46aa` · Rauno Freiberg `design:55ccd30567286d84b610c2c791a04fdc`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype landing --probe`

One whole page to take apart: [a kiln you can watch from home](../../assets/examples/spyhole.html). Drag through the firing, then see how each section changes shape.

[Studio lineages](../studio-lineages.md) and [compositions](../iconic-direction.md) are optional ways to explore a different visual direction.
