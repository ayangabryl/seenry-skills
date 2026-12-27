# Pricing and checkout (`pricing`)

The page that says what somebody will pay, for what, and what happens afterwards.

## 1. Start with the decision

Which plan is right at my size, and what will it really cost? Answer with the visitor's own number. Use [the outcome test](../ux-science.md#test-the-decision-before-styling) to define success.

Then choose [the moment](../moments.md): seats or volume somebody can drag, totals that follow the hand, and the plan that fits taking the one inverted card. [A small working example](../../assets/examples/pricing.html).

## 2. What finished pages share

| Look at | In finished pages | In first drafts |
| --- | --- | --- |
| **Fit** | One plan stands out because of what the visitor entered, or one sentence says who it is for | A `Most popular` ribbon and a taller middle card |
| **Price** | A large figure, a small unit, the yearly total in words | "$29/mo*" and a footnote |
| **Difference** | The three to five things that change, as values: `4 rooms`, `90 days` | A wall of green ticks, mostly the same |
| **Limits** | What happens at the limit, with a number | "Unlimited*" |
| **Action** | One strong button, the others quiet, all on one line | Three strong buttons at three heights |
| **Interval** | Both totals visible, the saving in money, nothing jumps | A "Save 20%" badge |
| **Afterwards** | Tax, refunds, leaving and taking data along, in plain sentences | Ten folded questions nobody asked |
| **Paying** | What is being bought stays in view and the total never changes in silence | A lone form on an empty page |

## 3. Choose the shape

| Shape | Use it for | How |
| --- | --- | --- |
| **Two to four plans side by side** | Plans that differ by amount | Names, prices, values and buttons share the same lines across |
| **One price and a slider** | Seats, usage, volume | The calculator is the page, with the unit price and the total |
| **Comparison table** | Buyers with a long list | Plan names stay on top, rows in groups, values instead of ticks |
| **One offer** | A course, ticket or membership | The price beside what is included and the terms |
| **Checkout** | Paying | One column of fields, the order beside it or above it on phones, wallets first |

## 4. Floors

- Figures use equal-width digits, so nothing shifts while they change.
- Labels stay visible. An error sits beside its field and typed values survive it. The final total, tax included, appears before the last button.
- On a phone each plan is one readable block and the choice of interval or size comes first.
- Never invent scarcity, a timer or a customer. Never print a monthly price that only exists on a long contract.
- Check the [habits to avoid](../bans.md), above all `TIER3_SAAS_PRICING_CLONE`.

## 5. Real pages to open

Open first: Vercel, cut `--y 0`, and Linear `s809820c8`. Pass that `section` to `get_screenshot`, because a whole page arrives as a thin strip. [How to cut any other part](index.md).

- **Clear plans:** Linear `page:dfe0b0ffd2d24bc0b2c46cf91e4f2c16` · Mobbin `page:ed7391db1f844735b1ef2131e3e1cb65` · Vercel `page:7b276a772730449eb2d0e9c608782775` · Supabase `page:5cc1b2d25ebb439a8c298e2376cca564`
- **Usage and calculators:** Stripe `page:f6372a6a3b824ced859b18c1c8db857d` · Clerk `page:a859d9b766df48048f0434408c561859` · Resend `page:79eb63e467e0431780045f16c642e778` · Framer `page:c0bb75d889f4429fa283b2f45aee8254`
- **With a voice:** PostHog `page:83f8b57c769d4e19878c6a9f08f16b74` · Superhuman `page:362065951b674a4cbfc9839119001895`
- **Checkout:** Lemon Squeezy `page:8ce555877b4b433d97ddfb243df7c2c4` · Checkout.com `page:13867408669c4a93b8e45228de5b5ac6` · Cal.com `design:42d805f0568b8546e06ec51da5b18f7a`
- **Check:** `node scripts/audit_page.mjs <file>`, then `node scripts/measure.mjs <url> --archetype pricing --probe`
