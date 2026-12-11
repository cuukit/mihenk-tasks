---
repo: https://github.com/mantinedev/mantine
license: MIT
pr: https://github.com/mantinedev/mantine/pull/9466
issue: https://github.com/mantinedev/mantine/issues/9465
merged: 2026-11-27
base: e07a3d53f24bf2de4fedd937691224bc87290f80
fix: a6ad4b467aad7bc359258dae4fcc2ca751a61c02
---
# Provenance

- Repository: https://github.com/mantinedev/mantine (licence: MIT)
- Pull request: https://github.com/mantinedev/mantine/pull/9466 (#9466), merged 2026-11-27
- Issue: https://github.com/mantinedev/mantine/issues/9465 (opened 2026-11-21)
- Base (parent of the fix): `e07a3d53f24bf2de4fedd937691224bc87290f80`
- Fix commit: `a6ad4b467aad7bc359258dae4fcc2ca751a61c02`
- Author of the fix: Hanan Elhariri

## Tests

Hidden: `packages/@mantine/core/src/components/PhoneInput/PhoneInput.test.tsx` with the 5 upstream fail-to-pass tests (Backspace through the separator, Delete at caret positions 0/4/5, Delete respects a prevented keydown). Edited: in the `it.each([0, 4, 5])` Delete test the caret position is asserted only for position 0 (caret stays after the `+`); upstream also asserted exact carets for positions 4 and 5, which the issue does not settle (two blind attempts left the caret one place further and were otherwise correct). The pass-to-pass `test` leaves out the cursor/format helper unit tests, because a legitimate refactor of the private helper `computeCursorPosition` breaks them.

Edited on 2026-12-10 after a review: dropped the caret assertion for position 0 as well (the issue and the maintainer note say the `+` stays, not where a caret that started before it ends up) and dropped the test "respects deletion prevented by onKeyDown" (the issue never mentions a prevented keydown; the behaviour is the PR's choice). Four upstream tests remain: Backspace through the separator, Delete at 0/4/5 (values only), consecutive Delete after `+` (values and caret, both stated in the issue's Case 3). Re-validated.

## Issue text

Kept whole. Added one sentence from the PR description as `Maintainer note:` (keep the leading `+` when deleting forward), since the issue leaves open whether Delete before `+` removes it.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 2/3 (one stepped the caret over separators without deleting, so one Delete did not remove the next digit), Sonnet 2/2. No contamination seen.
