# Regression in 4.5.0: nested recursive `discriminatedUnion` throws `Maximum call stack size exceeded`

### Summary

A `discriminatedUnion` that reaches itself through a getter throws `RangeError: Maximum call stack size exceeded` in 4.5.x — but only when the union is **nested inside another schema**. As the root schema it parses fine, and in 4.4.3 it parses fine either way.

This is the same shape as #4444 (closed) and produces the same `escapeRegex` → `$ZodLiteral.init` frame as #4994 (closed), so it looks like a regression of a bug that was fixed once.

### Reproduction

zod only, no other dependencies:

```js
import * as z from "zod";

const Geometry = () =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("Point"), coordinates: z.array(z.number()) }),
    z.looseObject({
      type: z.literal("GeometryCollection"),
      get geometries() {
        return z.array(Geometry());
      },
    }),
  ]);

const point = { type: "Point", coordinates: [1, 2] };

Geometry().safeParse(point); // ok

z.object({ geometry: Geometry() }).safeParse({ geometry: point }); // RangeError
```

| zod | as the root | nested in an object |
| --- | --- | --- |
| 4.4.3 | ok (1 ms) | ok (1 ms) |
| 4.5.0 | ok (2 ms) | **RangeError** |
| 4.5.4 | ok (1 ms) | **RangeError** |

Any nesting triggers it — `z.object`, `z.looseObject`, `z.array`, `.optional()`, `.nullable()`. A plain `z.union([z.string(), Geometry()])` does not.

### Stack

```
RangeError: Maximum call stack size exceeded
    at String.replace (<anonymous>)
    at Module.escapeRegex (zod/v4/core/util.js:260:16)
    at zod/v4/core/schemas.js:1890:55
    at Array.map (<anonymous>)
    at zod/v4/core/schemas.js:1890:14
    at $ZodLiteral.init (zod/v4/core/core.js:65:9)
```

### Impact

[`zod-geojson`](https://www.npmjs.com/package/zod-geojson) composes `GeoJSONFeatureSchema` and `GeoJSONFeatureCollectionSchema` exactly this way, so on 4.5.x both spend about eight seconds and then throw — on an empty feature collection, before any real data is involved:

```js
import { GeoJSONFeatureCollectionSchema } from "zod-geojson";

GeoJSONFeatureCollectionSchema.safeParse({ type: "FeatureCollection", features: [] });
// ~8 s, then RangeError: Maximum call stack size exceeded
```

Its simple schemas (`GeoJSONPointSchema`, `GeoJSONLineStringSchema`, `GeoJSONGeometrySchema`) are unaffected and parse in ~2 ms. Both zod-geojson 1.7.0 and 1.7.1 behave identically, so the version of that package is not the variable.

For a browser app this is worse than a thrown error: the eight seconds are spent on the main thread, so the UI freezes before the parse fails.

### Environment

- zod 4.5.0, 4.5.1, 4.5.2, 4.5.4 — all bad; 4.4.3 good (first bad release: 4.5.0)
- Node v24.14.0, Linux

