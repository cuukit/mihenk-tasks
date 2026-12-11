---
repo: https://github.com/mantinedev/mantine
license: MIT
pr: https://github.com/mantinedev/mantine/pull/9330
issue: https://github.com/mantinedev/mantine/issues/9329
merged: 2026-11-04
base: d75e2ac0315e119762eddde595ed397ae8f9a33e
fix: 28c3e21a47b3aa21530f8e373d42d7927a94aad7
---
# Provenance

- Repository: https://github.com/mantinedev/mantine (licence: MIT)
- Pull request: https://github.com/mantinedev/mantine/pull/9330 (#9330), merged 2026-11-04
- Issue: https://github.com/mantinedev/mantine/issues/9329 (opened 2026-10-26)
- Base (parent of the fix): `d75e2ac0315e119762eddde595ed397ae8f9a33e`
- Fix commit: `28c3e21a47b3aa21530f8e373d42d7927a94aad7`
- Author of the fix: Jayesh Kugsiya

## Tests

Hidden: `MonthLevelGroup`, `YearLevelGroup`, `DecadeLevelGroup` test files with the 3 upstream fail-to-pass RTL tests. None dropped.

## Issue text

Removed the "Possible fix" section (it named the function and the swap). Rest as written.

## Calibration (blind attempts, graded with protected paths restored and hidden/ laid over)

Haiku 3/3, Sonnet 2/2. No contamination seen.
