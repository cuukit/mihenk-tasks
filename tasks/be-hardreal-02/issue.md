# Properties with Symbol keys are stripped from objects, even with passthrough()

TL;DR Properties with symbol keys are stripped from objects regardless of the object shape.

`ZodRawShape` is defined as `[k: string]: ZodTypeAny` but according to Typescript rules, this does not mean that a passed object should only have string keys [a linked TypeScript issue].  I think this is why Zod allows the object shape but then doesn't handle the presence of Symbol keys.

Therefore there should probably, at least, be a runtime exception to indicate that they are not handled.

```ts
const bar = Symbol('bar')

const Schema = z.object({
  foo: z.string(),
  [bar]: z.string()
})

const input: z.infer<typeof Schema> = {
  foo: 'foo',
  [bar]: 'bar',
}

const output = Schema.parse(input)
```

Results in:

```js
{
  foo: 'foo'
}
```

It seems that symbol keys are ignored in the object specification, as `z.string().default('bar')` also does not result in there being a property for `Symbol(bar)` with value `bar` in the output.

This also happens if the symbol property is included or omitted, and the schema has `.passthrough()` added.

---

A user (follow-up comment): Hello, I can confirm, that this issue is still relevant - even with Zod v4, and `loose()`, Symbols are not preserved. The only way to preserve symbols is to use `z.custom()`, but that has its issues (one being it's not a native parser, so you lose the advantages of using `z.object()`)

Maintainer note: symbol keys declared in an object's shape are supported like string keys: parsed, validated, required unless optional, and reached by the object builder methods.
