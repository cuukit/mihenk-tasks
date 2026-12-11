# Homepage recent documents widgets show the document id for an entry with an empty main field

An entry with an empty main field shows its internal document id in the homepage widgets. The rest of the content manager shows "Untitled" for an empty main field.

How to reproduce:

1. Create a collection type with a `string` main field and draft & publish, and create and publish an entry with an empty main field.
2. Open the admin homepage: the entry shows its document id (e.g. `kgrflzvnqqpiqa94y9bbkx9x`) in "Last edited" and "Last published" (and in "Assigned to me" on EE when the entry is assigned to you).

Expected: the entry shows "Untitled" (title text and tooltip) in those widgets. With a role that cannot read the main field, the entry still shows its document id.

Maintainer note: for an empty main field (`null`, `undefined`, `''`) the recent documents API should return an empty title (`''`), and the widgets render an empty title as the translated "Untitled".
