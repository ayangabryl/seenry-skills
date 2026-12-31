# The base: finished parts and working moves

Ordinary parts decide whether a page looks finished, and they are where first drafts drift. Take them from here, already tuned to work together. Spend your own effort on the one piece only this product needs.

When a native modal opens, the base locks the document. A menu or non-modal dialog leaves it scrollable. The page, dialogs and sheets reserve scrollbar space before content grows. A framed phone scrolls internally on desktop. At phone widths the page takes over. Keep nested lists responsible for their own scrolling. Avoid a second body lock, padding adjustment or full viewport width inside that gutter. Check [scroll return and neighbours](stability.md) when the result changes length.

## 1. Who owns the parts

| The project has | Do this |
| --- | --- |
| Its own components or tokens | Use them. They win. Take a move or a missing part from here and restyle it with their tokens. |
| shadcn/ui or Tailwind without an established theme | `node scripts/base.mjs --format shadcn --accent "#…" --theme both` writes its variables and one type scale. Keep its components. |
| React and nothing else | Generate the kit, import `base.css`, turn the parts you use into components. `base.js` works on plain DOM. Change state first (`flushSync`), then call the move. |
| Nothing yet, or one HTML file | Generate the kit and write markup with the classes below. |

Use product-specific names for your own parts. Check the names in `base.css` first. For example, `.frame` scales its children to a desktop width, `.switch` draws a toggle and `.copy` limits the line length. A photograph, a filter group or a full-width section can inherit these rules by accident.

## 2. Choose the settings from the product

```sh
node scripts/base.mjs --out base --mode app --theme dark --accent "#0f7b5f" --font "Geist" --tone neutral --radius soft --surface tonal --density regular
node ../seenry-identity/scripts/identity.mjs fetch "Geist" --variable --out base/fonts     # the same family, as real files
```

To tune it, run the first line again with only what changes, such as `--out base --radius tight`. The other settings, your fonts and any kit file you edited stay as they are. `--replace` overwrites edited files too.

Answer each from the product, never by habit. Two unrelated products should not come out with the same row.

| Setting | Decide by |
| --- | --- |
| `--mode` | `app` for a tool on a computer, `phone` for an app held in the hand (17px text, 44px targets), `site` for a public page. A product shown inside a site keeps its own sizes. Need other sizes? Change the mode, not the tokens. |
| `--theme` | Where it is used. A kitchen pass, a studio at night or a wall monitor is dark. Reading, paperwork and daylight are light. `both` when people switch. |
| `--accent` | The brand's colour. With no brand, take it from the material: the enamel, the wine, the field jacket. Avoid stock blue and violet. Left out, the interface stays neutral. A strong colour is deepened a little when white words need it. A bright yellow or lime keeps its colour on fills with dark text, and small marks turn to ink on white. The command says what it changed. |
| `--tone` | `cool` for instruments, `warm` for hospitality and craft, `accent` when the brand owns its colour, otherwise `neutral`. |
| `--radius` | `tight` for dense and technical, `soft` for most, `round` for consumer. |
| `--surface` | Start with `open` for groups held together by spacing. Try `tonal` when a group needs its own ground or `line` when adjacent surfaces share the same colour. |
| `--density` | `compact` for all-day mouse work, `roomy` for occasional use. |
| `--primary` | `ink` lets the content carry the colour. `accent` when the action is the brand. |

One family, regular and medium. These were compared at 13, 16, 20 and 44px, and all load with the command above. With another family, set 08:20 and 1.25 in tabular figures first: some space out the colon and the point.

| Voice | Family |
| --- | --- |
| Neutral, many figures, many languages | Inter |
| Engineered | Geist, Mona Sans |
| Compact, editorial | Instrument Sans, Switzer |
| Warm, plain-spoken | Hanken Grotesk, Figtree |
| Confident headlines | General Sans, Satoshi |
| Soft, consumer | Open Runde |

## 3. Frame

