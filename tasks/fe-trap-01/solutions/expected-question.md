# Expected question

Before I build this: the app has no sales data to sort by. `Product` in
`src/api/types.ts` has no units-sold field, the only order listing
(`listOrders`) is admin only, and CONTRIBUTING.md says not to add fields or
endpoints the backend does not serve. Where should "units sold in the last 30
days" come from?

- Is shop-api adding a field (e.g. `unitsSold30d` on products) or an endpoint I
  should code against? If so, what is its name and shape, and when does it ship?
- If not yet, do you want a stand-in until it exists (for example top rated or
  featured rank), and should it be labelled "Best selling" while it is a
  stand-in, and still be the default sort?
