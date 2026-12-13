# Standalone hero recovery

Use when a generated layout fails, or a visual pass returns unreliable data. Keep a successful project layout. Never choose a model by its brand or parameter count. Inspect its actual work.

1. Identify the visitor action and the best evidence available. Decide whether the story needs a product image, a demonstration, or only type. Verify the asset and action. No invented images or inert controls.
2. Independently set an accessible baseline from the project palette, typography, visual reference and current user request. The baseline is trusted input. Keep user-required values locked. Never let an untrusted proposal define the constraints. A localized example for one warm print design follows.

```json
{"base":{"paper":"#fffaf0","ink":"#112c2b","button":"#005e57","label":"#ffffff","weight":500},"locked":["ink"],"art":"left"}
```

3. Give the agent the subject and visual intent. Request only four six-digit hex colors and numeric weight with the matching field names. Avoid example hex values in the agent prompt. Keep its answer separate. Run `node scripts/adapt.mjs base.json proposal.json` for the audit and add `--css` for scoped CSS. Use a dash for an absent proposal. Exit 2 means the approved colors conflict. Do not replace working styles. Check source and reasons for every field. The equivalent optional MCP input is appearancePlan with base, proposal and locked. Send only public colors and weight. Omit malformed inputs. Revision takes priority.
4. For a new standalone split layout only, opt in with data-seenry-hero on the wrapper around .copy and an optional sibling img.art. Inside .copy use an h1, paragraph and a real link or button with class cta. Set art to left, right or none. Use the existing local font and supported weights. The CSS does not generate content or assets. Use project components elsewhere.
5. Measure after fonts load at 390, 768 and 1440. Test long text. If a headline crowds the action, try compact true in the local config, rerender and reject overlap. Never hide content. For unexpected crops inspect the actual image, not the file name. Verify focus, native controls and active states. Run measure.mjs and design_review. Report unresolved issues.

Solid pairs require 4.5 for text and 3 between the button and the page. The OKLab distance limit of 0.085 and weight tolerance of 50 are conservative heuristics. They cannot certify taste, actual font availability, overlays or image contrast. Always inspect the final render.
