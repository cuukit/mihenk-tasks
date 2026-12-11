---
repo: https://github.com/radix-ui/primitives
license: MIT
pr: https://github.com/radix-ui/primitives/pull/4210
issue: https://github.com/radix-ui/primitives/issues/3579
merged: 2026-10-13
base: 38a78e2084dc3ca0e7cac42eb1f3519b34a07936
fix: 1f8ef1482ab675315ac2362d56122dc3c3d4881a
---
# Provenance

- Repository: https://github.com/radix-ui/primitives (licence: MIT)
- Pull request: https://github.com/radix-ui/primitives/pull/4210 (#4210), merged 2026-10-13
- Issue: https://github.com/radix-ui/primitives/issues/3579 (opened 2025-05; the PR also closes https://github.com/radix-ui/primitives/issues/3007)
- Base (parent of the fix): `38a78e2084dc3ca0e7cac42eb1f3519b34a07936`
- Fix commit: `1f8ef1482ab675315ac2362d56122dc3c3d4881a`
- Author of the fix: Chance Strickland

## Tests

Hidden: `packages/react/dialog/src/dialog.test.tsx`. Kept 6 fail-to-pass tests: custom id on Content (aria-controls), on Title, on Description, Title/Description id changed then removed, strict-mode remount. Dropped 4 upstream tests that assert behaviour the issue does not ask for: empty-string id fallback, several Descriptions referenced together with unique ids, merging a consumer `aria-describedby` with several custom Description ids, removing only one of several Descriptions. Edited: in the two id-change tests, dropped `expect(…id).not.toBe('second-…')` after the id prop is removed (whether the element keeps the old id is not settled); the tests still require a non-empty id that the reference follows.

## Issue text

Issue #3579 kept as written. Three later comments by a contributor were left out: they discuss an implementation approach (updating the internal context with the custom id), which would give the fix away. Added one `Maintainer note:` sentence from the PR description, because the issue speaks only of a console warning that this repository's test build does not print.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 2/3 and Sonnet 1/2 (failures left the element with an empty id after the custom id was removed, so `aria-labelledby` pointed at nothing). No contamination seen.

## Review of 2026-12-10

Every hidden assertion was checked against the issue, the maintainer note and the base. The note is verbatim from PR #4210's description (checked on 2026-12-10). An element with an `id` prop must be referenced by that id (the note); an element without one is referenced by its generated id (the base's behaviour). So the id-change and id-removal steps are settled: each state is one of the two. The strict-mode test checks the same references. No test was changed.