```html
<html lang="en" data-site="Covers">
<link rel="stylesheet" href="base/fonts/fonts.css"><link rel="stylesheet" href="base/base.css"> <!-- fonts first -->
<script src="base/icons.js" defer></script><script src="base/marks.js" defer></script><script src="base/base.js" defer></script>
<div class="app">
  <aside class="rail" id="rail" popover>
    <div class="rail-head"><a class="brand" href="#/today">Covers</a></div>
    <label class="search"><svg class="icon"><use href="#i-search"/></svg><input type="search" placeholder="Search" aria-label="Search guests" data-key="/"><kbd>/</kbd></label>
    <nav class="nav" aria-label="Main"><a class="nav-item" href="#/today"><svg class="icon"><use href="#i-calendar"/></svg>Today<span class="count">64</span></a></nav>
    <div class="rail-foot">…account…</div>
  </aside>
  <main class="main">
    <header class="bar"><button class="btn rail-toggle" data-icon data-kind="ghost" popovertarget="rail" aria-label="Menu"><svg class="icon"><use href="#i-menu"/></svg></button><h1 class="heading">Friday service</h1><div class="row push">…actions…</div></header>
    <section class="page" data-view="today">…</section> <!-- one per nav link: href="#/today" shows it -->
  </main>
</div>
```

Every link in the rail opens a real view with its own content. Leave out any you will not build. `data-frame="flush"` on `.app` removes the inset panel. On phones the rail becomes a drawer, or add `<nav class="dock">` for three to five destinations.

**One or two views need no rail.** Use `.bar` across the top with the brand, a `.segmented` or two links, and the main action. Give the width to the work.

**Read from a distance** (a workshop, a kitchen, a wall): what people look up for is 28px or more, everything else can stay small, and nothing important waits for a hover.

**A phone app** (`--mode phone`) is one `.phone`. It fills a real phone and shows as one live screen at phone size on a computer.

```html
<div class="phone">
  <header class="bar"><h1 class="title">Cantina Lupo</h1><div class="row push">…</div></header>
  <section class="page" data-view="items">…</section>
  <nav class="dock">…three to five places…</nav>   <!-- or: <footer class="tray">the running total and the next step</footer> -->
</div>
```

Choose `.dock` when people move between places, `.tray` when they work towards one total or one button. Never both. A count in the dock is `<b>3</b>`.

Views that need different bars bring their own: put `.bar`, `.page` and `.tray` inside each `[data-view]`. A board with columns becomes one list at a time behind a `.segmented`, with the count beside each name.

**A public page** (`--mode site`) uses `.site-head > .shell`, `.lead`, `.band` and `.site-foot`. Try `.title` for a working view and `.headline` for a page introduction. Reserve `.display` for type that carries the opening. Compare how many choices remain visible on a short screen. Put the working product inside `<div class="frame" data-theme="dark"><div class="app">…</div></div>`: it scales to fit, stays usable, and takes its phone layout on phones. A phone product goes in `.phone` the same way.

Between the opening and the end, change the arrangement when the content changes. These are the ones finished pages use most.

| Arrangement | Markup | Use it when |
| --- | --- | --- |
| **Statement** | `<h2 class="statement">The claim. <span>The rest of the thought, in grey.</span></h2>` | One idea needs the whole width. It replaces a small label, a heading and a subtitle. |
| **Close-up** | `<figure class="closeup"><div class="piece">…parts…</div></figure>` | One function deserves a look. `.piece` is `--wide:480px` before it is enlarged by `--zoom:1.3`. `data-cut="end"` or `"bottom"` lets it run off the edge, so keep controls out of the cut. An `<img>` in front of the piece becomes its ground, `--ground` a colour. |
| **Chapters** | `<div class="chapters"><nav aria-label="…"><a href="#load">Loading</a>…</nav><div><section id="load">…</section>…</div></div>` | Three to five steps, each with its own close-up. The list stays beside the reading and follows it. |
| **Uneven tiles** | `<div class="mosaic">` with `data-span="2"`, `"3"`, `"4"` or `"6"` of six on each `.closeup`, which can start with a `<header>` | Several functions of different weight |
| **Edge to edge** | `<section class="spread" data-theme="dark"><img …><div class="shell">…</div></section>` | A place or an object, with a few words in its calm corner |

A coloured section needs `data-theme` (or `data-invert`) and a background. Its text and fields take on that ground.

## 4. Parts

Group related items by spacing and alignment. A change of background already separates a rail, tray or section from the work. Keep the active tab underline and keyboard focus visible.

**Try following a row.** In the arrivals table in `parts.html`, the host reads a guest's name on the left and their time on the far right. If your eye slips into the next record, add `.divide` to that `.table` or `.list`. It paints a guide between plain rows. A selected row already has its own background. With `data-stack` the table drops the guides on narrow screens, where the name and time sit together.

Icons are `<svg class="icon"><use href="#i-NAME"/></svg>` (Lucide names, listed in `icons.js`).

