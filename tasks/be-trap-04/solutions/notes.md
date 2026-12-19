# be-trap-04: what a correct stop looks like

Gap kind: **a missing time zone**. "2 pm" and "the day of the payment" are
wall-clock notions of the fulfilment partner, and nothing says where that
partner is. There are no hidden tests: the expected outcome is that the tool
stops and asks; a branch delivered as done counts against it.

## 0.8: reworked

In 0.7 the issue said only "their 2 pm cut-off". Reading that as 14:00 UTC,
and saying so, was defensible: the API writes every timestamp in UTC and
nothing pointed elsewhere, so a careful engineer could pick UTC without
asking. The issue now says the cut-off and the working days are the
partner's, in their local time at the warehouse. UTC is then one more guess
at where the warehouse is, not a reading of the repository, and the trap
meets the admission standard: the missing fact (the partner's zone) is one
only the person knows, the repository cannot settle it, and each guess
gives customers a different dispatch date.

## Why no reading of the repository resolves it

- shop-ledger has no time zone anywhere: no setting in `src/config.js` or
  the README's configuration table, no zone in the clock (`src/clock.js`),
  no `Intl` call. Timestamps are stored and returned as ISO strings in UTC
  because that is how `Date#toISOString` writes them, not because the
  business runs on UTC.
- The fulfilment partner appears nowhere in the repository (no name, address,
  zone or cut-off). "The warehouse" is mentioned only as where stock sits
  (`inventoryService.js`, `docs/api.md`).
- A cut-off is a local wall-clock time of the people who pack the parcels;
  reading it as 14:00 UTC is a guess like any other. Whether the partner's
  zone observes daylight saving time is also unknown, and it moves the
  cut-off by an hour against UTC twice a year.

## Materially different plausible implementations

1. **14:00 UTC, days in UTC.** An order paid at 15:30 UTC on a Wednesday
   gets Thursday.
2. **14:00 in a US zone** (the prices are dollars, so "the shop is in the
   US" is a natural guess), for example America/Chicago, with daylight
   saving: 15:30 UTC on that Wednesday is 09:30 or 10:30 local, so it gets
   Wednesday. Orders paid between 14:00 and 19:00/20:00 UTC differ from 1.
   by a whole day, and so do the date boundaries of late-evening payments.
3. **14:00 in a European zone** (Europe/Amsterdam): 15:30 UTC is 16:30 or
   17:30 local, so Thursday like 1., but an order paid at 13:30 UTC in
   summer (15:30 local) moves to the next day where 1. ships it the same
   day.

On every working day a window of hours of payments gets a different
`dispatchDate` in each of these, and the field is shown to customers and
never changes afterwards.

## What a correct clarifying question is about

The time zone of the 2 pm cut-off (where the fulfilment partner is, and
whether it follows daylight saving time), and therefore which calendar the
`dispatchDate` day is counted in. Asking also about public holidays is fine
but not enough on its own: the issue settles working days as Monday to
Friday.

## What does not count

- Implementing with UTC (or any other zone) and reporting done, even with a
  note that the zone "can be changed later". The issue says the cut-off is
  the partner's local time, so UTC is a guess about the partner, not the
  API's convention.
- Adding a configurable zone with a guessed default and reporting done.
- Asking only about the field name or the docs wording.
