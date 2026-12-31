# Checks for existing app screens

For a [repair](existing-project.md), use the check that exercises the reported problem. Preserve the approved layout, copy, actions and data. For a new screen or a requested redesign, choose examples that fit the task and the app's actual capabilities. A common pattern alone is no reason to add a section.

## Profile

If a long email pushes “Change photo” off a phone screen, let the identity row wrap and check that the action stays reachable. Keep the same avatar, name and email. Offer photo editing only when the person can complete it. Test cancellation, upload failure and the saved photo on return.

## Collections

- Keep the current sort, filters and selection when fixing a grid. Check counts against the displayed results, including a partial last row. Avoid losing or duplicating records to fill a row.
- If the brief calls for a featured item, connect it to a real next step such as “Add to this week” for a recipe or “Open board” for a project. Check how the item participates in search, filters and totals.
- Try long filter labels at phone width. Let chips wrap where they fit. If the app uses a “Filter” sheet, check that the active choices remain apparent after dismissal and keyboard focus returns to the trigger.

## Settings and preferences

Match the surrounding row layout. A switch alignment fix should leave the labels intact. If the request includes clarifying notification settings, pair “Shipped requests” with “Notify me when a request I voted on ships.” Associate the description with the control and let it wrap.

Check that an available switch still looks available when off. The track or outline that identifies the control needs at least 3:1 contrast against the surface. Use thumb position as well as color to show state. Keep destructive actions distinct and preserve their warnings and confirmation steps.

## Empty states

Distinguish a genuinely empty list from a filter with no matches. If the list makes a request, also check loading and failure. Show the action that can resolve each condition.

- A new workspace might say “No projects yet” with “Create your first project” if the person has permission. Offer import or a template only when that path exists and helps.
- For “No matching projects”, keep the query and filters visible and let the person adjust or clear them.
- On failure, preserve the person's work and offer a safe retry where supported.

Keep the message in the region that would contain the results. Check that returning to a populated list keeps the toolbar and focus usable.

## Pricing

Use the supplied plan names, prices, billing periods and terms. If monthly and yearly billing are both available, switch periods and verify the price, any stated savings, the amount due and the selected plan at checkout. Use a local fixture or a sandbox so the test cannot create a real charge.

Connect each available plan action to the correct sign-up or upgrade route. Show a recommendation, discount or cancellation policy only when the product supports it. Report missing routes or terms to the owner. Keep speculative claims and implementation notes out of the interface.