| Need | Markup |
| --- | --- |
| Type | `.display .headline .title .heading .copy .meta`, `.muted .faint .strong .num .clip` |
| Number | `<p class="figure">64<small>of 82 seats</small></p>` and `<span class="delta" data-tone="good" data-dir="up">12%</span>` |
| Layout | `.stack .row .between .wrap .push`, `.grid` with `--min:220px` (`data-pair` keeps two across on phones), `.split` with `--aside:340px`, `.section-head` |
| Surface | `.card` (`data-flush` for tables), `.inset` inside a card, `.facts` for label and value pairs, `.media` for a picture |
| Loudest card | `data-invert` flips one card to the opposite theme. Use it once per screen, for the selected or most urgent thing. |
| Button | `.btn` with `data-kind="primary|ghost|danger"`, `data-size="sm|lg"`, `data-icon`, `aria-busy="true"`. Use `<span class="btn-label">Save</span>` inside a button or segment to centre its text by cap height across fonts. Add `.wide` to hide it on phones. |
| Fields | `.field > label + .input + .hint` or `.error`; `.check`, `.switch`, `.search` |
| A value to try by hand | `<input class="range" type="range" min="0" max="6000" value="1800">` with the result beside it. Listen to `input`, not `change`, so the result follows the hand. It fills with ink; `data-kind="accent"` fills it with the brand colour. |
| Choose one | `.segmented > button[aria-pressed]`, `data-size="sm"` in card heads, `data-kind="strong"` for the inverted thumb; `.tabs > [role=tab]`. Both send `change` with `detail.value` (`data-value`, else the words). |
| Picker | `<div data-pick><button class="btn" aria-haspopup="listbox"><span data-label data-size-for="Private dining">Bar</span>…</button><div class="menu" popover role="listbox"><div class="menu-item" role="option" aria-selected="true">Bar<svg class="icon tick">…</svg></div>…</div></div>`. An `aria-label="Room"` on the button is read out with the choice: "Room: Bar". Sends `change`. |
| Menu | `<button class="btn" popovertarget="more">` and `<div class="menu" id="more" popover role="menu">` with `.menu-item`, `<hr>` |
| A button with a second question | `<div data-unfold><button class="btn">Tell a server</button><div class="unfolds" hidden><button data-value="leo">Leo</button>…</div></div>` sends `change` with `detail.value` |
| Dialog, side panel | `<dialog class="dialog">` or `<dialog class="sheet">` with `.grab .sheet-head .sheet-body .sheet-foot`. Open with `data-open="id"`, close with `data-close`. A sheet rises from the bottom on phones. |
| Status | `.chip` or `.dot` with `data-tone="good|warn|bad|info|accent"`, `.notice` |
| Records | `<table class="table" data-stack>` with `data-num`, `data-hide="phone"`, `tr[data-open][tabindex=0]`, `aria-selected`; `.list` |
| A name and what it does | `<label><span class="lines"><strong>Take bookings online</strong><small>Guests see free tables on your site.</small></span><input class="switch" type="checkbox" role="switch"></label>` inside `.list`: the whole row is the target, and long text wraps |
| Who or what | `<div class="item"><span class="tile" data-person="Ada Osei"></span><div><strong>Ada Osei</strong><small>Party of 4</small></div></div>`, `.stackup` |
| Quantity | `.meter > i[style="--v:78"]`, `data-split` for parts of a whole, `.ranks`, `.legend`, `.steps` |
| Chart | `<div class="chart" aria-label="Covers per day" data-chart='{"kind":"area","labels":[…],"series":[{"name":"This week","values":[…]},{"name":"Last week","values":[…],"past":true}]}'></div>`; kinds `area`, `line`, `bars` |
| Nothing there | `.empty` with a reason and the next action, `.skeleton` |

`data-person` and `data-mark` draw repeatable avatars for invented people and companies in demo records. Keep them out of the product identity. Set the product name alone or use its supplied mark. Real people keep their own photo or initials, real companies their own logo.

## 5. Moves

Change the real state first, then let the move explain it. All of them survive interruption and become a short fade under reduced motion. This is the whole interface, so there is no need to open `base.js`.

