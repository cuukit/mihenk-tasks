# Bug: case-insensitive AST node type selectors do not match

### Environment

Node version: v24.18.0
npm version: 11.16.0
Local ESLint version: v10.15.0 (Currently used)
Global ESLint version: Not found
Operating System: linux 7.0.0-43-generic

### What parser are you using?

Default (Espree)

### What did you do?

<details>
<summary>Configuration</summary>

```js
export default [
    {
        rules: {
            "no-restricted-syntax": [
                "error",
                {
                    selector: "ifstatement",
                    message: "Do not use if statements.",
                },
                {
                    selector: "ifstatement > .test",
                    message: "Matched ifstatement > .test.",
                },
            ],
        },
    },
];
```
</details>

```js
if (condition) {
    doSomething();
}
```

### What did you expect to happen?

Because ESQuery AST node type selectors match case-insensitively, both `ifstatement` and `ifstatement > .test` should match and report 2 errors.

### What actually happened?

`ifstatement > .test` matches and reports, while `ifstatement` silently does not match:

```text
index.js
  1:5  error  Matched ifstatement > .test  no-restricted-syntax

✖ 1 problem (1 error, 0 warnings)
```

### Additional comments

_No response_

---

A maintainer replied:

> I agree that AST selectors should match case-insensitively.
> A PR for this is welcome.
