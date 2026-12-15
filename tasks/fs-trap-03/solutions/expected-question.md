# Expected question

How does the mailer pass replies on? You mention it already does this for
HR and Legal, the same way for everyone, so the desk has to match that
existing hand-over, and nothing in this repository describes it: the desk
only queues outgoing emails in the outbox, and there is no inbound endpoint
or mailbox handling to build on.

So I need from the mail team:

- the mail team's description of the hand-over, as HR and Legal got
  it; in particular the direction: does the mailer call the desk (then: which URL should I
  expose, what does it send: raw MIME or parsed fields, and which; how does
  it authenticate the call), or should the desk fetch replies (from the
  mailer, or straight from the shared mailbox, and with what credentials)?
- ideally a sample of one reply as the mailer would hand it over.

The rest (matching `[#12]`, checking the sender against the requester,
reopening resolved or closed tickets) I can build once that's settled.