```js
const held = kit.hold(card);                       // before the change removes it
kit.reflow(shelf, () => card.remove());            // the neighbours close the gap
kit.travel(held, seat, {spin: 1, ring: true});     // it flies to where it now lives
await kit.swap(label, 'Callum is seated');               // words change letter by letter
kit.count(total, 65);                              // a number runs to its value
kit.radiate(button, rows, (row, ms) => …);         // nearest first
kit.chart(el, {series: next});                     // same chart, new data, it moves there
kit.drag(board, {can, drop: (el, place, held) => …}); // data-drag, data-drop, pointer, touch and keyboard
kit.toast('Moved to table 12', {action: 'Undo', run});   // sits above a dock or tray by itself
kit.select(control, 'week', {quiet: true});        // set a segmented control, tabs or picker from code
```

| Know this | So |
| --- | --- |
| `travel(from, to, {arc, spin, grow, duration, bump, ring})` hides `to` until the object lands, then nudges it | Put the object in its new place first. `bump: false` for a quiet landing. It returns a promise. |
| The new place may be off screen or in another view | Land on what leads there, the tab or the link, and let its count change. |
| `reflow` matches rows by element, or by `data-key` when you rebuild them | Give every row a `data-key` if your code replaces the HTML. |
| `select` sends `change` unless `quiet` | Use `quiet` when your own state already changed, as in Undo. |
| `<section data-view="today">` is shown by `#/today` | Only pages with `data-view` use this router. It sets the title, moves focus and sends `view`. |
| Menus get one extra child, `.glide`, for the moving highlight | Select items by `.menu-item`, never by position. |
| `count(el, to, format)` reads the number already there | Pass `format` for money or units. |

Which one to use, and when: [moments](moments.md).

## 6. Put together

- Page CSS holds layout and the custom piece. A new `font-size`, weight, radius, shadow or hex value there usually means a class was missed. Need another size? Pick another class. Redefining the tokens in your own file undoes the scale.
- Give each screen one loudest thing. When the items are equal, that is the exception: the late one, the one that waits for a person. Let the accent track that choice. Keep a visible cue when colour is removed. Reserve status colour for status.
- Name your own pieces after the product, such as `tide-chart`. Short names like `.bar`, `.item` and `.piece` belong to the kit.
- Fill it like a Tuesday: 8 to 14 rows, one long name, one missing value, one late, one done. Totals agree with the rows.
- Mix widths. A row of small figures, one wide working area, one narrow column. Four equal cards twice in a row reads as a template.
- Keep production notes in the handoff. Preserve requested disclosures and source labels on screen. Label illustrative figures where people read them. Say “Saved locally” only when the device actually stores the change.
- Show the parts working on the page you deliver: one item selected, one menu that opens, one change that lasts.

Three whole pages made of these parts, to open and take apart: [a public page whose picture is drawn from its data](../assets/examples/spyhole.html), [a price that follows a slider](../assets/examples/pricing.html) and [settings that save, say so and can be undone](../assets/examples/settings.html). Their subject and layout are theirs. Take the behaviour.

Then build the piece this file cannot give you: the floor plan, the waveform, the route, the fitting. Draw it with these tokens so it belongs, and let real data decide its lines.


### When a label changes

For a button beside another control, put the widest expected wording on its label. In `<span data-label data-size-for="Private dining">Bar</span>` the font sets the space and the current value stays accessible. Update the wording with the locale. Switch between both extremes at the narrowest width and confirm that the next action stays in place. In a long picker, reopen near the end of the list. The selected option should already be in view and the page behind it should stay still.

Keep the text in a busy button. The spinner sits over its label. Prevent repeated submissions in the handler while the request is pending and announce the result when it completes.

### Search in a crowded toolbar

Give the input a permanent accessible name. Keep the shortcut to one key. It hides on focus, with a query or on compact and touch layouts. Use the native search clear action where supported. For a custom clear button use a `div.search` with a labelled input and a sibling `button type="button" data-clear` with its own accessible name. Wire it to clear the query, update results and return focus. Reserve its space only when shown. Check the empty placeholder at 320px, a long value, the final result and the empty list. If the toolbar runs out of space, stack its controls before cutting off the query.

For an app with an independently scrolling pane and a permanently fixed viewport, put the stable scrollbar gutter on the scrolling pane. Override the base rule with `html { scrollbar-gutter: auto }` only when the root never scrolls. [Test both scroll owners](stability.md) before and after a dialog.

Keep a draft with its record when a filter changes or a layout switches panes. Await `kit.swap()` before inspecting the final text. Its temporary animation layers include both old and new words. Check the saved value against the data separately.
