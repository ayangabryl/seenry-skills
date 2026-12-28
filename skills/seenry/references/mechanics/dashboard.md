# Product screens: dashboards, tools and workspaces (`dashboard`)

The screen somebody works in all day. A finished one shows a whole product, gives one or two things real presence and keeps everything else quiet.

## 1. Start with the decision

What decision changes if this value is wrong? Keep the unit, selected range, comparison and source together. Preserve the selected row through detail and Back. Never animate the data into view on every filter. Ignore older replies and update related summaries and rows together. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): what the person changes here, and where the effect shows on the same screen.

## 2. What finished screens share

Open two or three real ones at full size. Then hold yours against this list.

| Look at | In finished screens | In first drafts |
| --- | --- | --- |
| **Frame** | The whole product: its name, a view title, one main action, and working navigation when there is more than one view | One panel on an empty page |
| **Loudest thing** | One of them: a large figure, the plan, the chosen card in inverted colours | Nothing, or four equal cards |
| **Numbers** | A large figure, a small quiet unit, a comparison with a direction | Label and value at the same size |
| **Quantity** | Bars and meters show their track, so a part reads against its whole | A line with no scale |
| **Subject** | Something from the product's own world: the room, the route, the garment, the waveform | Only cards of text |
| **Identity** | People, companies and files are recognised before they are read | Grey circles with initials |
| **Colour** | Quiet surfaces, selection visible without hue, distinct status colours | A tint for every card |
| **Data** | 8 to 14 uneven rows, one long name, one missing value, one exception that needs a person | Three tidy rows |
| **Response** | Press something and see what changed, and where | Buttons that do nothing |

An empty wireframe fails this list as surely as a crowded one. Take the ordinary parts from [the base](../base.md) and spend the effort on the subject and the moment.

## 3. Choose the layout by the work

| Layout | Use it for | Shape |
| --- | --- | --- |
| **Rail and sheet** | Several views, used all day | 232–260px rail; a header with title, range and one action; one wide working area; a 300–360px side column |
| **List and detail** | Triage, inbox, approvals, records | The list on the left, the chosen one on the right, each keeping its scroll |
| **Canvas and inspector** | Plans, maps, flows, editors | The subject fills the screen, tools float over it, details open beside it |
| **Tabs across the top** | Analytics, usage, billing | One row of tabs, one of filters, a large chart and the table that explains it |
| **One job at a time** | A till, a kitchen pass, a check-in desk | What is next, large targets and little else |

Mix widths in the first view: small figures, one wide area, one narrow column. Four equal cards twice in a row reads as a template.

## 4. 25-Pattern Chart Guide

First answer the question in words. Use a value, a ranked list or a table for lookups. Keep a graph when timing, spread or shape changes a decision. Show the answer outside it and check the calculation against a changed record. Every chart needs a scale with units, a readable value at every point by pointer and by keyboard, one series that matters and the rest quiet. Start bars at zero. Keep red, amber and green for status.

| # | Pattern | Answers | Get it right |
| :-: | --- | --- | --- |
| 1 | **Line** | How has it moved over even time? | 1.75–2px, at most one soft fill, value and date at the pointer |
| 2 | **Several lines** | How do up to four compare in one unit? | One strong, the others grey, names at the line ends |
| 3 | **Stepped line** | When did the rate, quota or price change? | Never smooth between steps |
| 4 | **Range band** | How sure is this forecast? | A band at 8–14% of the line colour and a mark where known becomes expected |
| 5 | **Sparkline** | Which way is this row going? | No axes, last point marked, one scale down the column |
| 6 | **Small multiples** | How do 5 to 16 groups differ? | The same scale in every tile |
| 7 | **Bars** | How much in each period? | Rounded tops are fine; gaps near half a bar; emphasise one |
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
| 18 | **Calendar** | What is the daily rhythm? | Five steps, the exact value on hover and focus |
| 19 | **Histogram** | How is it spread? | Touching bins, median and tail marked |
| 20 | **Box plot** | How do the spreads compare? | Show each sample size |
| 21 | **Funnel** | Where do people leave? | Proportional bars, the share lost between steps |
| 22 | **Retention table** | Do they come back? | Tinted cells with readable figures |
| 23 | **Flow** | Where does it go? | Four columns at most, highlight one path |
| 24 | **Treemap** | What dominates many parts? | Label what fits, list the rest |
| 25 | **Arc or gauge** | How close is one value to its limit? | A visible track, the value inside, the limit named |

## 5. Floors

- View title 18–28px. A main figure can reach 48px. Never a marketing headline inside a tool (`DASHBOARD_MARKETING_SLOP`).
- Rows 40–52px for a mouse, 44px targets for touch. Interface text 13px or more, 12px only for small metadata.
- Filters answer at once. Loading keeps the shape, empty says why and what to do, and an error keeps what was typed.
- At 390px a row becomes a readable line, the rail becomes a drawer and the page never scrolls sideways.
- Check the [habits to avoid](../bans.md): the same icon tile on every figure (`TIER3_ICON_BOX_BENTO`), boxes in boxes (`CARD_SOUP_NESTING`), a solid approve button on every row (`REPEATED_ROW_ACTION_SLAB`), library-default charts (`CHUNKY_BI_CHART`).

## 6. Real screens to open

Open first: Linear `sb9a836d2` (dark) and Midday `s6ecc00cd` (light). Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Calm, precise:** Linear `page:51936621b48340b3af54ddd41d9496c7` (`design:5166c2848788fda700f09eba3451c1f6`) · Midday `page:4758c441259e4b2d86e7d49174c766bf` · Mercury `page:959fef28230b4a05a8112ae66730c9ea`
- **Records and work:** Attio `page:f73e4f74639e472a8eb81c1757d74891` (`design:7cb9f930cf272947583c79bc1df60ad1`) · Dub `page:0c8a59f3c9b947d095e335036557ff79`
- **Dense monitoring:** PostHog `page:075293b02c6e4f57a4f931d3825e507a` · Sentry `page:8eca28b7dc144fd490ab7dfc4feedecb` · Datadog `page:5fcaf837fed24874a944c2f852b0e5ed`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype dashboard --app --probe`

[Studio lineages](../studio-lineages.md) are an optional way to explore a different visual direction.
