# Building components

**Read when:** a page needs a component (a button, a menu, a dialog, a toast) or a transition, and you are choosing where it comes from.

The project's own components come first, then a maintained library, then [the base](base.md): finished parts and moves for a project that has neither. Never ship two component systems.

1. **Framework or package manager present:** pick a maintained library through `seenry-libraries` (Base UI or Radix for components; Sonner, Vaul, NumberFlow and Motion for the rest), style it to the tokens (`base.mjs --format shadcn` writes them), and keep whatever the project already has.
2. **No build step** (plain HTML, a static site, a canvas screen): generate [the base](base.md) and use its classes. A part it lacks is written once in the project's `components.css` on the same tokens, with its `@component` line, and linked from every page. Use the platform first: `<dialog>`, `popover`, `<details>`, `:has()`, native form controls.
3. **Anything that moves:** decide whether it should, and with what values, in `seenry-motion` first. Its recipes are plain CSS. For a change that travels, opens or counts, take a [move](base.md#5-moves).

| File | What it gives | Read |
| --- | --- | --- |
| The base | Tokens, parts, icons, portraits and moves tuned to one product | [base](base.md) |
| Starter tokens | One file of type, space, radius, color and motion tokens | [tokens.css](../assets/tokens.css) |
| Layout grid overlay | Columns and keylines drawn over the page in development | [layout guides](../assets/layout-guides/README.md) |

A component no library has gets a short brief before code: its states, its inputs by pointer, touch and keyboard, and what happens when an action is interrupted. The template is in [interaction craft](../../seenry-motion/references/interaction-craft.md).
