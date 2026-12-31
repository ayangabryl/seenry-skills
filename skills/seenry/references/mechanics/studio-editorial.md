# Studios, portfolios, magazines, exhibitions and archives (`studio`)

Start with the material. What should someone notice in the first piece, and why put the next one beside it? Carry that relationship through the type, scale and order, from the opening screen to the way back.

## 1. Start with the decision

**Literary magazine homepage.** Which piece do I want to read now? If a poem leads the issue, set a stanza with its title, byline and any translator credit. Try the longest line on a phone. Give wrapped lines a hanging indent so the poet’s breaks still show. Follow the poem with an essay that picks up one of its images. From either excerpt, open the full piece and keep the issue contents within reach.

**Exhibition.** What can I see here, and when can I visit? If two impressions of a print differ in the ink, show the whole sheets at the same scale, then the same detail in each. On a phone, keep the two details together. Label each work with artist, title, date, medium and image credit. For a venue, put dates, location, hours, access and admission near the show title. For an online show, let visitors enter at any work and follow the sequence in either direction.

**Annual report.** What changed, and where can I verify it? Let a reader follow a claim in the letter to a line in the statements and its note. Keep the currency and scale visible. Mark a restated prior year in both places. If the download covers the company while the reader is looking at one division, name that scope on the link. Check the year and title inside the file.

**Studio or portfolio.** Does this practice do the work I need? Lead with the piece that best answers that question. Show the team’s role and how to reach them.

Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success. Choose [the moment](../moments.md) that helps someone decide, like inspecting a print, opening a project from its picture or typing with a typeface.

## 2. What finished pages share

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **First screen** | A piece worth opening and enough context to place it | "We craft digital experiences" |
| **Selection** | An order that makes a point, with a visible path to the next piece | Everything, newest first |
| **Pictures** | Their own proportions, mixed sizes on one grid, credits beside the work | Equal rounded cards that zoom on hover |
| **A project** | The problem, what was done, what changed, who worked on it | A gallery with no words |
| **Type** | A few sizes, with enough space to tell a byline from a caption even on a phone | Three display faces |
| **Colour** | Quiet ground and ink. The work brings the rest | A brand gradient |
| **Index** | Find a known piece by contributor and issue, artist and year, or client and kind | Thumbnails only |
| **Studio contact** | A name, an address, what to send and when an answer comes | A form that asks for a budget first |

## 3. Choose the shape

| Shape | Use it for | How |
| --- | --- | --- |
| **Issue** | A magazine or journal | Let readers sample different voices. Give the lead room and keep the other titles and bylines easy to scan |
| **Report** | Annual results | Give prose a comfortable measure. Widen for the accounts, align comparable figures and keep labels attached as the table scrolls |
| **Sequence** | An exhibition or photo essay | Change scale when there is something new to see. Show where each work sits in the series |
| **Work first** | Studios, architects, photographers | One large picture, then pairs and wide ones. The empty space is part of it |
| **Index** | A long archive | One line for each piece. If a picture follows the pointer, show it on focus and open it in the row on phones |
| **Something to try** | Foundries, motion, tools | The typeface, the tool or the trick works on the first screen |
| **One page** | A person | A photograph, a paragraph, selected work, an address |

## 4. Floors

- Reserve space for full-quality images of the actual work. Check each crop at desktop and phone widths. Keep the subject and credit visible, label a detail and offer the uncropped work.
- Reading text 16px or more, captions 12–13px. Read a full paragraph at narrow widths and enlarged text.
- One thing moves at a time. Everything can be reached without hover, by keyboard and by touch.
- Open a deep link to a piece in a fresh tab. Reload and check its title, credit and route to the issue, show or index.
- Open a piece from midway down the list and press Back. Check the scroll position, any filters and focus on that same entry.
- Never invent credits, visit details, clients, prizes or quotes (`AI_SLOP_BRAND_NAME`, `LLM_PERSONA_CLICHE`). Say what is a placeholder in your report.

## 5. Real pages to open

Open first: RXK Studio `sbba2192a` and Metalab `Hero`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Quiet, ordered:** RXK Studio `page:20aff10239e144e5a99bf985431b409e` · The New Company `page:e7f553e76b144454b8566600772ed945` · The Bones Co. `page:bc1e68acef1e43b5bd760a733f8cb66b` · Lué Studio `page:3ca4a4f7f841485ab36a0ecc5ca53eb6`
- **Pictures in charge:** Cosmos `page:4cd8dcd8693a4a65a2471b7d0437530a` · Aino `page:2512a1e25af54f35971b7ce98c9e30c3`
- **Large type and motion:** Bürocratik `page:7f4a5d4d49fc4fbc8aeba01df5379d5e` · Metalab `page:a3ccfe1cf04347b399b596abda70494d` · Dennis Snellenberg `page:b22631d0fd2e42479f3a6f485713cee9` · Mosby's Files `design:0adb973f45fc4551b347901e250585a2`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype studio --themes light,dark --probe`
