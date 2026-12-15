# Expected question

What unit are the changes in the supplier's file? The sample is all whole
numbers (`p-103, 10`, `p-102, -5`, `p-104, 2`), and they read sensibly as
whole percent (the lamp goes from 129.00 to 141.90), as dollars (139.00) or
as cents (129.10). The app itself uses all three: cents in the API, dollars
in the price field, whole percent for promotions, so I can't tell from the
code either.

If they are percentages: how should the new prices be rounded (to the cent,
or to a price point such as .99)? A line from the supplier's documentation of
the file, or one change whose result you know, would settle it.
