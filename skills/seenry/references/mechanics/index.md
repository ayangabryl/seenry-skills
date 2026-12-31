# Playbooks by kind of page

Read one, the one that matches the job. `start.mjs` names it. Each says what finished pages of that kind share, which shape fits which work, the floors, and real screens to open.

| Kind | Playbook | Open first | Then |
| --- | --- | --- | --- |
| **`dashboard`** | [Dashboards, tools and workspaces](dashboard.md) | [Linear](https://linear.app), dark `page:51936621b48340b3af54ddd41d9496c7` `sb9a836d2` | [Midday](https://midday.ai), light `page:4758c441259e4b2d86e7d49174c766bf` `s6ecc00cd` |
| **`crm`** | [People and accounts](crm.md) | [Attio](https://attio.com), light `page:f73e4f74639e472a8eb81c1757d74891` cut `--y 6650` | Linear board, dark `page:51936621b48340b3af54ddd41d9496c7` `sf1a7f6a0` |
| **`landing`** | [Product and service pages](landing.md) | [Granola](https://www.granola.ai) `page:163318f1eaf84d0a8218e1ddd3d4e9ca` `s3fa05ed3` | [Stripe](https://stripe.com) `page:edbb225b221e486abb324e54280b4933` `sd28e9cb9` |
| **`marketing`** | [Campaigns and launches](marketing.md) | [Bang & Olufsen](https://www.bang-olufsen.com) `page:cd130d3ce79141bdac3cbb3db10e0e90` `s2d0a808e` | [The New Company](https://thenewcompany.com) `page:e7f553e76b144454b8566600772ed945` `s46d4c4f9` |
| **`pricing`** | [Pricing and checkout](pricing-checkout.md) | [Vercel](https://vercel.com/pricing), light `page:7b276a772730449eb2d0e9c608782775` cut `--y 0` | [Linear](https://linear.app/pricing), dark `page:dfe0b0ffd2d24bc0b2c46cf91e4f2c16` `s809820c8` |
| **`ecommerce`** | [Shops and product pages](ecommerce.md) | [Polestar](https://www.polestar.com) `page:34ce9b0b5a67417395a6c016866dd3a5` `s3d0a84ec` | [DAIKUHARA](https://daikuhara.jp) `page:97012fcd5ced4f66b8877e8da84ca0da` `Hero` |
| **`studio`** | [Studios, portfolios, magazines, exhibitions and archives](studio-editorial.md) | [RXK Studio](https://rxkstudio.com) `page:20aff10239e144e5a99bf985431b409e` `sbba2192a` | [Metalab](https://www.metalab.com) `page:a3ccfe1cf04347b399b596abda70494d` `Hero` |
| **`docs`** | [Documentation and developer tools](docs-devtools.md) | [Mintlify](https://mintlify.com), light `page:d0bbbcd9fcca406fae109003564e1e6d` `s9fda6451` | [Resend](https://resend.com), dark `page:0108e1dd4a3e456baa3e802c31135ac1` `s6db8cff9` |
| **`mobile-app`** | [Phone apps](mobile-app.md) | Amie `design:06f71ddbca094296de02253bb17662a4` screen 11 | Copilot `design:633696e9412f692fa40f7297e1c05881` screen 130 |
| **`vsl`** | [Video sales page](vsl-funnel.md) | Screen Studio `page:5692c8e100ea4c8a9d5e618783c28125` `sd23060a0` | MasterClass `design:91961a2fcc8b40c8a95265f9e54f1e4a` |

Compare finish with these: letter spacing, row height, how the edges, icons and small labels are drawn. They are other people's products, so take no layout, colour or words from them. The two phone apps show structure only. Their screens are a few years old, so judge finish on the web products.

**Open the part, not the page.** Without Seenry, open the site itself and look at the same part. With it, `get_screenshot` with that `section` gives a picture you can read. A whole page arrives as a strip a few hundred pixels wide. For any other part, save the picture's link and cut it: `node scripts/crop.mjs "<link>" .seenry/refs/attio.png --y 6650`.

A page can need two. A site that shows a working product takes `landing` for the page and `dashboard` for what is in the frame.

## Then

1. Take the ordinary parts from [the base](../base.md), or from the project when it has its own.
2. Choose the [moment](../moments.md).
3. Look up real examples of the task with `design_direction` and open the part that shows it. Keep fewer when coverage is thin. Take a decision from them, never the page.
4. Run the [local checks](../outcome-checks.md).

[Dials and verbs](../dials-and-verbs.md) and [studio lineages](../studio-lineages.md) are optional, for exploring a clearly different direction or steering a change with one word.
