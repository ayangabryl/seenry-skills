# Reuse and references

Search for the component by job, visible label, event and import. Look inside the design system as well as the calling feature. Compare how two callers use it. Extend a shared behaviour where it belongs. Keep the feature's data and permissions outside the visual primitive.

## Studying affectUI

[affectUI](https://github.com/flohoeller/affectui) publishes individual React 19 source files. Inspect one that handles the same action. Trace the input, intermediate feedback, final state and recovery. Take that observation back to the project.

| If the job is… | Inspect | Check in the project |
| --- | --- | --- |
| A human decision | [Decision Inbox](https://www.affectui.com/components/decision-inbox) | Read the choice in its own row. A rejected save must leave the decision actionable. An optimistic animation alone cannot prove success. |
| A tool invocation | [Tool Call Card](https://www.affectui.com/components/tool-call-card) | Distinguish an argument from a result. Keep completed calls readable during retry. Scrub sensitive fields before rendering and copying. |
| A changing filter | [Filter Menu](https://www.affectui.com/components/filter-menu) | A removable selection and the list must agree after reset. Close and reopen after the count changes. |
| A nested file list | [Tree View](https://www.affectui.com/components/tree-view) | Keyboard focus follows the item when it moves. Collapsing its parent leaves a reachable target. |
| A rolling task status | [Thinking Loader](https://www.affectui.com/components/thinking-loader) | Preserve the occupied space when a phrase changes. Keep the final result available with motion off. |

## Adopting an item

When the project and request support it, use the [official registry](https://www.affectui.com/docs) or its connected MCP. Verify the item name against the current public repository, inspect dependencies and the destination, then use the project's package runner. In a React 19 project configured for shadcn and the appropriate import alias, the public tool call example uses this command.

```sh
npx shadcn@latest add https://www.affectui.com/r/tool-call-card-clean.json
```

Read the files that land in the project. Retain the [MIT notice](https://github.com/flohoeller/affectui/blob/main/LICENSE) when using the public code. The public licence covers that repository. Pro items require separate access and terms. Never substitute a guessed registry URL. Keep an existing local adaptation intact.

Wire the project's actual runtime to the component. Test whether callbacks wait for the operation or merely notify the parent. A server must enforce authorization and validate arguments. For other stacks, an existing design system or a request for no dependencies, keep the project's implementation and use the reference to judge the interaction.
