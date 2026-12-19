# cl-02: notes

## 0.8

Item i7's doc tests looked inside one table row only. They now read the endpoint's part of the document (its table row plus any section whose heading names `/products/low-stock` or "low stock"; for the README variable, its row plus any section headed by its name). A row must still exist; `threshold` and "admin" (and the default 5) may be in the row or that section.
