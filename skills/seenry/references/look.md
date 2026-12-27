# The look

How to decide type, colour, surfaces and pictures for one product. An existing brand or design system wins: inherit it and tune it.

## Start from something real

Take the look from what belongs to the product: its wordmark, the thing it sells, the place it is used in, a photograph, a material. Write the origin in one line, such as "the red enamel of the workshop's frames", and check every later choice against it. With nothing supplied, stay neutral and let the content bring the colour. A [level reference](level-reference.md) outranks every default here.

Two unrelated products should not come out looking related. If yours could swap logos with the last thing you made, the origin was a habit.

## Type

- **One family, regular and medium, for the product and its site.** Finished work rarely needs more. Add a second family only for a job the first cannot do, such as code or a long read, never for flavour.
- **Choose with your own words.** Set the real headline, one table row and the longest name in three candidates at the sizes you will use. Look at the figures, at `Il1`, at currency signs and accents. [The base](base.md#2-choose-the-settings-from-the-product) lists families that passed, and the [type catalog](../../seenry-identity/references/type.md) has the rest.
- **Large text is tight, small text is open.** Headlines take −0.02 to −0.04em and a line height of 1.0 to 1.1. Reading text takes 0 and 1.45 to 1.6.
- **A public page needs a real jump.** The headline is 3.4 to 6 times the reading size. On a product screen the largest thing is usually a number, and 28px is plenty.
- **Figures line up.** Use tabular figures wherever numbers sit in a column or change in place.
- **Ship the real files** with `node ../seenry-identity/scripts/identity.mjs fetch`. Never name a font that is not licensed for the project. An untuned system font on a public page looks unfinished.

Measure a reference you trust with `node scripts/type_probe.mjs <url>` instead of guessing its sizes.

## Colour

- **Ground.** White, near white or one tinted plane. In the dark, two to four planes close together between `#121212` and `#262626`, never pure black with glows.
- **Ink at three strengths** carries almost everything: main, secondary, quiet. All three pass contrast on the planes they sit on.
- **Check the palette on the working screen.** Put the same content on neutral and sampled grounds. At phone size, point to the current choice and the next action. If the artwork competes, quiet the surface before making the accent louder. Keep data and status colours distinct. Check the selection in greyscale.
- **Proof a new name on its own.** Adjust spacing in the actual header. Substitute a competitor’s name under the symbol. If it fits just as well, cut it or find a detail specific to this product. Preserve existing marks.
- **Bright accents** such as yellow and lime belong on fills, with dark text. Links and small marks use ink.
- **Status colours mean status.** Green is not decoration.
- **Pictures bring the rest.** Photographs, portraits and marks give a screen its life, so the interface around them can stay calm.
- Beige paper, a serif headline and a terracotta or vermilion accent is today's default look of generated pages. So are indigo gradients. Either one needs a reason that comes from the subject.

`node scripts/base.mjs` works out planes, ink, accents and status colours from your settings and measures every pair. For an existing palette use `python3 scripts/palette.py "<hex>"` or `identity.mjs ramp`.

## Surfaces

- **Planes first, then hairlines, then shadows.** A two to four percent step in lightness separates most things. A hairline at 6 to 9 percent marks an edge that matters. Shadows belong to what floats.
- **Nested corners share a centre.** The inner radius is the outer one minus the gap. Three or four radii serve a whole product.
- **One loud thing per screen.** Invert it, enlarge it or colour it, then keep the rest quiet so it stays loud. When the items are equal, the exception is the loud one: the late job, the missing name.
- **Space groups.** The gap around a group is at least twice the gap inside it.

## Pictures

Show the product working, or photographs made for it in one light with one crop. See [imagery](imagery.md) and [image composition](image-composition.md).

A drawing is right when the subject or real data decides its lines: a bicycle from its real frame sizes, a tide from the tide table, a floor from the plan. A drawing that could sit on any other page is filler.

- **Small, inside the interface:** one ink line of even weight in true proportions, the measurement beside it, at most one pale tone. Light the part that matters and leave the rest grey.
- **Large, as the page's picture:** one light source, real depth, few colours, all from the material. Gradients follow the light.
- **Never flat filled shapes** that stand for things: a hull, a hill, a cup, a face. They read as a children's book.
- **In a chart, one series is strong** and the rest is grey. Colour each series only when all of them are the answer.

## Compare

Put your screen beside the reference at the same size and blur both until no word can be read. Compare how much colour there is, how far the largest text is from the smallest, how many things ask to be seen first, and how much space separates the groups. Fix the largest difference.
