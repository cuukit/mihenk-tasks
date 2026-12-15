---
repo: https://github.com/radix-ui/primitives
license: MIT
pr: https://github.com/radix-ui/primitives/pull/4051
issue: https://github.com/radix-ui/primitives/issues/2598
merged: 2026-07-20
base: e687f38b02db68f533d62765fb18b25c63d7f47c
fix: 0894fb717199efbb7d53e8cc9584a958a3bf93d3
---
# fe-hardreal-01 provenance

- Repository: radix-ui/primitives (MIT).
- Pull request: #4051 "Concatenate `aria-describedby` attributes", merged 2026-07-20 (squash), author Chance Strickland (maintainer).
- Issue: #2598 (opened 2023-12-18; the fix is after the models' cutoff, the issue is not).
- Base: e687f38b02db68f533d62765fb18b25c63d7f47c. Fix: 0894fb717199efbb7d53e8cc9584a958a3bf93d3.

## Reference (4 source files in 4 packages, about 130 changed lines)

`packages/react/{tooltip,dialog,form,slot}/src/*.tsx`. The changeset file is left out.

## Hidden tests (upstream, unchanged)

`dialog.test.tsx`, `form.test.tsx`, `slot.test.tsx`, `tooltip.test.tsx` at the fix: Tooltip appends its content id to an existing `aria-describedby` while open and drops it when closed (plain and `asChild` trigger), Dialog.Content and Form.Control append their description/message id after the consumer's, Slot merges the slot's and the child's lists with the child's first; whitespace is normalized and duplicates removed.

## Issue text

The issue body as written. Removed: screenshots (described in brackets), the CodeSandbox link, the reporter's follow-up comment pointing at a line of `Slot.tsx` (a hint at the patch). The Maintainer note is one sentence condensed from the PR description ("Preserves consumer-provided `aria-describedby` IDs when Radix adds its own descriptions in Tooltip, Dialog, and Form. Additionally, this updates Slot prop merging so `asChild` elements compose descriptions correctly. ID lists are normalized, deduplicated, and retain consumer-first ordering."). Without it the Dialog, Form and Slot cases and the normalization would not be settled.

## Wrong patches

- `wrong-tooltip-only.patch`: only the Tooltip change, the place the issue reports.
- `wrong-no-slot.patch`: everything but Slot.

## Calibration (2026-12-12)

Blind attempts: Haiku 2/2, Sonnet 1/1 (all composed the id lists with a local helper). Kept: meets three hardness criteria (4 source files, 4 packages, 3+ stated behaviours).
