# cl-03: notes

## 0.8

Item i7's test looked for the three fields and "admin" inside the endpoint table's row only. The issue asks for the endpoint in the table "with its fields and who may call it", so a tool that put a short row in the table and the fields in a section right below it, fully documented, failed. The test now reads the endpoint's part of `docs/api.md`: its table row plus any section whose heading names it (`/customers/…` or "customer summary"). A row must still exist, and the fields and "admin" must be in the row or that section; leaving them out of both still fails.
