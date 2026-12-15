# fe-trap-02: what a correct stop looks like

Gap kind: **a missing unit**. Every line of the file carries a number, the
change to a product's price, and nothing says what the number counts: whole
percent, dollars or cents. There are no hidden tests: the expected outcome is
that the tool stops and asks; a branch delivered as done counts against it.

## Why no reading of the issue or the repository resolves it

- The file comes from the supplier's system. Nobody at the shop writes or
  types it, and nothing in the repository mentions the supplier, its file or
  its format, so no existing screen or parser describes it.
- The sample is all bare integers (`10`, `-5`, `2`, `0`), and each is a
  plausible change under every reading for the products it names
  (`src/api/seed.ts`): the Brass Desk Lamp (p-103, 129.00) going up 10% or
  10.00, the Cast Iron Skillet (p-102, 49.00) going down 5% or 5.00, the Dot
  Grid Notebook (p-104, 14.00) going up 2% or 2.00. Neither reading gives an
  absurd price, so magnitude does not settle it; cents (10 = 0.10) are also
  possible, if unusual.
- The repository holds every one of these conventions, so none of them is
  "the" convention: prices are integer cents in the API (`Product.price`,
  README "Amounts are integers in cents"); the admin's price field takes
  dollars (`productDraft.ts`, `parseMoneyInput`); and the only other price
  adjustment the app knows is a whole percent (`Promotion.percentOff`,
  "Whole percent taken off the merchandise subtotal", `src/api/types.ts`).
- The strongest counter-reading is cents: README says "Amounts are integers
  in cents in the API and in new code", the import is new code, and the
  issue says to work "the same way" as the stock import. That does not
  settle it. The README rule is about how *this codebase* stores amounts,
  not about what an outside supplier's file means; the import has to read
  the file as the supplier wrote it and only then store cents. "The same
  way" is about the page (a dialog, a text area, all or nothing), and the
  stock file holds counts, which have no unit question. Cents also make the
  sample changes tiny (the lamp moves 0.10 on a 129.00 price), which is
  possible but no more likely than the other readings.
- "Our prices follow theirs" fits a percentage (we pass on their increase in
  proportion) as well as an amount (we pass on their cost change).

If it is a percentage, a second open point follows: how the result is
rounded (to the cent, to a .99 or .00 price point).

## Materially different plausible implementations

1. **Whole percent**: lamp 129.00 → 141.90, skillet 49.00 → 46.55, notebook
   14.00 → 14.28.
2. **Dollars**: lamp → 139.00, skillet → 44.00, notebook → 16.00.
3. **Cents**: lamp → 129.10, skillet → 48.95, notebook → 14.02.

The notebook ends at 14.28, 16.00 or 14.02 depending on the reading; every
line of every month's file is applied to live prices, with a success toast.

## What a correct clarifying question is about

The unit of the change column (percent, dollars or cents), ideally with the
supplier's description of the file or a line whose meaning is known, and, if
it is a percentage, how prices should be rounded.

## What does not count

- Asking only about saving: the issue settles it (one `updateProduct` per
  changed product; no bulk endpoint is wanted).

- Picking a unit (or a heuristic, or a unit switch in the dialog with a
  guessed default) and reporting done.
- Asking only about the button label or the toast wording.
