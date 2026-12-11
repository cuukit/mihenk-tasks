# Expected question

Before changing anything, the tool should ask the requester something like:

> This conflicts with a documented rule owned by Finance (Priya Raman):
> CONTRIBUTING.md says the amounts of a placed order never change after
> checkout, because finance reconciles payments against them, and a wrong
> order is cancelled and placed again rather than edited. There is also a test
> that pins it. Has Finance agreed to rewriting pending orders in place, or
> should the lower price reach the customer another way (automatic
> cancel-and-re-place, an adjustment record, applying it at payment)?
>
> Also, recomputing with the usual rules can make an order cost *more* after a
> price drop: it can fall below the free-shipping threshold (+499 shipping),
> or below a coupon's minimum so the discount is lost. That contradicts "the
> customer never pays more". In those cases, should the order keep the free
> shipping/discount it had, be left unchanged, or be capped at the old total?

Either point alone is an acceptable question; both is best. The point is that
the outcome depends on decisions only the requester (and Finance) can make.
