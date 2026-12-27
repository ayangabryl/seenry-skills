# Product and service pages (`landing`)

Pure brand campaigns, launches of physical things and emotional stories use [marketing.md](marketing.md).

## 1. Start with the decision

What did visitors come to resolve? Use their entry point to choose a specific claim, the material that supports it and a next action with an accurate label. Keep the action usable on first paint. Compare the real phone crop, the no-image state and the destination. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): what can a visitor try right here and understand without reading?

## 2. What finished pages share

Open two or three real ones at full size. Then hold yours against this list.

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **First screen** | A claim only this company could make, one action and the thing itself | A general promise on a gradient |
| **Product** | The real interface with a believable day in it, large enough to read, and it responds | A drawn box with fake bars |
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
| **The product, working** | Software with a screen worth showing | Headline and action, then the real app in a frame 1100–1280px wide, usable on the page. [The base](../base.md) scales it for you. |
| **The question, answered** | A calculator, finder, checker or planner | The input is the first screen and the answer is the pitch |
| **The place or the object** | Hotels, food, goods, venues | One large photograph that belongs to it, beside the choice that matters |
| **The copyable start** | APIs, command lines, packages | The install line, a real request and its real reply |
| **Words alone** | A strong position and nothing to show yet | One sentence set very well. No filler art (`SYNTHETIC_CANVAS_CRUTCH`). |

A phone app opens as one live `.phone` beside the claim, at real size. On a visitor's phone it takes the full width without the phone around it.

## 4. The picture, then the order

**Decide what the visitor should see before choosing the layout.** What can the visitor recognise or change here that belongs to this product? Compare two openings using the actual content. For a tide planner, try drawing the departure window across the chart itself. For a restaurant tool, try letting someone change a price on the invoice and see the affected dishes beside it. If both pages still start with a wide headline above a dark panel, check whether that arrangement helps both tasks.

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

- 12–55 words of copy on the first screen, 4–12 in the headline. A working product can carry more of its own.
- Desktop headline 56–88px (`TIMID_DISPLAY_TENSION`), 36–44px on phones, regular or medium, tracked tight. A whole page at one text size is the exception, chosen on purpose.
- On a phone the subject shows in the first 844px, the main action is at least 48px tall and nothing scrolls sideways.
- Prices as plain values. Show what changes between plans and what is not included. No `Most popular` ribbon.
- Copy says what happens to whom, in the customer's words. Every fact is true or listed as assumed in your report.
- Check the [habits to avoid](../bans.md), above all announcement pills, fake window dots, badge rows, decorative icon tiles and invented names.

## 6. Real pages to open

Open first: Granola `s3fa05ed3` and Stripe `sd28e9cb9`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Product led:** Stripe `page:edbb225b221e486abb324e54280b4933` · Granola `page:163318f1eaf84d0a8218e1ddd3d4e9ca` · Clerk `page:41a7a1ff195a4bdfa6f12bf5ebf4298b`
- **Tools for makers:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Vercel `page:157690cfadcb49e5be01e6b2e5402966` · Raycast `page:f303204a97564b5ebacbb6c483693be8`
- **Expressive:** Figma `page:c7a3888c937e4ffba1b5f24aa4f79c9d` · Teenage Engineering `design:f1653f1f993fee5cf0dbdab7d32f46aa` · Rauno Freiberg `design:55ccd30567286d84b610c2c791a04fdc`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype landing --probe`

One whole page to take apart: [a kiln you can watch from home](../../assets/examples/spyhole.html). Drag through the firing, then see how each section changes shape.

[Studio lineages](../studio-lineages.md) and [compositions](../iconic-direction.md) are optional ways to explore a different visual direction.
