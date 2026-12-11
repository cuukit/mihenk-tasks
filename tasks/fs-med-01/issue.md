# Saving a ticket with some labels fails with "Something went wrong"

Olga from facilities tried to file a ticket with the label `Needs Info` and the form
only said "Something went wrong. Please try again." She tried a few more times, gave up
and emailed us. I can reproduce it on the edit form too: add a label like `Bad Label`
or `VPN` to an existing ticket, press Save changes, same message. Labels like
`needs-info` work fine. Retrying never helps, so it isn't a hiccup.

Labels have always had to be lowercase letters, numbers and dashes, at most 24
characters (spaces around them are trimmed and repeats dropped, and that should stay as
it is). That's fine, but people need to be told. When a label breaks the rule, nothing
should be saved, the form should stay open and show this next to the Labels field, like
the other field errors:

> Labels can only use lowercase letters, numbers and dashes, up to 24 characters each.

The Facilities sync creates and edits tickets through the API as well, so it should get
the same message in the API's usual validation error for the `labels` field instead of
a server error.
