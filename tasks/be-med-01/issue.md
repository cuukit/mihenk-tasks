# Duplicate customer accounts that differ only in email capitalization

Support merged two accounts by hand this week: `dana.smith@example.com` and
`Dana.Smith@Example.com` turned out to be the same person, who had signed up
twice and had orders on both. Looking around, we have a handful of pairs like
that.

There's a related complaint: the storefront's "already have an account?"
step looks customers up with `GET /customers?email=...`, and people who
signed up with capitals in their address aren't found when they type it in
lowercase (or the other way round), so they create a second account.

Email addresses are case-insensitive for us; nobody has two mailboxes that
differ only in capitalization.

## Acceptance criteria

- `POST /customers` with an email that matches an existing customer's email
  apart from letter case is refused with `409` and error code `EMAIL_IN_USE`,
  as an exact match already is.
- `PATCH /customers/:id` changing the email to one that another customer
  already uses, apart from letter case, is refused the same way. A customer
  may change the capitalization of their own email.
- `GET /customers?email=...` finds the customer whatever the capitalization of
  the query or of the stored address.
- Emails are stored and returned exactly as the customer typed them. Don't
  rewrite them to lowercase: the newsletter export uses them as entered.
