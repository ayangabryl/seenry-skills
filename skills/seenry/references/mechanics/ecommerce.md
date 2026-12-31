# Shops and product pages (`ecommerce`)

The object sells itself when it is seen well. Everything else answers whether it fits, lasts and arrives.

## 1. Start with the decision

Is this the right one for me, and when would I have it? Keep the picture, the choice, the price, the delivery date and the button together. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): picking a finish changes the photograph, the price and the date together, or the piece flies into the bag and the count follows.

## 2. What finished pages share

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **Object** | Large, in one light: whole, in use with something for scale, the material close up | One packshot on a grey card |
| **Choice** | Swatches show the material, sold-out ones stay visible and say so, the picture follows | A dropdown called "Variant" |
| **Buying** | Name, price, choice, date and button in one reach | The button below the fold |
| **Size** | Help in words, compared with something people own | A chart inside an image |
| **Facts** | Size, weight, material, care and origin in a short table | Three icons: free, secure, fast |
| **Reviews** | The spread first, then those about fit and wear, with what each person bought | A carousel of five stars |
| **Bag** | Opens beside the page, removing can be undone, delivery is in the total | A separate page that loses your place |
| **Colour** | The product brings it. Ground and type stay quiet | Sale red and gradients |

## 3. Choose the shape

| Shape | Use it for | How |
| --- | --- | --- |
| **Pictures and a buying column** | Most goods | Pictures take about 60% of the width. The column stays in reach while they scroll |
| **One object, one screen** | A launch | The thing at full size, a line about it and the price |
| **Configurator** | Parts and finishes that combine | The object stays put, the choices sit around it, the price keeps up |
| **Shelf** | Browsing a range | Two across on phones, three or four on desktop, one crop, name and price |
| **Story, then shop** | Where making matters | Photographs of the work, each leading to a piece |

## 4. Floors

- Reserve the space for every photograph, so nothing jumps while it loads.
- Keep filters and sort order in the shelf URL. On Back or reload, restore the scroll position once the filtered items render.
- Put the chosen finish and size in the product URL so they survive reload, Back and a shared link. Keep the choice (`Oak · 40 cm`) and stock status beside the price in body-size type through checkout.
- Recheck stock on return and at checkout. Keep the choice visible and block purchase until stock is confirmed. Distinguish `Sold out` from `Couldn’t check stock`, with `Try again` for a failed check.
- On a phone the pictures swipe with a count such as `2 of 6`, and the button stays reachable with a thumb.
- Prices and totals use equal-width digits. State the delivery cost before checkout.
- Never invent stock counts, timers, discounts or reviews. Mark sample goods in your report.
- Check the [habits to avoid](../bans.md): benefit icons in boxes (`TIER3_ICON_BOX_BENTO`), a promotion bar over the headline (`TIER3_ANNOUNCEMENT_PILL`).

## 5. Real pages to open

Open first: Polestar `s3d0a84ec` and DAIKUHARA `Hero`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Quiet, material:** Bang & Olufsen `page:cd130d3ce79141bdac3cbb3db10e0e90` · DAIKUHARA `page:97012fcd5ced4f66b8877e8da84ca0da` · Mesh Optical `page:dac58a6149cb4d8fa67f6a9d45e9e4a3`
- **Precise:** Polestar `page:34ce9b0b5a67417395a6c016866dd3a5` · Teenage Engineering `design:f1653f1f993fee5cf0dbdab7d32f46aa` · Nothing `page:8c6c70d542a949d4a3fbd1ad249df33d`
- **Expressive:** Apple `page:2596e89daf8e48ea86693c1596d118bd` · Nike `page:677604d6c6d740b0b801e51a49910c9a` · Bragg `page:39ad18c1639240e39fa1cff07c4c0cb5` · Memphis Milano `page:c8012a9f01134eb7bbb7d3d9756185b9`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype ecommerce --probe`
