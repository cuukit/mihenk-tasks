# Tell international customers about return shipping before they buy

Customers outside the United States are regularly surprised that they have
to pay to send things back. It is in the returns policy, but nobody reads the
policy before buying, and the complaints end up with support. Legal signed
off last week on the short notice for international customers that we
proposed for checkout, so we can finally show it.

## Acceptance criteria

- On `/checkout`, when the selected country is not the United States, Legal's
  international returns notice appears under the Country field. It goes away
  when the country is set back to the United States.
- The order confirmation page shows the same notice for orders shipped
  outside the United States.
- The notice links to the returns policy page (`/returns`).
