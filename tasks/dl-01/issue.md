# The desk should know the departments it works for

Finance invoices departments, but all the desk knows is who wrote in. Every
month Marta goes through the billing report with a list of names and works
out which department each line belongs to. In this release we want the desk to
do that. This is the first step: the departments themselves, in the API. The
page for them, the tickets and the reports follow in issues of their own.

A department has

- an `id` (a number, given by the desk),
- a `name`, 2 to 60 characters. Two departments can't have the same name;
  capitals and spaces around it don't make it a different one,
- a `costCentre`, always `CC-` and four digits (`CC-4100`),
- its `domains`: the email domains its people write from, for example
  `["sales.acme.example"]`. There may be several or none. They are kept in
  lower case, and a domain belongs to one department only,
- `active`, true at first.

What we need:

- `GET /api/departments`: all of them, by name, the inactive ones included.
- `POST /api/departments` with `name`, `costCentre` and, if there are any,
  `domains`. It answers 201 with the new department.
- `PATCH /api/departments/:id` changes any of these fields, and `active`. It
  answers with the department. Saving a department under its own name or with
  its own domains is no conflict.
- There is no delete: invoices from last year still name the department.
- What isn't valid is refused like everywhere else (`validation_failed`, with
  a message for the field in `fields`), and nothing is changed then. An
  unknown id is `not_found`.

Please put the types and rules in `shared/`, and `listDepartments`,
`createDepartment` and `updateDepartment` into the app's API client as well,
so that whoever builds the pages can start from there. The demo data doesn't
need any departments.
