# Sort the ticket list by priority

At the start of a shift we want to work from the most urgent tickets down. Today the
list can be sorted by age, last update or SLA target, but not by priority, so people
filter by "Urgent", then by "High", and so on, and lose track of what they've seen.

Please add a sort order to the "Sort by" control called `Priority, most urgent first`:
urgent tickets first, then high, normal and low, and within the same priority the
oldest ticket first. It should work like the other sort orders do: over the whole list
(page 2 carries on where page 1 stopped), together with the filters, starting again
from page 1 when you pick it, and as `sort=priority` in the API for the people who
script against it. The CSV export of the list should come out in the same order too —
the shift leads print it.
