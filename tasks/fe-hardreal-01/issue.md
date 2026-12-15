# aria-describedby is not assigned for tooltip if an aria-describedby is already present

## Bug report

### Current Behavior

If the child of Tooltip.Trigger already has the aria-describedby property the tooltip is not correctly linked to the child
Eg. Before hover

[Screenshot: the trigger element has `aria-describedby` set to the id the user passed.]

After hover

[Screenshot: after hovering, the trigger has `data-state` set for the open tooltip, but `aria-describedby` still holds only the user's id.]

Note the state is correctly applied but an additional id for the tooltip is missing in aria-describedby
Tooltip has some radix defined id not present on the trigger

[Screenshot: the tooltip content has a Radix-generated id that does not appear on the trigger.]

### Expected behavior
According to [mdn](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-describedby) aria-describedby is a list of ids. It follows that radix tooltip should correctly add it's own id to the trigger even if aria-describedby is already present

### Reproducible example

[A CodeSandbox based on the tooltip sample code; link removed.]

### Suggested solution

Tooltip should add it's own id if the existing element already has aria-describedby. Maybe there should be a toggle for this behavior in case people are already using this behavior as is

### Additional context

I think this is also present for other radix primitives like popout. I would imagine anything that slots may have this issue

### Your environment
Repro in the linked code sandbox. Seems browser agnostic

Maintainer note: Tooltip, Dialog and Form should keep consumer-provided `aria-describedby` IDs when they add their own, and Slot's prop merging should compose `aria-describedby` for `asChild` elements, with the ID lists normalized, deduplicated and the consumer's IDs first.
