# Check the cut edge

A page can fit a phone while a single label loses its last word. Try the longest real choice and the result it produces. Compare just below and above the breakpoint where the space changes.

```sh
node scripts/audit_page.mjs settings.html --widths 320,390,767,768,1440 --shots review --json review/layout.json
```

Repeat a compact view in landscape with `--widths 844 --height 390`. A row that fits at the same width on a tablet can lose the second line when a short-height rule takes effect. Use another output directory and JSON file for this run. Check `findings.unchecked` for any skipped states or sample limits.

Open the matching 2× image. Each width has `clipping.before.issues` with the text element, the container cutting it off, axis and approximate extension in CSS pixels. A long value may need another line, a flexible track or a wider label. Start by lifting a fixed height. Preserve the reading size, tap target and important parts of the value. Recheck the adjacent cells and next action.

For a trusted local fixture, add `--activate '#change-plan' --after '#selected-plan'`. The audit clicks once, captures the result and repeats the check under `clipping.after`. Use `--root '#settings'` for a targeted edit. The check includes clipping ancestors outside that root. Reports and screenshots stay local.

Compare `layout` with `layoutAfter`. A dialog can cut off the last action while the document still fits. Check `panelOverflowPx` and `enlargedPanelOverflowPx` on the open panel. Let the actions stack at the first collision. Give an intentionally wide table its own scroll area, then repeat the same action and check focus on return.

The check samples up to 3,000 text nodes and 40 findings. `truncated` means the sample hit a limit. Narrow the root to inspect a missed region. It looks for text that remains partly visible across lines inside hidden or clipped overflow. It allows for tight leading and skips common deliberate truncation, including ellipses and line clamps. Inspect these manually, especially prices, dates and actions that become ambiguous. Also check fully concealed copy, scroll containers, transformed or positioned layers, embedded pages and non-HTML text directly. Verify enlarged text and keyboard states separately.

**Search fields.** A visible single-line input placeholder can lose its last letter to space reserved for a clear button. The audit compares the estimated text width to the available content width using the placeholder font. Look for `kind: "placeholder"` under `clipping`. Confirm the result in the browser because native decorations, variable fonts and text transforms can change the fit. Keep a permanent accessible name, then check empty, filled and cleared states.
