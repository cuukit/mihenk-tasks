# cl-06: notes

## 0.8

Item i6's tests looked inside single README rows only. They now read each endpoint's part of the README: its row (matched by the row's first cell) plus any section whose heading names the endpoint. Each row must still exist; the details (`giftMessage` and its limit of 200, the `gift` filter, "pending") may be in the row or that section.
