# Bug: --cache reuses stale results when --no-inline-config or --quiet is toggled

### Environment

Node version: v22.23.1
npm version: v10.9.8
Local ESLint version: v10.13.0
Global ESLint version: Not found
Operating System: linux 7.1.10-200.fc44.x86_64

### What parser are you using?

Default (Espree)

### What did you do?

<details>
<summary>Configuration</summary>

```js
// eslint.config.js
module.exports = [
  {
    rules: {
      "no-debugger": "error",
      "no-unused-vars": "warn",
    },
  },
];
```

</details>

```js
// b.js
debugger; // eslint-disable-line no-debugger
```

```js
// w.js
const unused = 1;
```

### 1. `--no-inline-config`

```sh
rm -f .eslintcache
npx eslint --cache b.js
npx eslint --cache --no-inline-config b.js
```

### 2. `--quiet` followed by `--max-warnings 0`

```sh
rm -f .eslintcache
npx eslint --cache --quiet w.js
npx eslint --cache --max-warnings 0 w.js
```

### What did you expect to happen?

The second command in each sequence should behave the same as it does without a reused cache:

1. `--no-inline-config` should ignore the disable comment, report the `no-debugger` error, and exit with code 1.
2. `--max-warnings 0` should report the `no-unused-vars` warning and exit with code 1.

### What actually happened?

In both cases, the cached result is reused and the second command prints nothing and exits with code 0.

For `--no-inline-config`:

```sh
$ npx eslint --cache b.js
$ echo $?
0

$ npx eslint --cache --no-inline-config b.js
$ echo $?
0
```

After deleting `.eslintcache`, it behaves correctly:

```text
/path/to/repro/b.js
  1:1  error  Unexpected 'debugger' statement  no-debugger

✖ 1 problem (1 error, 0 warnings)
```

Exit code: 1

For `--quiet` followed by `--max-warnings 0`:

```sh
$ npx eslint --cache --quiet w.js
$ echo $?
0

$ npx eslint --cache --max-warnings 0 w.js
$ echo $?
0
```

After deleting `.eslintcache`:

```text
/path/to/repro/w.js
  1:7  warning  'unused' is assigned a value but never used  no-unused-vars

✖ 1 problem (0 errors, 1 warning)

ESLint found too many warnings (maximum: 0).
```

Exit code: 1

### Additional comments

Setting `linterOptions: { noInlineConfig: true }` in the config invalidates the cache correctly, while passing the equivalent `--no-inline-config` CLI flag does not.

The `--quiet` cache behavior was previously discussed in #17274, where `--no-inline-config` was also mentioned as having the same problem.
