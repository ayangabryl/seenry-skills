# Design decisions you can test

Start with the visitor’s goal and the uncertainty that could stop them. Name what you expect to help, compare it with a simpler version, then try the task. A browser can measure a moving button. It cannot tell you that people trust a brand. Report what you observed and leave untested behavioral claims open.

## Finding the same control again

People using magnification often rely on page edges and familiar landmarks. [W3C on consistent navigation](https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation.html) concerns relative order. Use position as an additional product check.

- At the same viewport, navigate from a short page to a long one and Back. Compare the logo, navigation, page margins and next action after fonts load. Switch tabs, change the longest label, filter to zero results, open a sheet and dismiss it. Check focus and scroll restoration.
- Test with a classic scrollbar and an overlay scrollbar. Put `scrollbar-gutter: stable` on the actual scroller, usually `html`. Keep the browser’s input, keyboard and forced-color behavior. If the project styles scrollbars, use a visible thumb on a contrasting track. Retest any scroll lock that also adds padding. Avoid a second offset.
- If a browser ignores the gutter with a custom scrollbar, test `overflow-y: scroll` on a dedicated page scroller. Do not apply this blindly to an app shell, a body lock or every nested region. [MDN explains when space is reserved](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/scrollbar-gutter).
- `UX_MOTION_CLS_SAFETY` covers layout stability and motion. Reserve dimensions for late content and check reduced motion. A clean load metric cannot detect a jump between two separate documents.

## Choosing without losing context

[Research on choice overload](https://myscp.onlinelibrary.wiley.com/doi/10.1016/j.jcps.2014.08.002) found that complexity, decision difficulty, uncertainty and the person’s goal affect the outcome. A count of links or tiers cannot establish overload.

- For `UX_CHOICE_OVERLOAD`, try finding a known item and comparing unfamiliar options. Keep meaningful differences side by side. Group or disclose secondary choices only if doing so makes the task easier. Preserve selected values and an obvious route back.
- For `UX_GESTALT_PROXIMITY`, hide the dividers. Check whether people could associate each price, unit and error with its item by spacing and alignment. Restore a boundary where grouping becomes ambiguous.
- For `UX_FORM_NO_LABEL`, type a value, submit invalid data and recover. Keep the label, entered values, correction and focus visible. Error color alone cannot explain how to fix a field.

## Deciding what deserves attention

[Research on irrelevant details in learning materials](https://eric.ed.gov/?id=EJ1263249) gives a reason to test distraction in explanatory content. Its findings do not predict a website’s conversion rate. Hide the illustration and name what the reader lost. Keep it if it clarifies structure, expresses the brief’s identity or shows something the visitor needs to judge. Drop a second rendering that merely repeats a photograph or paragraph. Check order, crop and legibility again after removal.

[Color research has important contextual and measurement limits](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.00368/full). Avoid universal claims about trust, urgency or taste based on hue. Compare a quiet palette with one derived from a material in the work. Use the same content, scale, lighting and states. Choose the version in which the intended subject and action are easiest to find. Record that as design judgment unless a user study tested it.

Check the real background and supported themes. Disable color mentally or inspect grayscale. Can selection, error, success and chart series still be told apart? Use text, shape, position or marking as needed. [W3C guidance on color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).

## Using the result

- For `UX_TOUCH_TARGET`, operate the smallest control and its closest neighbor by touch and keyboard. Check the active area, spacing and real reach. Use the platform’s sizing guidance. WCAG has [minimum target size and exceptions](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- For `UX_READABILITY_MEASURE`, read the longest real paragraph and a translated label at narrow widths and enlarged text. Check wrapping, contrast and whether the eye can find the next line. Adjust the column before shrinking type.

Treat the codes as inspection prompts. Give priority to an observed error, inaccessible state or failed task. Record the affected width, state and result. Never force extra images, colors or steps to improve a score.

## Test the decision before styling

Read the `interaction` plan in `design_direction` or `start.mjs`. Identify the visitor, the choice they can make, the unknown that could change it and the observable result. Use evidence the project actually has. If a term is missing, name the gap. Never invent a price, guarantee, testimonial, countdown or demand signal.

| Surface | Uncertainty to remove | First small test | Result to check |
| --- | --- | --- | --- |
| Landing page | “Does this do what I came for, and what am I agreeing to?” | Keep the entry promise, relevant evidence and actual cost or time together. Try a specific action such as “See available dates” when it opens a calendar. | Ask someone to predict where the action leads. Follow it. Check the selected item, total, terms and a recovery path. |
| Video sales letter | “Do I need to watch to learn the terms?” | Give the demonstration and written summary equal access to the offer. Start on user input. Keep a transcript, captions and a stable route to terms. | Try blocked playback, seeking, muted playback, pause, resume and a return visit. Reach the same offer and complete the same local handoff from either route. |
| Dashboard | “What changed, compared with what, and what can I do?” | Give one exception its baseline, units, time window and source. Keep the comparison visible during inspection. | Ask for a decision on a real record. Reverse a filter before its response arrives. Check the range, rows, total, focus and recovery from empty or stale data. |

These are hypotheses. [Information scent](https://www.nngroup.com/articles/information-scent/) explains why the words and nearby evidence matter for predicting a destination. [GOV.UK start pages](https://design-system.service.gov.uk/patterns/start-using-a-service/) show how to put likely prerequisites, time and cost before commitment. [Research on spatial contiguity](https://eric.ed.gov/?id=EJ1186641) concerns learning from related words and diagrams. It motivates a test of adjacent labels but does not establish a conversion rate. Use [accessible media guidance](https://www.w3.org/WAI/media/av/) for the player and [dashboard testing guidance](https://analysisfunction.civilservice.gov.uk/policy-store/data-visualisation-testing-dashboards-for-design-and-accessibility/) for the analysis task.

### Define success before comparing versions

Use the project's real definition of a qualified result and a fixed observation window. For example, compare completed bookings per eligible visitor and check cancellations. Include people who never played the video. Selecting only viewers can change which people you compare. For a dashboard, compare correct decisions per attempt, then time to a correct answer and recovery errors. A faster mistake is a regression.

Before making a causal claim, define one change, the assignment unit, an eligible population, the main outcome and what must not get worse. Use a suitably powered randomized comparison and check data quality and uncertainty. See [Microsoft's experiment planning guidance](https://www.microsoft.com/en-us/research/articles/patterns-of-trustworthy-experimentation-pre-experiment-stage/). Keep analytics changes separate from design work unless requested. Browser passes, star ratings, click counts and watch time cannot prove a lift.
