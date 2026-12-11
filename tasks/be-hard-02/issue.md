# Storefront keeps showing old categories and prices

Two reports from this morning, probably related:

1. Jo moved the AeroPress from Accessories to Brewing Gear in the back office
   yesterday afternoon. Its product page is right, and it does show up under
   Brewing Gear, but it is *also* still listed under Accessories, and the
   category menu still counts it there.

2. Ops uploaded the new price sheet at 8:00 (the bulk upload, about 40
   prices). Product pages show the new prices. The category pages, search
   and the marketplace feed still show the old ones, two hours later. People
   who had the shop open before 8 keep seeing old prices even after a
   refresh. Ops also wanted to check who changed what this morning, and the
   change history has nothing for those prices at all.

Restarting the server makes everything right again, so for now we restart
after every upload, which is not a plan. Can you find out what's going on
and fix it properly? Expected: whatever the back office changes (a product's
category, its price, by hand or through the upload) shows on every
storefront page and in the feed as soon as it's saved, and price changes
from the upload appear in the change history like any other change.
