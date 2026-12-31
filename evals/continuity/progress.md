# Continuity engineering record

Baseline: `1d289a4ef58cbe723a3c4b918a65ca5e1d08ee3f` (`feat/interaction-stability`).
Branch: `cloud/studio-skills-10-8`.

## Brief

Reproduce a 120 CSS pixel decorative bleed inside an independently scrolling shell that jumps when a distant control receives a real tap or focus. A stable viewport alone must not pass. Catch drift at intermediate frames and in both scroll owners, missed visual viewport changes and false positives on deliberate travel. Test quarter-hour dial detents at both endpoints with real taps, cancellation, and exact reloaded values. Check text crowding in short landscape and at 200% text, and a WebKit two-sided print showing a mirrored reverse. Include good and broken fixtures for each fix. Address the shared scanner and skill flow, not only these fixtures.

Then test four novel scopes per cycle with distinct domains, data, art direction and interaction. Include a subtle preservation edit, a tactile control, a content-led page and a dense several-route project. Exercise overflow, loading fonts, overlays, focus recovery, interrupted transitions, fast repeated input and local asset failures. Evaluate visual variety separately from consistency within a product. Require credible evidence of typeface, meaningful marks, control scale, useful content and a distinguishable visual idea throughout. Improve actual generation behavior and local verification without increasing default prompt bulk or making everything a template. Add targeted regression tests and run scripts/validate.py plus the appropriate tests from .github/workflows/validate.yml. Coordinate API changes through an explicit proposed contract.

Use synthetic data and retain the first build before inspection. Compare screenshots and real flows before and after. Exercise 320, 390, 1280x720, 1440, content breakpoints, short landscape, enlarged text, keyboard, touch, motion reversal, reduced motion and reload in Chromium and WebKit as supported. Explicitly report gaps.

## Batch 1: scroll and viewport promises

- First pass: isolated baseline scanner returned pass when, at 390x640, the document moved 20 CSS px and a nested shell moved 120 CSS px before returning to their initial positions. It only failed on final scroll drift. A real tap on Edit focused an offscreen input in a 320px shell with 120px horizontal overflow despite no document overflow. The synthetic broken screenshot shows Edit disappear; the repaired shell clips decorative overflow at the article and the input stays within reach. Both screenshots show the fixed Queue heading stationary.
- Changes: peak drift of both declared owners fails by default; explicit return-mode supports intentional fixed-body locking while anchors still sample every frame. Add opt-in visual viewport dimensions, offsets and scale; ordinary deliberate document navigation can preserve a fixed anchor and viewport. Existing final drift field stays intact; additive fields and proposed local contract documented in stability.md. Public skill link updated in place.
- Evidence (local Cloud workspace, synthetic only): `/workspace/scratch/seenry-evidence/stability-baseline.log`, `shell-broken-before.png`, `shell-broken-after.png`, `shell-good-before.png`, `shell-good-after.png`. Personally inspected before/after at 390x640. These are minimal regression controls, not design trials.
- Tests: `python scripts/validate.py` passed (13 skills, 55 schemas, 23 example calls, 46 scenarios, 633 links); `SEENRY_CHROME_PATH=/usr/bin/chromium node tests/stability.browser.mjs` passed with tap, transient two-owner scroll, zoom/recovery, deliberate travel, fixed lock and existing regressions. `node --test tests/transition-contracts.test.mjs tests/start.test.mjs tests/level-flow.test.mjs tests/suite-orchestration.test.mjs` passed (62 tests).
- Limitations: frame sampling cannot see changes entirely between sampled frames. Visual viewport assertion is explicit; real-device keyboard and pinch behavior not yet verified. WebKit downloaded but missing host libraries; system dependency install requires administrator authentication. Remaining workflow browser suite is in progress.
- Next: quarter-hour endpoint and cancellation tests, text crowding at short landscape/double text, and actual print-media rear-side orientation. Then new original edit/component/page/project trials.

## 10.9.0 local design trials

Three synthetic builds used the local starter and kit during development. First HTML files were preserved before rendering. These were iterative engineering trials, with no blind ranking, live account, remote reference service or comparison against other systems.

| Trial | Observed problem | Revision and evidence |
| --- | --- | --- |
| Tea timer | The initial five-second increments sat too close for reliable touch adjustment. The blank arc could set an endpoint. | Added five-second controls, kept the dial and ignored fresh touches in its gap. Verified exact touch values, keyboard steps, cancelled drag, pause, reload and completion in Chromium. |
| Regional railway | Adding editorial art direction caused portfolio guidance. The first title crowded the trees and the search fell below the short laptop view. | Kept the trip as the task. Reframed the illustration at 1280 × 720. The selected departure survived switching to French and reloading. Reviewed 320, 390, 1280 and 1440px renders. |
| Print queue | The generic queue plan suggested moving jobs between stages. The requested change was a run size. Filtering during an edit could discard a draft. | Used a list, proof and editor with shared record IDs. At 320, 390 and 1440px tested the second of two similar jobs, cancel, save, retained filter, return focus, reload, undo and no results. Checked draft recovery on desktop. |
| Small edit within the queue | At 320px the search prompt lost its last letter without page overflow. | The new placeholder check estimated a 6px overrun on the first file and none after the fix. A local board showed the right padding change from 36 to 4px at rest and focus on the empty field. The 1440px samples agreed. |

The original cues now have regression coverage in `tests/work-scope.test.mjs`. The browser controls in `tests/audit-clipping.browser.mjs`, `tests/component-compare.browser.mjs`, `tests/component-board.browser.mjs` and `tests/system-audit.browser.mjs` reproduce failure modes independently of these demos. The small edit used the same workspace as the project. No separate long-queue edit trial, physical device check or WebKit result is claimed here.

## 10.10.0 studio studies

Two synthetic public sites tested how the material affected the opening, the next view and the result. These were iterative trials using local assets and fictional data. We did not verify the live reference site or run a blind comparison.

| Trial | Failure or risk | Revision and evidence |
| --- | --- | --- |
| Scree, terrain at the edge | The first render squeezed a 1728 × 1296 map into a 32 px icon. The shared kit and the new figure both used `.tile`. Text fit and page overflow missed it. | Gave the figure its own class. The new advisory in `tests/measure.browser.test.mjs` reproduces the three image layers, excludes the hidden alternatives and clears when the figure regains its size. Rechecked the chosen crop, request style, cache state and WebP file size. |
| Bell Point, an illustrated station journal | The bare phrase “field station” suggested an input field. Studio examples could substitute an operations queue for a visitor’s task. | The starter preserves the habitat, observation and source. A reader can move between the journal, a specimen and a magnified feature and return with Back or Escape. Checked the Latin name, active feature and caption at narrow sizes. |

The original and studio plans now share task checks. Regression cases cover a railway timetable, film festival, workshop, network service and field station. A client reference, an account step and a hosting requirement have distinct tests in `tests/start.test.mjs`. The visual trials used desktop Chromium with simulated widths. Physical touch, WebKit and live network performance remain unverified.
