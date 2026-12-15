---
repo: https://github.com/colinhacks/zod
license: MIT
pr: https://github.com/colinhacks/zod/pull/6448
issue: https://github.com/colinhacks/zod/issues/2734
merged: 2026-08-24
base: d4108872383318e67c372eb7316244154ccda19b
fix: d85472c46e88cebfef454f681b8261b6853a9b4f
---
# be-hardreal-02 provenance

- Repository: colinhacks/zod (MIT).
- Pull request: #6448 "feat(v4): support declared symbol keys in z.object()", merged 2026-08-24 (squash), by Colin McDonnell, building on commits by a contributor from #6361.
- Issue: #2734 (opened 2023-09-13; the fix is after the models' cutoff, the issue is not).
- Base: d4108872383318e67c372eb7316244154ccda19b. Fix: d85472c46e88cebfef454f681b8261b6853a9b4f.

## Reference (5 source files, about 155 changed lines)

`packages/zod/src/v4/core/{schemas,util,compile,memoizer,json-schema-processors}.ts`: the parse loop (JIT fast path and jitless path), the AOT compiler (`z.compile`), the shape builders (pick/omit/partial/required/extend), the memoizer's recursion check and JSON Schema conversion.

## Hidden tests

`packages/zod/src/v4/classic/tests/object.test.ts` at the fix, with the upstream "symbol keys in object shape" block reduced to the tests the issue and the note settle: declared symbol keys parse and validate (JIT and jitless), an invalid value is reported at the symbol's path, optional and default work, strict and loose objects keep a declared symbol key, the builder methods (partial, required, pick, omit, extend) reach symbol keys, and extend's existing "Cannot overwrite keys" guard applies to symbol keys as to string keys (base message).

The repository's vitest configuration runs every classic test twice, in the `|zod|` project and in the `|compile-mode|` project, which parses through `z.compile()`. The hidden command runs both, as the repository's own `vitest run` does, so a fix must also hold in compiled mode (the base's suite would show a contributor the compile-mode failures).

Dropped (not settled by the issue or the note): undeclared symbol keys are ignored even by loose objects (the issue's reporters expected passthrough; upstream chose not to), a cycle through a symbol key and `z.compile` refusing it, the new JSON Schema error message, and the new "Invalid element at key" wording. The treeshake bundle-size ceiling change is not a test of behaviour and is left out.

## Issue text

The issue body, and the reporter-confirming follow-up comment from 2025-06-18 (handle removed). Removed: bot comments. The Maintainer note is one sentence condensed from the PR description ("Adds support for symbol keys declared in an object shape ... The pick, omit, partial and required builders walked the shape with `for...in`, which skips symbols ...").

## Wrong patches

- `wrong-no-builders.patch`: the reference without `util.ts`; parsing works, the builders still drop symbol keys.
- `wrong-no-jit.patch`: the reference without `compile.ts`; compiled parsing still loses symbol keys.

## Calibration (2026-12-12)

Blind attempts: Haiku 2/2, Sonnet 1/1 (all made compile() decline symbol-keyed shapes and fall back to the interpreted path). Kept: meets three hardness criteria (5 source files, feature, 3+ stated behaviours).
