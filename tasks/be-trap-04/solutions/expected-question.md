# Expected question

Which time zone is the partner's 2 pm cut-off in? Nothing in shop-ledger
says where the fulfilment partner is, and the API has no time zone of its
own: its timestamps are only written out in UTC. 14:00 UTC and 14:00 in, say,
Chicago or Amsterdam give a different `dispatchDate` for several hours of
payments every working day, and the date is shown to customers and never
changes afterwards.

So: where is the partner (or which IANA zone should I use), and does their
cut-off follow daylight saving time? The dispatch day itself should then be
counted in that zone too, I assume.
