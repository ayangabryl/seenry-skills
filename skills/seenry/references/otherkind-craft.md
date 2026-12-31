# Studying a studio reference

Use this when the brief names Otherkind or asks for that level of care. Separate what you can observe from the design decisions you make for this project.

## Find the decision worth carrying over

Separate the studio from the project. “Otherkind’s work for Cloudflare Workers” points to a technical product. “Otherkind’s own site” points to how a studio introduces its work. A reference to quality alone leaves the composition open. For an existing product, preserve its identity and the scope of the change.

If a capture is available, name an observable relationship in it. Where does the eye land? Which edge joins the title to the work? What stays still when the subject changes? A still can establish scale, crop and spacing. Verify motion in a recording or running page. If the reference is unavailable, state the limitation and work from the brief. See [named references](named-site.md).

Choose a relationship that helps this audience. An example might be “The caption stays aligned to the specimen while its appearance changes.” Give it a new form using the project's own words, source material and controls. Leave the reference's mark, artwork, copy and distinctive effects with its owner.

## Read one project at three distances

In [Otherkind’s Cloudflare project](https://otherkind.design/projects?project=cloudflare), look for the relationship between a fixed frame and the information that changes inside it.

- **Page.** In the [opening image](https://otherkind.design/projects/cloudflare/cloudflare1.png), the main action keeps its wording and solid white silhouette in the header and the hero, even though the header button is smaller. The secondary action recedes. Check whether the same action stays recognisable across placements. If every action competes, choose which one earns the emphasis.
- **Interaction.** In the [architecture sequence](https://otherkind.design/projects/cloudflare/cloudflare3.mp4), compare WebRTC around 1 second with Multiplayer around 4 seconds. The diagram and its labels rearrange inside the same boundary. The choices along the top stay put as the highlight moves. In your own view, switch from sparse data to the busiest case. Keep the selector under the pointer. Allow the content to grow when larger type or a narrow parent needs it.
- **Detail.** In the [collaboration image](https://otherkind.design/projects/cloudflare/cloudflare4.webp), both labels sit below the pointer tips, one to the left and the other to the right. Place a label where it leaves the selected work visible. Check the longest name at each corner and two pointers close together.

The recording documents a visual change. Test focus, keyboard use and interruption in the actual build. Carry over the decision that improves this task. Leave the source graphics and styling behind.

## Work from the material

These examples are fictional. Follow the specific fact or action that makes the page worth visiting.

| Brief | Opening | What changes | Where it leads |
| --- | --- | --- | --- |
| Explain an edge cache | Draw the trip of a single request. Label the browser, cache and origin directly on its path. | Compare an empty cache with a fresh stored response for the same URL. The second trip ends at the cache. Keep the endpoints fixed so the missing leg reads immediately. | Open the matching response headers alongside the request, then the relevant caching guide. |
| Introduce a letterpress workshop | Show the impression on the back of a sheet. Set the session name and date along its edge. | Turn the sheet to see the inked face at the same scale. A paired still works if both faces merit comparison. | Set the next session, tutor, price and remaining places together where a visitor can book. |
| Publish a sound engineer's archive | Lead with a recording, location and field note. Let duration set the length of the trace if the recording supports it. | Play from a transcript cue. Keep elapsed digits steady and the full text available while paused. | Continue to another take at that location or read the recording credits. |

For the cache study, the first journey gives the second its meaning. Keep the stops aligned and shorten the second line at the cache. The labels explain the result even if the lines disappear. This example assumes a cacheable response and a fresh hit.

```html
<figure class="journeys">
  <figcaption>Example · Two requests for <code>/map.svg</code></figcaption>
  <p>First request · The cache fetches the map from the origin.</p>
  <div class="trip" aria-hidden="true">
    <span>Browser</span><span>Cache</span><span>Origin</span>
  </div>
  <details>
    <summary>Request the same map again</summary>
    <p>Cache hit · The cache returns the stored map. No request reaches the origin.</p>
    <div class="trip" aria-hidden="true">
      <span>Browser</span><span>Cache</span>
    </div>
  </details>
</figure>
<style>
  .journeys { margin-inline: 0; }
  .journeys summary { cursor: pointer; padding-block: 0.75em; }
  .trip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    text-align: center;
    overflow-wrap: anywhere;
  }
  .trip span { position: relative; padding-block-start: 1em; }
  .trip span::before {
    content: "";
    position: absolute;
    inset: 0 auto auto calc(50% - 0.25em);
    inline-size: 0.5em;
    block-size: 0.5em;
    border-radius: 50%;
    background: currentColor;
  }
  .trip span + span::after {
    content: "";
    position: absolute;
    inset-block-start: 0.25em;
    inset-inline-end: 50%;
    inline-size: 100%;
    border-block-start: 1px solid;
  }
</style>
```

In a working implementation, tie both drawing and text to the same state. A diagram of real traffic needs actual measurements. Never invent latency, availability, demand, client names or endorsements. If the project supplies only words, start by typesetting them.

## Choose a structure by what it reveals

The identifiers in `CULTURAL_CONCEPTS` label optional studies. A resolver suggestion can be discarded. No industry owns a composition. Keep dashboards, forms, docs, native flows and small edits focused on their existing tasks.

| Study | Useful when | Detail to settle |
| --- | --- | --- |
| `quiet-monograph-column` | A letter or project note carries the story. | Use the measure of the prose to size the column. Test whether a reader can find the work and contact link on a quick scan. |
| `radiant-pigment-showcase` | A distinctive ink, material or signal helps explain the subject. | Derive the ground from the project. Preserve fine marks and label each state without relying on hue. |
| `horizontal-gallery-reel` | Adjacent frames need to share a baseline for comparison. | Keep captions with frames and the current position legible. Allow normal page scrolling and an obvious exit. |
| `tactile-editorial-object` | Construction, surface or scale drives a decision. | Pair the whole object with the joint, edge or texture a buyer needs to inspect. |
| `fullbleed-horizon-cinema` | A photograph establishes a place at a glance. | Protect its focal point at both crops and give lettering a calm area. |
| `monumental-poster-zero-photo` | The actual words or numbers can hold the page. | Recompose the same message at phone width. Keep names, dates and units intact. |

See [composition studies](iconic-direction.md) for implementation details.

## Decide whether interaction helps

Try the still first. Add a control when it reveals a difference, changes a decision or completes a task. The names in `SIGNATURE_CRAFT_TOYS` describe possibilities. Skip any that distract from the work.

- `bezier-wordmark-inspector` can show how a letter was drawn. Select a real curve and identify the optical correction it makes.
- `procedural-halftone-canvas` can demonstrate what a screen angle does to a print. Keep the same source image and a readable static example.
- `coordinate-reticle-cursor` can help inspect a plan with meaningful coordinates. Confine it to the plan and offer named locations by keyboard and touch.
- `live-timezone-dock` helps people arrange a call across offices. Use named time zones, label dates across midnight and check daylight saving changes.
- `dithered-portrait-grid` can show a publication's print process. Retain names, roles and access to the source portraits when identification matters.
- `horizontal-exhibition-strip` can preserve the order of a series. Provide previous and next controls, support touch and let keyboard focus reveal the active frame.

Keep essential content visible at rest. Under `prefers-reduced-motion`, show the new state directly. Change the selection twice, return to the first choice, and check that the correct label, artwork and focus survive.

## Write the ending from the user's next step

For `COPY_VOICE_PROTOCOL`, keep supplied wording. Write new copy in the language of the people doing the work. “Bring a drawing that fits on an A5 sheet” gives a participant something to prepare when that is the actual requirement. Cut any sentence that could introduce every studio in town.

Use `CLOSING_GRAMMARS` only when they fit. A letter may end with a real address (`direct-mailto-whisper`), an essay with credits (`minimal-colophon-line`), a series with a return to its index (`horizontal-reel-loop`). An installation guide can end with a tested command (`single-command-dispatch-strip`). Offer `fixed-bottom-timezone-dock` only where persistent local time matters and it clears the last link at zoom. Reserve `monumental-wordmark-colophon` for work where the mark itself brings the idea to a close. Preserve required forms and legal links.

## Review the result

Hide the name for a moment. Can a visitor still tell which subject this is and what they can do? Compare the opening, middle, end and changed state at reading size. If the only distinction is a colour or a display face, revisit the material and the order it appears in. If the strongest idea disappears on a phone, recompose it there.

`measure.mjs` can flag patterns such as `sections.hasAgencyFormColophonSpine`. Inspect the ending and keep what serves the brief. A detected effect cannot establish originality. Keep authoring labels and measurement hooks out of shipped copy and markup.
