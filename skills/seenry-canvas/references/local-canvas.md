# Local HTML Canvas Guide (Offline Fallback)

Use this offline HTML canvas workflow when Seenry MCP (`https://mcp.seenry.design`) is disconnected or the person explicitly requests local `.seenry/canvas/` HTML files.

## Vocabulary

| Word | Means |
| --- | --- |
| canvas | `.seenry/canvas` and the local viewer served by `canvas.mjs open` |
| screen | One HTML file on the canvas at one device size |
| section | A folder of screens representing one flow (or `<name>.options` for alternatives) |
| sketch | First screen only (`seenry-fidelity="sketch"`), carrying `seenry-idea` and real hero material |
| tokens / components | Shared `tokens.css` and `components.css` linked by every screen |

## Sketch head metadata

```html
<meta name="seenry-fidelity" content="sketch">
<meta name="seenry-idea" content="The year's tally leads: a ledger photographed from above, today's entry inked on its last line">
<meta name="seenry-axis" content="Tally first">
<meta name="seenry-wins" content="Long streaks keep people going">
<meta name="seenry-cost" content="Today's habits sit lower">
```

Generate missing hero photography in parallel before writing markup:
```sh
node ../seenry/scripts/image.mjs --template
node ../seenry/scripts/image.mjs --batch .seenry/canvas/img/jobs.json --background
```

## Live part-by-part full-page assembly (empty folder only)

1. Name parts first: `node <skill>/scripts/canvas.mjs plan 03-pricing/01-plans.html --parts "Nav,Hero,Ledger,Footer"`.
2. Write the `<head>` shell linking `tokens.css`, `components.css` and fonts, with `<body><!-- next --></body>`.
3. Insert each section before `<!-- next -->` one save at a time with `data-seenry-part="<Part>"` so the viewer animates live without reloading.
4. Run `problems <screen>` after each save to catch sideways overflow, clipped text or collisions at desktop and `390px`.
5. Register shared controls in `components.css` using `/* @component Button | <button class="btn">Save</button> */`.

## Review, sync and preferences

- `open` launches the local viewer (or prints the host-pane call inside agent apps; writes `canvas.html` in cloud sessions).
- `wait` blocks until the person presses Send (or returns after 100s to re-run); `feedback` reads comments if the host cannot wait.
- `round "<pick and note>"` archives losing options with reasons and logs the round; `archive <section>/<screen> --reason "..."` cleans superseded options.
- `link` syncs local canvases to a verified Seenry account; `library` installs always-on Seenry instructions across local agents; `update` refreshes skills and restarts the canvas.
- Optional pick memory lives in `.seenry/canvas/.preferences.json` only when turned on by the owner; deleting it clears local pick history.
- Unattended fallback: `verify --judge` runs a blind judge against `.seenry/level/` or refs, then `round "<choice>" --unattended "<why>"` records an unapproved selection transparently.
