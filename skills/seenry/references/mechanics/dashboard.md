# Product screens: dashboards, tools and workspaces (`dashboard`)

Give the most room to what someone needs to compare. A report might turn on two weeks of delivery times. A dispatcher needs the queue and the selected parcel's history side by side.

## 1. Start with the decision

Name the person, the decision and the record that could change their mind. Choose [the moment](../moments.md) and [test the outcome](../ux-science.md#test-the-decision-before-styling) against that record.

**Analytical report.** What changed, compared with what, and where? Keep the range, baseline, unit and source near the answer. Give the last update only when known. Keep requested disclosures visible. In a demo, label illustrative figures beside the comparison and in any standalone detail. In a read-only report, tracing a finding to its contributors and verifying it completes the job. Leave out invented edits and header actions.

**Operational workspace.** Which item needs attention first, and why? Put the queue in a useful order. Show the selected item, the evidence for acting and the permitted action together. After a change, show its effect on the record and queue, and make the next item easy to reach.

On a fixed-height dashboard, fill the longest list. Check for [a second scrollbar](../stability.md#check-for-a-second-scrollbar) while changing views. Verify the last row can still clear the toolbar when it receives focus.

**Parcel delivery example.** Last week 18 of 240 deliveries arrived late (7.5%), up from 12 of 240 (5%) the week before. Select the week to see late deliveries by route. North Quay accounts for eight. Open those rows to compare promised and actual arrival times. In the dispatch queue, assigning one of three unassigned cases drops that count to two. The report still shows eight late deliveries on North Quay.

## 2. What finished screens share

Open up to three relevant screens at full size. Compare the first view and the view after a selection.

| Look at | In finished screens | In first drafts |
| --- | --- | --- |
| **Frame** | Product or workspace name, current view, active scope and working navigation between real destinations | One panel on an empty page or a rail of dead links |
| **First read** | A break in a trend, the next departure on a plan or a selected case beside its history | Four equally prominent totals |
| **Numbers** | Units beside values, a named comparison period, decimal points aligned down a column | A giant percentage with no denominator |
| **Quantity** | Bars and meters show their track, so a part reads against its whole | A line with no scale |
| **Subject** | The room plan, route, garment, waveform or ledger that explains the work | Generic cards of text |
| **Identity** | The same name, mark or identifying number in the overview, row and detail | Grey circles with initials |
| **Colour** | Quiet surfaces, selection visible without hue, distinct status colours | A tint for every card |
| **Data** | Real records. For a sample queue try 8 to 14 uneven rows, a long name, a missing value and an exception | Three tidy rows |
| **Response** | The selected route stays marked while its deliveries appear | A button changes colour and nothing else happens |

Reuse the project's controls or [the base](../base.md). Spend the effort on the subject and the moment.

### Check one row in company

Render three adjacent records with a short title, a two-line title and an empty owner. Change a filter count from 9 to 10. Inspect at reading size, then enlarge text.

- Trace the right edge of the times or amounts. Preserve that edge while the title wraps. Keep signs, figures and units together. On a phone, move secondary facts to the next line or into detail before squeezing the title.
- Hide the rules between rows. The title should stay closer to its supporting line than to the next title. Restore a divider where the eye crosses into a neighbouring record.
- Read each state aloud. A total, an unread indicator and a deadline answer different questions. Give each one a stable position. Remove an enclosure, dot or glyph that only repeats some other mark. Compare the remaining icon strokes against the adjacent letters at 100%.
- Open the exception. Put the current value and proposed correction within the same glance, including above the keyboard. Check which evidence would change the operator’s reply.

Compare the two lines and trailing times in [Linear’s inbox](https://linear.app/docs/inbox) with the aligned header and cell tracks in [Carbon’s table](https://carbondesignsystem.com/components/data-table/style/). Choose the structure that helps someone find the exception in this data.

## 3. Choose the layout by the work

| Layout | Use it for | Shape |
| --- | --- | --- |
| **Rail and sheet** | Several views, used all day | Try a 232–260px rail, compact title and scope above a wide working area. Add a 300–360px inspector if detail belongs alongside |
| **List and detail** | Triage, inbox, approvals, records | The list on the left, the chosen one on the right, each keeping its scroll |
| **Canvas and inspector** | Plans, maps, flows, editors | The subject fills the screen, tools float over it, details open beside it |
| **Report and breakdown** | Analytics, usage, billing | Scope above the comparison, contributors below it. Use tabs for related views that share the same filters |
| **One job at a time** | A till, a kitchen pass, a check-in desk | What is next, large targets and little else |

At 1280×720, can you see the finding and the first rows that explain it, or the queue and enough detail to act? Put shared filters above everything they affect. Line up the report title, plot and row labels. Give related figures a shared baseline and remove individual boxes. Reserve a separate surface for work with its own controls or scroll.

Cover the product name. A dispatcher should still recognise the route and the missed delivery window. If changing the labels would turn the screen into a sales dashboard, replace a generic panel with evidence specific to this job. Try a thin line from promised to actual time on a shared clock scale beside each parcel. Keep it if it helps spot a cluster of delays.

## 4. 25-Pattern Chart Guide

First answer the question in words. Use a value, a ranked list or a table for lookups. Keep a graph when timing, spread or shape changes a decision. Show the answer outside it and check the calculation against a changed record. Label the scale and units. Make exact values available by touch and keyboard as well as pointer, in a linked table if needed. Emphasise the series in question. Start bars at zero. Keep red, amber and green for status.

| # | Pattern | Answers | Get it right |
| :-: | --- | --- | --- |
| 1 | **Line** | How has it moved over even time? | 1.75–2px, at most one soft fill, value and date at the selected point |
| 2 | **Several lines** | How do up to four compare in one unit? | One strong, the others grey, names at the line ends |
| 3 | **Stepped line** | When did the rate, quota or price change? | Never smooth between steps |
| 4 | **Range band** | How sure is this forecast? | A band at 8–14% of the line colour and a mark where known becomes expected |
| 5 | **Sparkline** | Which way is this row going? | No axes, last point marked, one scale down the column |
| 6 | **Small multiples** | How do 5 to 16 groups differ? | The same scale in every tile |
| 7 | **Bars** | How much in each period? | Try gaps near half a bar wide and emphasise the selected period |
| 8 | **Ranked bars** | Which are largest? | Sorted, name left, value right, a track behind each bar |
| 9 | **Grouped bars** | Actual or plan? | Two or three to a group, the plan lighter or outlined |
| 10 | **Split bar** | What is the whole made of? | Up to five parts, 8–12px tall, 2px gaps, values in the legend |
| 11 | **100% bars** | How did the share shift? | Give the total in words |
| 12 | **Up and down bars** | Over or under? | A visible zero line and two calm colours |
| 13 | **Bullet** | Did it reach the target? | Track, fill and a marked target |
| 14 | **Waterfall or trace** | How was the total reached? Where did time go? | Connect the steps, one colour for the fault |
| 15 | **Dot plot** | How small are the differences? | A thin line to each dot, sorted |
| 16 | **Scatter** | Do two things move together? | Opacity under 0.7, name the outliers |
| 17 | **Heatmap** | When and where is it busiest? | One hue from light to dark and a legend with values |
| 18 | **Calendar** | What is the daily rhythm? | Five steps, the exact value on tap, hover and focus |
| 19 | **Histogram** | How is it spread? | Touching bins, median and tail marked |
| 20 | **Box plot** | How do the spreads compare? | Show each sample size |
| 21 | **Funnel** | Where do people leave? | Proportional bars, the share lost between steps |
| 22 | **Retention table** | Do they come back? | Tinted cells with readable figures |
| 23 | **Flow** | Where does it go? | Four columns at most, highlight one path |
| 24 | **Treemap** | What dominates many parts? | Label what fits, list the rest |
| 25 | **Arc or gauge** | How close is one value to its limit? | A visible track, the value inside, the limit named |

## 5. Floors

- View title 18–28px. Enlarge a figure only when it answers the main question. Never a marketing headline inside a tool (`DASHBOARD_MARKETING_SLOP`).
- Rows 40–52px for a mouse, 44px targets for touch. Interface text 13px or more, 12px only for small metadata.
- Update related summaries and rows together. Distinguish a measured zero, a missing value and a filter with no matches. Show local results immediately. For network requests, keep the layout steady during loading, ignore stale replies and preserve the query on failure so the person can retry.
- Check the [habits to avoid](../bans.md): the same icon tile on every figure (`TIER3_ICON_BOX_BENTO`), boxes in boxes (`CARD_SOUP_NESTING`), a solid approve button on every row (`REPEATED_ROW_ACTION_SLAB`), library-default charts (`CHUNKY_BI_CHART`).

## 6. Keep the task intact on a phone

At 390px and 320px, tuck the rail away and keep the view and active filters visible. Try the longest label and enlarged text.

- **Report.** Keep the finding and baseline together. Thin the tick labels before shrinking text. For North Quay, keep promised and actual times side by side under the parcel number. If a matrix needs both axes, let only the matrix scroll sideways.
- **Queue.** Keep identity, urgency and owner in the row. Open details in place or as a full view with a clear return. Keep the selected record's name beside its action and the last row clear of fixed controls.

## 7. Check detail and Back

Adapt the parcel example to the views the product supports. Use [local fixtures](../outcome-checks.md). Repeat by keyboard on desktop and by touch on a phone.

1. Reconcile the comparison, plot and records for the displayed range. For a fixed period, trace one subtotal to its rows. If filters exist, try a selection with no matches and clear it. Only for remote queries, change the range again before the first reply arrives and verify the latest selection wins.
2. Select last week and drill into North Quay. Count eight matching late deliveries. Sort by delay, scroll, open a parcel and check its identifier and times. Use Back. Check the range, route, sort, selected row, scroll position and focus on the opener.
3. In the operational view, assign a case under “Unassigned”. Verify the remaining count and focus on the next case. Try the last match, a failed save and Undo where offered. Reopen the record to check the saved owner.

## 8. Real screens to open

Open first: Linear `sb9a836d2` (dark) and Midday `s6ecc00cd` (light). Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Calm, precise:** Linear `page:51936621b48340b3af54ddd41d9496c7` (`design:5166c2848788fda700f09eba3451c1f6`) · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Mercury `page:959fef28230b4a05a8112ae66730c9ea`
- **Records and work:** Attio `page:f73e4f74639e472a8eb81c1757d74891` (`design:7cb9f930cf272947583c79bc1df60ad1`) · Dub `page:0c8a59f3c9b947d095e335036557ff79`
- **Dense monitoring:** PostHog `page:075293b02c6e4f57a4f931d3825e507a` · Sentry `page:8eca28b7dc144fd490ab7dfc4feedecb` · Datadog `page:5fcaf837fed24874a944c2f852b0e5ed`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype dashboard --app --probe`

[Studio lineages](../studio-lineages.md) are an optional way to explore a different visual direction.
