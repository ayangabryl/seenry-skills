# Composition studies

Start with what the visitor came to see. A timetable can open on the next departure. A catalogue can open on a single specimen at a useful scale. A film programme might be most recognizable by how it sets titles against screening times. Keep the visitor's next action within reach.

**Exempt Product UI** from these opening studies. A workspace, native flow, form or small repair keeps the existing hierarchy. For pricing, put costs and constraints where people compare them.

## Set the type with real content

- Put the actual name, longest useful title, shortest caption and primary action in place. Honour the supplied mark and type system. Check the gap between a logo's visible edge and its view box before aligning the next element.
- Read the title aloud. Break it where meaning turns. Keep a person's name or a number with its unit when space allows. Inspect ascenders, accents, punctuation and descenders at the real weight. Recheck with the fallback font and the longest supported translation.
- Choose what should align. A recurring left edge might tie a headline to its caption and the next action. Tabular figures keep changing times steady. Space can separate different jobs even when they share a type size.
- Stand back. If a label, decorative line or secondary action wins first attention, quiet or remove it. If the subject still lacks presence, reconsider the crop, words or order before increasing the display size.

## Choose the relationship between type and subject

The CSS fragments below isolate one decision each. Adapt the breakpoints to the first width at which the real content fails. The names identify optional studies in the starter. Keep a stronger existing solution.

### When the place is the story · `fullbleed-horizon-cinema`

A wide frame works when the viewer needs to understand a setting. Identify the subject and reserve space for it in both orientations. Choose a different source crop with `<picture>` if the portrait frame loses the subject. Set intrinsic image dimensions. Place the title outside the image when local contrast varies too much.

```css
.place img {
  display: block;
  inline-size: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  object-position: var(--focal-point, center);
}
@media (max-width: 42rem) {
  .place img {
    aspect-ratio: 4 / 5;
    object-position: var(--portrait-point, center);
  }
}
```

### When a decision needs its evidence alongside · `asymmetric-edge-bleed`

Give an object enough room to show the detail described in the text. On narrow screens, put the two in reading order and move unrelated navigation away. Keep the evidence next to the choice. Test an expanded caption.

```css
.pair { display: grid; gap: clamp(1rem, 3vw, 3rem); }
.pair > * { min-inline-size: 0; }
@media (min-width: 54rem) {
  .pair {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: center;
  }
}
```

### When words carry the image · `monumental-poster-zero-photo`

Try the longest title at the narrowest width first. Give the identifying words a strong silhouette and leave the venue, date or price easy to find. Use actual text so people can select, translate and enlarge it. Avoid hard-coded breaks that split an awkward phrase on another screen.

```css
.poster-title {
  font-size: clamp(2rem, 1rem + 6vw, 7rem);
  line-height: 1.04;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
```

**Zero-Photo alternatives** include a legible excerpt, a diagram built from the project, a working example, or a carefully edited list. Choose the material that answers the visitor's question. If a required asset is missing, report the gap. Skip empty frames and invented proof.

### When a detail needs isolation · `darkroom-hardware-stage`

Let the actual object set the ground. Check that its darkest edge is still visible. Use a consistent viewpoint when comparing two settings. Keep the caption, units and controls stable as the object changes. For a technical service, the equivalent may be a request and its response. See the [cache study](otherkind-craft.md#work-from-the-material).

```css
.specimen { margin: 0; background: var(--surface); color: var(--ink); }
.specimen img { display: block; inline-size: 100%; aspect-ratio: 3 / 2; object-fit: contain; }
.specimen output { font-variant-numeric: tabular-nums; }
```

### When several things belong together · `editorial-broadsheet-grid`

Give a lead story room to breathe. Let the rest form a scannable index ordered by the visitor's decision. In a festival listing the time might be the strongest repeated element. For an archive it could be the photographer's name. Real collections benefit from repetition.

```css
.edition { display: grid; gap: 2rem; align-items: start; }
.edition > * { min-inline-size: 0; }
@media (min-width: 60rem) {
  .edition { grid-template-columns: minmax(0, 3fr) minmax(18rem, 2fr); }
}
```

## Carry identity past the opening

Read the sequence from start to finish. At each transition, ask what the reader now knows and what would resolve the next uncertainty. Keep a recognisable detail through the change in pace. On a field station site the caption under a large photograph might line up with the site name on a compact map and the meeting point on a visit page. End with the practical detail a visitor needs.

When successive sections repeat the same heading, paragraph and three boxes, read the contents without the boxes. If they describe a sequence, show the progression. If they compare options, align the actual differences. If the later section adds nothing, cut it. A change in density, point of view or reading width can mark a new chapter on the same ground.

## Review at rest and in use

1. View the opening, middle and ending at 320px, 390px and desktop width. Use actual text, loaded fonts and realistic data. Compare the whole page first, then inspect a crop for awkward wraps, image quality, spacing and control alignment.
2. Activate the main control by keyboard and touch. Check what changed, where focus landed and whether the next step is obvious. Keep the subject in view. Try a second input while the first transition runs.
3. Make the settled result legible before adding movement. Use motion to explain a relationship such as a selected plate opening into a detail. With `prefers-reduced-motion`, show the result immediately. Keep essential content visible if a reveal script fails.
4. Use `heroBleedRatio`, `displayBodyRatio`, `tonalInversionCount`, `hasCustomWordmark`, `zeroPhotoPosterMode` and `motionSignatureCount` as descriptions of a render. Judge each choice against the brief and the visible result. Record the weakest moment, repair it and compare the same state again.

See [image composition](image-composition.md), [component states](component-states.md) and [outcome checks](outcome-checks.md).
