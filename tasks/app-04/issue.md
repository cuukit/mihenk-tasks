# Postal codes the label printer takes, and Canada

The label printer in the warehouse only takes a postal code written the official way. Checkout lets through whatever people type, so every week a handful of orders with "sw1a1aa" or "1012ab" come back to me and I correct them by hand. And from Monday we also ship to Canada.

- People may type a postal code in small letters, and with the spaces left out, doubled or somewhere else. That is accepted, and the order gets the official form: `SW1A 1AA` or `M1 1AE` for the United Kingdom (the last three characters always stand apart), `1012 AB` for the Netherlands, `01067` for Germany, `62704` or `62704-1234` for the United States.
- In the United States the long code is also typed with a space or with nothing where the dash belongs, "62704 1234" or "627041234". That is the same code.
- "Canada" joins the countries in checkout. A Canadian code is letter, digit, letter, a space, digit, letter, digit: `K1A 0B1`. The letters D, F, I, O, Q and U are never in one, and the first letter is never W or Z.
- What isn't a postal code of the chosen country is refused as it is now, with "Enter a valid postal code".
