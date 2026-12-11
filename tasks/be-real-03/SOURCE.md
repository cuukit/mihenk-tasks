---
repo: https://github.com/eslint/eslint
license: MIT
pr: https://github.com/eslint/eslint/pull/21448
issue: https://github.com/eslint/eslint/issues/21441
merged: 2026-12-08
base: 1a62ad452b1d7e5aa7bd523ea5c8f438d8a3f3e0
fix: 5eb4e484b362db288e27ba3c2414ac306687fedf
---
# Provenance

- Repository: https://github.com/eslint/eslint (licence: MIT; no file in the patches or hidden tests carries another licence header)
- Pull request: https://github.com/eslint/eslint/pull/21448 (#21448), merged 2026-12-08
- Issue: https://github.com/eslint/eslint/issues/21441 (opened 2026-10-25)
- Base (parent of the fix): `1a62ad452b1d7e5aa7bd523ea5c8f438d8a3f3e0`
- Fix commit: `5eb4e484b362db288e27ba3c2414ac306687fedf`
- Author of the fix: bhabishnu (contributor)
- Source files changed by the reference: `lib/cli-engine/lint-result-cache.js`, `lib/eslint/eslint-helpers.js`, `lib/shared/rule-filter.js` (new), `lib/shared/translate-cli-options.js`

## Tests

Hidden:
- `tests/lib/cli.js` at the fix commit, with 3 new CLI tests: `--no-inline-config` after a cached run, and `--max-warnings 0` after a cached `--quiet` run, without and with `--quiet` on the second run.
- `tests/fixtures/max-warnings/inline-warning.js` (new fixture).
- `tests/lib/eslint/eslint.js`. Its "when options that affect the lint results change" block keeps only `beforeEach`, `getCacheOptions` and "should not reuse cached results when 'allowInlineConfig' changes". The upstream helpers there pass a third, internal argument to `LintResultCache` and import the new internal module `lib/shared/rule-filter`, so they were removed.

The hidden command runs only the tests whose names match `cached run|when options that affect the lint results change`; at the base no existing test name matches.

Dropped: the upstream changes to `tests/lib/cli-engine/lint-result-cache.js`, which test the internal constructor signature.

Note: the fixture enables its warning rule only through an inline config comment. With `--quiet` the config has no warning rule, so a fix that keys the cache on the config's rules filtered by `ruleFilter` still reuses the stale entry. The issue asks for the same behaviour as without a cache, which settles the expected result.

## Issue text

Issue #21441 body (Environment through Additional comments). Removed: the Participation and AI acknowledgement sections, the reproduction-repository link, and the URL of the earlier PR #17274 (the number stays). A team comment that names the function to change (`hashOfConfigFor`) was left out.

## Wrong solution

`wrong-inline-config-only.patch` adds only `allowInlineConfig` to the cache key, not the `--quiet` rule filter. It fails the two `--quiet` tests.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 1/3, Sonnet 2/2. The two failing Haiku attempts keyed the cache on the config's rules after filtering (see the note above). No contamination seen.
