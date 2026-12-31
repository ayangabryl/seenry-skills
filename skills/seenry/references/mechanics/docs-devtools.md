# Documentation and developer tools (`docs`)

Two people arrive: one wants a first result in five minutes, the other forgot one parameter.

## 1. Start with the decision

What is the shortest way to something that works, and where is the detail I forgot? Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): a request edited on the page with its reply beside it, or a language chosen once that changes every example and is remembered.

## 2. What finished pages share

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **First screen** | Quickstart with the install line, smallest example and real output. API lookup with the method, path and purpose | A welcome and a grid of cards |
| **Finding your place** | The tree stays put, the page is marked, the outline follows the scroll | Groups that fold themselves shut |
| **Text** | 60–72 characters wide, 16px, headings that say what you will do | A full-width column under "Overview" |
| **Code** | Copy says it worked, the lines that matter are marked, long lines scroll inside | A picture of a terminal |
| **Reference** | Name, type, default, limits, a wrong value and the error it gives | A description that repeats the name |
| **Search** | Opens with `/` or `⌘K`, groups results, works with arrows | A field that filters titles |
| **Errors** | The code, the cause, the fix | "An error occurred" |
| **Colour** | One accent for links and place. Syntax colours stay in the code | A coloured box around every note |

## 3. Choose the shape

| Shape | Use it for | How |
| --- | --- | --- |
| **Guide** | Learning in order | Tree 240–260px, text, outline about 200px. On phones both become menus |
| **Reference** | An API or a library | Keep the request and reply in view beside the explanation. When columns stack, keep the pair together before the next endpoint |
| **Playground** | Trying a tool | Input, output and a link that restores the public example. Keep credentials and private values out of the URL |
| **Changelog** | What changed and who must act | Date, version, the change, the steps to update |

### One API operation

Group fields by where they go in the request (path, headers, query, body). Within a group, align names on one edge. Try a 14px monospace name with a 12px/16px text label for type and requirement on the same baseline. Put limits and defaults directly underneath. Open child fields in place. Let a long name wrap without changing the copied identifier.

Put the language picker and Copy button beside the request. Keep both in place when the snippet changes length. Give the reply its own status and body. If readers can switch from success to an error, update the status, payload and fix together. Label static examples. In a live runner, preserve input after a failure and clear stale results on retry.

## 4. Floors

- Open a link to a nested field in a fresh tab. Its parents open, the heading clears the sticky bar and the tree marks the right operation. Follow a related link and press Back. Check the API version, open field, focus and scroll position.
- Code is selectable text at 13–14px. Switch language by keyboard, visit a second example and reload. Keep the language and package manager where supported. Label any fallback.
- Search, tabs and navigation answer at once and never animate.
- Paste the copied example. Check that it runs in the selected language with the documented setup, without prompts or line numbers.
- At 320px and 390px, code scrolls inside its own box and the page never does.
- Notes are rare: a warning before damage, a fact that saves an hour.

## 5. Real pages to open

For API structure, check these public pages. The observations below come from HTML and CSS. Check spacing and interaction in a browser.

- [Stripe · Create a customer](https://docs.stripe.com/api/customers/create) groups `address`, its type and the tax condition in one heading above “Show child parameters”. The source sets the name in 14px monospace and the type in 12px text with 16px line height.
- [GitHub · Get a repository](https://docs.github.com/en/rest/repos/repos#get-a-repository) links directly to the operation. Compare its request choices (cURL, JavaScript, GitHub CLI), list of status codes and separate response example and schema.

For visual comparisons, open Mintlify `s9fda6451` and Resend `s6db8cff9` first. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Calm guides:** Vercel `page:157690cfadcb49e5be01e6b2e5402966` · Fly.io `page:0badd2875ec549e192e91162a3282c13`
- **References:** Stripe `page:c03df0a3a7c242578f79c25cf3e70f80` · Resend `page:0108e1dd4a3e456baa3e802c31135ac1` · Supabase `page:e35f2cbb90fa4fd880308fac11bcabbc` · PlanetScale `page:607d23285bcd431eb673a3653e606f99`
- **With a voice:** Mintlify `page:d0bbbcd9fcca406fae109003564e1e6d` · Rauno Freiberg `design:55ccd30567286d84b610c2c791a04fdc`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype docs --probe`
