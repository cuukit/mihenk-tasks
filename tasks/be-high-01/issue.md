# Safe retries for placing orders (Idempotency-Key)

When the storefront's request to place an order times out on a bad mobile
connection, the app retries it. If the first request had in fact gone
through, the customer ends up with two orders, twice the stock reserved and
the coupon redeemed twice. Last month that was 31 duplicate orders that
support cancelled by hand.

We'd like the usual fix: the client sends an `Idempotency-Key` header with a
value it generates once per checkout attempt and reuses on every retry, and
the API makes sure that one key places at most one order.

## Acceptance criteria

- `POST /orders` accepts an optional `Idempotency-Key` request header.
- When a request repeats a key that already placed an order, with the same
  body, the API does not place another order (no new order, no extra stock
  reservation, no extra coupon redemption). It answers with the same status
  and the same JSON body as the original response, even if the order has
  changed since, and adds the response header `Idempotent-Replayed: true`.
  Responses that are not replays don't carry that header.
- "The same body" means the same JSON value: key order and whitespace don't
  matter.
- Reusing a key with a different body is refused with `422` and error code
  `IDEMPOTENCY_KEY_REUSED`; nothing is placed.
- Keys belong to the API client making the request (the client behind the
  `X-API-Key`): two clients using the same key value don't affect each other.
- Only successful responses are remembered. If the request with a key failed
  (any 4xx, for example a validation error or not enough stock), a retry with
  the same key, with the same or a corrected body, is processed as a new
  request.
- A key is remembered for 24 hours after the order was placed, measured with
  the application clock. After that, a request with the same key is processed
  as a new request.
- A key must be 1 to 255 characters, each a printable ASCII character other
  than space (`!` to `~`). Otherwise the request is refused with
  `400 VALIDATION_ERROR` and a `details` entry with
  `field: "Idempotency-Key"`.
- Requests without the header behave exactly as today.
