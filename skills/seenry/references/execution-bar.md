# The execution bar

The measured gap between genuine studio-grade work and a clean-but-generic template. Worked example: [Waterline](../assets/examples/waterline/README.md).

## Study pixels first

Open three real references at full size (`.seenry/canvas/refs/` or MCP `get_reference_context`): measure display-to-body scale, whitespace ratio, surface/shadow restraint, grid cadence, how media meets type, and what returns below the opening frame. With `--studio`, `canvas.mjs verify` writes `.seenry/teardown.md` with blanks (`__`) to fill in before building.

## Universal studio floors

| Part | Studio floor |
| --- | --- |
| **Singular concept** | One organizing idea carried hero to footer through typography, grid rhythm, media or motion — never a stitched template stack |
| **Bimodal type scale** | Expressive display (`3.4×–16×` H1:body, tight `-0.025em` to `-0.05em` tracking, `0.95–1.10` leading) OR deliberate `1.0×` Swiss monoscale — never timid `1.5×–2.0×` |
| **Negative space** | Target ~70% breathing room on editorial/landing surfaces; never crowd every viewport with chips, badges or text walls |
| **Surface restraint** | `0` drop shadows on in-flow cards; separate with space, subtle paper tone shifts or `1px` hairlines; `<= 2` radius values |
| **Color discipline** | `1 paper + 1 ink + 0–1 razor accent`; calibrated matte dark mode (`#121212–#181818`), zero purple/indigo gradient slop |
| **Varied rhythm** | No two adjacent sections share identical grid, alignment or column count; every block respects one grid or names `data-seenry-inset="<reason>"` |
| **Real material** | Full-scale art-directed photography plates or flat working product UI — never boxed stock, tilted mockups or icon-in-circle grids |
| **Motion & finish** | Every motion justified in `MOTION.md` with `prefers-reduced-motion`; 1 signature moment; crisp vector marks; real states; zero AI buzzword copy |
| **Not a reskin** | Layout, palette and imagery never all come from one reference (Waterline included) |

## Archetype-specific floors (never force one template on every brief)

| Archetype | What earns studio grade | What NOT to force |
| --- | --- | --- |
| **Editorial / Studio / Archive** | Fearless display scale (`88–284px` allowed!), asymmetric plate cadence, quiet `11–12.5px` tabular mono indices (`A002`, `01`), generous paper void | Never cap headlines at 80px; never force SaaS product mockups or marketing CTAs |
| **Product / Tool / SaaS** | Flat full-resolution working interface (`data-seenry-product`) with believable consistent data, real chrome and designed visualizations in the page's hue | Never cram fake decorative widgets just to pad element counts; build the real views the product actually needs |
| **Commerce / Place / Type-Led** | Full-bleed daylight/studio plates, tactile material focus, clear price/action on the baseline without ribbon clutter | Never add dashboards, charts or fake app panels onto a venue, shop or craft studio |

A [level reference](level-reference.md) sets its own floors: add explicit overrides (`multiHue`, `bigHead`, `monoscale`) to `Allow:` in `.seenry/level.md`.

## How it is checked

| Command | Blocks on | Notes |
| --- | --- | --- |
| `measure.mjs` / `canvas.mjs verify` | Contrast failures, horizontal overflow, clipped/overlapping controls, missing fonts, broken keyboard focus, missing hero idea/material, slop tells (purple gradients, 3-col icon cards, eyebrow pill spam, buzzwords, hover lifts) | Allows genuine studio idioms: `11–12.5px` mono catalog indices, `>80px` editorial mastheads, `1px` architectural grids |
| `check.mjs` | All desktop (`1440`), laptop (`1024`) and phone (`390`) craft & anti-slop blockers, `MOTION.md` / reduced-motion gaps | Quotes exact measured metrics for MCP `design_review` |
| `--studio` or unattended | Unfilled teardown, reskin or visibly less finished screen (pair judge), blind studio critic `impact`/`execution < 8` (clean generic SaaS template hard-capped at `<= 6`) | Run up to 3 fix rounds, then report remaining gaps honestly |
