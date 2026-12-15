---
repo: https://github.com/graphql/graphql-js
license: MIT
pr: https://github.com/graphql/graphql-js/pull/4852
merged: 2026-10-14
base: 71086836c69ea242fca14323be443ae759e2143e
fix: 7d3fe64790ffb499b716ee7f5c176c6c35b52ec2
---
# be-hardreal-01 provenance

- Repository: graphql/graphql-js (MIT), branch `17.x.x`.
- Pull request: #4852 "spec change: allow empty selection sets", opened 2026-08-31, merged 2026-10-14 (squash). No linked issue: the issue text is the PR description, written by the PR author.
- Base: 71086836c69ea242fca14323be443ae759e2143e (parent of the fix). Fix: 7d3fe64790ffb499b716ee7f5c176c6c35b52ec2.
- Author: Martin Bonnin (PR author).

## Reference (6 source files, about 140 changed lines)

`src/language/parser.ts`, `src/language/printer.ts` (language layer); `src/validation/validate.ts`, `src/validation/ValidationContext.ts`, `src/validation/rules/ScalarLeafsRule.ts`, `src/validation/rules/SingleFieldSubscriptionsRule.ts` (validation layer).

## Hidden tests (upstream, from the fix commit)

- `src/language/__tests__/parser-test.ts`: empty selection sets on fields, operations and fragments parse by default; `allowEmptySelectionSets: false` keeps the old syntax error (the base's own message).
- `src/language/__tests__/printer-test.ts`: empty selection sets print as `{}`. Edited: the output is compared after collapsing whitespace inside empty braces (`{ }`, `{\n}` count as `{}`), since the exact whitespace is not specified.
- `src/validation/__tests__/ScalarLeafsRule-test.ts`: an object field with `{ }` is valid by default, a scalar field with `{ }` is still rejected (base message), and `validate(..., { allowEmptySelectionSets: false })` keeps the old error (base message).
- `src/validation/__tests__/SingleFieldSubscriptionsRule-test.ts`: a subscription with no root field (empty, through an empty fragment, through a recursive fragment only) fails. Edited: upstream asserts a new message ("... must select one top level field.") and its location; the hidden version asserts exactly one error, because the wording and location are not specified by the issue.
- `src/execution/__tests__/executor-test.ts`: a document with empty selection sets executes (`deep: {}`, `data: {}`).

Dropped: the `ValidationContext-test.ts` addition (the deprecated boolean argument), which already passes at the base.

## Issue text

The PR description, with the link to the specification PR kept as its number and a bracketed sentence that states the grammar change it links to (it cannot be followed offline). The Maintainer note comes from a review comment on the PR (2026-09-08) that the PR author accepted ("the case where a subscription has no root field is now handled"); it states a requirement of the specification, not the patch.

## Wrong patches

- `wrong-parser-only.patch`: parser and printer only; validation still rejects empty selection sets and does not catch empty subscriptions.
- `wrong-no-subscription-rule.patch`: everything except the subscription rule; an empty subscription validates.

## Calibration (2026-12-12)

Blind attempts (issue text and checkout only, no network): Haiku 0/2, Sonnet 0/1. All three kept ScalarLeafsRule rejecting an empty selection set by default, the one failing test; the issue says validation allows empty selection sets by default. No contamination found.
