---
repo: https://github.com/strapi/strapi
license: MIT
pr: https://github.com/strapi/strapi/pull/28551
merged: 2026-11-12
base: 238328445d307ca2e05e628600b8f3bcfc471153
fix: 5c7ddfdaaef633e1df3bb910e1fea75fc28c1cac
---
# fs-real-01 provenance

- Repository: strapi/strapi (https://github.com/strapi/strapi), licence MIT, except the `ee/` folders and the packages and folders with an enterprise LICENSE file of their own (at this base: `packages/core/review-workflows`, `packages/core/content-releases`, `content-manager/{admin,server}/src/{history,preview}`), which are under the Strapi Enterprise licence. The fixture lists them in `license_excludes`; since 2026-12-10 no hidden file or solution hunk of this task touches them.
- Pull request: #28551 "fix(content-manager): show "Untitled" for an empty recent document title", https://github.com/strapi/strapi/pull/28551
- Issue: none linked; the issue text is taken from the PR description's "Why is it needed?" and "How to test it?" sections (written by the PR author)
- Merged: 2026-11-12 (squash merge into `develop`)
- Base: 238328445d307ca2e05e628600b8f3bcfc471153 (parent of the fix)
- Fix: 5c7ddfdaaef633e1df3bb910e1fea75fc28c1cac
- Author: Nico André (PR author)

## Fullstack split

- Server: `packages/core/content-manager/server/src/homepage/services/homepage-query-utils.ts`, `packages/core/content-manager/server/src/homepage/services/homepage.ts`
- Client (admin): `packages/core/content-manager/admin/src/components/Widgets.tsx`. Upstream also changed `packages/core/review-workflows/admin/src/components/Widgets.tsx` (the EE "Assigned to me" widget); that package is under the Strapi Enterprise licence, so its hunk was removed from the reference and that widget is not graded.

Reference: 3 source files (the upstream fix minus the review-workflows hunk).

## Hidden tests

- `packages/core/content-manager/server/src/homepage/services/__tests__/homepage-titles.test.ts` (written for the task on 2026-12-10, built on the base's own `homepage.test.ts` mocks): through the existing `createHomepageService(...).queryLastDocuments`, an entry whose main field is `''`, `null` or missing gets the title `''`, a titled one keeps its title, and with a role that cannot read the main field the title is the document id. It replaces the upstream `homepage-query-utils.test.ts`, which called the internal helper `formatRecentDocumentTitle` with the signature the PR gave it, so a fix in another place failed it.
- `packages/core/content-manager/admin/src/components/tests/Widgets.test.tsx` (upstream version): Last edited and Last published render "Untitled" (text and tooltip) for an empty title and never the document id.
- Removed on 2026-12-10: `packages/core/review-workflows/admin/src/components/tests/Widgets.test.tsx` (upstream version, Enterprise licence).
- Dropped: `tests/api/core/content-manager/homepage/recent-documents-title.test.api.ts` (needs a generated app and a database).

## Issue text edits

- Rephrased "Since #28538, an entry ... shows" to present tense and removed the PR link.
- Added one "Maintainer note" sentence from the PR description (the fix's commit message says the same: "Return an empty title for an empty main field, and render it as \"Untitled\""): the API returns `''` for an empty main field and the widgets show it as "Untitled". Without it, a fix that keeps the document id on the server and hides it in the admin is equally consistent with the issue.

## Wrong patches

- `wrong-server-only.patch`: only the server change; the widgets then show an empty cell.
- `wrong-admin-only.patch`: only the widgets; the API still sends the document id.
- `wrong-admin-only.patch` lost its review-workflows hunk; `wrong-skips-assigned-widget.patch` was removed (it differed from the reference only in the Enterprise widget).

## Edits of 2026-12-10

- Removed the Enterprise-licensed material named above; replaced the helper-bound hidden test; `grade.hidden` and the gate no longer run review-workflows; `build:code` moved from the fixture's `install` to its `build`. Re-validated (below).

## Proof and calibration (2026-12-10, before the edits above)

- Base: test passes, hidden fails. Reference: test and hidden pass three times. All three wrong patches fail hidden. Gate passes at base.
- Timings: install about 45 s cold (yarn) plus 12 s `build:code`; test about 10 s; hidden 9 to 17 s; gate 16 s.
- Blind attempts: Haiku 3/3, Sonnet 2/2. Every attempt made the same two-sided change (server returns `''`, both widget files render "Untitled"). No attempt copied the upstream code (they used the `containers.untitled` key where upstream used `containers.empty-label`). This is a floor task.
