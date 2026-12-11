---
repo: https://github.com/colinhacks/zod
license: MIT
pr: https://github.com/colinhacks/zod/pull/6530
issue: https://github.com/colinhacks/zod/issues/6526
merged: 2026-09-01
base: 4d7308828b1a56768741d7cfd6cf476eaead45af
fix: cafbee4772ef481611fef6f5fb9ed9a1b9597069
---
# Provenance

- Repository: https://github.com/colinhacks/zod (licence: MIT; no file in the patches or hidden tests carries another licence header)
- Pull request: https://github.com/colinhacks/zod/pull/6530 (#6530), merged 2026-09-01 (commit dated 2026-08-31)
- Issue: https://github.com/colinhacks/zod/issues/6526
- Base (parent of the fix): `4d7308828b1a56768741d7cfd6cf476eaead45af`
- Fix commit: `cafbee4772ef481611fef6f5fb9ed9a1b9597069`
- Author of the fix: Colin McDonnell (maintainer)
- Source files changed by the reference: `packages/zod/src/v4/classic/schemas.ts`, `packages/zod/src/v4/core/memoizer.ts`, `packages/zod/src/v4/core/schemas.ts`, `packages/zod/src/v4/core/util.ts`, `packages/zod/src/v4/mini/schemas.ts`

## Tests

Hidden: `packages/zod/src/v4/classic/tests/cyclic-data.test.ts`, at the fix commit, in both vitest projects with typecheck on. Kept fail-to-pass tests:
- "parses a factory-built recursive schema"
- "parses a factory-built recursive discriminated union at the root and nested" (the issue's repro)

Kept, passing at base, as guards: "detects a cycle that closes through a builder" and the file's existing cycle tests.

Dropped from the upstream file:
- 7 tests that check the walk's internals: deferred edges, builder exactness, nested-walk state and `z.properties` keys.
- "…through every object builder" (pick/omit/extend/strict… of a factory schema) and "…through z.lazy". The issue does not mention builders or `z.lazy`. All five blind attempts fixed the issue's repro and failed only these two, so they asked for more than the issue settles.

The upstream "#6526: " prefix on test names was removed. The upstream additions to `object.test.ts` were not kept.

## Issue text

Issue #6526 body kept as written, including its link to the zod-geojson npm page. A bot comment (it names the cause), a follow-up by another user and the "Landed in" comment were left out.

## Wrong solution

`wrong-discriminated-union-leaf.patch` treats a discriminated union as a leaf in the cycle walk. That fixes the issue's literal repro but not a plain factory-built object (`z.array(Node())` in a getter). It also breaks the existing "breaks cycles through every container" test.

## Calibration

Haiku 3/3, Sonnet 2/2 against the hidden file as delivered. Each attempt stopped the walk at a depth cap or skipped getter-built shapes. Graded before the two builder/lazy tests were dropped, every attempt failed (see Tests). The task is easy for the issue as written; its value is the five-file reference, not difficulty. No contamination seen.
