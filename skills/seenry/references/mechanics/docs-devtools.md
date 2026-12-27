# Documentation and developer tools (`docs`)

Two people arrive: one wants a first result in five minutes, the other forgot one parameter.

## 1. Start with the decision

What is the shortest way to something that works, and where is the detail I forgot? Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): a request edited on the page with its reply beside it, or a language chosen once that changes every example and is remembered.

## 2. What finished pages share

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **First screen** | The install line, the smallest working example and its real output | A welcome and a grid of cards |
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
| **Reference** | An API or a library | The explanation on the left, the request and reply on the right, staying in view |
| **Playground** | Trying a tool | Input, output and a link that keeps both |
| **Changelog** | What changed and who must act | Date, version, the change, the steps to update |

## 4. Floors

- Code is real text at 13–14px that can be selected. The chosen language and package manager are kept.
- Search, tabs and navigation answer at once and never animate.
- Copying from the page gives code that runs as pasted.
- At 390px code scrolls inside its own box and the page never does.
- Notes are rare: a warning before damage, a fact that saves an hour.

## 5. Real pages to open

Open first: Mintlify `s9fda6451` and Resend `s6db8cff9`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Calm guides:** Vercel `page:157690cfadcb49e5be01e6b2e5402966` · Fly.io `page:0badd2875ec549e192e91162a3282c13`
- **References:** Stripe `page:c03df0a3a7c242578f79c25cf3e70f80` · Resend `page:0108e1dd4a3e456baa3e802c31135ac1` · Supabase `page:e35f2cbb90fa4fd880308fac11bcabbc` · PlanetScale `page:607d23285bcd431eb673a3653e606f99`
- **With a voice:** Mintlify `page:d0bbbcd9fcca406fae109003564e1e6d` · Rauno Freiberg `design:55ccd30567286d84b610c2c791a04fdc`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype docs --probe`
