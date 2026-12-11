---
repo: https://github.com/eslint/eslint
license: MIT
pr: https://github.com/eslint/eslint/pull/21603
issue: https://github.com/eslint/eslint/issues/21584
merged: 2026-12-08
base: 305477f809ca9818d9d2b2c8647a6359b5d2b337
fix: 1a62ad452b1d7e5aa7bd523ea5c8f438d8a3f3e0
---
# Provenance

- Repository: https://github.com/eslint/eslint (licence: MIT; no file in the patches or hidden tests carries another licence header)
- Pull request: https://github.com/eslint/eslint/pull/21603 (#21603), merged 2026-12-08
- Issue: https://github.com/eslint/eslint/issues/21584 (opened 2026-11-23)
- Base (parent of the fix): `305477f809ca9818d9d2b2c8647a6359b5d2b337`
- Fix commit: `1a62ad452b1d7e5aa7bd523ea5c8f438d8a3f3e0`
- Author of the fix: Lê Văn Xuân Hoàn (contributor)
- Source files changed by the reference: `lib/linter/esquery.js`, `lib/linter/source-code-traverser.js`

## Tests

Hidden: `tests/lib/rules/no-restricted-syntax.js` and `tests/lib/linter/source-code-traverser.js`, at the fix commit. Fail-to-pass:
- the lowercase and uppercase selector cases;
- the traverser case `ifstatement; IFSTATEMENT:exit; functiondeclaration:function`. The compound selector `functiondeclaration:function` needs the node-type intersection in `esquery.js` to be case-insensitive too, not only the traverser's lookup.

Dropped: the upstream changes to `tests/lib/linter/esquery.js`. They assert that the internal `nodeTypes` list is lowercased, which is an implementation choice. The task's `test` command does not run that file, because the reference changes what it asserts.

## Issue text

Issue #21584 body kept. Removed: the Participation and AI acknowledgement sections, and the playground link. Added one quoted maintainer comment from the issue thread, which settles that selectors should match case-insensitively.

## Wrong solution

`wrong-lowercase-lookup-only.patch`: the traverser falls back to a lowercase lookup of the node type, but the selector side is not normalised. It fails `IFSTATEMENT:exit`.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 2/3, Sonnet 0/2. The three failing attempts lowercased the traverser's lookup but left the type intersection for compound selectors case-sensitive. No contamination seen.
