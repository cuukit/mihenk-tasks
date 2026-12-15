# Order responses leak the payment reference and the risk score

The storefront team noticed that the order JSON we send to the browser
contains `paymentRef` (the payment provider's charge reference, which our
contract with the provider says must never reach a browser), `riskScore` (our
fraud signal: telling a fraudster their score is the last thing we want) and
`internalNote` (the back office's notes about the customer, sometimes not
very flattering).

They're there because we return the stored order more or less as it is, so
anything anyone stores on an order goes out.

## What we want

An order response contains the fields documented in the Orders table of
`docs/api.md` and nothing else, on every endpoint that returns orders
(single orders, lists, and the responses of placing, paying, cancelling,
shipping, delivering and noting an order), for every API key, the admin's
included: the back office reads those internal values elsewhere.

The documented fields keep coming back exactly as now, item lines included.
And a field someone adds to the stored order later should not reach clients
until it is documented.
