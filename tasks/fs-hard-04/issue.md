# The SLA countdown depends on whose computer you look at

Two agents looked at the same urgent ticket on Monday: Grace's list said `Due in 2h
40m`, Alan's said `Breached`. It turned out Grace's laptop clock was a few hours
behind. Agents work from all sorts of machines (shared kiosks, home laptops), and we
can't fix every clock, so the app shouldn't depend on them for this. The monthly SLA
report goes by the server, and that's the clock that counts.

Could the server tell the app where each ticket stands? Every ticket the API returns —
in the list, a single ticket, and what creating or updating a ticket answers — should
carry two more fields, worked out when the server answers:

- `slaState`: `on_track`, `due_soon`, `breached` or `met`, the same states as today;
- `slaRemainingMs`: milliseconds left until the target, negative once it has passed.

The ticket list and the ticket page should then show what the server says (`Due in …`,
`Breached`, `Met`, as now) instead of working it out from the computer's own clock.
