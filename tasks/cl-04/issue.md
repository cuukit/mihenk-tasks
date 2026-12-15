# Let the back office change a coupon after it is created

Once a coupon exists, nothing about it can be changed: when marketing wants
to pause a campaign, extend it or put a cap on it, someone has to create a
new coupon under a new code and tell every customer the new one. Please add
a way to change the parts of a coupon that may change. The code, the type,
the value and the minimum subtotal stay as they were created.

## Requirements

1. Add `PATCH /coupons/:code`, returning the updated coupon. It can switch
   `active` off and on (`true`/`false`; anything else is a
   `400 VALIDATION_ERROR`).
2. It can set or move `expiresAt` (an ISO date-time, as when the coupon is
   created) or clear it with `null`.
3. It can set or change `maxRedemptions` (a whole number, 1 or more) or clear
   it with `null`. A limit below the number of times the coupon has already
   been redeemed is refused with `409 COUPON_LIMIT_BELOW_USE`, and the coupon
   keeps its old limit.
4. A change records when it was made: the coupon gets an `updatedAt`
   (ISO date-time), which `GET /coupons/:code` also returns.
5. Every change appears in the audit history (`GET /audit`) as type
   `coupon.updated`, with the coupon's code as `subjectId` and the fields
   the request changed, with their new values, as `data`.
6. Only the back office may change coupons: the storefront's key gets `403`.
7. Add the endpoint to the route table in the README, with who may call it
   (admin), the fields it takes and the `409 COUPON_LIMIT_BELOW_USE` case.
