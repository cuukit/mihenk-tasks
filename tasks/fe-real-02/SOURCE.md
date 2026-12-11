---
repo: https://github.com/mantinedev/mantine
license: MIT
pr: https://github.com/mantinedev/mantine/pull/9507
issue: https://github.com/mantinedev/mantine/issues/9506
merged: 2026-11-27
base: a45cca8d1cbc7e4cc178d56b390809df9f9135ec
fix: 1d0a3b339047101a4848920af1e1aac31ee2a2d5
---
# Provenance

- Repository: https://github.com/mantinedev/mantine (licence: MIT)
- Pull request: https://github.com/mantinedev/mantine/pull/9507 (#9507), merged 2026-11-27
- Issue: https://github.com/mantinedev/mantine/issues/9506 (opened 2026-11-27)
- Base (parent of the fix): `a45cca8d1cbc7e4cc178d56b390809df9f9135ec`
- Fix commit: `1d0a3b339047101a4848920af1e1aac31ee2a2d5`
- Author of the fix: Abhishek Rajpoot

## Tests

Hidden: the five components' test files with all 10 upstream fail-to-pass tests (click, focus with openOnFocus, Space, disabled box click). None dropped.

## Issue text

Removed the issue's "Possible fix" section, which spelled out the guard to add. Rest as written.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 3/3, Sonnet 2/2. No contamination seen (all attempts follow the Cascader pattern the issue names).
