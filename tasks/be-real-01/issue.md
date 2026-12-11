# Functions are executed twice for object property defaults

If you define an object type and use a function for a property's default value, the function is executed twice:
```js
let test = 0;
const schema = z.object({

    TEST: z.string().default(() => {
        console.log(`Executed... ${test++}`);
        return 'default';
    })

})

schema.parse({});
// Executed... 0
// Executed... 1
```

When it's not wrapped in an object, the function is only executed once, as expected:
```js
const defaultTuna = z.string().default(() => {
    console.log(`tuna`);
    return 'tuna';
});

defaultTuna.parse(undefined); // => "tuna"
```

I'm currently using Node.js v24.14.1 and Zod v4.5.2. 
I have not checked the versions in between, but Zod v4.4.2 does not have this issue and the default function is only executed once.
