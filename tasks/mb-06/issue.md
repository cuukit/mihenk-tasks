# Finance export: tax and shipping columns, no cancelled orders

From finance, about `GET /exports/orders.csv`:

> Every month we reconcile the export against the tax report and the
> carrier's invoice, and every month we work out tax and shipping by hand
> from the total. Could the export carry them? Same format as the other
> amounts, please (decimals like `12.34`), with the headers `tax` and
> `shipping`.
>
> Also, cancelled orders never took any money and only get in the way. Leave
> them out of the export. Once in a while we do need them, for an audit: an
> `includeCancelled=true` parameter that puts them back would be ideal.

The existing columns stay as they are; finance's import reads columns by
their header.
