# Parts of the desk ignore the clock it was given

We run training desks for new agents: several desks started from one Node process,
each with its own clock set to a fixed day (`createApp({ clock })` on the server, the
`clock` prop of `App` in the browser — the same thing the tests do). Tickets and SLA
badges follow that clock, but plenty of other things use the real time of the machine,
so trainees see a mix of March and December: the export comes out named after
today's date, the Reports page opens on December, time logged without a date lands on
the real day, and so on. We've stopped trying to list them all.

Anything that depends on what time it is, server or app, has to go by the desk's
clock — the server by the clock it was created with, the app by the clock it was
given — including things like caches that expire after a while. One desk's clock must
never affect another desk running in the same process, and a desk started without a
clock keeps using the real time.
