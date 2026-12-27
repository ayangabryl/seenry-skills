# People and accounts: CRM, sales, membership (`crm`)

Somebody opens it to learn who needs them next and what was said last. The screen is about people and companies, so they must be recognised before they are read.

## 1. Start with the decision

Which relationship needs something today, and what? Keep the name, the last contact, the next step and the owner together. Moving a deal changes its stage, both column totals and the forecast at once. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): a card carried to its next stage while both totals follow, a note that lands at the top of the record, or a person who unfolds from their row.

## 2. What finished screens share

| Look at | In finished screens | In first drafts |
| --- | --- | --- |
| **People** | A portrait, a name, a role and a company, the same everywhere they appear | Grey circles with initials |
| **Companies** | Their own mark beside the name | Text only |
| **Last contact** | "Replied Tuesday" and a line of what they said | A column of dates |
| **Stage** | One quiet word or a small meter. Colour only where somebody must act | Five colours of pill in every row |
| **Board** | Three to six columns, each with its count and value, cards of uneven length | Equal cards with four badges each |
| **Record** | Opens beside the list, edits in place, one timeline of mail, calls and notes | A new page with a long form |
| **Money** | One currency, aligned figures, totals that agree with the rows | Round numbers that add up to nothing |
| **Speed** | Search, filters and stage moves answer at once | Rows that animate on every filter |

## 3. Choose the layout by the work

| Layout | Use it for | Shape |
| --- | --- | --- |
| **Table** | Many records to compare | 40–44px rows, the name stays put, values edit in place, views can be saved |
| **Board** | The stage matters more than the fields | Columns scroll on their own while their heads and totals stay |
| **Record beside the list** | Working through people one after another | The list keeps its place, next and previous work from the keyboard |
| **Timeline** | One account over months | Newest first, grouped by day, long mail folded |

Build the views this work needs. Two views of the same records share the selection, the filters and any record added a moment ago.

## 4. Floors

- One or two small signals in a row. Say the rest in the record.
- A table with no way to open a record or see it another way is unfinished (`CRM_TABLE_SLOP`).
- Real people keep their own photo or initials. Invented people in a demo can use `data-person` from [the base](../base.md).
- At 390px a row becomes the name, the last contact and the next step. The board shows one stage and a way to change it.
- Check the [habits to avoid](../bans.md): badge rows (`TIER3_BADGE_SOUP`), boxes in boxes, a solid button on every row.

## 5. Real screens to open

Open first: Attio, cut `--y 6650`, and the Linear board `sf1a7f6a0`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Records and relations:** Attio `page:f73e4f74639e472a8eb81c1757d74891` (`design:7cb9f930cf272947583c79bc1df60ad1`) · Dub `page:0c8a59f3c9b947d095e335036557ff79`
- **Fast lists and detail:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype crm --app --probe`
