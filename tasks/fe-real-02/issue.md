# Select, MultiSelect, TagsInput, Autocomplete, TreeSelect: readOnly inputs still open the dropdown

### Dependencies check up

- [x] I have verified that I use latest version of all @mantine/* packages

### What version of @mantine/* packages do you have in package.json?

9.8.2

### What package has an issue?

@mantine/core

### What framework do you use?

Other, I will specify in the bug description

### In which browsers you can reproduce the issue?

Other, I will specify in the bug description

### Describe the bug

With `readOnly`, these components hide their dropdown (`hidden={readOnly || disabled}`), but the input still opens it: `combobox.openDropdown()` / `toggleDropdown()` run, `onDropdownOpen` is called and the input gets `aria-expanded="true"` while nothing is shown.

- Click on the input: Select, MultiSelect, TagsInput, Autocomplete, TreeSelect
- Focus with `openOnFocus` (the default): TagsInput and Autocomplete, and searchable Select, MultiSelect and TreeSelect. Tabbing into a read-only TagsInput or Autocomplete is enough
- Space: non-searchable MultiSelect and TreeSelect with `mode="multiple"`

MultiSelect and TreeSelect (`mode="multiple"`) also open it when `disabled` and the input box is clicked: their click handler is on the box `div`, which isn't disabled.

`Cascader` already prevents both with `canInteract = !readOnly && !disabled` around every open (with the test "does not open the dropdown when readOnly is set"), and `PhoneInput` disables its country button when `readOnly`.

It doesn't depend on the browser or framework. It reproduces in the components' own Jest tests on current master:

```tsx
const onDropdownOpen = jest.fn();
render(<Autocomplete data={['test-1', 'test-2']} readOnly onDropdownOpen={onDropdownOpen} />);
await userEvent.click(screen.getByRole('combobox'));
expect(onDropdownOpen).not.toHaveBeenCalled();
// Fails: onDropdownOpen is called once and the input has aria-expanded="true"
```

### If possible, include a link to a codesandbox with a minimal reproduction

_No response_

### Self-service

- [x] I would be willing to implement a fix for this issue
