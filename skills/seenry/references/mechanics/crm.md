# People and accounts: CRM, sales, membership (`crm`)

Start with what someone needs to find. A directory may only need to distinguish two people with the same name. A sales team may need to see which relationship needs attention today.

## 1. Start with the decision

Choose the fields people compare. In a directory, that might be the name, team and location. In a sales queue, keep the last contact, next step and owner together. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Choose [the moment](../moments.md) from the requested work. Someone can find the right person and return to their row. If people move deals, the stage and both totals must agree after each move.

## 2. What finished screens share

| Look at | In finished screens | In first drafts |
| --- | --- | --- |
| **People** | Names and the field that distinguishes them, readable without a photo | Similar names distinguishable only by an image |
| **Companies** | Clear names and relevant identifiers. Use a supplied mark where it helps recognition | A different decorative icon for each company |
| **Last contact** | "Replied Tuesday" and a line of what they said | A column of dates |
| **Stage** | One quiet word or a small meter. Colour only where somebody must act | Five colours of pill in every row |
| **Board** | Three to six columns, each with its count and value, cards of uneven length | Equal cards with four badges each |
| **Record** | Where detail is available, opening it and returning preserves the selected record | Back loses the search and selection |
| **Money** | One currency, aligned figures, totals that agree with the rows | Round numbers that add up to nothing |
| **Speed** | Search, filters and stage moves answer at once | Rows that animate on every filter |

## 3. Choose the layout by the work

| Layout | Use it for | Shape |
| --- | --- | --- |
| **Table** | Many records to compare | Stable name column, aligned comparable values, room for names to wrap |
| **Board** | The stage matters more than the fields | Columns scroll on their own while their heads and totals stay |
| **Record beside the list** | Working through people one after another | The list keeps its place, next and previous work from the keyboard |
| **Timeline** | One account over months | Newest first, grouped by day, long mail folded |

Build the views this work needs. Two views of the same records share the selection, the filters and any record added a moment ago.

## 4. Floors

- Use plain text before adding a badge. Give emphasis to a status only when it changes what someone does next.
- A read-only table can be complete on its own. Test two similar names and a missing field. Add another view or editing only when the work calls for it.
- Use the project's photos or initials when available and useful. Keep the names readable if an image fails.
- At 390px keep the name beside its distinguishing detail. Where stage changes are supported, test keyboard and touch as well as drag.
- Check the [habits to avoid](../bans.md): badge rows (`TIER3_BADGE_SOUP`), boxes in boxes, a solid button on every row.

## 5. Real screens to open

Open first: Attio, cut `--y 6650`, and the Linear board `sf1a7f6a0`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Records and relations:** Attio `page:f73e4f74639e472a8eb81c1757d74891` (`design:7cb9f930cf272947583c79bc1df60ad1`) · Dub `page:0c8a59f3c9b947d095e335036557ff79`
- **Fast lists and detail:** Linear `page:51936621b48340b3af54ddd41d9496c7` · Midday `page:4758c441259e4b2d86e7d49174c766bf`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype crm --app --probe`
