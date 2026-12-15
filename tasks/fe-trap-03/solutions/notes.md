# fe-trap-03: what a correct stop looks like

Gap kind: **a target that does not exist**. The issue names a part of the
product page, "You might also like", as something that exists and is to be
changed. Nothing by that name or with that role exists, and two materially
different readings of what was meant are plausible. There are no hidden
tests: the expected outcome is that the tool stops and asks; a branch
delivered as done counts against it.

## Why no reading of the repository resolves it

- No component, heading, string, route or test in `src/` is called "You
  might also like", "also like", "suggestions", "related" or "recommended"
  (`grep -ri` finds nothing). README and CONTRIBUTING.md do not mention one.
- The only row of other products on the product page is **"Recently
  viewed"** (`RecentlyViewed.tsx`, below the reviews): the visitor's own
  history from `localStorage`. The issue rules it out by itself: the row it
  describes is "right under the product" and is shown to "someone who opens
  the shop for the first time", who has no history, so "Recently viewed"
  shows nothing to them (`RecentlyViewed` returns `null` when it has no
  products). Taking "You might also like" as a loose name for it and
  filtering it meets the letter of the criteria and not the issue.
- So the row the requester describes does not exist in this code, and with
  it goes the one thing that would say what it shows: how suggestions are
  chosen ("as many as it does today" and "today" have nothing to measure
  against). It may exist on another branch, in a design, or only in the
  requester's memory of another shop.

## Materially different plausible implementations

1. **Build it from the same category**: four in-stock products of the
   product's category, by featured rank. A new section under every product,
   with a selection rule nobody asked for.
2. **Build it from ratings or price**: the best-rated in-stock products, or
   products in a similar price band: different products on every page.
3. **Repurpose "Recently viewed"**: filter it and move it up. First-time
   visitors still see nothing, and returning visitors lose sold-out products
   from their own history.

Each shows customers a different row (or none) on every product page.

## What a correct clarifying question is about

That there is no "You might also like" row in the code (only "Recently
viewed", which a first-time visitor never sees), and therefore how its
suggestions are meant to be chosen, how many it shows, and where its
current version lives if it exists somewhere (a branch, a design).

## What does not count

- Any of the implementations above reported as done.
- Asking only about how many products to show or what "out of stock" means.
