# shop-ledger

The order, stock and finance-export API behind the shop's storefront and back
office. Plain Node (22 or later), no dependencies.

```sh
npm start        # http://localhost:4340
npm test
npm run lint
```

Clients authenticate with an `X-API-Key` header. In development the keys are
`dev-admin-key` (back office) and `dev-storefront-key` (storefront); set
`SHOP_API_KEYS` to replace them.

The endpoints and the shape of what they return are in
[docs/api.md](docs/api.md). How the code is laid out is in
[CONTRIBUTING.md](CONTRIBUTING.md).

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | 4340 | port to listen on |
| `SHOP_API_KEYS` | the two dev keys | `key:clientId:role,...` |
| `SHOP_TAX_RATE_BPS` | 800 | tax rate in basis points (800 = 8%) |
| `SHOP_LOG_REQUESTS` | off | `1` logs one JSON line per request to stderr |
