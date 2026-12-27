# Studios, portfolios and archives (`studio`)

A visitor judges the work in seconds, then looks for who made it and how to reach them.

## 1. Start with the decision

Is this the kind of work I want, and can I talk to whoever made it? Lead with the strongest piece, not with a sentence about yourself. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): a picture that grows into its project and returns to the same place, an index whose pictures follow the pointer, or a typeface somebody can type with.

## 2. What finished pages share

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **First screen** | The best piece, large, and one plain sentence on who and what | "We craft digital experiences" |
| **Selection** | Six to twelve pieces in an order that makes a point | Everything, newest first |
| **Pictures** | Their own proportions, mixed sizes on one grid | Equal rounded cards that zoom on hover |
| **A project** | The problem, what was done, what changed, who worked on it | A gallery with no words |
| **Type** | One family at few sizes, very large or very small on purpose | Three display faces |
| **Colour** | Quiet ground and ink. The work brings the rest | A brand gradient |
| **Index** | A list by year, client and kind for people who know what they want | Thumbnails only |
| **Contact** | A name, an address, what to send and when an answer comes | A form that asks for a budget first |

## 3. Choose the shape

| Shape | Use it for | How |
| --- | --- | --- |
| **Work first** | Studios, architects, photographers | One large picture, then pairs and wide ones. The empty space is part of it |
| **Index** | A long archive | One line for each project, the picture follows the pointer, and opens in the row on phones |
| **Something to try** | Foundries, motion, tools | The typeface, the tool or the trick works on the first screen |
| **One page** | A person | A photograph, a paragraph, selected work, an address |

## 4. Floors

- Real pictures at full quality with their space reserved. No stock standing in for work.
- Reading text 16px or more, captions 12–13px. Headlines regular or medium.
- One thing moves at a time. Everything can be reached without hover, by keyboard and by touch.
- Back returns to the same picture, not to the top of the page.
- Never invent clients, prizes or quotes (`AI_SLOP_BRAND_NAME`, `LLM_PERSONA_CLICHE`). Say what is a placeholder in your report.

## 5. Real pages to open

Open first: RXK Studio `sbba2192a` and Metalab `Hero`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Quiet, ordered:** RXK Studio `page:20aff10239e144e5a99bf985431b409e` · The New Company `page:e7f553e76b144454b8566600772ed945` · The Bones Co. `page:bc1e68acef1e43b5bd760a733f8cb66b` · Lué Studio `page:3ca4a4f7f841485ab36a0ecc5ca53eb6`
- **Pictures in charge:** Cosmos `page:4cd8dcd8693a4a65a2471b7d0437530a` · Aino `page:2512a1e25af54f35971b7ce98c9e30c3`
- **Large type and motion:** Bürocratik `page:7f4a5d4d49fc4fbc8aeba01df5379d5e` · Metalab `page:a3ccfe1cf04347b399b596abda70494d` · Dennis Snellenberg `page:b22631d0fd2e42479f3a6f485713cee9` · Mosby's Files `design:0adb973f45fc4551b347901e250585a2`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype studio --themes light,dark --probe`
