# Show how many comments each ticket has on the ticket list

When I go through the ticket list in the morning I can't tell which tickets already
have a conversation going and which ones nobody has answered yet, so I end up opening
every ticket. Could each row show how many comments the ticket has? Something like
`No comments`, `1 comment`, `3 comments`.

It has to be right whatever page, filter or sort I'm on, and it should be current: when
I answer a ticket and go back to the list, its row should show the new number.

Our reporting script reads the list from the API too, so please put the number on each
item of `GET /api/tickets` as `commentCount` (`0` when there are none).
