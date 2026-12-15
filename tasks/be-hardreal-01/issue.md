# spec change: allow empty selection sets

See graphql-spec PR #1227

[The linked specification change replaces the grammar rule `SelectionSet : { Selection+ }` with `SelectionSet : { Selection* }`, so a selection set may contain no selections.]

There is a new (and already deprecated!) parser/validation option `allowEmptySelectionSets`. It is true by default (new behaviour). Set it to `false` to switch back to the old behaviour.

Maintainer note: a subscription operation that ends up selecting no root field (for example `subscription { }`, or one whose fragments collect no fields) must still fail validation, since the specification's Single Root Field rule requires exactly one root field.
