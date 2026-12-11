---
repo: https://github.com/radix-ui/primitives
license: MIT
pr: https://github.com/radix-ui/primitives/pull/3999
issue: https://github.com/radix-ui/primitives/issues/3232
merged: 2026-07-02
base: f7ace918378674652ae295f59fd8db3b782b8c6b
fix: e251bc6791a8c5f0c3dcabbf4f070f2bc9db46ab
---
# Provenance

- Repository: https://github.com/radix-ui/primitives (licence: MIT)
- Pull request: https://github.com/radix-ui/primitives/pull/3999 (#3999), merged 2026-07-02
- Issue: https://github.com/radix-ui/primitives/issues/3232 (opened 2024-11-18)
- Base (parent of the fix): `f7ace918378674652ae295f59fd8db3b782b8c6b`
- Fix commit: `e251bc6791a8c5f0c3dcabbf4f070f2bc9db46ab`
- Author of the fix: Chance Strickland

## Tests

Hidden: `packages/react/dropdown-menu/src/dropdown-menu.test.tsx` (1 fail-to-pass test: Enter/Space from an input in a dialog rendered inside a menu item reach the input). Dropped the upstream Select, Tabs and Toolbar tests: the same pattern fixed in other components the issue does not mention. The reference keeps the upstream change to all four components.

## Issue text

Kept as written; one later comment with a source-line link was left out (it names the exact handler).

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 3/3, Sonnet 2/2. No contamination seen.
