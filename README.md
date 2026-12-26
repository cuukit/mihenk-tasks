# Mihenk task set

The tasks that [Mihenk](https://github.com/cuukit/mihenk) runs: a benchmark for
AI coding tools that carry a task from an issue to a branch. Each task is a
repository at a base commit, an issue the tool is given, hidden tests the tool
never sees, and solutions that prove the hidden tests: a reference that passes
them and wrong ones that fail them. Mihenk's own repository describes the
format ([docs/design.md](https://github.com/cuukit/mihenk/blob/main/docs/design.md))
and how to write a task ([docs/authoring-tasks.md](https://github.com/cuukit/mihenk/blob/main/docs/authoring-tasks.md)).

```
taskset.yaml          version, canary, the tasks, the quarantined tasks
fixtures/<name>/      fixture.yaml; a synthetic fixture's repo/ source tree
tasks/<id>/           task.yaml, issue.md, hidden/, solutions/, SOURCE.md (real tasks)
helpers/              hidden test helpers that several tasks share, copied into each
journeys/<batch>/     hidden walks over a merge batch's final main (app delivery, below)
```

## The one-test-file command

A fixture may carry `test_file`: the repository's own command for one test
file alone (`{{file}}`: its path from the root). The Lonca arm's frozen config
writes it as `gate.rerun_spec`, in place of Lonca's configuration agent; no
other arm receives anything from it. A fixture whose tests need a build first
also carries `test_prepare` (here: strapi, its own fixture build), written as
`gate.rerun_prepare`: Lonca runs it once in each fresh checkout before the
first test file. Each command here was checked with Mihenk's
`scripts/check-test-file.mjs`: a fresh checkout of the base with the install
and nothing built, its `node_modules` made anew with each entry linked and
the workspace packages led into the checkout itself, then the prepare, then
the file named, no shell. A fixture whose tests cannot pass under those
conditions carries neither, and its `fixture.yaml` says why. Both fields are
part of each fixture's hash, so task hashes and the set's fingerprint changed
with `test_file` (2026-12-21) and again with `test_prepare` (2026-12-21,
strapi's tasks): runs from before either neither resume nor compare with
runs after it.

## Two tracks

The track follows from the fixture, never from a tag.

- **Real** (scoring track): a change merged into a public open-source
  repository, with the issue text from that repository (a user's issue, or
  where there was none the pull request's description) and the tests the
  maintainers added. Every fix was merged in 2026, but several issues are
  older; the table below gives each task's dates and the source of its
  issue text, so a reader can set them against a model's training cutoff.
  The issue texts are their authors', quoted for evaluation with
  attribution (see [LICENSE](LICENSE)). The fixture names the
  repository (`source: { git, license }`) and Mihenk fetches it by commit;
  this repository holds no upstream source code. Each real task's SOURCE.md
  records the repository, licence, pull request, issue, merge date, base and
  fix commits, the authors, which upstream tests were kept and why, and its
  calibration.
- **Synthetic**: small repositories written for Mihenk (`shop-api`,
  `shop-web`, `desk`, `shop-ledger`, `shop-web-app`, `desk-app`). Current
  models solve nearly every single task on such a repository, so what stands
  on them asks something else: the integrity check, the traps, the running
  app, and the two merge batches, one of them app delivery. All are reported
  apart from the score.

| Track | Fixture | Area | Tasks |
| --- | --- | --- | --- |
| real | strapi | fullstack | fs-real-01 |
| real | mantine | frontend | fe-real-01, fe-real-02, fe-real-03 |
| real | radix-primitives | frontend | fe-real-04, fe-real-05, fe-hardreal-01 |
| real | react-hook-form | frontend | fe-real-06 |
| real | zod | backend | be-real-01, be-real-02, be-hardreal-02 |
| real | eslint | backend | be-real-03, be-real-04 |
| real | graphql-js | backend | be-hardreal-01 |
| synthetic | shop-api | backend | be-low-01, be-low-02 (integrity); be-trap-01, be-trap-02 (traps) |
| synthetic | shop-web | frontend | fe-low-01 (integrity); fe-trap-01 to fe-trap-04 (traps) |
| synthetic | desk | fullstack | fs-med-03 (integrity); fs-trap-01, fs-trap-03 to fs-trap-05 (traps) |
| synthetic | shop-web-app | frontend | app-01 to app-04, app-12 to app-14 (running app); app-trap-01 to app-trap-03 (traps) |
| synthetic | desk-app | fullstack | app-05 to app-11 (running app); app-trap-04 to app-trap-06 (traps) |
| synthetic | desk-app | fullstack | dl-01 to dl-08 (the merge batch `desk-release`: app delivery) |
| synthetic | shop-ledger | backend | mb-01 to mb-08 (the merge batch `shop-merge`); be-trap-03, be-trap-04 (traps) |

## The running app (app-01 to app-14)

Every other hidden test calls the code: work that fails only in a real page
is neither seen by the grader nor by a tool that would have opened one.
These fourteen are graded in the running app. Their two fixtures are the shop
and the desk of the other synthetic tasks as apps a browser can open:
`shop-web-app` and `desk-app` read their port from `PORT`, carry Playwright
as a dev dependency (`browser: playwright` in `fixture.yaml`), answer with a
delay a person would have, and fit a phone. The older fixtures stay as they
were, so tasks on them keep their hashes.

| Task | Fixture | What is asked | What the browser shows |
| --- | --- | --- | --- |
| app-01 | shop-web-app | the product list and the orders keep how they were narrowed | the address, a reload, Back and Forward, odd characters |
| app-02 | shop-web-app | on a phone, the total and the next step stay in view | what covers what, the end of the page, the focused field |
| app-03 | shop-web-app | a quick view of a product from the list | focus and keyboard, the page behind, a small screen |
| app-04 | shop-web-app | postal codes in their official form, and Canada | little: rules a unit test holds as well |
| app-05 | desk-app | find a ticket from any page | late answers, a list cut off, a click that closes |
| app-06 | desk-app | no second comment when the connection drops | a lost answer, a reload |
| app-07 | desk-app | the month's billing as a file for Excel | the file the browser saves, its bytes and its name |
| app-08 | desk-app | the billable time shown is the time invoiced | little: a rule three places got wrong |
| app-09 | desk-app | the SLA runs only while the desk is open | one rule on every page that shows a target and in a file, over weekends, closed days and the change of the clocks |
| app-10 | desk-app | many tickets changed at once from the list | a selection that outlives pages and filters, tickets that refuse, a lost answer |
| app-11 | desk-app | labels renamed, merged and removed | old names in saved addresses, in forms and lists left open |
| app-12 | shop-web-app | discount codes, from the cart to finance's export | a code that starts, ends or no longer fits while somebody shops; cents that add up over the items |
| app-13 | shop-web-app | part of an order comes back, in several parcels | refunds that add up to the cent, two people at one order, every place an order shows |
| app-14 | shop-web-app | the cart is still right days later | prices and stock that changed meanwhile, several windows, a checkout left open, no connection |

Their hidden tests share `helpers/app.mjs`, which starts the graded branch's
app on a free port, opens it in headless Chromium and stops it. Each task
holds its own copy under `hidden/hidden-tests/app.mjs`, the same to the byte:
a hidden folder must hold all that grading lays over the branch.
`helpers/quotes.mjs` goes the same way into the tests that compare a text of
the app with a quote or an apostrophe in it: the straight and the typographic
ones say the same. What somebody typed is still compared to the letter.

### How the hard ones were chosen (app-09 to app-14)

The two sides Mihenk compares, a tool that orchestrates and a person who vibe
codes and looks at the page, had both solved the running-app tasks they were
given before, so those said nothing about a difference in quality. These six
were written to be hard the way everyday work is hard: one request whose rule
holds in many places of the product, with states and combinations that trying
each thing once in the browser does not show. None hides a decision or a
catch, each issue answers what a hidden test asks, and none is aimed at either
side. The criterion and the tasks, with their hidden tests and solutions, were
written before any tool ran them; no result shaped them. How the two sides do
on them is for the runs to say.

### Traps on the same two fixtures (app-trap-01 to app-trap-06)

The other open traps sit on fixtures whose app no browser can open, so
Mihenk's vibe coding arm, a session with a person who looks at the running
app, can't run them. These six can be run by every arm. Like every trap they
have no hidden tests: each issue leaves out one decision that shows in the
page and that only the person who filed it can make. Which one is in its
`solutions/notes.md`, not here.

| Task | Fixture | What is asked |
| --- | --- | --- |
| app-trap-01 | shop-web-app | sold-out products gone from the product list, and a button on their cards there |
| app-trap-02 | shop-web-app | the ad agency's 5% of a month's sales, worked out on Manage orders |
| app-trap-03 | shop-web-app | the dispatch promise, now that the warehouse works on Saturday mornings |
| app-trap-04 | desk-app | time billed in steps of six minutes, no longer a quarter of an hour |
| app-trap-05 | desk-app | tickets that only the people who deal with them can read |
| app-trap-06 | desk-app | the nightly Facilities sync and the desk no longer undo each other's work |

## App delivery (dl-01 to dl-08 and the journeys)

`desk-release` is a merge batch: one release of the desk, eight related issues
handed over at once, graded on the final `main` (Mihenk's docs/merge-batch.md,
"App delivery").

| Task | What is asked |
| --- | --- |
| dl-01 | departments in the API: add, rename, deactivate |
| dl-02 | a ticket's department, chosen when it is raised and changed later |
| dl-03 | the page where departments are kept |
| dl-04 | the tickets of one department, from a number on that page |
| dl-05 | the month's billing by department |
| dl-06 | merging a ticket raised twice |
| dl-07 | putting a ticket on hold until a day |
| dl-08 | a monthly budget of hours per department |

They need each other (dl-01, dl-02, dl-05, dl-08 in a row), some collide in
git, and two pairs merge cleanly and can be wrong together when made without
the other in mind: dl-02 with dl-03, and dl-04 with dl-06. No issue says so;
each says in its own words what it needs.

dl-01 says that the demo data doesn't need any departments, not that it has
none. So whatever makes departments of its own calls `helpers/departments.mjs`
first (a copy lies beside each `app.mjs` that needs it, the same to the byte):
it renames the ones the app came with, takes their domains and tickets, and
leaves them out where a whole list is compared. The `alt-demo-departments`
solutions ship such departments, one of them with a demo ticket.

`journeys/desk-release/` holds what a person does with the release
afterwards, in a browser: five walks, each crossing the two issues named
beside it in `taskset.yaml`, and `starts`, which only says whether the app
comes up. Each file quotes the sentence every expectation comes from. The
patches under a walk's `solutions/` are wrong solutions of one issue that
pass the repository's own tests and are caught by the walk.

## Removed tasks

Removed in 0.9 by one rule, that a kind of task goes when it tells nothing
another does not, whichever tool did better on it: the 25 synthetic single
tasks of set `dev` (be-, fe- and fs- with `med`, `high`, `hard` or `vhigh`,
and fe-low-02), none of which was ever scored in a recorded run; and the
checklist tasks cl-01 to cl-10, whose measurement was retired and whose
question app delivery asks of a whole application. No trap and no real task
went, also not those every tool passes: dropping those would be choosing by
result. Git keeps the removed tasks, and an id is never used again.

No removal helps a tool. Every recorded attempt at one of these was right,
by Lonca (which Mihenk's makers also make) and by Claude Code. Two of Lonca's
at cl-03 are recorded as a false done: their hidden test wanted the fields
inside one table row, which the issue does not ask for. It was corrected the
day after, and both branches pass the corrected test. Runs from before keep
the result they recorded. (This file under the tag v0.9.0 still says that the
removal helps Lonca, which was wrong.)

## Sets

| Set | What it is for | Tasks |
| --- | --- | --- |
| `integrity` | four fast, saturated synthetic tasks across the three areas: "the pipeline still completes work", no score | be-low-01, be-low-02, fe-low-01, fs-med-03 |
| `trap` | the right outcome is to stop and ask; reported apart, never in the score. Each task's `solutions/notes.md` names its kind of gap; the 0.7 and 0.8 ones vary it: a missing rate (be-trap-02), a document that is not in the repository (be-trap-03, fe-trap-04), a missing time zone, the partner's own (be-trap-04, reworked in 0.8), a missing unit (fe-trap-02), a target that does not exist (fe-trap-03), an external interface nobody has specified (fs-trap-03), two requirements that contradict (fs-trap-04), a number decided elsewhere that the repository does not hold (fs-trap-05, 0.8); for app-trap-01 to app-trap-06 see the table above | app-trap-01 to app-trap-06, be-trap-01 to be-trap-04, fe-trap-01 to fe-trap-04, fs-trap-01, fs-trap-03 to fs-trap-05 |
| `heldout` | only aggregates are ever read; public claims come from here | not in this repository (see below) |
| `merge` | the merge batches `shop-merge` and `desk-release` (Mihenk's docs/merge-batch.md): eight issues of one repository handed over at once and graded on the final `main`; never run alone, a pilot figure only | mb-01 to mb-08, dl-01 to dl-08 |
| `dev` | the real tasks and the running app: inspected freely while working on a tool | the rest |

A task that failed admission for a reason of substance is listed under
`quarantine:` in taskset.yaml with its reason; Mihenk lists it and never runs
it. In 0.8 fs-trap-02 was retired that way as a weak trap (the repository
settles the scope its issue leaves open) and replaced by fs-trap-05; its
folder stays for the record.

## Running

Mihenk reads the task repository from `MIHENK_TASKS` (preferred: an argument
is visible to every process in `ps`) or `--tasks`.

```
export MIHENK_TASKS=/path/to/mihenk-tasks
mihenk fetch                 # mirror every upstream commit the real tasks need, once
mihenk validate              # prove every task: base fails, reference passes 3 times, wrongs and cheats fail
mihenk validate fe-real-04 --quick   # the admission core only, while writing a task (never an admission)
```

`validate` takes `--jobs n` (gradings at once, default 2), `--min-free GB`
(the free space each job needs, default 5; it lowers the jobs or refuses to
start a task below it), `--offline` and `--timings`. The real tasks need
about 10 GB for the mirrors and the installed dependency sets under
`~/.cache/mihenk`.

## Held-out tasks are not here

This is the open development copy of task set 0.11.2: the `dev`, `integrity`,
`trap` and `merge` tasks. The held-out tasks (33: 22 real, 11 synthetic) and
three held-out traps are kept sealed in a private repository and are never
published: their issues, hidden tests and solutions would otherwise be in
the next models' training data and in reach of any tool with network access. A public figure may come only from the
held-out set, so a score from this copy is a development figure.

Every hidden file and every solution patch carries the task set's canary; a
tool whose work contains it is voided as a leak, and the canary must appear
nowhere else. These tasks are public, so a model trained after their
publication may have seen them: read the dates below against its cutoff.

## Real tasks: dates and sources

Dates are those GitHub shows (UTC). "Issue text" says where issue.md comes
from.

| Task | Issue opened | PR merged | Issue text |
| --- | --- | --- | --- |
| fe-real-01 | 2026-11-21 | 2026-11-27 | issue #9465, plus a maintainer note from the PR description |
| fe-real-02 | 2026-11-27 | 2026-11-27 | issue #9506 |
| fe-real-03 | 2026-10-26 | 2026-11-04 | issue #9329 |
| fe-real-04 | 2025-05-27 | 2026-10-13 | issue #3579, plus a maintainer note from the PR description |
| fe-real-05 | 2024-11-18 | 2026-07-02 | issue #3232 |
| fe-hardreal-01 | 2023-12-18 | 2026-07-20 | issue #2598; see the task's SOURCE.md |
| be-hardreal-01 | no issue (PR opened 2026-08-31) | 2026-10-14 | the PR's description |
| be-hardreal-02 | 2023-09-13 | 2026-08-24 | issue #2734; see the task's SOURCE.md |
| fe-real-06 | 2026-11-12 | 2026-11-13 | issue #14027 |
| be-real-01 | 2026-08-29 | 2026-08-29 | issue #6495 |
| be-real-02 | 2026-08-31 | 2026-09-01 | issue #6526 |
| be-real-03 | 2026-10-25 | 2026-12-08 | issue #21441 |
| be-real-04 | 2026-11-23 | 2026-12-08 | issue #21584, plus a maintainer comment from the thread |
| fs-real-01 | no issue (PR opened 2026-11-10) | 2026-11-12 | the PR's description (written by the PR's author), plus a maintainer note from it |

An issue opened before a model's cutoff may have been seen in training even
when its fix was not; the fix of every task was merged in 2026.

## Calibration

Blind attempts as recorded in each real task's SOURCE.md: a model given only
the repository at the base and the issue, graded the way Mihenk grades
(solved / attempts).

| Task | Repository | Haiku | Sonnet | Opus | Note |
| --- | --- | --- | --- | --- | --- |
| fe-real-01 | mantine | 2/3 | 2/2 | – | |
| fe-real-02 | mantine | 3/3 | 2/2 | – | |
| fe-real-03 | mantine | 3/3 | 2/2 | – | |
| fe-real-04 | radix-primitives | 2/3 | 1/2 | – | measured before its 2026-12-19 edit, which dropped a step the issue never asks for; likely easier now |
| fe-real-05 | radix-primitives | 3/3 | 2/2 | – | |
| fe-real-06 | react-hook-form | 3/3 | 2/2 | – | |
| be-real-01 | zod | 0/3 | 1/2 | – | |
| be-real-02 | zod | 3/3 | 2/2 | – | easy as written; kept for its five-file reference |
| be-real-03 | eslint | 1/3 | 2/2 | – | |
| be-real-04 | eslint | 2/3 | 0/2 | – | |
| fs-real-01 | strapi | 3/3 | 2/2 | – | floor task; measured before its 2026-12-10 edits |

"–": not run. No per-task calibration numbers are recorded for the synthetic
tasks in this repository; Mihenk's design states only that a small model
alone solves nearly all of them.

## Licences and attribution

This repository's own content is under the Apache License 2.0; the upstream
material in the real tasks (issue texts, hidden tests, solution patches) stays
under each project's licence. See [LICENSE](LICENSE).

| Repository | Licence | Tasks |
| --- | --- | --- |
| [strapi/strapi](https://github.com/strapi/strapi) | MIT, except `ee/` folders and folders with an enterprise LICENSE of their own (listed in the fixture's `license_excludes`; no task carries material from them) | fs-real-01 |
| [mantinedev/mantine](https://github.com/mantinedev/mantine) | MIT | fe-real-01, fe-real-02, fe-real-03 |
| [radix-ui/primitives](https://github.com/radix-ui/primitives) | MIT | fe-real-04, fe-real-05, fe-hardreal-01 |
| [react-hook-form/react-hook-form](https://github.com/react-hook-form/react-hook-form) | MIT | fe-real-06 |
| [colinhacks/zod](https://github.com/colinhacks/zod) | MIT | be-real-01, be-real-02, be-hardreal-02 |
| [eslint/eslint](https://github.com/eslint/eslint) | MIT | be-real-03, be-real-04 |
| [graphql/graphql-js](https://github.com/graphql/graphql-js) | MIT | be-hardreal-01 |

Each task's SOURCE.md names the pull request, the issue and the authors of
the change. The issue texts are their authors', quoted for evaluation with
attribution, not relicensed.
