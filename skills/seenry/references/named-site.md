# A named site in the request

Identify what the person wants from the reference. Keep that separate from what they asked to build. A reference to Linear’s inbox might concern grouping, a keyboard interaction or the density of the whole page. The requested task and the existing project tell you which.

| Request | What to inspect | What to preserve |
| --- | --- | --- |
| “Give this filter the polish of affectUI” | The corresponding control at rest, open and committed | Existing filter semantics, data, stack and siblings. Use the [component skill](../../seenry-components/SKILL.md). |
| “Otherkind quality for our dashboard” | A specific [relationship between content and frame](otherkind-craft.md), then a comparable working dashboard | The operator’s job, real records and the product’s identity. Follow [level reference](level-reference.md). |
| “A case study inspired by this site” | How someone enters the work, follows a sequence and reaches the credits | The new project’s subject, narrative and imagery. Give the work its own composition. |
| “Match this layout” | The specified view and its responsive states | The requested arrangement. Measure the relevant columns, type, crops and breakpoints. Fit the actual content. |

## Gather only what answers the question

Use the supplied capture first. If needed, look up the domain with `list_sites`, open the relevant section with `get_screenshot` and consult `get_page_motion` when movement matters. See [the reference guide](level-bar.md) for scope and alternatives. If the work is inaccessible, say which aspect you could not inspect. Keep private inputs and signed asset links out of shareable files.

Measure what might change the design. For a persistent header, compare the first screen, the scrolled state and the open menu at desktop and phone widths. Does the wordmark move when scrolling is locked? Does the longest link still fit? For a data table, compare the alignment of a typical row, a long row and its expanded state. A hero measurement will not answer those questions.

## Build and verify

Use the project’s own words, identity, licensed fonts and artwork. Confirm the task remains usable with the actual content at the narrowest width. Try the complete action, cancellation, recovery and reduced motion. Compare the result with the reference side by side in the same state. Explain meaningful departures when matching a specific layout was requested.

For an explicit site match using `check.mjs`, record the public address on the first line of `.seenry/refs/patterns.md` as `Reference: https://example.com/`. List each requested pattern, the observed evidence and how it translates to this project. That file activates comparison with the named site. Keep it out of general inspiration, unrelated work and minor repairs. Use Canvas only when the person requests alternatives.
