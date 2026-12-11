---
repo: https://github.com/react-hook-form/react-hook-form
license: MIT
pr: https://github.com/react-hook-form/react-hook-form/pull/14029
issue: https://github.com/react-hook-form/react-hook-form/issues/14027
merged: 2026-11-13
base: 6864846a29076d83d9d15c0925d0e71d9046d020
fix: 89b001ee6f3b40078c25e6d714038ecf0bc33556
---
# Provenance

- Repository: https://github.com/react-hook-form/react-hook-form (licence: MIT)
- Pull request: https://github.com/react-hook-form/react-hook-form/pull/14029 (#14029), merged 2026-11-13
- Issue: https://github.com/react-hook-form/react-hook-form/issues/14027 (opened 2026-11-12)
- Base (parent of the fix): `6864846a29076d83d9d15c0925d0e71d9046d020`
- Fix commit: `89b001ee6f3b40078c25e6d714038ecf0bc33556`
- Author of the fix: sophran clouds

## Tests

Hidden: `src/__tests__/useForm/reset.test.tsx`, keeping the upstream `useController` test from the issue (rendered form, reset, submit). Dropped two upstream tests that call `createFormControl` internals directly (recording `disabled` on first registration and form-level `disabled`): they test the PR's internal path, not the issue's interface.

## Issue text

Kept as written including the reporter's bisect hint (it names where behaviour changed and says it is not the fix). Removed the `issue:` prefix from the title only in task.yaml. A contributor's later comment proposing the fix was left out.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 3/3, Sonnet 2/2. No contamination seen (three different fix sites: register, reset, the disabled-name set).
