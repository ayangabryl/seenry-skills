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
| **Pace** | Sections change because the content does: an example, a close-up, a comparison, a story | The same row of three cards, four times |
| **Proof** | A number with its source, a customer who agreed, the terms | Logos and quotes nobody gave |
| **Colour** | The brand colour where it decides something | A tint behind every section |
| **Ending** | The next step, what it costs and what happens after | The first screen again, louder |

## 3. Openings

| Opening | Use it for | How |
| --- | --- | --- |
| **The product, working** | Software with a screen worth showing | Headline and action, then the real app in a frame 1100–1280px wide, usable on the page. [The base](../base.md) scales it for you. |
| **The question, answered** | A calculator, finder, checker or planner | The input is the first screen and the answer is the pitch |
| **The place or the object** | Hotels, food, goods, venues | One large photograph that belongs to it, beside the choice that matters |
| **The copyable start** | APIs, command lines, packages | The install line, a real request and its real reply |
| **Words alone** | A strong position and nothing to show yet | One sentence set very well. No filler art (`SYNTHETIC_CANVAS_CRUTCH`). |

## 4. Floors

- 12–55 words of copy on the first screen, 4–12 in the headline. A working product can carry more of its own.
- Desktop headline 56–88px (`TIMID_DISPLAY_TENSION`), 36–44px on phones, regular or medium, tracked tight. A whole page at one text size is the exception, chosen on purpose.
- On a phone the subject shows in the first 844px, the main action is at least 48px tall and nothing scrolls sideways.
- Prices as plain values. Show what changes between plans and what is not included. No `Most popular` ribbon.
- Copy says what happens to whom, in the customer's words. Every fact is true or listed as assumed in your report.
- Check the [habits to avoid](../bans.md), above all announcement pills, fake window dots, badge rows, decorative icon tiles and invented names.

## 5. Real pages to open

Open first: Granola `s3fa05ed3` and Stripe `sd28e9cb9`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Product led:** Stripe `page:edbb225b221e486abb324e54280b4933` · Granola `page:163318f1eaf84d0a8218e1ddd3d4e9ca` · Clerk `page:41a7a1ff195a4bdfa6f12bf5ebf4298b`
- **Tools for makers:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Vercel `page:157690cfadcb49e5be01e6b2e5402966` · Raycast `page:f303204a97564b5ebacbb6c483693be8`
- **Expressive:** Figma `page:c7a3888c937e4ffba1b5f24aa4f79c9d` · Teenage Engineering `design:f1653f1f993fee5cf0dbdab7d32f46aa` · Rauno Freiberg `design:55ccd30567286d84b610c2c791a04fdc`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype landing --probe`

[Studio lineages](../studio-lineages.md) and [compositions](../iconic-direction.md) are optional ways to explore a different visual direction.
