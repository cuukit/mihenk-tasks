---
repo: https://github.com/colinhacks/zod
license: MIT
pr: https://github.com/colinhacks/zod/pull/6500
issue: https://github.com/colinhacks/zod/issues/6495
merged: 2026-08-29
base: 1a16102a494b03ce1df7b80b663ae2df465f419e
fix: 84e416fbf4740527bbc8f319634f4e1b065bb42c
---
# Provenance

- Repository: https://github.com/colinhacks/zod (licence: MIT; no file in the patches or hidden tests carries another licence header)
- Pull request: https://github.com/colinhacks/zod/pull/6500 (#6500), merged 2026-08-29
- Issue: https://github.com/colinhacks/zod/issues/6495
- Base (parent of the fix): `1a16102a494b03ce1df7b80b663ae2df465f419e`
- Fix commit: `84e416fbf4740527bbc8f319634f4e1b065bb42c`
- Author of the fix: Colin McDonnell (maintainer)
- Source files changed by the reference: `packages/zod/src/v4/core/memoizer.ts`

## Tests

Hidden: `packages/zod/src/v4/classic/tests/default.test.ts` and `packages/zod/src/v4/classic/tests/cyclic-data.test.ts`, at the fix commit. Both run in vitest's `|zod|` and `|compile-mode|` projects with typecheck on. Fail-to-pass: the default-factory-runs-once tests in `default.test.ts`. Dropped one upstream test, "prefault factory runs once…": the issue speaks only of `.default()`. `cyclic-data.test.ts` is kept whole: it holds the cycle tests that a fix must not break, among them "detects a cycle reachable only through a merged catchall". That test rejects the tempting fix of skipping every accessor on the def, because a merged object's `catchall` is a getter.

## Issue text

Issue #6495 body kept as written. A bot comment (it names the cause) and the maintainer's comment after the fix were left out.

## Wrong solution

`wrong-skip-all-accessors.patch` skips every accessor property in the def walk, so the default factory is no longer read. It fails the merged-catchall cycle test.

## Calibration (blind attempts on a fresh base with dependencies installed, graded with protected paths restored and hidden/ laid over)

Haiku 0/3, Sonnet 1/2. All three Haiku attempts and one Sonnet attempt skipped every getter on the def, which loses the cycle through a merged object's `catchall` getter. No contamination seen.
