# PhoneInput: Backspace and Delete get stuck on the country prefix and move the caret unexpectedly

### Dependencies check up

- [x] I have verified that I use latest version of all @mantine/* packages

### What version of @mantine/* packages do you have in package.json?

9.8.2

### What package has an issue?

@mantine/core

### What framework do you use?

Next.js

### In which browsers you can reproduce the issue?

Chrome

### Describe the bug

**Case 1**: Backspace gets stuck on a formatting separator
1. Focus the “Phone number” input and place the caret at the end.
2. The displayed value is `+375 (5`.
3. Press Backspace once. The value becomes `+375 ` with a trailing space.
4. Continue pressing Backspace without selecting text.
The value remains `+375 `. Formatting restores the trailing space, and the caret returns to the end.

onChange repeatedly receives `+375`, so continuing to press Backspace does not clear the input.
_____

**Case 2**: Delete does not progress through the prefix or formatting separators
Forward deletion gets stuck at several caret positions (`|` represents the caret):
- Before the leading +: pressing Delete leaves the prefix unchanged.
- Immediately after the country code, before the space: at `+375| (5`, pressing Delete does not remove the following content.
- After the space, before the opening parenthesis: pressing Delete preserves the formatted value but moves the caret back before the space.

```
+375 |(5
   ↓ Delete
+375| (5
   ↓ Delete
+375| (5
```

As a result, repeatedly pressing Delete cannot progress past this formatting boundary to delete the next digit.
_____

**Case 3**: Delete unexpectedly moves the caret while editing the prefix
1. Start with `+375` and place the caret immediately after +.
2. Press Delete. The displayed value becomes `+7 (5`, and the caret jumps to the beginning.
3. Manually move the caret immediately after + again.
4. Press Delete. The value becomes `+5`, and the caret jumps to the end.

```
+|375
   ↓ Delete
|+7 (5
   ↓ Move the caret manually after "+"
+|7 (5
   ↓ Delete
+5|
```

The unexpected caret movements prevent consecutive prefix digits from being deleted with Delete without manually repositioning the caret.

### If possible, include a link to a codesandbox with a minimal reproduction

https://codesandbox.io/p/sandbox/mantine-react-template-forked-xmxjd6?file=%2Fpackage.json%3A10%2C31

### Possible fix

_No response_

### Self-service

- [ ] I would be willing to implement a fix for this issue

Maintainer note: Keep the leading `+` when deleting forward into the country code.
